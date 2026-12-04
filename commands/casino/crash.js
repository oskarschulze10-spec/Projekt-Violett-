'use strict';

const CRASH_ROLL_COUNT = 400;
const CRASH_MIN_MULTIPLIER_CENTS = 100;
const CRASH_MAX_MULTIPLIER_CENTS = CRASH_MIN_MULTIPLIER_CENTS + CRASH_ROLL_COUNT - 1;
const CRASH_WIN_THRESHOLD_CENTS = 300;

function multiplierCentsFromRoll(roll) {
  if (!Number.isInteger(roll) || roll < 0 || roll >= CRASH_ROLL_COUNT) {
    throw new RangeError(`Crash roll must be an integer from 0 to ${CRASH_ROLL_COUNT - 1}.`);
  }
  return CRASH_MIN_MULTIPLIER_CENTS + roll;
}

function isCrashWin(multiplierCents) {
  return Number.isInteger(multiplierCents) && multiplierCents >= CRASH_WIN_THRESHOLD_CENTS;
}

module.exports = {
  CRASH_MAX_MULTIPLIER_CENTS,
  CRASH_MIN_MULTIPLIER_CENTS,
  CRASH_ROLL_COUNT,
  CRASH_WIN_THRESHOLD_CENTS,
  isCrashWin,
  multiplierCentsFromRoll,
};
