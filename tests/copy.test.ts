import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COPY,
  DURING_COMPRESSION_KEYS,
  MAX_WORDS_DURING_COMPRESSION,
  FORBIDDEN_TERMS,
  COPY_COLOR_HINTS,
  AED_STEP_KEYS,
  fillTemplate,
  countWords,
  containsForbiddenTerm,
  callCardTitle,
  startCallFirst,
  callBadge,
  modeTrainedLabel,
  depthHint,
  breathsTitle,
  cycleLabel,
  tempoLabel,
  switchCountdown,
  pausedTimer,
  aedStepCounter,
  summaryPausesOver,
} from '../src/copy.ts';
import type { CopyKey } from '../src/copy.ts';
import * as G from '../src/guidelines.ts';

const VARS = {
  number: G.EMERGENCY_NUMBER,
  depth: G.DEPTH_TEXT,
  compressions: G.COMPRESSIONS_PER_CYCLE,
  breaths: G.BREATHS_PER_CYCLE,
  n: 2,
  bpm: G.BPM_MAX,
  time: '1:59',
  total: AED_STEP_KEYS.length,
  secs: G.PAUSE_WARN_SECS,
};

// Worst cases for placeholders that vary at runtime.
const VARIANTS = [
  VARS,
  { ...VARS, n: 999, bpm: G.BPM_MIN, time: '10:00', number: '911' },
  { ...VARS, n: G.BREATHS_PER_CYCLE, bpm: G.BPM_DEFAULT, time: '0:00' },
];

const ALL_KEYS = Object.keys(COPY) as CopyKey[];

test('every DURING_COMPRESSION_KEYS string is <= 4 words (after fill)', () => {
  assert.equal(MAX_WORDS_DURING_COMPRESSION, 4);
  for (const k of DURING_COMPRESSION_KEYS) {
    assert.ok(k in COPY, `${k} exists`);
    for (const v of VARIANTS) {
      const s = fillTemplate(COPY[k], v);
      assert.doesNotMatch(s, /\{\w+\}/, `${k} fully filled`);
      assert.ok(countWords(s) <= 4, `${k}: "${s}" has ${countWords(s)} words`);
    }
  }
  // helper outputs used during compressions
  for (const s of [
    depthHint(G.DEPTH_TEXT),
    breathsTitle(G.BREATHS_PER_CYCLE),
    callBadge(G.EMERGENCY_NUMBER),
    cycleLabel(12),
    tempoLabel(G.BPM_DEFAULT),
    tempoLabel(G.BPM_MAX),
    switchCountdown('2:00'),
    pausedTimer('0:10'),
  ]) {
    assert.ok(countWords(s) <= 4, s);
  }
});

test('countWords ignores punctuation-only tokens', () => {
  assert.equal(countWords('Call 112 — speaker on'), 4);
  assert.equal(countWords('  '), 0);
  assert.equal(countWords('Push 5–6 cm deep'), 4);
});

test('no copy string contains a FORBIDDEN_TERM (case-insensitive)', () => {
  for (const k of ALL_KEYS) {
    for (const v of VARIANTS) {
      for (const s of [COPY[k], fillTemplate(COPY[k], v)]) {
        const lower = s.toLowerCase();
        for (const term of FORBIDDEN_TERMS) {
          assert.ok(!lower.includes(term.toLowerCase()), `${k}: "${s}" contains "${term}"`);
        }
        assert.equal(containsForbiddenTerm(s), false, k);
      }
    }
  }
  assert.equal(containsForbiddenTerm('Pulse DETECTED'), true);
  assert.equal(containsForbiddenTerm('Your Rate is good'), true);
  for (const t of FORBIDDEN_TERMS) assert.equal(t, t.toLowerCase());
});

test('start card mentions the emergency number and "Not a medical device"', () => {
  const card = [
    COPY.appTitle,
    startCallFirst(G.EMERGENCY_NUMBER),
    COPY.startNotMedicalDevice,
    COPY.startPurpose,
    COPY.startFollowDispatcher,
    COPY.startDataNote,
    COPY.startButton,
  ].join('\n');
  assert.ok(card.includes(G.EMERGENCY_NUMBER));
  assert.ok(card.includes('Not a medical device'));
  assert.equal(startCallFirst(G.EMERGENCY_NUMBER), 'Call 112 first');
  assert.ok(callCardTitle(G.EMERGENCY_NUMBER).startsWith('Call 112'));
  assert.ok(callBadge('911').includes('911'));
  assert.equal(COPY_COLOR_HINTS.startCallFirst, 'red');
  assert.equal(COPY_COLOR_HINTS.callBadge, 'red');
  assert.equal(COPY_COLOR_HINTS.switchTitle, 'red');
  assert.equal(COPY_COLOR_HINTS.compressTitle, 'white');
});

test('call text never says wait / later / delay', () => {
  const callKeys = ALL_KEYS.filter((k) => /^call|^startCall|Dispatcher/.test(k));
  assert.ok(callKeys.length >= 5);
  for (const k of callKeys) {
    const s = fillTemplate(COPY[k], VARS);
    assert.doesNotMatch(s, /wait|later|delay/i, k);
  }
  for (const s of [callCardTitle('112'), startCallFirst('112'), callBadge('112')]) {
    assert.doesNotMatch(s, /wait|later|delay/i);
  }
  // Nothing anywhere suggests postponing the call.
  for (const k of ALL_KEYS) assert.doesNotMatch(COPY[k], /\b(wait|later|delay)/i, k);
});

test('guideline values wired into helpers', () => {
  assert.equal(depthHint(G.DEPTH_TEXT), 'Push 5–6 cm deep');
  assert.equal(modeTrainedLabel(G.COMPRESSIONS_PER_CYCLE, G.BREATHS_PER_CYCLE), 'Trained: 30 and 2');
  assert.equal(breathsTitle(G.BREATHS_PER_CYCLE), 'Give 2 breaths');
  assert.equal(tempoLabel(G.BPM_DEFAULT), '110 per minute');
  assert.equal(summaryPausesOver(G.PAUSE_WARN_SECS), 'Pauses over 10 s');
  assert.equal(aedStepCounter(1, AED_STEP_KEYS.length), 'Step 1 of 5');
  assert.equal(fillTemplate('{x} {y}', { x: 1 }), '1 {y}');
});
