import { test } from 'node:test';
import assert from 'node:assert/strict';
import { switchRemainingMs, isSwitchDue, pauseWarning, formatMMSS } from '../src/timers.ts';

const SWITCH_SECS = 120;
const WARN_SECS = 10;

test('isSwitchDue edges', () => {
  assert.equal(isSwitchDue(0, SWITCH_SECS), false);
  assert.equal(isSwitchDue(119999, SWITCH_SECS), false);
  assert.equal(isSwitchDue(120000, SWITCH_SECS), true);
  assert.equal(isSwitchDue(500000, SWITCH_SECS), true);
});

test('switchRemainingMs edges', () => {
  assert.equal(switchRemainingMs(0, SWITCH_SECS), 120000);
  assert.equal(switchRemainingMs(119999, SWITCH_SECS), 1);
  assert.equal(switchRemainingMs(120000, SWITCH_SECS), 0);
  assert.equal(switchRemainingMs(200000, SWITCH_SECS), 0);
});

test('switch timers sanitize negative / non-finite input', () => {
  assert.equal(switchRemainingMs(-5000, SWITCH_SECS), 120000);
  assert.equal(switchRemainingMs(NaN, SWITCH_SECS), 120000);
  assert.equal(isSwitchDue(-1, SWITCH_SECS), false);
  assert.equal(isSwitchDue(NaN, SWITCH_SECS), false);
});

test('switch timer formatted countdown', () => {
  assert.equal(formatMMSS(switchRemainingMs(0, SWITCH_SECS)), '2:00');
  assert.equal(formatMMSS(switchRemainingMs(119999, SWITCH_SECS)), '0:01');
  assert.equal(formatMMSS(switchRemainingMs(120000, SWITCH_SECS)), '0:00');
});

test('pauseWarning at 10 s boundary', () => {
  assert.equal(pauseWarning(0, WARN_SECS), false);
  assert.equal(pauseWarning(9999, WARN_SECS), false);
  assert.equal(pauseWarning(10000, WARN_SECS), true);
  assert.equal(pauseWarning(10001, WARN_SECS), true);
  assert.equal(pauseWarning(-100, WARN_SECS), false);
  assert.equal(pauseWarning(NaN, WARN_SECS), false);
});

test('formatMMSS cases', () => {
  const cases: [number, string][] = [
    [0, '0:00'],
    [1, '0:01'],
    [999, '0:01'],
    [1000, '0:01'],
    [1001, '0:02'],
    [9000, '0:09'],
    [10000, '0:10'],
    [59000, '0:59'],
    [59001, '1:00'],
    [60000, '1:00'],
    [61000, '1:01'],
    [119999, '2:00'],
    [120000, '2:00'],
    [600000, '10:00'],
    [-5, '0:00'],
    [NaN, '0:00'],
    [Infinity, '0:00'],
  ];
  for (const [ms, out] of cases) assert.equal(formatMMSS(ms), out, String(ms));
});
