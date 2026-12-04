const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  commandFromText,
  enforceGroupSlowmode,
  dispatchMessage,
  assertAuthAccount,
  resetBotAuth,
  interactiveButtonId,
  messageText,
  logIncomingMessage,
  normalizedJid,
  resolveSenderNumber,
  resolveSenderLid,
  createBaileysConfig,
} = require('../src');
const { loadConfig } = require('../src/config');
const { createDataStore, DEFAULT_DATA, PRIVACY_VERSION } = require('../src/data-store');
const { commands, renderMenu } = require('../commands');

async function run() {
  const baileysConfig = createBaileysConfig({ creds: {} }, {});
  assert.strictEqual(baileysConfig.syncFullHistory, false);
  assert.strictEqual('shouldSyncHistoryMessage' in baileysConfig, false);

  const uniqueCommands = new Set(commands.values());
  assert.strictEqual(
    commands.size,
    [...uniqueCommands].reduce((count, command) => count + command.names.length, 0),
  );
  assert.ok([...uniqueCommands].every((command) => (
    typeof command.handler === 'function'
    && command.names.length > 0
    && Boolean(command.description)
    && command.names.every((name) => commands.get(name) === command)
  )));
  const brandedMenu = renderMenu(null, '#', {
    sessionName: 'Violette 01',
    season: 'Season 002',
    designName: 'Amethyst Edition',
    sender: '0000001',
    ownerNumber: '0000001',
    ownerNumbers: ['0000001'],
    normalizeJid: (jid) => String(jid || '').split('@')[0].split(':')[0],
  });
  assert.ok(brandedMenu.includes('Amethyst Edition'));
  assert.ok(brandedMenu.includes('Violette 01 · Season 002'));

  const config = loadConfig({
    OWNER_NUMBER: '+49 170 1234567',
    BOT_NUMBER: '491701234568',
    OWNER_NUMBERS: '',
    COMMAND_PREFIX: '#',
    AUTH_DIRECTORY: 'auth/test',
    DATA_FILE: 'data/test.json',
  });
  assert.strictEqual(config.ownerNumber, '491701234567');
  assert.strictEqual(config.botNumber, '491701234568');
  assert.deepStrictEqual(config.ownerNumbers, ['491701234567', '491701234568']);
  assert.throws(() => loadConfig({
    OWNER_NUMBER: '491701234567',
    BOT_NUMBER: '491701234567',
  }), /unterscheiden/);
  assert.strictEqual(normalizedJid('491701234567:4@s.whatsapp.net'), '491701234567');
  assert.strictEqual(await resolveSenderNumber({}, {
    remoteJid: '123456789@lid',
    remoteJidAlt: '491701234567@s.whatsapp.net',
  }), '491701234567');
  assert.strictEqual(await resolveSenderNumber({
    signalRepository: {
      lidMapping: {
        getPNForLID: async () => '491701234567:3@s.whatsapp.net',
      },
    },
  }, {
    participant: '123456789:3@lid',
    remoteJid: '123456789@g.us',
  }), '491701234567');
  const aliasedData = { users: { '123456789': { bitcoin: 250, displayName: 'Test' } }, userTodos: { '123456789': [{ id: '1', text: 'Test', done: false }] } };
  assert.strictEqual(await resolveSenderNumber({
    signalRepository: {
      lidMapping: {
        getPNForLID: async () => '491701234567@s.whatsapp.net',
      },
    },
  }, {
    participant: '123456789@lid',
    remoteJid: '987654321@g.us',
  }, aliasedData), '491701234567');
  assert.strictEqual(aliasedData.userAliases['123456789'], '491701234567');
  assert.strictEqual(aliasedData.users['491701234567'].bitcoin, 250);
  assert.strictEqual(aliasedData.userTodos['491701234567'][0].text, 'Test');
  const mergedData = { users: {
    '491701234567': { bitcoin: 100, inventory: ['crown'], displayName: 'Main' },
    '123456789': { bitcoin: 250, inventory: ['rose'], displayName: 'Legacy' },
  } };
  await resolveSenderNumber({
    signalRepository: { lidMapping: { getPNForLID: async () => '491701234567@s.whatsapp.net' } },
  }, { participant: '123456789@lid', remoteJid: '123@g.us' }, mergedData);
  assert.strictEqual(mergedData.users['491701234567'].bitcoin, 350);
  assert.deepStrictEqual(mergedData.users['491701234567'].inventory.sort(), ['crown', 'rose']);
  assert.strictEqual(mergedData.users['491701234567'].displayName, 'Main');
  assert.strictEqual(await resolveSenderLid({}, {
    participant: '123456789:3@lid',
  }, '491701234567'), '123456789@lid');
  assert.strictEqual(await resolveSenderLid({
    signalRepository: {
      lidMapping: {
        getLIDForPN: async () => '987654321:2@lid',
      },
    },
  }, {
    participant: '491701234567@s.whatsapp.net',
  }, '491701234567'), '987654321@lid');
  assert.throws(() => assertAuthAccount({
    creds: { me: { id: '491701234567@s.whatsapp.net' } },
  }, config), /eigenen AUTH_DIRECTORY/);
  assert.doesNotThrow(() => assertAuthAccount({
    creds: { me: { id: '491701234568:2@s.whatsapp.net' } },
  }, config));
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'violette-auth-'));
  const temporaryAuthDirectory = path.join(temporaryDirectory, 'auth', 'bot-account');
  const temporaryDataFile = path.join(temporaryDirectory, 'data', 'bot-data.json');
  fs.mkdirSync(temporaryAuthDirectory, { recursive: true });
  fs.writeFileSync(path.join(temporaryAuthDirectory, 'creds.json'), '{}');
  assert.throws(() => resetBotAuth({
    creds: { me: { id: '491701234567@s.whatsapp.net' } },
  }, {
    ...config,
    authDirectory: temporaryAuthDirectory,
    dataFile: temporaryDataFile,
  }), Error);
  assert.ok(fs.existsSync(temporaryAuthDirectory));
  resetBotAuth({
    creds: { me: { id: '491701234568:2@s.whatsapp.net' } },
  }, {
    ...config,
    authDirectory: temporaryAuthDirectory,
    dataFile: temporaryDataFile,
  });
  assert.ok(!fs.existsSync(temporaryAuthDirectory));
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });

  const userStoreDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'violette-users-'));
  const userStore = createDataStore(path.join(userStoreDirectory, 'data', 'bot-data.json'));
  const userFilesDirectory = path.join(userStoreDirectory, 'data', 'users');
  assert.ok(fs.existsSync(userFilesDirectory));
  userStore.data.users['491701234567'] = {
    privacyAccepted: true,
    privacyVersion: PRIVACY_VERSION - 1,
    phoneNumber: '491701234567',
    lid: '123456789@lid',
    displayName: 'Test User',
    registeredAt: '2026-01-01T00:00:00.000Z',
  };
  userStore.saveData();
  assert.deepStrictEqual(fs.readdirSync(userFilesDirectory), []);
  userStore.data.users['491701234567'].privacyVersion = PRIVACY_VERSION;
  userStore.data.users['491701234567'].lid = null;
  userStore.saveData();
  assert.deepStrictEqual(fs.readdirSync(userFilesDirectory), []);
  userStore.data.users['491701234567'].lid = '123456789@lid';
  userStore.saveData();
  const userFiles = fs.readdirSync(userFilesDirectory);
  assert.strictEqual(userFiles.length, 1);
  const userRecord = JSON.parse(fs.readFileSync(path.join(userFilesDirectory, userFiles[0]), 'utf8'));
  assert.strictEqual(userRecord.phoneNumber, '491701234567');
  assert.strictEqual(userRecord.lid, '123456789@lid');
  userStore.data.users['491701234567'].displayName = 'Updated User';
  userStore.saveData();
  const updatedRecord = JSON.parse(fs.readFileSync(path.join(userFilesDirectory, userFiles[0]), 'utf8'));
  assert.strictEqual(updatedRecord.displayName, 'Updated User');
  delete userStore.data.users['491701234567'];
  userStore.saveData();
  assert.deepStrictEqual(fs.readdirSync(userFilesDirectory), []);
  fs.rmSync(userStoreDirectory, { recursive: true, force: true });

  assert.deepStrictEqual(commandFromText('#menu1', '#'), { name: 'menu1', args: [] });
  assert.strictEqual(commandFromText('menu1', '#'), null);

  const buttonMessage = {
    interactiveResponseMessage: {
      nativeFlowResponseMessage: {
        paramsJson: JSON.stringify({ id: '#menu1' }),
      },
    },
  };
  assert.strictEqual(interactiveButtonId(buttonMessage), '#menu1');
  assert.strictEqual(messageText({ message: buttonMessage }), '#menu1');
  assert.strictEqual(messageText({
    message: {
      ephemeralMessage: {
        message: { conversation: '#ping' },
      },
    },
  }), '#ping');
  const loggedMessages = [];
  const originalConsoleLog = console.log;
  console.log = (...values) => loggedMessages.push(values.join(' '));
  try {
    assert.strictEqual(logIncomingMessage({
      key: { remoteJid: 'group@g.us', participant: 'member@s.whatsapp.net' },
      message: { conversation: 'ordinary chat message' },
    }, '!'), false);
    assert.strictEqual(loggedMessages.length, 0);
    assert.strictEqual(logIncomingMessage({
      key: { remoteJid: 'group@g.us', participant: 'member@s.whatsapp.net' },
      message: { conversation: '!ping' },
    }, '!'), true);
    assert.match(loggedMessages.join('\n'), /!ping/);
  } finally {
    console.log = originalConsoleLog;
  }

  const data = structuredClone(DEFAULT_DATA);
  const sent = [];
  const relayed = [];
  const participantActions = [];
  let participantError = null;
  const sock = {
    user: { id: '491701234568:1@s.whatsapp.net' },
    sendMessage: async (jid, content) => sent.push({ jid, content }),
    relayMessage: async (jid, content, options) => relayed.push({ jid, content, options }),
    groupMetadata: async () => ({
      participants: [{ id: '491701234568:1@s.whatsapp.net', admin: 'admin' }],
    }),
    groupParticipantsUpdate: async (...args) => {
      if (participantError) throw participantError;
      participantActions.push(args);
    },
  };
  const common = {
    sock,
    data,
    saveData() {},
    config,
  };
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: 'hello bot' },
    },
  }), false);
  assert.strictEqual(sent.length, 0);

  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#ping' },
    },
  });
  assert.match(sent[0].content.text, /Pong!/);

  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '123456789@lid',
        remoteJidAlt: '491701234567@s.whatsapp.net',
        fromMe: false,
      },
      message: { conversation: '#prefix set !' },
    },
  });
  assert.match(sent[1].content.text, /Neuer Präfix: !/);
  assert.strictEqual(data.settings.prefix, '!');
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '!say' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /!say/);
  const sentBeforeOldPrefix = sent.length;
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#say' },
    },
  }), false);
  assert.strictEqual(sent.length, sentBeforeOldPrefix);
  data.settings.prefix = '#';

  const registeredNumber = '491700000002';
  const registrationGroup = '120363400000000000@g.us';
  const sendGroupCommand = (text, options = {}) => dispatchMessage({
    ...common,
    ...options.runtime,
    message: {
      key: {
        remoteJid: options.group || registrationGroup,
        participant: options.sender && options.sender !== registeredNumber
          ? `${options.sender}@s.whatsapp.net`
          : '123456789:3@lid',
        participantAlt: `${options.sender || registeredNumber}@s.whatsapp.net`,
        fromMe: false,
      },
      message: {
        conversation: text,
        ...(options.mentionedJid ? {
          extendedTextMessage: {
            text,
            contextInfo: { mentionedJid: [options.mentionedJid] },
          },
        } : {}),
      },
    },
  });

  const muteStoreDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'violette-mute-test-'));
  try {
    const muteStore = createDataStore(path.join(muteStoreDirectory, 'data', 'session-one.json'));
    const ownBotMention = `${config.botNumber}@s.whatsapp.net`;
    const unauthorizedResult = await sendGroupCommand(`#kill @Bot`, {
      sender: registeredNumber,
      mentionedJid: ownBotMention,
      runtime: { data: muteStore.data, saveData: muteStore.saveData },
    });
    assert.strictEqual(unauthorizedResult, true);
    assert.match(sent[sent.length - 1].content.text, /Nur Teammitglieder und Owner/);
    assert.strictEqual(muteStore.data.botMutedGroups[registrationGroup], undefined);
    await dispatchMessage({
      ...common,
      data: muteStore.data,
      saveData: muteStore.saveData,
      message: {
        key: { remoteJid: `${registeredNumber}@s.whatsapp.net`, fromMe: false },
        message: { conversation: '#kill @Bot' },
      },
    });
    assert.match(sent[sent.length - 1].content.text, /funktioniert nur in einer Gruppe/);
    await sendGroupCommand('#kill @Bot', {
      sender: config.ownerNumber,
      mentionedJid: 'unknown-target@s.whatsapp.net',
      runtime: { data: muteStore.data, saveData: muteStore.saveData },
    });
    assert.match(sent[sent.length - 1].content.text, /kein erreichbarer Bot/);

    muteStore.data.support.push(registeredNumber);
    await sendGroupCommand('#kill @Bot', {
      sender: registeredNumber,
      mentionedJid: ownBotMention,
      runtime: { data: muteStore.data, saveData: muteStore.saveData },
    });
    assert.strictEqual(muteStore.data.botMutedGroups[registrationGroup], true);
    const reloadedMuteStore = createDataStore(path.join(muteStoreDirectory, 'data', 'session-one.json'));
    assert.strictEqual(reloadedMuteStore.data.botMutedGroups[registrationGroup], true);
    const mutedResponseCount = sent.length;
    assert.strictEqual(await sendGroupCommand('#ping', {
      sender: config.ownerNumber,
      runtime: { data: reloadedMuteStore.data, saveData: reloadedMuteStore.saveData },
    }), false);
    assert.strictEqual(sent.length, mutedResponseCount);
    await sendGroupCommand('#unkill @Bot', {
      sender: config.ownerNumber,
      mentionedJid: ownBotMention,
      runtime: { data: reloadedMuteStore.data, saveData: reloadedMuteStore.saveData },
    });
    assert.strictEqual(reloadedMuteStore.data.botMutedGroups[registrationGroup], undefined);

    const otherBotSock = { ...sock, user: { id: '491701234569@s.whatsapp.net' } };
    const otherBotRuntime = {
      data: reloadedMuteStore.data,
      saveData: reloadedMuteStore.saveData,
      sock: otherBotSock,
      config: {
        ...config,
        botNumber: '491701234569',
        botNumbers: [config.botNumber, '491701234569'],
      },
    };
    const beforeOtherBotTarget = sent.length;
    assert.strictEqual(await sendGroupCommand('#kill @Bot', {
      sender: config.ownerNumber,
      mentionedJid: ownBotMention,
      runtime: otherBotRuntime,
    }), true);
    assert.strictEqual(sent.length, beforeOtherBotTarget);
    assert.strictEqual(reloadedMuteStore.data.botMutedGroups[registrationGroup], undefined);

    muteStore.data.support = [registeredNumber];
    await sendGroupCommand('#kill @Bot', {
      sender: registeredNumber,
      group: 'another-group@g.us',
      mentionedJid: ownBotMention,
      runtime: { data: muteStore.data, saveData: muteStore.saveData },
    });
    assert.strictEqual(muteStore.data.botMutedGroups['another-group@g.us'], true);
    assert.strictEqual(muteStore.data.botMutedGroups[registrationGroup], true);
  } finally {
    fs.rmSync(muteStoreDirectory, { recursive: true, force: true });
  }
  const privateMessageCount = sent.length;
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: `${registeredNumber}@s.whatsapp.net`, fromMe: false },
      message: { conversation: '#ping' },
    },
  }), false);
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: `${registeredNumber}@s.whatsapp.net`, fromMe: false },
      message: { conversation: 'hello bot' },
    },
  }), false);
  assert.strictEqual(sent.length, privateMessageCount);

  const menuStart = sent.length;
  await sendGroupCommand('#menu');
  const mainMenuMessages = sent.slice(menuStart)
    .map(({ content }) => content.text || content.caption || JSON.stringify(content))
    .join('\n');
  assert.match(mainMenuMessages, /#menu1/);
  const accountMenuStart = sent.length;
  await sendGroupCommand('#menu1');
  const accountMenuMessages = sent.slice(accountMenuStart)
    .map(({ content }) => content.text || content.caption || JSON.stringify(content))
    .join('\n');
  assert.match(accountMenuMessages, /#dsgvo/);
  await sendGroupCommand('#dsgvo');
  assert.match(sent[sent.length - 1].content.text, /data\/users\//);
  await sendGroupCommand('#dsgvo accept');
  assert.strictEqual(data.users[registeredNumber].privacyVersion, PRIVACY_VERSION);
  assert.strictEqual(data.users[registeredNumber].lid, '123456789@lid');
  const categoryMenuStart = sent.length;
  await sendGroupCommand('#menu1');
  const categoryMenuMessages = sent.slice(categoryMenuStart)
    .map(({ content }) => content.text || content.caption || JSON.stringify(content))
    .join('\n');
  assert.match(categoryMenuMessages, /#register <name>/);
  await sendGroupCommand('#register Test User');
  assert.strictEqual(data.users[registeredNumber].displayName, 'Test User');
  assert.strictEqual(data.users[registeredNumber].phoneNumber, registeredNumber);
  assert.deepStrictEqual(data.users[registeredNumber].lids, ['123456789@lid']);
  assert.ok(data.users[registeredNumber].registeredAt);
  Object.assign(data.users[registeredNumber], {
    bitcoin: 420,
    vipUntil: Date.now() + 10 * 86400000,
    secretLover: 'private value',
    secretMommy: 'private value',
    secretDaddy: 'private value',
  });
  await sendGroupCommand('#me');
  const memberCard = sent[sent.length - 1].content.text;
  assert.match(memberCard, /Name: Test User/);
  assert.match(memberCard, /Rang: Member/);
  assert.match(memberCard, /SES: 420/);
  await sendGroupCommand('#balance');
  assert.match(sent[sent.length - 1].content.text, /420 SES \(SeelenSplitter\)/);
  assert.match(memberCard, /Registriert:/);
  assert.match(memberCard, /VIP: Ja \(10 Tage\)/);
  assert.match(memberCard, /LID \(JID\): 123456789@lid/);
  assert.doesNotMatch(memberCard, /Secret (Lover|Mommy|Daddy)|private value|Styles:/);

  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '120363400000000001@g.us',
        participant: '123456789:7@lid',
        fromMe: false,
      },
      message: { conversation: '#ping' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Pong!/);

  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '120363400000000002@g.us',
        participant: '222222222:4@lid',
        participantAlt: `${registeredNumber}@s.whatsapp.net`,
        fromMe: false,
      },
      message: { conversation: '#ping' },
    },
  });
  assert.ok(data.users[registeredNumber].lids.includes('222222222@lid'));
  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '120363400000000003@g.us',
        participant: '222222222:5@lid',
        fromMe: false,
      },
      message: { conversation: '#ping' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Pong!/);

  data.users[config.botNumber] = {
    privacyAccepted: true,
    privacyVersion: PRIVACY_VERSION,
    phoneNumber: config.botNumber,
    lid: '987654321@lid',
    displayName: 'Violette Bot',
    registeredAt: '2026-01-01T00:00:00.000Z',
  };
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: registrationGroup, fromMe: true },
      message: { conversation: '#ping' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Pong!/);
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: registrationGroup, fromMe: true },
      message: { conversation: '#groupignore status' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Bot ist aktiv/);
  const botPrivateMessages = sent.length;
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: `${config.botNumber}@s.whatsapp.net`, fromMe: true },
      message: { conversation: '#ping' },
    },
  }), false);
  assert.strictEqual(sent.length, botPrivateMessages);

  const ownerGoCommand = (command) => dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: {
        extendedTextMessage: {
          text: `#${command}`,
          contextInfo: { mentionedJid: ['123456789@lid'] },
        },
      },
    },
  });
  await ownerGoCommand('addgo');
  assert.deepStrictEqual(data.groupVictims, [registeredNumber]);
  await sendGroupCommand('#me');
  assert.match(sent[sent.length - 1].content.text, /Rang: Moderator · Level 2/);
  await sendGroupCommand('#warnings');
  assert.match(sent[sent.length - 1].content.text, /Nutzung: #warnings/);

  const savedMods = data.mods;
  data.mods = ['123456789'];
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#teamlist' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Test User \(491700000002\)/);
  assert.doesNotMatch(sent[sent.length - 1].content.text, /123456789/);
  assert.match(sent[sent.length - 1].content.text, /GruppenOpfer \(GO\): Test User \(491700000002\)/);
  data.mods = savedMods;

  await ownerGoCommand('delgo');
  assert.deepStrictEqual(data.groupVictims, []);
  const beforeDeniedModCommand = sent.length;
  await sendGroupCommand('#warnings');
  assert.strictEqual(sent.length, beforeDeniedModCommand);

  assert.deepStrictEqual(data.botDesigners, []);
  await ownerGoCommand('addbotdesigner');
  assert.deepStrictEqual(data.botDesigners, [registeredNumber]);
  await sendGroupCommand('#warnings');
  assert.match(sent[sent.length - 1].content.text, /Nutzung: #warnings/);
  await sendGroupCommand('#staffrank');
  assert.match(sent[sent.length - 1].content.text, /Bot_Designer · Level 2/);
  await sendGroupCommand('#me');
  assert.match(sent[sent.length - 1].content.text, /Rang: Bot_Designer · Level 2/);
  await sendGroupCommand('#teamlist');
  assert.match(sent[sent.length - 1].content.text, /Bot_Designer: Test User/);
  await ownerGoCommand('delbotdesigner');
  assert.deepStrictEqual(data.botDesigners, []);

  const originalGroupMetadata = sock.groupMetadata;
  sock.groupMetadata = async () => ({
    participants: [
      { id: '491701234568:1@s.whatsapp.net', admin: 'admin' },
      { id: '123456789@lid', phoneNumber: `${registeredNumber}@s.whatsapp.net` },
    ],
  });
  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: registrationGroup,
        participant: '491701234567@s.whatsapp.net',
        fromMe: false,
      },
      message: { conversation: '#tagall Willkommen' },
    },
  });
  const tagallMessage = sent[sent.length - 1].content;
  assert.match(tagallMessage.text, /@491700000002/);
  assert.ok(tagallMessage.mentions.includes(`${registeredNumber}@s.whatsapp.net`));
  sock.groupMetadata = originalGroupMetadata;

  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#setdesign ping Custom\nlayout' },
    },
  });
  assert.strictEqual(data.settings.commandDesigns.ping, 'Custom\nlayout');
  await sendGroupCommand('#ping');
  assert.strictEqual(sent[sent.length - 1].content.text, 'Custom\nlayout');
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#resetdesign ping' },
    },
  });
  assert.strictEqual(data.settings.commandDesigns.ping, undefined);
  await sendGroupCommand('#ping');
  assert.match(sent[sent.length - 1].content.text, /Pong!/);

  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#design daily Alias design response' },
    },
  });
  await sendGroupCommand('#daily');
  assert.strictEqual(sent[sent.length - 1].content.text, 'Alias design response');
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#resetdesign daily' },
    },
  });

  data.users[registeredNumber].lastDaily = 0;
  const bitcoinBeforeReward = data.users[registeredNumber].bitcoin;
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#setdesign daily Custom reward message' },
    },
  });
  await sendGroupCommand('#daily');
  assert.strictEqual(sent[sent.length - 1].content.text, 'Custom reward message');
  assert.ok(data.users[registeredNumber].bitcoin > bitcoinBeforeReward);
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#resetdesign daily' },
    },
  });

  const designBeforeUnauthorizedChange = data.settings.commandDesigns.ping;
  await sendGroupCommand('#setdesign ping Not allowed');
  assert.strictEqual(data.settings.commandDesigns.ping, designBeforeUnauthorizedChange);
  assert.match(sent[sent.length - 1].content.text, /Nur der Owner/);

  data.ignoredBots.push('491700000001');
  assert.strictEqual(await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491700000001@s.whatsapp.net', fromMe: false },
      message: { conversation: '#ping' },
    },
  }), false);
  data.ignoredBots = [];

  const interactiveBeforeMenu = relayed.length;
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#menu' },
    },
  });
  const homeMenu = sent[sent.length - 1].content;
  assert.ok(Buffer.isBuffer(homeMenu.image));
  assert.match(homeMenu.caption, /#menu1/);
  const menuSelector = relayed[interactiveBeforeMenu].content.interactiveMessage.nativeFlowMessage;
  assert.strictEqual(menuSelector.buttons[0].name, 'single_select');
  const menuParams = JSON.parse(menuSelector.buttons[0].buttonParamsJson);
  assert.ok(menuParams.sections.some(section => section.rows.some(row => row.id === '#menu1')));

  const sentBeforeCategoryMenu = sent.length;
  const relayedBeforeCategoryMenu = relayed.length;
  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: buttonMessage,
    },
  });
  assert.strictEqual(sent.length, sentBeforeCategoryMenu + 1);
  assert.match(sent[sentBeforeCategoryMenu].content.text, /ACCOUNT/);
  assert.strictEqual(relayed.length, relayedBeforeCategoryMenu + 1);

  await dispatchMessage({
    ...common,
    message: {
      key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
      message: { conversation: '#ownermenu' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /setdesign <command> <text>/);
  assert.match(sent[sent.length - 1].content.text, /resetdesign <command>/);

  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '123456789@g.us',
        participant: '491701234567@s.whatsapp.net',
        fromMe: false,
      },
      message: { conversation: '#menu' },
    },
  });
  assert.ok(Buffer.isBuffer(sent[sent.length - 1].content.image));
  assert.match(sent[sent.length - 1].content.caption, /#menu1/);

  const originalMods = [...data.mods];
  const originalSupport = [...data.support];
  for (const command of ['addmod', 'addsupport']) {
    await dispatchMessage({
      ...common,
      message: {
        key: { remoteJid: '491701234567@s.whatsapp.net', fromMe: false },
        message: { conversation: `#${command}` },
      },
    });
  }
  assert.deepStrictEqual(data.mods, originalMods);
  assert.deepStrictEqual(data.support, originalSupport);

  for (const command of ['kick', 'promote', 'demote']) {
    await dispatchMessage({
      ...common,
      message: {
        key: {
          remoteJid: '123456789@g.us',
          participant: '491701234567@s.whatsapp.net',
          fromMe: false,
        },
        message: { conversation: `#${command}` },
      },
    });
  }
  assert.deepStrictEqual(participantActions, []);

  participantError = Object.assign(new Error('forbidden'), { data: 403 });
  await dispatchMessage({
    ...common,
    message: {
      key: {
        remoteJid: '123456789@g.us',
        participant: '491701234567@s.whatsapp.net',
        fromMe: false,
      },
      message: { conversation: '#selfpromote' },
    },
  });
  assert.match(sent[sent.length - 1].content.text, /Gruppenaktion verweigert \(403\)/);
  assert.match(sent[sent.length - 1].content.text, /Owner-Rolle im Bot verleiht keine WhatsApp-Adminrechte/);

  const slowGroup = '120363499999999999@g.us';
  data.groupSettings[slowGroup] = { slowmode: 10, slowmodeUsers: {} };
  const slowDeletes = [];
  const slowSock = {
    ...sock,
    sendMessage: async (jid, content) => {
      if (content.delete) slowDeletes.push({ jid, content });
      else sent.push({ jid, content });
    },
  };
  const slowMessage = {
    key: {
      remoteJid: slowGroup,
      participant: '222222222:9@lid',
      participantAlt: '222222222@s.whatsapp.net',
      fromMe: false,
    },
    message: { conversation: 'ordinary message' },
  };
  assert.strictEqual(await enforceGroupSlowmode({
    sock: slowSock, message: slowMessage, data, sender: '222222222',
    isOwner: false, prefix: '#', text: 'ordinary message', saveData() {},
  }), false);
  assert.strictEqual(await enforceGroupSlowmode({
    sock: slowSock, message: slowMessage, data, sender: '222222222',
    isOwner: false, prefix: '#', text: 'another message', saveData() {},
  }), true);
  assert.strictEqual(slowDeletes.length, 1);
  console.log('Bot runtime smoke tests passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
