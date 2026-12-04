'use strict';

const HOUR_MS = 60 * 60 * 1000;
const MAX_LEVEL = 10;

function normalizeVillage(village, now) {
  if (!village || typeof village !== 'object' || Array.isArray(village)) {
    return { level: 1, lastCollectedAt: now, remainderIncome: 0 };
  }
  village.level = Number.isInteger(village.level)
    ? Math.max(1, Math.min(MAX_LEVEL, village.level))
    : 1;
  village.lastCollectedAt = Number.isFinite(village.lastCollectedAt) && village.lastCollectedAt >= 0
    ? village.lastCollectedAt
    : now;
  village.remainderIncome = Number.isFinite(village.remainderIncome)
    ? Math.max(0, Math.min(1 - Number.EPSILON, village.remainderIncome))
    : 0;
  return village;
}

function hourlyIncome(level) {
  return Math.max(1, Math.min(MAX_LEVEL, Number.isInteger(level) ? level : 1)) * 100000;
}

function upgradeCost(nextLevel) {
  if (!Number.isInteger(nextLevel) || nextLevel < 2 || nextLevel > MAX_LEVEL) return null;
  return 50000 * (nextLevel - 1) ** 2;
}

function collectIncome(village, now = Date.now()) {
  village = normalizeVillage(village, now);
  if (now < village.lastCollectedAt) {
    return { village, payout: 0, elapsedMs: 0, clockMovedBackwards: true };
  }

  const elapsedMs = now - village.lastCollectedAt;
  const rate = hourlyIncome(village.level);
  const fullHours = Math.floor(elapsedMs / HOUR_MS);
  const remainingMs = elapsedMs % HOUR_MS;
  const fractionalIncome = (remainingMs / HOUR_MS) * rate + village.remainderIncome;
  const fractionalPayout = Math.floor(fractionalIncome + Number.EPSILON * 8);
  const rawPayout = fullHours * rate + fractionalPayout;
  const payout = Number.isSafeInteger(rawPayout) ? rawPayout : Number.MAX_SAFE_INTEGER;
  village.remainderIncome = fractionalIncome - fractionalPayout;
  village.lastCollectedAt = now;
  return { village, payout, elapsedMs, clockMovedBackwards: false };
}

module.exports = {
  HOUR_MS,
  MAX_LEVEL,
  collectIncome,
  hourlyIncome,
  normalizeVillage,
  upgradeCost,
};
