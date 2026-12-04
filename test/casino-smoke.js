'use strict';

const assert = require('assert');
const {
  CRASH_MAX_MULTIPLIER_CENTS,
  CRASH_MIN_MULTIPLIER_CENTS,
  CRASH_ROLL_COUNT,
  CRASH_WIN_THRESHOLD_CENTS,
  isCrashWin,
  multiplierCentsFromRoll,
} = require('../commands/casino/crash');

const multipliers = Array.from(
  { length: CRASH_ROLL_COUNT },
  (_, roll) => multiplierCentsFromRoll(roll),
);
const winningMultipliers = multipliers.filter(isCrashWin);

assert.strictEqual(Math.min(...multipliers), CRASH_MIN_MULTIPLIER_CENTS);
assert.strictEqual(Math.max(...multipliers), CRASH_MAX_MULTIPLIER_CENTS);
assert.strictEqual(CRASH_MIN_MULTIPLIER_CENTS, 100);
assert.strictEqual(CRASH_MAX_MULTIPLIER_CENTS, 499);
assert.strictEqual(CRASH_WIN_THRESHOLD_CENTS, 300);
assert.strictEqual(winningMultipliers.length / CRASH_ROLL_COUNT, 0.5);
assert.ok(multipliers.filter((multiplier) => multiplier < CRASH_WIN_THRESHOLD_CENTS).every((multiplier) => !isCrashWin(multiplier)));
assert.ok(winningMultipliers.every((multiplier) => multiplier >= CRASH_WIN_THRESHOLD_CENTS));
assert.throws(() => multiplierCentsFromRoll(-1), RangeError);
assert.throws(() => multiplierCentsFromRoll(CRASH_ROLL_COUNT), RangeError);

console.log('Casino crash smoke tests passed.');
