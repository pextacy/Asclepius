import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSITIONS,
  initialContext,
  lookupTransition,
  transition,
} from '../src/state.ts';
import type { CprContext, CprEvent, CprEventType, State } from '../src/state.ts';

const CFG = { compressionsPerCycle: 30 };

const STATES: State[] = [
  'IDLE', 'CALL_FIRST', 'PLACE_HANDS', 'COMPRESSING', 'BREATHS',
  'SWITCH_PROMPT', 'AED_STEPS', 'PAUSED', 'SUMMARY',
];
const EVENTS: CprEventType[] = [
  'start', 'callConfirmed', 'placed', 'beat', 'cycleDone', 'breathsDone',
  'switchDue', 'switched', 'aed', 'aedDone', 'pause', 'resume', 'stop',
];

function ctxIn(state: State, over: Partial<CprContext> = {}): CprContext {
  return {
    ...initialContext('trained', false),
    state,
    pausedFrom: state === 'PAUSED' ? 'COMPRESSING' : null,
    ...over,
  };
}
function ev(type: CprEventType): CprEvent {
  return { type } as CprEvent;
}

test('state and event lists match TRANSITIONS table', () => {
  assert.deepEqual(Object.keys(TRANSITIONS).sort(), [...STATES].sort());
  for (const s of STATES) {
    for (const e of Object.keys(TRANSITIONS[s])) {
      assert.ok(EVENTS.includes(e as CprEventType), `unknown event ${e} in ${s}`);
    }
  }
});

test('initialContext', () => {
  assert.deepEqual(initialContext('untrained', true), {
    state: 'IDLE', mode: 'untrained', training: true, count: 0, cycles: 0, pausedFrom: null,
  });
});

test('lookupTransition returns table target or null', () => {
  for (const s of STATES) {
    for (const e of EVENTS) {
      const t = TRANSITIONS[s][e];
      assert.equal(lookupTransition(s, e), t === undefined ? null : t);
    }
  }
});

// Expected resulting state for every (state, event) in TRANSITIONS, given
// ctxIn(state) with trained mode, training=false, count=0, pausedFrom=COMPRESSING when PAUSED.
const EXPECTED: { [S in State]: { [E in CprEventType]?: State } } = {
  IDLE: { start: 'CALL_FIRST' },
  CALL_FIRST: { callConfirmed: 'PLACE_HANDS', stop: 'IDLE' },
  PLACE_HANDS: { placed: 'COMPRESSING', aed: 'AED_STEPS', stop: 'IDLE' },
  COMPRESSING: {
    placed: 'COMPRESSING', beat: 'COMPRESSING', cycleDone: 'BREATHS',
    switchDue: 'SWITCH_PROMPT', aed: 'AED_STEPS', pause: 'PAUSED', stop: 'IDLE',
  },
  BREATHS: {
    breathsDone: 'COMPRESSING', switchDue: 'SWITCH_PROMPT', aed: 'AED_STEPS',
    pause: 'PAUSED', stop: 'IDLE',
  },
  SWITCH_PROMPT: { switched: 'COMPRESSING', aed: 'AED_STEPS', pause: 'PAUSED', stop: 'IDLE' },
  AED_STEPS: { aedDone: 'COMPRESSING', stop: 'IDLE' },
  PAUSED: { resume: 'COMPRESSING', stop: 'IDLE' },
  SUMMARY: { stop: 'IDLE', start: 'IDLE' },
};

test('EXPECTED covers exactly the TRANSITIONS table', () => {
  for (const s of STATES) {
    assert.deepEqual(Object.keys(EXPECTED[s]).sort(), Object.keys(TRANSITIONS[s]).sort(), s);
  }
});

for (const s of STATES) {
  for (const e of Object.keys(TRANSITIONS[s]) as CprEventType[]) {
    test(`transition ${s} --${e}--> ${EXPECTED[s][e]}`, () => {
      const before = ctxIn(s);
      const snapshot = { ...before };
      const after = transition(before, ev(e), CFG);
      assert.notEqual(after, before, 'valid event must return a new object');
      assert.equal(after.state, EXPECTED[s][e]);
      assert.deepEqual(before, snapshot, 'input must not be mutated');
      if (after.state !== 'PAUSED') assert.equal(after.pausedFrom, null);
    });
  }
}

