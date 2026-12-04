'use strict';

const crypto = require('crypto');

const MARKET_INTERVAL_MS = 60 * 60 * 1000;
const MIN_SHARE_PRICE = 10;
const MAX_SHARE_PRICE = 10000;
const STOCKS = Object.freeze([
  { symbol: 'GEM', name: 'Glitzergrotte Mining', basePrice: 120 },
  { symbol: 'MUSH', name: 'Myzel & Co.', basePrice: 85 },
  { symbol: 'CAVE', name: 'Tiefenbauwerke', basePrice: 160 },
  { symbol: 'FORGE', name: 'Koboldschmiede', basePrice: 210 },
  { symbol: 'SHRM', name: 'Schimmerpilz AG', basePrice: 65 },
  { symbol: 'CRYS', name: 'Kristallquell', basePrice: 180 },
  { symbol: 'CART', name: 'Höhlenkarren GmbH', basePrice: 95 },
  { symbol: 'GOLD', name: 'Goldzahn Handel', basePrice: 250 },
  { symbol: 'LAMP', name: 'Fackellichtwerke', basePrice: 55 },
  { symbol: 'TROL', name: 'Trollbrücken Bau', basePrice: 135 },
  { symbol: 'SLAG', name: 'Schlacke & Stein', basePrice: 105 },
  { symbol: 'HOAR', name: 'Hortwächter', basePrice: 300 },
]);

function hashNumber(value) {
  return crypto.createHash('sha256').update(value).digest().readUInt32BE(0);
}

function initializeMarket(market, now) {
  if (!market || typeof market !== 'object' || Array.isArray(market)) market = {};
  if (!market.prices || typeof market.prices !== 'object' || Array.isArray(market.prices)) market.prices = {};
  for (const stock of STOCKS) {
    const price = Number(market.prices[stock.symbol]);
    if (!Number.isSafeInteger(price) || price < MIN_SHARE_PRICE || price > MAX_SHARE_PRICE) {
      market.prices[stock.symbol] = stock.basePrice;
    }
  }
  if (!Number.isFinite(market.updatedAt) || market.updatedAt < 0) {
    market.updatedAt = Math.floor(now / MARKET_INTERVAL_MS) * MARKET_INTERVAL_MS;
  }
  return market;
}

function updateMarket(market, now = Date.now()) {
  market = initializeMarket(market, now);
  const currentBucket = Math.floor(now / MARKET_INTERVAL_MS) * MARKET_INTERVAL_MS;
  if (currentBucket <= market.updatedAt) return market;

  for (const stock of STOCKS) {
    const currentPrice = market.prices[stock.symbol];
    const movement = (hashNumber(`${stock.symbol}:${currentBucket}`) % 21) - 10;
    const delta = Math.round(currentPrice * movement / 100);
    market.prices[stock.symbol] = Math.max(
      MIN_SHARE_PRICE,
      Math.min(MAX_SHARE_PRICE, currentPrice + delta),
    );
  }
  market.updatedAt = currentBucket;
  return market;
}

function getStock(symbol) {
  const normalized = String(symbol || '').trim().toUpperCase();
  return STOCKS.find((stock) => stock.symbol === normalized || stock.name.toUpperCase() === normalized) || null;
}

module.exports = {
  MARKET_INTERVAL_MS,
  MIN_SHARE_PRICE,
  MAX_SHARE_PRICE,
  STOCKS,
  getStock,
  initializeMarket,
  updateMarket,
};
