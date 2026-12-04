'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCommandContext, commands } = require('../commands');
const { createDataStore, DEFAULT_DATA } = require('../src/data-store');
const {
  MARKET_INTERVAL_MS,
  MAX_SHARE_PRICE,
  MIN_SHARE_PRICE,
  STOCKS,
  updateMarket,
} = require('../commands/economy/market');
const {
  HOUR_MS,
  MAX_LEVEL,
  collectIncome,
  hourlyIncome,
  normalizeVillage,
  upgradeCost,
} = require('../commands/economy/goblin-village');

async function run() {
  assert.strictEqual(STOCKS.length, 12);
  assert.strictEqual(new Set(STOCKS.map((stock) => stock.symbol)).size, 12);
  assert.strictEqual(new Set(STOCKS.map((stock) => stock.name)).size, 12);
  const start = 1_800_000_000_000;
  const initialMarket = updateMarket(undefined, start);
  const unchangedMarket = updateMarket(structuredClone(initialMarket), start + MARKET_INTERVAL_MS - 1);
  assert.deepStrictEqual(unchangedMarket.prices, initialMarket.prices);
  const updatedMarket = updateMarket(structuredClone(initialMarket), start + MARKET_INTERVAL_MS);
  assert.ok(STOCKS.some((stock) => updatedMarket.prices[stock.symbol] !== initialMarket.prices[stock.symbol]));
  assert.ok(STOCKS.every((stock) => (
    updatedMarket.prices[stock.symbol] >= MIN_SHARE_PRICE
    && updatedMarket.prices[stock.symbol] <= MAX_SHARE_PRICE
  )));
  assert.deepStrictEqual(
    updateMarket(structuredClone(updatedMarket), start + MARKET_INTERVAL_MS).prices,
    updatedMarket.prices,
    'price must not move again within the same hourly bucket',
  );
  const futureMarket = updateMarket(structuredClone(updatedMarket), start);
  assert.deepStrictEqual(futureMarket.prices, updatedMarket.prices, 'clock rollback must not move prices');
  const afterLongGap = updateMarket(
    structuredClone(updatedMarket),
    start + MARKET_INTERVAL_MS * 10000,
  );
  assert.strictEqual(afterLongGap.updatedAt, start + MARKET_INTERVAL_MS * 10000);
  assert.ok(STOCKS.every((stock) => (
    afterLongGap.prices[stock.symbol] >= MIN_SHARE_PRICE
    && afterLongGap.prices[stock.symbol] <= MAX_SHARE_PRICE
  )));

  assert.strictEqual(hourlyIncome(1), 100000);
  assert.strictEqual(hourlyIncome(MAX_LEVEL), 1000000);
  assert.deepStrictEqual(
    Array.from({ length: MAX_LEVEL }, (_, index) => hourlyIncome(index + 1)),
    Array.from({ length: MAX_LEVEL }, (_, index) => (index + 1) * 100000),
  );
  assert.strictEqual(upgradeCost(2), 50000);
  assert.strictEqual(upgradeCost(3), 200000);
  assert.strictEqual(upgradeCost(MAX_LEVEL), 4050000);
  assert.strictEqual(upgradeCost(MAX_LEVEL + 1), null);
  assert.strictEqual(normalizeVillage({ level: MAX_LEVEL + 4 }, start).level, MAX_LEVEL);
  assert.strictEqual(normalizeVillage(undefined, start).remainderIncome, 0);
  const village = { level: 2, lastCollectedAt: start, remainderIncome: 0 };
  const firstCollection = collectIncome(village, start + HOUR_MS * 3 + HOUR_MS / 2);
  assert.strictEqual(firstCollection.payout, 700000);
  assert.strictEqual(firstCollection.village.remainderIncome, 0);
  assert.strictEqual(collectIncome(firstCollection.village, start + HOUR_MS * 3 + HOUR_MS / 2).payout, 0);
  const laterCollection = collectIncome(firstCollection.village, start + HOUR_MS * 4);
  assert.strictEqual(laterCollection.payout, 100000);
  const fractionalStart = { level: 1, lastCollectedAt: start, remainderIncome: 0 };
  const beforeUpgrade = collectIncome(fractionalStart, start + HOUR_MS / 4);
  assert.strictEqual(beforeUpgrade.payout, 25000);
  assert.strictEqual(beforeUpgrade.village.remainderIncome, 0);
  const afterUpgrade = collectIncome(
    { ...beforeUpgrade.village, level: 2 },
    start + HOUR_MS,
  );
  assert.strictEqual(afterUpgrade.payout, 150000);
  assert.strictEqual(afterUpgrade.village.remainderIncome, 0);
  const rollbackCollection = collectIncome(laterCollection.village, start + HOUR_MS * 3);
  assert.strictEqual(rollbackCollection.payout, 0);
  assert.strictEqual(rollbackCollection.clockMovedBackwards, true);

  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'violette-economy-'));
  try {
    const store = createDataStore(path.join(temporaryDirectory, 'session-one.json'));
    const sender = '0000001';
    store.data.users[sender] = { bitcoin: 5000, inventory: [] };
    const sent = [];
    const context = (commandName, args, currentStore = store, currentSender = sender) => createCommandContext({
      sock: { sendMessage: async (jid, message) => sent.push({ jid, message }) },
      jid: 'group@g.us',
      sender: currentSender,
      normalizeJid: (jid) => String(jid || '').split('@')[0].split(':')[0],
      data: currentStore.data,
      saveData: currentStore.saveData,
      commandName,
      args,
      prefix: '#',
      isGroup: true,
    });

    await commands.get('aktien').handler(context('aktien', []));
    assert.strictEqual(STOCKS.filter(({ symbol }) => sent[0].message.text.includes(`• ${symbol} ·`)).length, 12);
    const gemPrice = store.data.stockMarket.prices.GEM;
    assert.ok(store.data.stockMarket.updatedAt > 0);
    await commands.get('shop').handler(context('shop', []));
    const shopText = sent[sent.length - 1].message.text;
    assert.ok(shopText.includes('goblindorf — 1000 SES'));
    assert.ok(STOCKS.every(({ symbol }) => shopText.includes(`aktie-${symbol.toLowerCase()} — ${store.data.stockMarket.prices[symbol]} SES pro Stück`)));

    await commands.get('aktien').handler(context('aktien', ['buy', 'gem', '3']));
    assert.strictEqual(store.data.users[sender].stockPositions.GEM.shares, 3);
    assert.strictEqual(store.data.users[sender].bitcoin, 5000 - gemPrice * 3);
    await commands.get('aktien').handler(context('aktien', ['sell', 'GEM', '1']));
    assert.strictEqual(store.data.users[sender].stockPositions.GEM.shares, 2);
    const beforeInvalidTrade = store.data.users[sender].bitcoin;
    await commands.get('aktien').handler(context('aktien', ['buy', 'GEM', '1000000']));
    assert.strictEqual(store.data.users[sender].bitcoin, beforeInvalidTrade);
    await commands.get('aktien').handler(context('aktien', ['sell', 'GEM', '5']));
    assert.strictEqual(store.data.users[sender].stockPositions.GEM.shares, 2);
    const mushPrice = store.data.stockMarket.prices.MUSH;
    const beforeShopStockPurchase = store.data.users[sender].bitcoin;
    await commands.get('buy').handler(context('buy', ['aktie-mush', '2']));
    assert.strictEqual(store.data.users[sender].stockPositions.MUSH.shares, 2);
    assert.strictEqual(store.data.users[sender].bitcoin, beforeShopStockPurchase - mushPrice * 2);
    const beforeInvalidStock = store.data.users[sender].bitcoin;
    await commands.get('buy').handler(context('buy', ['aktie-not-a-stock']));
    assert.strictEqual(store.data.users[sender].bitcoin, beforeInvalidStock);
    assert.match(sent[sent.length - 1].message.text, /Unbekannte Aktie/);

    store.data.users['0000002'] = { bitcoin: 0 };
    await commands.get('aktien').handler(context('aktien', [], store, '0000002'));
    assert.doesNotMatch(sent[sent.length - 1].message.text, /GEM: 2 Stück/);
    const poorBalance = store.data.users['0000002'].bitcoin;
    await commands.get('buy').handler(context('buy', ['aktie-mush'], store, '0000002'));
    assert.strictEqual(store.data.users['0000002'].bitcoin, poorBalance);
    assert.deepStrictEqual(store.data.users['0000002'].stockPositions, {});
    assert.match(sent[sent.length - 1].message.text, /Du brauchst \d+ SES/);
    await commands.get('buy').handler(context('buy', ['goblindorf'], store, '0000002'));
    assert.strictEqual(store.data.users['0000002'].bitcoin, poorBalance);
    assert.strictEqual(store.data.users['0000002'].goblinVillage, undefined);
    assert.match(sent[sent.length - 1].message.text, /Du brauchst 1000 SES/);
    store.data.users['0000003'] = { bitcoin: 1000, inventory: [] };
    await commands.get('buy').handler(context('buy', ['aktie-mush'], store, '0000003'));
    assert.strictEqual(store.data.users['0000003'].stockPositions.MUSH.shares, 1);
    assert.strictEqual(store.data.users['0000003'].bitcoin, 1000 - mushPrice);

    const separateSessionStore = createDataStore(path.join(temporaryDirectory, 'session-two.json'));
    assert.strictEqual(separateSessionStore.data.stockMarket, undefined);
    assert.strictEqual(separateSessionStore.data.users[sender], undefined);

    await commands.get('goblindorf').handler(context('goblindorf', []));
    assert.strictEqual(store.data.users[sender].goblinVillage, undefined);
    assert.match(sent[sent.length - 1].message.text, /noch gesperrt/);
    await commands.get('goblindorf').handler(context('goblindorf', ['upgrade']));
    assert.strictEqual(store.data.users[sender].goblinVillage, undefined);
    await commands.get('abholen').handler(context('abholen', []));
    assert.strictEqual(store.data.users[sender].goblinVillage, undefined);

    const beforeVillagePurchase = store.data.users[sender].bitcoin;
    await commands.get('buy').handler(context('buy', ['goblindorf']));
    assert.strictEqual(store.data.users[sender].goblinVillage.level, 1);
    assert.strictEqual(store.data.users[sender].bitcoin, beforeVillagePurchase - 1000);
    await commands.get('buy').handler(context('buy', ['goblindorf']));
    assert.strictEqual(store.data.users[sender].bitcoin, beforeVillagePurchase - 1000);
    assert.match(sent[sent.length - 1].message.text, /bereits ein Goblin-Dorf/);
    store.data.users[sender].bitcoin = 200000;
    const beforeUpgrade = store.data.users[sender].bitcoin;
    await commands.get('goblindorf').handler(context('goblindorf', ['upgrade']));
    assert.strictEqual(store.data.users[sender].goblinVillage.level, 2);
    assert.strictEqual(store.data.users[sender].bitcoin, beforeUpgrade - 50000);
    store.data.users[sender].goblinVillage.level = MAX_LEVEL;
    const beforeMaxUpgrade = store.data.users[sender].bitcoin;
    await commands.get('goblindorf').handler(context('goblindorf', ['upgrade']));
    assert.strictEqual(store.data.users[sender].goblinVillage.level, MAX_LEVEL);
    assert.strictEqual(store.data.users[sender].bitcoin, beforeMaxUpgrade);
    const realDateNow = Date.now;
    const claimNow = realDateNow();
    Date.now = () => claimNow;
    try {
      store.data.users[sender].goblinVillage = {
        level: 3,
        lastCollectedAt: claimNow - HOUR_MS * 2,
        remainderIncome: 0,
      };
      await commands.get('abholen').handler(context('abholen', []));
      assert.strictEqual(store.data.users[sender].bitcoin, beforeMaxUpgrade + 600000);
      const afterClaim = store.data.users[sender].bitcoin;
      await commands.get('abholen').handler(context('abholen', []));
      assert.strictEqual(store.data.users[sender].bitcoin, afterClaim);
    } finally {
      Date.now = realDateNow;
    }
    store.saveData();
    const reloaded = createDataStore(path.join(temporaryDirectory, 'session-one.json'));
    assert.strictEqual(reloaded.data.users[sender].stockPositions.GEM.shares, 2);
    assert.strictEqual(reloaded.data.users[sender].goblinVillage.level, 3);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }

  console.log('Economy stocks and goblin village smoke tests passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
