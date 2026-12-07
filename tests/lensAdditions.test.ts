// Tests for the additions made for the SPECS Lens build (devpost/design-brief.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createLog, logEvent, averageBpm } from '../src/session.ts';
import {
  AED_CARD_KEYS,
  COPY,
  COPY_COLOR_HINTS,
  countWords,
  containsForbiddenTerm,
  demoSwitchLabel,
  modeTrainedButton,
  pushHardCue,
} from '../src/copy.ts';
import * as G from '../src/guidelines.ts';

test('averageBpm is time-weighted over the session window', () => {
  let log = createLog(0);
  log = logEvent(log, { kind: 'start', atMs: 0, bpm: 110 });
  log = logEvent(log, { kind: 'bpm', atMs: 30000, bpm: 120 });
  log = logEvent(log, { kind: 'stop', atMs: 60000 });
  assert.equal(averageBpm(log, 999999, G.BPM_DEFAULT), 115);
});

test('averageBpm falls back to default for an empty window or no tempo events', () => {
  assert.equal(averageBpm(createLog(5000), 5000, G.BPM_DEFAULT), G.BPM_DEFAULT);
  assert.equal(averageBpm(createLog(0), 10000, 105), 105);
});

test('brief copy: four AED cards, no forbidden terms, red pause banner', () => {
  assert.equal(AED_CARD_KEYS.length, 4);
  for (const k of AED_CARD_KEYS) assert.ok(COPY[k].length > 0);
  for (const s of Object.values(COPY)) assert.equal(containsForbiddenTerm(s), false, s);
  assert.equal(COPY_COLOR_HINTS.pausedWarning, 'red');
  assert.equal(modeTrainedButton(G.COMPRESSIONS_PER_CYCLE, G.BREATHS_PER_CYCLE), 'Trained (30:2)');
  assert.equal(pushHardCue(G.DEPTH_TEXT), 'Push hard, 5–6 cm');
  assert.ok(countWords(pushHardCue(G.DEPTH_TEXT)) <= 4);
  assert.ok(demoSwitchLabel(true, 20).includes('20 s'));
});

test('Lens copy of the core (Assets/Scripts/Core) matches src/ exactly', () => {
  const files = readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.ts'));
  assert.ok(files.length >= 6);
  for (const f of files) {
    const a = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    const b = readFileSync(new URL('../Assets/Scripts/Core/' + f, import.meta.url), 'utf8');
    assert.equal(b, a, `Assets/Scripts/Core/${f} is out of sync — run npm run sync:lens`);
  }
});
