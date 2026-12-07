import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLog, logEvent, summarize } from '../src/session.ts';
import type { LogEvent, SessionLog } from '../src/session.ts';
import { PAUSE_WARN_SECS, BPM_DEFAULT, BPM_MAX, BPM_STEP, SWITCH_SECS } from '../src/guidelines.ts';

function build(start: number, events: LogEvent[]): SessionLog {
  let log = createLog(start);
  for (const e of events) log = logEvent(log, e);
  return log;
}

test('summary math', () => {
  const s0 = 1000;
  const log = build(s0, [
    { kind: 'start', atMs: s0, bpm: BPM_DEFAULT },
    { kind: 'bpm', atMs: s0 + 20000, bpm: BPM_DEFAULT + BPM_STEP },
    { kind: 'pause', atMs: s0 + 30000 },
    { kind: 'resume', atMs: s0 + 35000 }, // 5 s
    { kind: 'switchPrompt', atMs: s0 + SWITCH_SECS * 1000 },
    { kind: 'switched', atMs: s0 + SWITCH_SECS * 1000 + 4000 }, // 4 s
    { kind: 'aedStart', atMs: s0 + 150000 },
    { kind: 'pause', atMs: s0 + 155000 }, // overlaps AED
    { kind: 'resume', atMs: s0 + 167000 }, // 12 s pause
    { kind: 'aedDone', atMs: s0 + 170000 }, // AED 20 s, merged 20 s
    { kind: 'bpm', atMs: s0 + 180000, bpm: BPM_MAX },
    { kind: 'bpm', atMs: s0 + 185000, bpm: BPM_DEFAULT },
    { kind: 'stop', atMs: s0 + 200000 },
    { kind: 'pause', atMs: s0 + 210000 }, // after stop: ignored
  ]);
  const s = summarize(log, s0 + 999999, PAUSE_WARN_SECS);
  assert.equal(s.durationMs, 200000);
  assert.equal(s.pauses, 2);
  assert.equal(s.totalPauseMs, 17000);
  assert.equal(s.longestPauseMs, 12000);
  assert.deepEqual(s.pauseList, [
    { startMs: s0 + 30000, endMs: s0 + 35000, durationMs: 5000 },
    { startMs: s0 + 155000, endMs: s0 + 167000, durationMs: 12000 },
  ]);
  assert.equal(s.pausesOverWarn, 1);
  assert.equal(s.switches, 1);
  assert.equal(s.aedUsed, true);
  assert.deepEqual(s.bpmUsed, [110, 115, 120]);
  // blocked: 5 + 4 + 20 (AED, pause inside it) = 29 s
  assert.equal(s.compressingMs, 200000 - 29000);
});

test('pauses over warn threshold (>= warnSecs)', () => {
  const w = PAUSE_WARN_SECS * 1000;
  const log = build(0, [
    { kind: 'pause', atMs: 1000 },
    { kind: 'resume', atMs: 1000 + w - 1 }, // just under
    { kind: 'pause', atMs: 20000 },
    { kind: 'resume', atMs: 20000 + w }, // exactly at
    { kind: 'pause', atMs: 40000 },
    { kind: 'resume', atMs: 40000 + w + 5000 }, // over
    { kind: 'pause', atMs: 70000 }, // still open at end
  ]);
  const s = summarize(log, 70000 + 3 * w, PAUSE_WARN_SECS);
  assert.equal(s.pauses, 4);
  assert.equal(s.pausesOverWarn, 3);
  assert.equal(s.longestPauseMs, 3 * w);
  assert.equal(s.aedUsed, false);
  assert.equal(s.switches, 0);
});

test('logEvent is immutable and filters invalid events', () => {
  const a = createLog(0);
  const b = logEvent(a, { kind: 'pause', atMs: 5 });
  assert.equal(a.events.length, 0);
  assert.equal(b.events.length, 1);
  assert.equal(logEvent(b, { kind: 'pause', atMs: NaN }), b);
  assert.equal(logEvent(b, { kind: 'bpm', atMs: 6 }), b);
});

test('empty session', () => {
  const s = summarize(createLog(500), 500, PAUSE_WARN_SECS);
  assert.equal(s.durationMs, 0);
  assert.equal(s.compressingMs, 0);
  assert.equal(s.pauses, 0);
  assert.deepEqual(s.bpmUsed, []);
});

test('summary has no field implying measured compression rate or depth', () => {
  const s = summarize(build(0, [{ kind: 'start', atMs: 0, bpm: BPM_DEFAULT }]), 60000, PAUSE_WARN_SECS);
  const allowed = [
    'durationMs',
    'compressingMs',
    'pauses',
    'pauseList',
    'totalPauseMs',
    'longestPauseMs',
    'pausesOverWarn',
    'switches',
    'aedUsed',
    'bpmUsed',
  ];
  assert.deepEqual(Object.keys(s).sort(), [...allowed].sort());
  const banned = /depth|rate|measur|detect|actual|quality|score|accura|compressionCount|compressionsDone|heart|breath/i;
  for (const k of Object.keys(s)) assert.doesNotMatch(k, banned, k);
});
