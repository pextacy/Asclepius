import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampBpm,
  periodMs,
  beatTime,
  beatIndexAt,
  nextBeatTime,
  createClock,
  setBpm,
  faster,
  slower,
} from '../src/beatClock.ts';
import type { BpmLimits } from '../src/beatClock.ts';
import { BPM_MIN, BPM_MAX, BPM_DEFAULT, BPM_STEP } from '../src/guidelines.ts';

const LIMITS: BpmLimits = { min: BPM_MIN, max: BPM_MAX, step: BPM_STEP };
const TEN_MIN = 10 * 60 * 1000;

test('no drift over 10 minutes at 100/110/120 bpm', () => {
  const t0 = 123456.789;
  for (const bpm of [100, 110, 120]) {
    const clock = createClock(t0, bpm, LIMITS);
    const period = 60000 / bpm;
    const beats = bpm * 10;
    for (let n = 0; n <= beats; n++) {
      const t = beatTime(clock.t0, n, clock.bpm);
      assert.ok(Math.abs(t - (t0 + n * period)) <= 1e-6, `bpm ${bpm} beat ${n}`);
      assert.equal(beatIndexAt(clock.t0, t, clock.bpm), n, `index at beat ${n} (bpm ${bpm})`);
    }
    // At exactly 10 minutes, the beat index equals bpm * 10.
    assert.equal(beatIndexAt(t0, t0 + TEN_MIN, bpm), beats);
    assert.ok(Math.abs(beatTime(t0, beats, bpm) - (t0 + TEN_MIN)) <= 1e-6);
    // Just before 10 minutes, one beat earlier.
    assert.equal(beatIndexAt(t0, t0 + TEN_MIN - 1, bpm), beats - 1);
  }
});

test('beatIndexAt edges', () => {
  assert.equal(beatIndexAt(1000, 999, 110), -1);
  assert.equal(beatIndexAt(1000, 1000, 110), 0);
  assert.equal(beatIndexAt(1000, NaN, 110), -1);
  assert.equal(beatIndexAt(1000, 2000, 0), -1);
});

test('periodMs and nextBeatTime', () => {
  assert.equal(periodMs(120), 500);
  assert.equal(periodMs(100), 600);
  const c = createClock(0, 120, LIMITS);
  assert.equal(nextBeatTime(c, -5), 0);
  assert.equal(nextBeatTime(c, 0), 500);
  assert.equal(nextBeatTime(c, 499), 500);
  assert.equal(nextBeatTime(c, 500), 1000);
});

test('bpm is clamped to 100–120', () => {
  assert.equal(clampBpm(50, LIMITS), BPM_MIN);
  assert.equal(clampBpm(200, LIMITS), BPM_MAX);
  assert.equal(clampBpm(99.9, LIMITS), 100);
  assert.equal(clampBpm(120.1, LIMITS), 120);
  assert.equal(clampBpm(115, LIMITS), 115);
  assert.equal(clampBpm(NaN, LIMITS), BPM_MIN);
  assert.equal(clampBpm(Infinity, LIMITS), BPM_MIN);
  assert.equal(createClock(0, 10, LIMITS).bpm, 100);
  assert.equal(createClock(0, 999, LIMITS).bpm, 120);
  assert.equal(createClock(0, BPM_DEFAULT, LIMITS).bpm, 110);
  assert.equal(setBpm(createClock(0, 110, LIMITS), 0, 500, LIMITS).bpm, 120);
  assert.equal(setBpm(createClock(0, 110, LIMITS), 0, 1, LIMITS).bpm, 100);
});

test('faster/slower steps and clamps', () => {
  let c = createClock(0, BPM_DEFAULT, LIMITS);
  c = faster(c, 10, LIMITS);
  assert.equal(c.bpm, 115);
  c = faster(c, 20, LIMITS);
  assert.equal(c.bpm, 120);
  const atMax = faster(c, 30, LIMITS);
  assert.equal(atMax.bpm, 120);
  assert.equal(atMax, c, 'no change returns same clock');

  let d = createClock(0, BPM_DEFAULT, LIMITS);
  d = slower(d, 10, LIMITS);
  assert.equal(d.bpm, 105);
  d = slower(d, 20, LIMITS);
  assert.equal(d.bpm, 100);
  const atMin = slower(d, 30, LIMITS);
  assert.equal(atMin.bpm, 100);
  assert.equal(atMin, d);
});

test('setBpm has no jump: next beat stays where it was', () => {
  const t0 = 5000;
  const old = createClock(t0, 110, LIMITS);
  for (const now of [5000, 5001, 5300, 5000 + 60000 / 110, 12345.6, t0 + TEN_MIN - 3]) {
    const expectedNext = nextBeatTime(old, now);
    for (const target of [100, 105, 115, 120]) {
      const nc = setBpm(old, now, target, LIMITS);
      assert.equal(nc.t0, expectedNext, `re-anchored at next old beat (now ${now})`);
      assert.ok(nc.t0 > now, 'new anchor is strictly in the future');
      assert.ok(nc.t0 - now <= periodMs(110) + 1e-6, 'gap never longer than old period');
      assert.equal(nextBeatTime(nc, now), expectedNext, 'next beat unchanged');
      // following beats use the new period exactly
      assert.ok(Math.abs(beatTime(nc.t0, 1, nc.bpm) - nc.t0 - 60000 / target) <= 1e-6);
      assert.equal(beatIndexAt(nc.t0, now, nc.bpm), -1);
    }
  }
});

test('setBpm then 10 minutes at new tempo has no drift', () => {
  const c0 = createClock(0, 110, LIMITS);
  const c1 = setBpm(c0, 30000, 120, LIMITS);
  for (let n = 0; n <= 1200; n++) {
    assert.ok(Math.abs(beatTime(c1.t0, n, c1.bpm) - (c1.t0 + n * 500)) <= 1e-6);
  }
  assert.equal(beatIndexAt(c1.t0, c1.t0 + TEN_MIN, c1.bpm), 1200);
});