test('every invalid (state, event) pair returns the same object', () => {
  let checked = 0;
  for (const s of STATES) {
    for (const e of EVENTS) {
      if (TRANSITIONS[s][e] !== undefined) continue;
      for (const mode of ['trained', 'untrained'] as const) {
        for (const training of [true, false]) {
          const c = ctxIn(s, { mode, training, count: 5, cycles: 2 });
          assert.equal(transition(c, ev(e), CFG), c, `${s}/${e}/${mode}/${training}`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 0);
});

test('trained: 30 beats -> BREATHS, cycles+1, count reset', () => {
  let c = ctxIn('COMPRESSING', { mode: 'trained' });
  for (let i = 1; i <= 29; i++) {
    c = transition(c, ev('beat'), CFG);
    assert.equal(c.state, 'COMPRESSING');
    assert.equal(c.count, i);
  }
  c = transition(c, ev('beat'), CFG);
  assert.equal(c.state, 'BREATHS');
  assert.equal(c.count, 0);
  assert.equal(c.cycles, 1);
  // beats ignored in BREATHS
  assert.equal(transition(c, ev('beat'), CFG), c);
  c = transition(c, ev('breathsDone'), CFG);
  assert.equal(c.state, 'COMPRESSING');
  assert.equal(c.count, 0);
  for (let i = 0; i < 30; i++) c = transition(c, ev('beat'), CFG);
  assert.equal(c.state, 'BREATHS');
  assert.equal(c.cycles, 2);
});

test('untrained: continuous count, never BREATHS', () => {
  let c = ctxIn('COMPRESSING', { mode: 'untrained' });
  for (let i = 1; i <= 100; i++) {
    c = transition(c, ev('beat'), CFG);
    assert.equal(c.state, 'COMPRESSING');
    assert.equal(c.count, i);
    assert.equal(c.cycles, 0);
  }
});

test('untrained: cycleDone in COMPRESSING is ignored (same object)', () => {
  const c = ctxIn('COMPRESSING', { mode: 'untrained' });
  assert.equal(transition(c, ev('cycleDone'), CFG), c);
});

test('trained: cycleDone counts a cycle and resets count', () => {
  const c = transition(ctxIn('COMPRESSING', { count: 12, cycles: 3 }), ev('cycleDone'), CFG);
  assert.equal(c.state, 'BREATHS');
  assert.equal(c.count, 0);
  assert.equal(c.cycles, 4);
});

test('placed in COMPRESSING keeps count (new object)', () => {
  const c0 = ctxIn('COMPRESSING', { count: 17 });
  const c1 = transition(c0, ev('placed'), CFG);
  assert.notEqual(c1, c0);
  assert.deepEqual(c1, c0);
});

test('switched resets count for fresh cycle', () => {
  const c = transition(ctxIn('SWITCH_PROMPT', { count: 9 }), ev('switched'), CFG);
  assert.equal(c.state, 'COMPRESSING');
  assert.equal(c.count, 0);
});

test('aedDone resets count', () => {
  const c = transition(ctxIn('AED_STEPS', { count: 9 }), ev('aedDone'), CFG);
  assert.equal(c.count, 0);
});

for (const from of ['COMPRESSING', 'BREATHS', 'SWITCH_PROMPT'] as State[]) {
  test(`pause/resume from ${from} returns to pausedFrom`, () => {
    const c0 = ctxIn(from, { count: 7, cycles: 1 });
    const p = transition(c0, ev('pause'), CFG);
    assert.equal(p.state, 'PAUSED');
    assert.equal(p.pausedFrom, from);
    assert.equal(p.count, 7);
    const r = transition(p, ev('resume'), CFG);
    assert.equal(r.state, from);
    assert.equal(r.pausedFrom, null);
    assert.equal(r.count, 7);
    assert.equal(r.cycles, 1);
  });
}

test('resume with null pausedFrom is ignored', () => {
  const c = ctxIn('PAUSED', { pausedFrom: null });
  assert.equal(transition(c, ev('resume'), CFG), c);
});

test('stop -> SUMMARY when training, IDLE otherwise', () => {
  const stoppable = STATES.filter((s) => TRANSITIONS[s].stop === 'STOP_TARGET');
  assert.equal(stoppable.length, 7);
  for (const s of stoppable) {
    const t = transition(ctxIn(s, { training: true, count: 5, cycles: 3 }), ev('stop'), CFG);
    assert.equal(t.state, 'SUMMARY', s);
    assert.equal(t.count, 0);
    assert.equal(t.cycles, 3, 'cycles preserved for summary');
    assert.equal(t.pausedFrom, null);
    const u = transition(ctxIn(s, { training: false, count: 5 }), ev('stop'), CFG);
    assert.equal(u.state, 'IDLE', s);
    assert.equal(u.pausedFrom, null);
  }
});

test('SUMMARY stop/start -> fresh IDLE context keeping mode/training', () => {
  for (const e of ['stop', 'start'] as CprEventType[]) {
    const c = transition(ctxIn('SUMMARY', { mode: 'untrained', training: true, cycles: 4, count: 3 }), ev(e), CFG);
    assert.deepEqual(c, initialContext('untrained', true));
  }
});

test('IDLE start resets counters', () => {
  const c = transition(ctxIn('IDLE', { count: 4, cycles: 2 }), ev('start'), CFG);
  assert.equal(c.state, 'CALL_FIRST');
  assert.equal(c.count, 0);
  assert.equal(c.cycles, 0);
});

test('full trained training session walkthrough', () => {
  let c = initialContext('trained', true);
  for (const e of ['start', 'callConfirmed', 'placed'] as CprEventType[]) c = transition(c, ev(e), CFG);
  assert.equal(c.state, 'COMPRESSING');
  for (let i = 0; i < 30; i++) c = transition(c, ev('beat'), CFG);
  assert.equal(c.state, 'BREATHS');
  c = transition(c, ev('switchDue'), CFG);
  assert.equal(c.state, 'SWITCH_PROMPT');
  c = transition(c, ev('switched'), CFG);
  c = transition(c, ev('stop'), CFG);
  assert.equal(c.state, 'SUMMARY');
  assert.equal(c.cycles, 1);
});
