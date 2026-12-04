const fs = require('fs');
const path = require('path');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const {
  DisconnectReason,
  makeWASocket,
  useMultiFileAuthState,
} = require('@whiskeysockets/baileys');
const { loadConfig } = require('./config');
const { createDataStore, PRIVACY_VERSION } = require('./data-store');
const { commands, createCommandContext } = require('../commands');

function normalizedJid(jid) {
  return String(jid || '').split('@')[0].split(':')[0];
}

function reportLauncherStatus(status, reason = '') {
  if (!process.connected || typeof process.send !== 'function') return;
  process.send({ type: 'session-status', status, reason });
}

function migrateUserAlias(data, alias, canonical) {
  if (!data || !alias || !canonical || alias === canonical) return;
  data.userAliases ||= {};
  data.userAliases[alias] = canonical;

  const oldAccount = data.users?.[alias];
  if (oldAccount) {
    data.users[canonical] ||= oldAccount;
    if (data.users[canonical] !== oldAccount) {
      const currentAccount = data.users[canonical];
      currentAccount.bitcoin = (Number(currentAccount.bitcoin) || 0)
        + (Number(oldAccount.bitcoin ?? oldAccount.coins) || 0);
      currentAccount.inventory = [...new Set([
        ...(Array.isArray(currentAccount.inventory) ? currentAccount.inventory : []),
        ...(Array.isArray(oldAccount.inventory) ? oldAccount.inventory : []),
      ])];
      for (const [key, value] of Object.entries(oldAccount)) {
        if (key === 'bitcoin' || key === 'coins' || key === 'inventory') continue;
        if (currentAccount[key] === undefined || currentAccount[key] === null || currentAccount[key] === '') {
          currentAccount[key] = value;
        }
      }
    }
    delete data.users[alias];
  }

  const oldTodos = data.userTodos?.[alias];
  if (oldTodos) {
    data.userTodos[canonical] ||= [];
    const knownIds = new Set(data.userTodos[canonical].map((todo) => todo.id));
    for (const todo of oldTodos) {
      if (!knownIds.has(todo.id)) data.userTodos[canonical].push(todo);
    }
    delete data.userTodos[alias];
  }
}

function normalizedLid(jid) {
  const value = String(jid || '');
  const separator = value.lastIndexOf('@');
  if (separator < 0) return null;
  const server = value.slice(separator);
  if (server !== '@lid' && server !== '@hosted.lid') return null;
  return `${value.slice(0, separator).split(':')[0]}${server}`;
}

function phoneNumberFromStoredLid(data, candidates) {
  const lids = candidates.map(normalizedLid).filter(Boolean).map(normalizedJid);
  if (!lids.length) return null;
  const account = Object.values(data?.users || {}).find((entry) => (
    entry?.phoneNumber
    && [entry.lid, ...(Array.isArray(entry.lids) ? entry.lids : [])]
      .some((lid) => lids.includes(normalizedJid(lid)))
  ));
  return account?.phoneNumber ? normalizedJid(account.phoneNumber) : null;
}

async function resolveSenderPhoneNumber(sock, messageKey, data) {
  const isGroup = String(messageKey?.remoteJid || '').endsWith('@g.us');
  const candidates = [
    messageKey?.participantAlt,
    messageKey?.participant,
    ...(!isGroup ? [messageKey?.remoteJidAlt, messageKey?.remoteJid] : []),
  ].filter((jid) => typeof jid === 'string' && jid.includes('@'));

  const phoneJid = candidates.find((jid) =>
    jid.endsWith('@s.whatsapp.net') || jid.endsWith('@hosted')
  );
  const lidCandidates = candidates.filter((jid) =>
    jid.endsWith('@lid') || jid.endsWith('@hosted.lid')
  );

  if (phoneJid) {
    const canonical = normalizedJid(phoneJid);
    for (const lid of lidCandidates) {
      migrateUserAlias(data, normalizedJid(lid), canonical);
    }
    return canonical;
  }

  const lidMapping = sock.signalRepository?.lidMapping;
  if (lidMapping?.getPNForLID) {
    for (const jid of lidCandidates) {
      try {
        const phone = await lidMapping.getPNForLID(jid);
        if (phone) {
          const canonical = normalizedJid(phone);
          migrateUserAlias(data, normalizedJid(jid), canonical);
          return canonical;
        }
      } catch (error) {
        console.error(`LID-Zuordnung für ${jid} konnte nicht geladen werden:`, error.message);
      }
    }
  }

  for (const jid of lidCandidates) {
    const canonical = data?.userAliases?.[normalizedJid(jid)];
    if (canonical) return canonical;
  }

  return phoneNumberFromStoredLid(data, candidates);
}

