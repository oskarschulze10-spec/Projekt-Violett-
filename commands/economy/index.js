'use strict';

const {
  STOCKS,
  getStock,
  updateMarket,
} = require('./market');
const {
  MAX_LEVEL: MAX_GOBLIN_LEVEL,
  collectIncome,
  hourlyIncome,
  normalizeVillage,
  upgradeCost,
} = require('./goblin-village');

const GOBLIN_VILLAGE_PRICE = 1000;

module.exports = (runtime) => {
  const {
    areJidsSameUser,
    generateWAMessageFromContent,
    proto,
    crypto,
    fs,
    path,
    MENU_IMAGE_PATH,
    BITCOIN_PER_HOUR,
    DAILY_REWARD,
    WEEKLY_REWARD,
    WORK_REWARD,
    MAX_BET,
    commands,
    groupOperationQueues,
    FUN_GIFS,
    register,
    mentionJids,
    targetNumber,
    user,
    displayName,
    displayUser,
    mentionJid,
    requireRole,
    isOwner,
    isCurrentOwner,
    requireGroup,
    commandPrefix,
    wait,
    quotedNumber,
    funTarget,
    sendFunGif,
    MENU_CATEGORIES,
    isSpicyMenuVisible,
    renderMenu,
    sendMenu,
    sendInteractiveMenu,
    COMMAND_STYLES,
    styledCommandReply,
    requireBotAdmin,
    parseAmount,
    communityJidFromMetadata,
    participantIsAdmin,
    participantMatchesJid,
    groupJidFromEntry,
    linkedCommunityGroups,
    resolveCommunityContext,
    isRateLimitError,
    participantJid,
    uniqueParticipantJids,
    withGroupOperationLock,
    runCloneUpdate,
    cloneGroup,
    spicyEnabled,
    canUseSpicy,
    isVip,
    bitcoinReward,
    registerSecretRole,
    timedRewardCommand,
    SHOP_ITEMS,
    BANKS,
    chargeBankFee,
    runFunCommand,
    CUTE_FUN_COMMANDS,
    SPICY_COMMANDS,
    contextSame,
    casinoBet,
    groupSettings,
    createCommandContext,
    getCommandHelp
  } = runtime;

  function marketFor(context) {
    const previousMarket = context.data.stockMarket;
    const previousUpdate = previousMarket?.updatedAt;
    context.data.stockMarket = updateMarket(previousMarket);
    if (!previousMarket || context.data.stockMarket.updatedAt !== previousUpdate) context.saveData();
    return context.data.stockMarket;
  }

  function chargeSes(account, amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return 'Der Kaufpreis ist ungültig.';
    if (!Number.isSafeInteger(account.bitcoin) || account.bitcoin < 0) {
      return 'Dein SES-Guthaben ist ungültig; der Kauf wurde nicht ausgeführt.';
    }
    if (account.bitcoin < amount) return `Du brauchst ${amount} SES.`;
    account.bitcoin -= amount;
    return null;
  }

  function purchaseShares(account, stock, quantity, total) {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000
      || !Number.isSafeInteger(total) || total < 0) {
      return 'Diese Aktienbestellung ist ungültig.';
    }
    const position = account.stockPositions?.[stock.symbol] || { shares: 0, costBasis: 0 };
    if (!Number.isSafeInteger(position.shares) || position.shares < 0
      || !Number.isSafeInteger(position.costBasis) || position.costBasis < 0) {
      return `Deine gespeicherte ${stock.symbol}-Position ist ungültig; diese Order wurde nicht ausgeführt.`;
    }
    if (position.shares + quantity > 1000000
      || !Number.isSafeInteger(position.costBasis + total)) {
      return 'Diese Position wäre zu groß.';
    }
    const paymentError = chargeSes(account, total);
    if (paymentError) return paymentError;
    account.stockPositions ||= {};
    account.stockPositions[stock.symbol] = {
      shares: position.shares + quantity,
      costBasis: position.costBasis + total,
    };
    return null;
  }

  return [
  {
    order: 64490,
    register() {
      register(['aktien', 'stocks'], 'Fiktive SES-Aktienkurse und Portfolio anzeigen oder Aktien handeln', async (ctx) => {
        const account = user(ctx);
        const now = Date.now();
        const market = marketFor(ctx);
        account.stockPositions ||= {};
        const action = (ctx.args[0] || '').toLowerCase();

        if (action === 'buy' || action === 'sell') {
          const stock = getStock(ctx.args[1]);
          const quantity = Number(ctx.args[2]);
          if (!stock || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000) {
            return ctx.reply(`Nutzung: ${commandPrefix(ctx)}aktien ${action} <Symbol> <Menge> (1–1000000). Nutze ${commandPrefix(ctx)}aktie für alle Symbole.`);
          }
          const price = market.prices[stock.symbol];
          const total = price * quantity;
          if (!Number.isSafeInteger(total)) return ctx.reply('Diese Order ist zu groß. Reduziere die Stückzahl.');
          const position = account.stockPositions[stock.symbol] || { shares: 0, costBasis: 0 };
          if (!Number.isSafeInteger(position.shares) || position.shares < 0
            || !Number.isSafeInteger(position.costBasis) || position.costBasis < 0) {
            return ctx.reply(`Deine gespeicherte ${stock.symbol}-Position ist ungültig; diese Order wurde nicht ausgeführt.`);
          }
          if (action === 'buy') {
            const purchaseError = purchaseShares(account, stock, quantity, total);
            if (purchaseError) return ctx.reply(purchaseError);
          } else {
            if (position.shares < quantity) return ctx.reply(`Du besitzt nur ${position.shares} × ${stock.symbol}.`);
            if (!Number.isSafeInteger(account.bitcoin + total)) return ctx.reply('Dein SES-Guthaben wäre zu groß.');
            account.bitcoin += total;
            const remainingShares = position.shares - quantity;
            if (remainingShares === 0) {
              delete account.stockPositions[stock.symbol];
            } else {
              account.stockPositions[stock.symbol] = {
                shares: remainingShares,
                costBasis: Math.max(0, position.costBasis - Math.floor(position.costBasis * (quantity / position.shares))),
              };
            }
          }
          ctx.saveData();
          return ctx.reply(`✅ ${action === 'buy' ? 'Gekauft' : 'Verkauft'}: ${quantity} × ${stock.symbol} (${stock.name}) für ${total} SES. Kurs: ${price} SES; Guthaben: ${account.bitcoin} SES.`);
        }

        if (action) return ctx.reply(`Nutzung: ${commandPrefix(ctx)}aktien [buy|sell <Symbol> <Menge>]\n${commandPrefix(ctx)}aktie [Symbol]`);
        const holdings = Object.entries(account.stockPositions)
          .filter(([, position]) => position.shares > 0)
          .map(([symbol, position]) => {
            const price = ctx.data.stockMarket.prices[symbol];
            return `• ${symbol}: ${position.shares} Stück · Wert ${position.shares * price} SES`;
          });
        const prices = STOCKS.map((stock) => (
          `• ${stock.symbol} · ${stock.name}: ${market.prices[stock.symbol]} SES`
        ));
        await ctx.reply(`📈 Fiktive Violette-Börse (nur Spielwährung)\n${prices.join('\n')}\n\nDein Portfolio:\n${holdings.length ? holdings.join('\n') : 'Noch keine Aktien.'}\n\nKaufen: ${commandPrefix(ctx)}aktien buy <Symbol> <Menge>\nVerkaufen: ${commandPrefix(ctx)}aktien sell <Symbol> <Menge>\nKurse bewegen sich höchstens einmal pro Stunde.`);
      });

      register(['aktie', 'stock'], 'Kurs und Bestand einer fiktiven Aktie ansehen', async (ctx) => {
        const stock = getStock(ctx.args[0]);
        if (!stock) return ctx.reply(`Nutzung: ${commandPrefix(ctx)}aktie <Symbol>\nSymbole: ${STOCKS.map(({ symbol }) => symbol).join(', ')}`);
        const account = user(ctx);
        const market = marketFor(ctx);
        const position = account.stockPositions?.[stock.symbol] || { shares: 0, costBasis: 0 };
        const price = market.prices[stock.symbol];
        await ctx.reply(`📊 ${stock.symbol} · ${stock.name}\nKurs: ${price} SES\nDein Bestand: ${position.shares} Stück (${position.shares * price} SES)`);
      });
    },
  },
  {
    order: 64495,
    register() {
      register(['goblindorf', 'goblin'], 'Gekauftes Goblin-Dorf und passiven SES-Ertrag verwalten', async (ctx) => {
        const account = user(ctx);
        const now = Date.now();
        const action = (ctx.args[0] || 'status').toLowerCase();
        if (!account.goblinVillage) {
          return ctx.reply(`🔒 Das Goblin-Dorf ist noch gesperrt. Kaufe es einmalig für ${GOBLIN_VILLAGE_PRICE} SES im ${commandPrefix(ctx)}shop mit ${commandPrefix(ctx)}buy goblindorf.`);
        }
        account.goblinVillage = normalizeVillage(account.goblinVillage, now);
        const village = account.goblinVillage;

        if (action === 'upgrade' || action === 'verbessern') {
          if (village.level >= MAX_GOBLIN_LEVEL) {
            return ctx.reply(`🏘️ Dein Goblin-Dorf ist bereits auf der Höchststufe ${MAX_GOBLIN_LEVEL}.`);
          }
          const cost = upgradeCost(village.level + 1);
          if (account.bitcoin < cost) return ctx.reply(`Für Stufe ${village.level + 1} brauchst du ${cost} SES.`);
          const settlement = collectIncome({ ...village }, now);
          if (settlement.clockMovedBackwards) {
            return ctx.reply('⏳ Die Systemzeit liegt vor deiner letzten Abholung. Das Dorf-Upgrade ist vorübergehend nicht möglich.');
          }
          if (settlement.payout > Number.MAX_SAFE_INTEGER - account.bitcoin) {
            return ctx.reply('Dein SES-Guthaben wäre zu groß. Hole den Goblin-Ertrag zuerst separat ab.');
          }
          account.bitcoin += settlement.payout;
          account.goblinVillage = settlement.village;
          account.bitcoin -= cost;
          account.goblinVillage.level += 1;
          ctx.saveData();
          return ctx.reply(`⛏️ Das Goblin-Dorf ist jetzt Stufe ${account.goblinVillage.level}. Es sammelt ${hourlyIncome(account.goblinVillage.level)} SES pro Stunde.${settlement.payout ? ` Vorheriger Ertrag: +${settlement.payout} SES.` : ''}`);
        }

        if (action === 'abholen' || action === 'collect') {
          const result = collectIncome({ ...village }, now);
          if (result.clockMovedBackwards) {
            return ctx.reply('⏳ Die Systemzeit liegt vor deiner letzten Abholung. Es wurde nichts ausgezahlt; versuche es später erneut.');
          }
          if (result.payout > Number.MAX_SAFE_INTEGER - account.bitcoin) {
            return ctx.reply('Dein SES-Guthaben wäre zu groß. Es wurde nichts abgebucht oder zurückgesetzt.');
          }
          account.goblinVillage = result.village;
          account.bitcoin += result.payout;
          ctx.saveData();
          return ctx.reply(result.payout
            ? `✨ Die Goblins bringen ${result.payout} SES aus den Höhlen! Teil-Ertrag gespeichert: ${village.remainderIncome.toFixed(2)} SES. Guthaben: ${account.bitcoin} SES.`
            : '🪨 Noch glänzt nichts Abholbares. Komm nach mindestens einer Stunde wieder.');
        }

        if (action !== 'status') return ctx.reply(`Nutzung: ${commandPrefix(ctx)}goblindorf [status|upgrade|abholen]`);
        const preview = collectIncome({ ...village }, now);
        const nextCost = village.level < MAX_GOBLIN_LEVEL ? upgradeCost(village.level + 1) : null;
        const nextUpgrade = nextCost === null ? 'Maximalstufe erreicht.' : `Nächstes Upgrade: ${nextCost} SES auf Stufe ${village.level + 1}.`;
        await ctx.reply(`🏘️ Goblin-Dorf · Stufe ${village.level}/${MAX_GOBLIN_LEVEL}\n⛏️ Die Goblins sammeln glänzende Schätze in den Höhlen.\nErtrag: ${hourlyIncome(village.level)} SES pro Stunde\nAbholbereit: ${preview.payout} SES\n${nextUpgrade}\nNutze ${commandPrefix(ctx)}goblindorf upgrade oder ${commandPrefix(ctx)}abholen.`);
      });

      register(['abholen'], 'Aufgelaufenen Ertrag des Goblin-Dorfs abholen', async (ctx) => {
        const originalArgs = ctx.args;
        ctx.args = ['abholen'];
        const command = commands.get('goblindorf');
        try {
          return await command.handler(ctx);
        } finally {
          ctx.args = originalArgs;
        }
      });
    },
  },
  {
    order: 64524,
    register() {
      register(['balance', 'bitcoin', 'coins'], 'SES-Guthaben anzeigen', async (ctx) => {
        await ctx.reply(`🟣 Du hast ${user(ctx).bitcoin} SES (SeelenSplitter) im Violette-System.`);
      });
    },
  },
  {
    order: 64702,
    register() {
      register(['hourly'], 'Alle 60 Minuten SES abholen', async (ctx) => {
        const account = user(ctx);
        const remaining = 3600000 - (Date.now() - account.lastHourly);
        if (remaining > 0) {
          await ctx.reply(`⏳ Du kannst in ${Math.ceil(remaining / 60000)} Minuten wieder SES abholen.`);
          return;
        }
        const reward = bitcoinReward(account, BITCOIN_PER_HOUR);
        account.bitcoin += reward;
        account.lastHourly = Date.now();
        ctx.saveData();
        await ctx.reply(`✅ +${reward} SES. Kontostand: ${account.bitcoin} SES`);
      });
    },
  },
  {
    order: 65850,
    register() {
      timedRewardCommand('daily', 'lastDaily', 24 * 3600000, DAILY_REWARD, 'Daily');
    },
  },
  {
    order: 65930,
    register() {
      timedRewardCommand('weekly', 'lastWeekly', 7 * 24 * 3600000, WEEKLY_REWARD, 'Weekly');
    },
  },
  {
    order: 66020,
    register() {
      register(['work'], 'Arbeiten und SES verdienen', async (ctx) => {
        const account = user(ctx);
        const cooldown = 3600000 - (Date.now() - account.lastWork);
        if (cooldown > 0) return ctx.reply(`⏳ Du kannst in ${Math.ceil(cooldown / 60000)} Minuten wieder arbeiten.`);
        const jobs = [
          ['im Café gearbeitet', 14, 20],
          ['eine Schicht im Einzelhandel gemacht', 16, 24],
          ['freiberuflich programmiert', 28, 45],
          ['eine Lieferung gefahren', 12, 22],
        ];
        const [job, minimum, maximum] = jobs[crypto.randomInt(jobs.length)];
        const reward = bitcoinReward(account, minimum + crypto.randomInt(maximum - minimum + 1));
        account.bitcoin += reward;
        account.lastWork = Date.now();
        ctx.saveData();
        await ctx.reply(`🛠️ Du hast ${job} und ${reward} SES verdient.`);
      });
    },
  },
  {
    order: 68049,
    register() {
      register(['shop'], 'Economy-Shop mit Dorf-Freischaltung und aktuellen Aktienkursen anzeigen', async (ctx) => {
        const market = marketFor(ctx);
        const account = user(ctx);
        const standardProducts = Object.entries(SHOP_ITEMS)
          .map(([name, item]) => `• ${name} — ${item.price} SES\n  ${item.description}`);
        const products = [
          ...standardProducts,
          account.goblinVillage
            ? '• goblindorf — bereits gekauft'
            : `• goblindorf — ${GOBLIN_VILLAGE_PRICE} SES (einmalig)\n  Schaltet dein passives Goblin-Dorf mit 10 Ausbaustufen frei; bis zu 1.000.000 SES pro Stunde.`,
          ...STOCKS.map((stock) => (
            `• aktie-${stock.symbol.toLowerCase()} — ${market.prices[stock.symbol]} SES pro Stück\n  ${stock.name}; schwankender Kurs. Kaufen: ${commandPrefix(ctx)}buy aktie-${stock.symbol} [Menge]`
          )),
        ];
        await ctx.reply(`🛒 VIOLETTE ECONOMY-SHOP\n\n${products.join('\n')}\n\nKaufen mit ${commandPrefix(ctx)}buy <item> [Menge]`);
      });
    },
  },
  {
    order: 68350,
    register() {
      register(['buy'], 'Shop-Item, Goblin-Dorf oder Aktie zum aktuellen Kurs kaufen', async (ctx) => {
        const itemName = (ctx.args[0] || '').toLowerCase();
        const item = SHOP_ITEMS[itemName];
        const account = user(ctx);
        if (itemName === 'goblindorf') {
          if (account.goblinVillage) return ctx.reply('Du besitzt bereits ein Goblin-Dorf.');
          const paymentError = chargeSes(account, GOBLIN_VILLAGE_PRICE);
          if (paymentError) return ctx.reply(paymentError);
          account.goblinVillage = normalizeVillage(null, Date.now());
          ctx.saveData();
          return ctx.reply(`✅ Goblindorf für ${GOBLIN_VILLAGE_PRICE} SES gekauft und freigeschaltet. Status: ${commandPrefix(ctx)}goblindorf.`);
        }
        if (itemName.startsWith('aktie-')) {
          const stock = getStock(itemName.slice('aktie-'.length));
          if (!stock) return ctx.reply(`Unbekannte Aktie. Nutze ${commandPrefix(ctx)}shop für alle 12 Aktien.`);
          const quantityText = ctx.args[1] || '1';
          if (!/^[1-9]\d*$/.test(quantityText)) return ctx.reply(`Nutzung: ${commandPrefix(ctx)}buy aktie-${stock.symbol} [Menge] (1–1000000).`);
          const quantity = Number(quantityText);
          if (!Number.isSafeInteger(quantity) || quantity > 1000000) {
            return ctx.reply(`Nutzung: ${commandPrefix(ctx)}buy aktie-${stock.symbol} [Menge] (1–1000000).`);
          }
          const market = marketFor(ctx);
          const price = market.prices[stock.symbol];
          const total = price * quantity;
          if (!Number.isSafeInteger(total)) return ctx.reply('Diese Aktienbestellung ist zu groß.');
          const purchaseError = purchaseShares(account, stock, quantity, total);
          if (purchaseError) return ctx.reply(purchaseError);
          ctx.saveData();
          return ctx.reply(`✅ ${quantity} × ${stock.symbol} (${stock.name}) im Shop für ${total} SES zum aktuellen Kurs von ${price} SES pro Stück gekauft. Guthaben: ${account.bitcoin} SES.`);
        }
        if (!item) return ctx.reply(`Unbekanntes Item. Nutze ${commandPrefix(ctx)}shop.`);
        const paymentError = chargeSes(account, item.price);
        if (paymentError) return ctx.reply(paymentError);
        account.inventory = [...new Set(account.inventory.concat(itemName))];
        if (item.duration && item.rank) account.vipUntil = Math.max(account.vipUntil, Date.now()) + item.duration;
        if (item.rank) account.rank = item.rank;
        if (itemName === 'luck') account.luck = Math.max(account.luck, 0) + 15;
        if (itemName === 'booster') account.boosterUntil = Math.max(account.boosterUntil || 0, Date.now()) + item.duration;
        ctx.saveData();
        await ctx.reply(`✅ ${itemName} gekauft. Verbleibend: ${account.bitcoin} SES.\n💡 Mehr Style und Profilextras findest du in ${commandPrefix(ctx)}me.`);
      });
    },
  },
  {
    order: 70208,
    register() {
      register(['bankkonto', 'bank'], 'Bankkonto eröffnen oder anzeigen', async (ctx) => {
        const account = user(ctx);
        if (!account.bankAccount) {
          const bankName = (ctx.args[0] || '').toLowerCase();
          if (!bankName) {
            return ctx.reply(`🏦 Banken:\n${Object.entries(BANKS).map(([name, bank]) => `• ${name} — Eröffnung ${bank.openingFee} SES, monatlich ${bank.monthlyFee} SES`).join('\n')}\n\nEröffnen mit ${commandPrefix(ctx)}bankkonto <Bank>`);
          }
          const bank = BANKS[bankName];
          if (!bank) return ctx.reply(`Diese Bank gibt es nicht. Nutze ${commandPrefix(ctx)}bankkonto für die Auswahl.`);
          if (account.bitcoin < bank.openingFee) return ctx.reply(`Du brauchst ${bank.openingFee} SES für die Kontoeröffnung.`);
          account.bitcoin -= bank.openingFee;
          account.bankAccount = {
            bank: bankName,
            iban: `VIO${ctx.normalizeJid(ctx.sender).slice(-10)}`,
            balance: 0,
            openedAt: Date.now(),
            lastFeeAt: Date.now(),
          };
          ctx.saveData();
          return ctx.reply(`✅ Dein Konto bei ${bank.label} wurde eröffnet.\nIBAN: ${account.bankAccount.iban}\nKontoführung: ${bank.monthlyFee} SES pro Monat.`);
        }
        const fee = chargeBankFee(account);
        ctx.saveData();
        const bank = BANKS[account.bankAccount.bank];
        await ctx.reply(`🏦 ${bank.label}\nIBAN: ${account.bankAccount.iban}\nKontostand: ${account.bankAccount.balance} SES\n${fee ? `Kontoführungsgebühr: -${fee} SES\n` : ''}Monatlich: ${bank.monthlyFee} SES`);
      });
    },
  },
  {
    order: 71725,
    register() {
      register(['banktransfer', 'banküberweisung', 'bpay'], 'SES vom Bankkonto überweisen', async (ctx) => {
        const target = mentionJids(ctx)[0];
        const amount = parseAmount(ctx.args.find((arg) => /^\d+$/.test(arg)));
        const sender = user(ctx);
        if (!sender.bankAccount || !target || !amount || contextSame(ctx, target)) {
          return ctx.reply(`Nutzung: ${commandPrefix(ctx)}banktransfer @Nutzer <Betrag>`);
        }
        chargeBankFee(sender);
        const recipient = user(ctx, target);
        if (!recipient.bankAccount) return ctx.reply('Der Empfänger besitzt noch kein Bankkonto.');
        if (sender.bankAccount.balance < amount) return ctx.reply('Dein Bankkonto hat dafür nicht genug Guthaben.');
        sender.bankAccount.balance -= amount;
        recipient.bankAccount.balance += amount;
        ctx.saveData();
        await ctx.reply(`🏦💸 ${amount} SES wurden von deiner IBAN ${sender.bankAccount.iban} an ${displayUser(ctx, target)} überwiesen.`);
      });
    },
  },
  {
    order: 72669,
    register() {
      register(['bankeinzahlung', 'einzahlen', 'depositbank'], 'SES auf das Bankkonto einzahlen', async (ctx) => {
        const amount = parseAmount(ctx.args[0]);
        const account = user(ctx);
        if (!account.bankAccount || !amount) return ctx.reply(`Nutzung: ${commandPrefix(ctx)}bankeinzahlung <Betrag>`);
        if (account.bitcoin < amount) return ctx.reply('Deine Wallet hat dafür nicht genug SES.');
        chargeBankFee(account);
        account.bitcoin -= amount;
        account.bankAccount.balance += amount;
        ctx.saveData();
        await ctx.reply(`🏦 ${amount} SES eingezahlt. Bankguthaben: ${account.bankAccount.balance} SES.`);
      });
    },
  },
  {
    order: 73305,
    register() {
      register(['bankauszahlung', 'auszahlen', 'withdraw'], 'SES vom Bankkonto auszahlen', async (ctx) => {
        const amount = parseAmount(ctx.args[0]);
        const account = user(ctx);
        if (!account.bankAccount || !amount) return ctx.reply(`Nutzung: ${commandPrefix(ctx)}bankauszahlung <Betrag>`);
        chargeBankFee(account);
        if (account.bankAccount.balance < amount) return ctx.reply('Dein Bankkonto hat dafür nicht genug Guthaben.');
        account.bankAccount.balance -= amount;
        account.bitcoin += amount;
        ctx.saveData();
        await ctx.reply(`💳 ${amount} SES ausgezahlt. Wallet: ${account.bitcoin} SES.`);
      });
    },
  },
  {
    order: 73931,
    register() {
      register(['inventory'], 'Inventar und Economy-Vorteile anzeigen', async (ctx) => {
        const account = user(ctx);
        await ctx.reply(`🎒 Inventar: ${account.inventory.length ? account.inventory.join(', ') : 'leer'}\n⭐ VIP: ${isVip(account) ? 'aktiv' : 'inaktiv'}\n🍀 Glück: +${account.luck || 0}`);
      });
    },
  },
  {
    order: 74237,
    register() {
      register(['economy'], 'Economy-Übersicht anzeigen', async (ctx) => {
        const account = user(ctx);
        const deposits = account.deposits || [];
        const stockCount = Object.values(account.stockPositions || {})
          .reduce((sum, position) => sum + (Number.isSafeInteger(position?.shares) ? position.shares : 0), 0);
        const village = account.goblinVillage
          ? collectIncome({ ...account.goblinVillage }).payout
          : null;
        const villageSummary = account.goblinVillage
          ? `Stufe ${account.goblinVillage.level} · ${hourlyIncome(account.goblinVillage.level)} SES/Stunde · ${village} SES abholbereit`
          : 'nicht gegründet';
        await ctx.reply(`💼 Economy\nSES-Guthaben: ${account.bitcoin}\n🏦 Anlagen: ${deposits.length}\n📈 Aktien: ${stockCount} Stück\n🏘️ Goblin-Dorf: ${villageSummary}\n🎒 Items: ${account.inventory.length}\nNutze ${commandPrefix(ctx)}aktien, ${commandPrefix(ctx)}goblindorf und ${commandPrefix(ctx)}deposit <Betrag> [Tage].`);
      });
    },
  },
  {
    order: 74578,
    register() {
      register(['deposit'], 'SES sicher anlegen', async (ctx) => {
        const amount = Number(ctx.args[0]);
        const days = Number(ctx.args[1] || 7);
        const account = user(ctx);
        if (!Number.isInteger(amount) || amount < 10 || amount > 100000 || !Number.isInteger(days) || days < 1 || days > 30) {
          return ctx.reply(`Nutzung: ${commandPrefix(ctx)}deposit <Betrag> [Tage] (10–100000 SES, 1–30 Tage)`);
        }
        if (account.bitcoin < amount) return ctx.reply('Du hast nicht genug SES.');
        account.deposits ||= [];
        if (account.deposits.reduce((sum, item) => sum + item.amount, 0) + amount > 500000) {
          return ctx.reply('Das Anlage-Limit von 500000 SES ist erreicht.');
        }
        account.bitcoin -= amount;
        account.deposits.push({ amount, dueAt: Date.now() + days * 86400000, rate: Math.min(days * 0.01, 0.3) });
        ctx.saveData();
        await ctx.reply(`🏦 ${amount} SES für ${days} Tage angelegt. Zinsen werden mit ${Math.round(Math.min(days * 0.01, 0.3) * 100)}% bei Fälligkeit ausgezahlt.`);
      });
    },
  },
  {
    order: 75604,
    register() {
      register(['interest'], 'Fällige Zinsen auszahlen', async (ctx) => {
        const account = user(ctx);
        const due = (account.deposits || []).filter((item) => item.dueAt <= Date.now());
        if (!due.length) return ctx.reply('Noch keine Anlage ist fällig.');
        const payout = due.reduce((sum, item) => sum + Math.floor(item.amount * (1 + (item.rate || 0))), 0);
        account.bitcoin += payout;
        account.deposits = (account.deposits || []).filter((item) => item.dueAt > Date.now());
        ctx.saveData();
        await ctx.reply(`✅ ${payout} SES inklusive Zinsen ausgezahlt.`);
      });
    },
  },
  {
    order: 83761,
    register() {
      register(['überweisung', 'transfer', 'pay'], 'SES an erwähnten Nutzer überweisen', async (ctx) => {
        const target = mentionJids(ctx)[0];
        const amount = parseAmount(ctx.args.find((arg) => /^\d+$/.test(arg)));
        if (!amount || !target || contextSame(ctx, target)) {
          await ctx.reply(`Nutzung: ${commandPrefix(ctx)}überweisung <@Nutzer> <Betrag>`);
          return;
        }
        const sender = user(ctx);
        if (sender.bitcoin < amount) return ctx.reply('Du hast nicht genug SES.');
        sender.bitcoin -= amount;
        user(ctx, target).bitcoin += amount;
        ctx.saveData();
        await ctx.reply(`💸 ${amount} SES wurden überwiesen.`);
      });
    },
  },
  {
    order: 84409,
    register() {
      register(['top', 'leaderboard'], 'SES-Rangliste anzeigen', async (ctx) => {
        const ranking = Object.entries(ctx.data.users)
          .sort(([, first], [, second]) => (second.bitcoin || second.coins || 0) - (first.bitcoin || first.coins || 0))
          .slice(0, 10)
          .map(([number, account], index) => `${index + 1}. ${displayName(ctx, number)} — ${account.bitcoin || account.coins || 0} SES`);
        await ctx.sock.sendMessage(ctx.jid, {
          text: ranking.length ? `🏆 SES-Rangliste\n${ranking.join('\n')}` : 'Noch keine SES-Daten vorhanden.',
          mentions: Object.entries(ctx.data.users)
            .sort(([, first], [, second]) => (second.bitcoin || second.coins || 0) - (first.bitcoin || first.coins || 0))
            .slice(0, 10)
            .map(([number]) => mentionJid(ctx, number)),
        });
      });
    },
  }
  ];
};
