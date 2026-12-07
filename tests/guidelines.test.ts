import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/guidelines.ts';

test('guideline values are exact', () => {
  assert.equal(G.BPM_MIN, 100);
  assert.equal(G.BPM_MAX, 120);
  assert.equal(G.BPM_DEFAULT, 110);
  assert.equal(G.DEPTH_TEXT, '5–6 cm');
  assert.equal(G.COMPRESSIONS_PER_CYCLE, 30);
  assert.equal(G.BREATHS_PER_CYCLE, 2);
  assert.equal(G.SWITCH_SECS, 120);
  assert.equal(G.PAUSE_WARN_SECS, 10);
  assert.equal(G.EMERGENCY_NUMBER, '112');
});

test('default lies inside range, step is positive', () => {
  assert.ok(G.BPM_MIN <= G.BPM_DEFAULT && G.BPM_DEFAULT <= G.BPM_MAX);
  assert.ok(G.BPM_STEP > 0 && G.BPM_STEP < G.BPM_MAX - G.BPM_MIN);
});

test('GUIDELINES object mirrors the exported constants', () => {
  for (const [name, value] of Object.entries(G.GUIDELINES)) {
    assert.equal((G as Record<string, unknown>)[name], value, name);
  }
});

test('every guideline constant has a source', () => {
  const guidelineConstants = [
    'BPM_MIN',
    'BPM_MAX',
    'BPM_DEFAULT',
    'DEPTH_TEXT',
    'COMPRESSIONS_PER_CYCLE',
    'BREATHS_PER_CYCLE',
    'SWITCH_SECS',
    'PAUSE_WARN_SECS',
    'EMERGENCY_NUMBER',
  ] as const;
  for (const name of guidelineConstants) {
    const s = G.GUIDELINE_SOURCES[name];
    assert.ok(s, `${name} has GUIDELINE_SOURCES entry`);
    assert.ok(s.source.trim().length > 0, `${name} source non-empty`);
    assert.ok(s.url.trim().length > 0, `${name} url non-empty`);
    assert.match(s.url, /^https:\/\//, `${name} url is https`);
    assert.equal(s.value, String(G.GUIDELINES[name]), `${name} source value matches constant`);
  }
});

test('every key of GUIDELINES has a GUIDELINE_SOURCES entry with non-empty source', () => {
  const keys = Object.keys(G.GUIDELINES) as G.GuidelineName[];
  assert.deepEqual(Object.keys(G.GUIDELINE_SOURCES).sort(), [...keys].sort());
  for (const k of keys) {
    assert.ok(G.GUIDELINE_SOURCES[k].source.trim().length > 0, k);
    assert.equal(G.GUIDELINE_SOURCES[k].value, String(G.GUIDELINES[k]), k);
  }
});