async function resolveSenderNumber(sock, messageKey, data) {
  const phoneNumber = await resolveSenderPhoneNumber(sock, messageKey, data);
  if (phoneNumber) return phoneNumber;

  const candidates = [
    messageKey?.participantAlt,
    messageKey?.participant,
    messageKey?.remoteJidAlt,
    messageKey?.remoteJid,
  ].filter(Boolean);

  return normalizedJid(candidates[0]);
}
async function resolveSenderLid(sock, messageKey, phoneNumber) {
  const candidates = [
    messageKey?.participant,
    messageKey?.participantAlt,
    messageKey?.remoteJid,
    messageKey?.remoteJidAlt,
  ].filter(Boolean);

  const lidJid = candidates.map(normalizedLid).find(Boolean);
  if (lidJid) return lidJid;

  const lidMapping = sock.signalRepository?.lidMapping;
  if (phoneNumber && lidMapping?.getLIDForPN) {
    try {
      return normalizedLid(await lidMapping.getLIDForPN(`${phoneNumber}@s.whatsapp.net`));
    } catch (error) {
      console.error(`LID-Zuordnung für ${phoneNumber} konnte nicht geladen werden:`, error.message);
    }
  }

  return null;
}
function assertAuthAccount(state, config) {
  const accountJid = String(state?.creds?.me?.id || '');
  if (!accountJid.endsWith('@s.whatsapp.net')) return;
  const accountNumber = normalizedJid(accountJid);
  if (accountNumber !== config.botNumber) {
    throw new Error(
      `Der Auth-Ordner ist mit ${accountNumber} gekoppelt, erwartet wird aber BOT_NUMBER ${config.botNumber}. `
      + 'Nutze einen eigenen AUTH_DIRECTORY f├╝r das Bot-Konto; die bestehende Owner-Sitzung bleibt unver├ñndert.',
    );
  }
}

function resetBotAuth(state, config) {
  const authDirectory = path.resolve(config.authDirectory);
  const dataFile = path.resolve(config.dataFile);
  if (authDirectory === path.parse(authDirectory).root || authDirectory === path.resolve('.')) {
    throw new Error('Der Bot-Auth-Ordner ist zu allgemein; automatisches Zur├╝cksetzen wurde verweigert.');
  }
  const dataRelativePath = path.relative(authDirectory, dataFile);
  if (!dataRelativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(dataRelativePath)) {
    throw new Error('Die Bot-Datendatei liegt im Auth-Ordner; automatisches Zur├╝cksetzen wurde verweigert.');
  }
  const accountJid = String(state?.creds?.me?.id || '');
  if (accountJid.endsWith('@s.whatsapp.net')) {
    const accountNumber = normalizedJid(accountJid);
    if (accountNumber !== config.botNumber) {
      throw new Error(
        `Der Auth-Ordner geh├Ârt ${accountNumber}, nicht BOT_NUMBER ${config.botNumber}; er wurde nicht ver├ñndert.`,
      );
    }
  }
  fs.rmSync(authDirectory, { recursive: true, force: true });
}

function unwrapMessage(message) {
  let content = message;
  while (content) {
    const wrapper = content.ephemeralMessage
      || content.viewOnceMessage
      || content.viewOnceMessageV2
      || content.viewOnceMessageV2Extension
      || content.documentWithCaptionMessage;
    if (!wrapper?.message) break;
    content = wrapper.message;
  }
  return content || {};
}

function interactiveButtonId(content) {
  const params = content?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (typeof params === 'string') {
    try {
      const parsed = JSON.parse(params);
      return parsed.id || parsed.selectedId || parsed.row_id || parsed.button_id || '';
    } catch (error) {
      console.error('Interaktive Men├╝antwort enth├ñlt ung├╝ltiges JSON:', error);
    }
  }
  return '';
}

function messageText(message) {
  const content = unwrapMessage(message?.message);
  return content.conversation
    || content.extendedTextMessage?.text
    || content.imageMessage?.caption
    || content.videoMessage?.caption
    || content.documentMessage?.caption
    || content.buttonsResponseMessage?.selectedButtonId
    || content.listResponseMessage?.singleSelectReply?.selectedRowId
    || content.templateButtonReplyMessage?.selectedId
    || interactiveButtonId(content)
    || '';
}

function messageTimestampMs(message) {
  const timestamp = Number(message.messageTimestamp);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return Date.now();
  return timestamp < 1e12 ? timestamp * 1000 : timestamp;
}

function logIncomingMessage(message, prefix = '#') {
  const chatJid = String(message?.key?.remoteJid || '');
  if (!chatJid) return;
  const rawText = messageText(message).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!rawText.trimStart().startsWith(prefix)) return false;
  const isGroup = chatJid.endsWith('@g.us');
  const senderJid = isGroup
    ? (message.key.participantAlt || message.key.participant)
    : (message.key.remoteJidAlt || chatJid);
  const sender = normalizedJid(senderJid) || 'unbekannt';
  const chat = isGroup ? normalizedJid(chatJid) : 'Privatchat';
  const content = unwrapMessage(message?.message);
  const messageType = Object.keys(content).find((key) => key.endsWith('Message')) || 'Nachricht';
  const preview = rawText
    ? (rawText.length > 180 ? rawText.slice(0, 177) + '…' : rawText)
    : '[' + messageType.replace(/Message$/, '') + ']';
  const time = new Date().toLocaleTimeString('de-DE');
  const direction = message.key.fromMe ? 'SELF' : 'IN';
  const kind = isGroup ? 'GRUPPE' : 'PRIVAT';

  console.log(
    `\x1b[90m[${time}]\x1b[0m `
    + `\x1b[95m📩 ${direction} · ${kind}\x1b[0m `
    + `\x1b[36m${sender}\x1b[0m`
    + (isGroup ? ` \x1b[90m@ ${chat}\x1b[0m` : ''),
  );
  console.log(`  \x1b[37m${preview}\x1b[0m`);
  return true;
}

async function enforceGroupSlowmode({
  sock, message, data, sender, isOwner, prefix, text, saveData, logger,
}) {
  const jid = message?.key?.remoteJid;
  if (!jid?.endsWith('@g.us') || message.key.fromMe || isOwner) return false;
  if (String(text || '').trimStart().startsWith(prefix)) return false;

  const settings = data.groupSettings?.[jid];
  const seconds = Number(settings?.slowmode) || 0;
  if (seconds <= 0) return false;

  const normalizedSender = normalizedJid(sender);
  const privilegedNumbers = [
    ...(Array.isArray(data.mods) ? data.mods : []),
    ...(Array.isArray(data.botDesigners) ? data.botDesigners : []),
    ...(Array.isArray(data.coOwners) ? data.coOwners : []),
  ].map(normalizedJid);
  if (privilegedNumbers.includes(normalizedSender)) return false;

  const participantIds = [
    message.key.participant,
    message.key.participantAlt,
  ].filter(Boolean);
  if (participantIds.length) {
    try {
      const metadata = await sock.groupMetadata(jid);
      const member = metadata.participants?.find((participant) => (
        participantIds.some((id) => id === participant.id
          || normalizedJid(id) === normalizedJid(participant.id))
      ));
      if (member?.admin) return false;
    } catch (error) {
      logger?.warn?.({ err: error, jid }, 'Could not check group admin status for slowmode');
    }
  }

  settings.slowmodeUsers ||= {};
  const now = Date.now();
  const lastMessageAt = Number(settings.slowmodeUsers[normalizedSender]) || 0;
  if (lastMessageAt && now - lastMessageAt < seconds * 1000) {
    try {
      await sock.sendMessage(jid, { delete: message.key });
      return true;
    } catch (error) {
      logger?.warn?.({ err: error, jid, sender: normalizedSender }, 'Could not delete a slowmode message');
      return false;
    }
  }

  settings.slowmodeUsers[normalizedSender] = now;
  saveData();
  return false;
}

function commandFromText(text, prefix) {
  const value = String(text || '').trim();
  if (!value.startsWith(prefix)) return null;
  const [name, ...args] = value.slice(prefix.length).trim().split(/\s+/);
  return name ? { name: name.toLowerCase(), args } : null;
}

function isBanned(data, sender) {
  const ban = data.bans[sender];
  if (!ban) return false;
  if (ban.permanent || ban.until > Date.now()) return true;
  delete data.bans[sender];
  return false;
}

function commandSocketWithDesign(sock, jid, design) {
  let designSent = false;
  let messageSent = false;

  const commandSock = new Proxy(sock, {
    get(target, property) {
      if (property === 'sendMessage') {
        return (targetJid, content, ...args) => {
          if (targetJid !== jid) {
            return target.sendMessage(targetJid, content, ...args);
          }

          const isPlainText = content
            && typeof content === 'object'
            && typeof content.text === 'string'
            && Object.keys(content).every((key) => key === 'text');

          if (!isPlainText) {
            messageSent = true;
            return target.sendMessage(targetJid, content, ...args);
          }

          if (designSent) return undefined;

          designSent = true;
          messageSent = true;
          return target.sendMessage(targetJid, { text: design });
        };
      }

      if (property === 'relayMessage') {
        return (targetJid, ...args) => {
          if (targetJid === jid) messageSent = true;
          return target.relayMessage(targetJid, ...args);
        };
      }

      return Reflect.get(target, property, target);
    },
  });

  return {
    sock: commandSock,
    async sendDesignIfNeeded() {
      if (!designSent && !messageSent) {
        designSent = true;
        messageSent = true;
        await sock.sendMessage(jid, { text: design });
      }
    },
  };
}
async function dispatchMessage({
  sock,
  message,
  data,
  saveData,
  config,
  logger,
  receivedAt = Date.now(),
}) {
  if (!message.key?.remoteJid) return false;
  const isGroup = message.key.remoteJid.endsWith('@g.us');
  const fromMe = Boolean(message.key.fromMe);
  if (fromMe && (!isGroup || normalizedJid(sock.user?.id) !== config.botNumber)) return false;
  const phoneNumber = fromMe
    ? config.botNumber
    : await resolveSenderPhoneNumber(sock, message.key, data);
  const candidates = [
    message.key?.participantAlt,
    message.key?.remoteJidAlt,
    message.key?.participant,
    message.key?.remoteJid,
  ].filter(Boolean);
  const sender = fromMe ? config.botNumber : (phoneNumber || normalizedJid(candidates[0]));
  const isOwner = config.ownerNumbers.includes(sender);

  const prefix = data.settings.prefix || config.prefix;
  const text = messageText(message);
  const isBotMuted = isGroup && data.botMutedGroups?.[message.key.remoteJid];
  if (isBotMuted) {
    const mutedCommand = commandFromText(text, prefix);
    const mutedCommandName = mutedCommand
      ? (data.aliases[mutedCommand.name] || mutedCommand.name)
      : '';
    if (mutedCommandName !== 'unkill') return false;
  } else if (await enforceGroupSlowmode({
    sock, message, data, sender, isOwner, prefix, text, saveData, logger,
  })) return true;
  if (!String(text).trimStart().startsWith(prefix)) return false;
  if (isGroup && data.groupIgnore[message.key.remoteJid] && !isOwner) return false;
  if (!isGroup && data.blockedPrivateChats.includes(sender) && !isOwner) return false;
  if (isBanned(data, sender) && !isOwner) return false;
  if (data.ignoredBots?.includes(sender) && !isOwner) return false;

  const parsed = commandFromText(text, prefix);
  if (!parsed) return false;
  const resolvedName = data.aliases[parsed.name] || parsed.name;
  const command = commands.get(resolvedName);
  if (!command) return false;
  if (!isGroup && !isOwner && !command.privateOnly && !command.allowPrivate) return false;
  if (isGroup && command.privateOnly) {
    await sock.sendMessage(message.key.remoteJid, { text: 'Please use this command in a private chat.' });
    return true;
  }
  if (!isOwner && !command.allowUnregistered) {
    const account = data.users[sender];
    const onboardingCommands = new Set(['dsgvo', 'register', 'privacy', 'deleteaccount']);
    if ((!account?.privacyAccepted || account.privacyVersion !== PRIVACY_VERSION)
      && !['dsgvo', 'privacy', 'deleteaccount'].includes(resolvedName)) {
      await sock.sendMessage(message.key.remoteJid, {
        text: `­ƒöÆ Akzeptiere zuerst die Datenschutzinformationen mit ${prefix}dsgvo.`,
      });
      return true;
    }
    if ((!account?.registeredAt || !account.phoneNumber)
      && !onboardingCommands.has(resolvedName)) {
      await sock.sendMessage(message.key.remoteJid, {
        text: `­ƒöÆ Registriere dich zuerst mit ${prefix}register <Name>.`,
      });
      return true;
    }
  }
  logger?.info({
    event: 'command_received',
    command: resolvedName,
    chatType: isGroup ? 'group' : 'private',
    senderRole: isOwner ? 'owner' : 'user',
  }, 'command received');

  if (data.settings.maintenance && !isOwner && !['maintenance', 'maint'].includes(resolvedName)) {
    await sock.sendMessage(message.key.remoteJid, {
      text: '­ƒöº Der Bot befindet sich gerade im Wartungsmodus.',
    });
    return true;
  }
  if (data.settings.commandMaintenance?.[resolvedName] && !isOwner) {
    await sock.sendMessage(message.key.remoteJid, {
      text: `­ƒöº Der Befehl ${prefix}${resolvedName} ist vor├╝bergehend in Wartung.`,
    });
    return true;
  }

  const canonicalName = command.names[0];
  const design = data.settings.commandDesigns?.[canonicalName];
  const designSocket = typeof design === 'string' && design.trim()
    ? commandSocketWithDesign(sock, message.key.remoteJid, design)
    : null;

  const senderLid = isGroup ? await resolveSenderLid(sock, message.key, phoneNumber) : null;
  const account = data.users[sender];
  if (account?.privacyAccepted
    && account.privacyVersion === PRIVACY_VERSION
    && phoneNumber
    && senderLid) {
    const knownLids = new Set([
      account.lid,
      ...(Array.isArray(account.lids) ? account.lids : []),
    ].filter(Boolean));
    if (!knownLids.has(senderLid)) {
      account.lid ||= senderLid;
      account.lids = [...knownLids, senderLid];
      saveData();
    }
  }
  const context = createCommandContext({
    sock: designSocket?.sock || sock,
    message,
    data,
    saveData,
    jid: message.key.remoteJid,
    sender,
    phoneNumber,
    senderLid,
    isGroup,
    args: parsed.args,
    prefix,
    ownerNumber: config.ownerNumber,
    ownerNumbers: config.ownerNumbers,
    botNumber: config.botNumber,
    botNumbers: config.botNumbers || [config.botNumber],
    sessionId: config.sessionId,
    sessionName: config.sessionName,
    designId: config.designId,
    season: config.season,
    designName: config.designName,
    tagline: config.tagline,
    replyStyle: config.replyStyle,
    menuImagePath: config.menuImagePath,
    responseDelayMs: Math.max(0, Date.now() - receivedAt),
    commandName: resolvedName,
    rawText: text,
    normalizeJid: normalizedJid,
  });
  try {
    await command.handler(context);
    if (designSocket) await designSocket.sendDesignIfNeeded();
  } catch (error) {
    console.error(`Befehl ${resolvedName} ist fehlgeschlagen:`, error);
    try {
      await sock.sendMessage(message.key.remoteJid, {
        text: error?.data === 403 || error?.output?.payload?.statusCode === 403
          ? 'WhatsApp hat die Gruppenaktion verweigert (403). Pr├╝fe, ob die Bot-Nummer in dieser Gruppe Admin ist und die Aktion f├╝r das Zielmitglied erlaubt ist. Die Owner-Rolle im Bot verleiht keine WhatsApp-Adminrechte.'
          : 'Beim Ausf├╝hren des Befehls ist ein Fehler aufgetreten.',
      });
    } catch (replyError) {
      console.error(`Fehlermeldung zu ${resolvedName} konnte nicht gesendet werden:`, replyError);
    }
  }
  return true;
}

async function startBot(config = loadConfig()) {
  const store = createDataStore(config.dataFile);
  const logger = pino({
    level: config.logLevel,
    transport: {
      target: require.resolve('pino-pretty'),
      options: {
        colorize: true,
        translateTime: 'SYS:HH:MM:ss',
        ignore: 'pid,hostname',
        singleLine: true,
      },
    },
  });
  let reconnectTimer;
  let activeSocket;
  let stopping = false;
  logger.info({ event: 'startup', prefix: config.prefix }, '🌸 Violetté wird gestartet');

  async function connect() {
    const { state, saveCreds } = await useMultiFileAuthState(config.authDirectory);
    assertAuthAccount(state, config);
    const sock = makeWASocket(createBaileysConfig(state, logger));
    activeSocket = sock;
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ qr }) => {
      if (!qr) return;
      reportLauncherStatus('starting', 'QR-Code für Anmeldung wird angezeigt.');
      console.log('\n\x1b[95m🔐 WHATSAPP-VERKNÜPFUNG\x1b[0m');
      console.log(`QR-Code für Bot-Konto ${config.botNumber}:`);
      qrcode.generate(qr, { small: true });
      console.log('Mit WhatsApp scannen: Einstellungen → Verknüpfte Geräte → Gerät hinzufügen.\n');
    });
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const message of messages) {
        try {
          logIncomingMessage(message, store.data.settings.prefix || config.prefix);
          await dispatchMessage({
            sock,
            message,
            data: store.data,
            saveData: store.saveData,
            config,
            logger,
            receivedAt: messageTimestampMs(message),
          });
        } catch (error) {
          console.error('Eingehende Nachricht konnte nicht verarbeitet werden:', error);
        }
      }
    });
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
      if (connection === 'open') {
        const botId = normalizedJid(sock.user?.id) || config.botNumber;
        console.log('');
        console.log('\x1b[95m╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮\x1b[0m');
        console.log(`\x1b[95m│  💜 ${(config.designName || 'PROJECT VIOLETTÉ').padEnd(41).slice(0, 41)}│\x1b[0m`);
        console.log('\x1b[95m├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤\x1b[0m');
        console.log('\x1b[95m│\x1b[0m  Status   \x1b[92m● ONLINE\x1b[0m');
        console.log(`\x1b[95m│\x1b[0m  Bot      ${botId}`);
        console.log(`\x1b[95m│\x1b[0m  Owner    ${config.ownerNumber}`);
        console.log(`\x1b[95m│\x1b[0m  Prefix   ${config.prefix}`);
        console.log('\x1b[95m╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯\x1b[0m');
        console.log(`\x1b[90m  ${(config.sessionName || config.sessionId || 'default')}${config.season ? ` · ${config.season}` : ''}${config.tagline ? ` · ${config.tagline}` : ''}\x1b[0m\n`);
        logger.info({ event: 'connection_open', bot: botId }, 'WhatsApp-Verbindung steht');
        reportLauncherStatus('online', 'WhatsApp-Verbindung steht.');
        return;
      }
      if (connection !== 'close' || stopping) return;
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      reportLauncherStatus(
        'reconnecting',
        `Verbindung getrennt (Status ${statusCode || 'unbekannt'}); neuer Versuch in 5 Sekunden.`,
      );
      if (statusCode === DisconnectReason.loggedOut) {
        try {
          resetBotAuth(state, config);
        } catch (error) {
          console.error('Abgemeldete Bot-Sitzung konnte nicht sicher zur├╝ckgesetzt werden:', error.message);
          return;
        }
        console.error('Bot-Sitzung abgemeldet; Bot-Anmeldung wird zur├╝ckgesetzt und ein neuer QR-Code angefordert.');
      }
      if (reconnectTimer) return;
      console.error(`Verbindung getrennt (Status ${statusCode || 'unbekannt'}); neuer Verbindungsversuch in 5 Sekunden.`);
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        reconnectTimer = undefined;
        connect().catch((error) => {
          reportLauncherStatus('reconnecting', `Neuverbindung fehlgeschlagen: ${error.message}`);
          console.error('Neuverbindung fehlgeschlagen:', error);
        });
      }, 5000);
    });

    return sock;
  }

  const sock = await connect();
  process.once('SIGINT', () => {
    stopping = true;
    clearTimeout(reconnectTimer);
    activeSocket?.end(new Error('SIGINT'));
  });
  process.once('SIGTERM', () => {
    stopping = true;
    clearTimeout(reconnectTimer);
    activeSocket?.end(new Error('SIGTERM'));
  });
  return sock;
}

function createBaileysConfig(auth, logger) {
  return {
    auth,
    logger,
    printQRInTerminal: false,
    syncFullHistory: false,
  };
}

if (require.main === module) {
  startBot().catch((error) => {
    reportLauncherStatus('error', error.message);
    console.error('Bot konnte nicht gestartet werden:', error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  commandFromText,
  enforceGroupSlowmode,
  dispatchMessage,
  assertAuthAccount,
  resetBotAuth,
  interactiveButtonId,
  messageText,
  logIncomingMessage,
  messageTimestampMs,
  normalizedJid,
  resolveSenderNumber,
  resolveSenderPhoneNumber,
  resolveSenderLid,
  createBaileysConfig,
  startBot,
  unwrapMessage,
};
