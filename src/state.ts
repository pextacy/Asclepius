// Pure CPR session state machine (docs/PLAN.md §3).
// Framework-agnostic: no Lens Studio APIs, no I/O, no clock reads, no imports.
// The app guides the rescuer with a metronome; it never detects or measures
// compressions, breathing or heartbeat. Events come from the app itself
// (voice keyword, pinch, beat clock, timers).

export type State =
  | 'IDLE'
  | 'CALL_FIRST'
  | 'PLACE_HANDS'
  | 'COMPRESSING'
  | 'BREATHS'
  | 'SWITCH_PROMPT'
  | 'AED_STEPS'
  | 'PAUSED'
  | 'SUMMARY';

export type Mode = 'trained' | 'untrained';

export type CprEvent =
  | { type: 'start' }
  | { type: 'callConfirmed' }
  | { type: 'placed' }
  | { type: 'beat' }
  | { type: 'cycleDone' }
  | { type: 'breathsDone' }
  | { type: 'switchDue' }
  | { type: 'switched' }
  | { type: 'aed' }
  | { type: 'aedDone' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' };

export type CprEventType = CprEvent['type'];

export interface CprContext {
  state: State;
  mode: Mode;
  /** Training mode: on stop, show the local SUMMARY instead of returning to IDLE. */
  training: boolean;
  /** Metronome beats prompted in the current cycle (app-generated, not measured). */
  count: number;
  /** Completed 30:2 cycles (trained mode only). */
  cycles: number;
  /** State to return to on 'resume'; non-null only while PAUSED. */
  pausedFrom: State | null;
}

export interface MachineConfig {
  /** Pass GUIDELINES.COMPRESSIONS_PER_CYCLE (30). */
  compressionsPerCycle: number;
}

/**
 * Special targets resolved at runtime:
 *  - 'RESUME'      -> ctx.pausedFrom
 *  - 'STOP_TARGET' -> 'SUMMARY' if ctx.training else 'IDLE'
 *  - 'SAME'        -> stay in current state (with possible count logic)
 */
export type TransitionTarget = State | 'RESUME' | 'STOP_TARGET' | 'SAME';

export type TransitionTable = {
  readonly [S in State]: { readonly [E in CprEventType]?: TransitionTarget };
};

/** Allowed (state, eventType) -> next state. Anything absent is ignored. */
export const TRANSITIONS: TransitionTable = {
  IDLE: { start: 'CALL_FIRST' },
  CALL_FIRST: { callConfirmed: 'PLACE_HANDS', stop: 'STOP_TARGET' },
  PLACE_HANDS: { placed: 'COMPRESSING', aed: 'AED_STEPS', stop: 'STOP_TARGET' },
  COMPRESSING: {
    placed: 'SAME', // re-anchor hands; keeps state and count
    beat: 'SAME', // count logic in transition(); may go to BREATHS in trained mode
    cycleDone: 'BREATHS', // trained mode only (guarded in transition())
    switchDue: 'SWITCH_PROMPT',
    aed: 'AED_STEPS',
    pause: 'PAUSED',
    stop: 'STOP_TARGET',
  },
  BREATHS: {
    breathsDone: 'COMPRESSING',
    switchDue: 'SWITCH_PROMPT',
    aed: 'AED_STEPS',
    pause: 'PAUSED',
    stop: 'STOP_TARGET',
  },
  SWITCH_PROMPT: {
    switched: 'COMPRESSING',
    aed: 'AED_STEPS',
    pause: 'PAUSED',
    stop: 'STOP_TARGET',
  },
  AED_STEPS: { aedDone: 'COMPRESSING', stop: 'STOP_TARGET' },
  PAUSED: { resume: 'RESUME', stop: 'STOP_TARGET' },
  SUMMARY: { stop: 'IDLE', start: 'IDLE' },
};

export function initialContext(mode: Mode, training: boolean): CprContext {
  return { state: 'IDLE', mode, training, count: 0, cycles: 0, pausedFrom: null };
}

/** Look up the raw table target; null if the event is not allowed in this state. */
export function lookupTransition(state: State, eventType: CprEventType): TransitionTarget | null {
  const row = TRANSITIONS[state];
  const target = row[eventType];
  return target === undefined ? null : target;
}

/**
 * Pure transition. Returns a NEW context on a valid event, or the SAME ctx
 * object (reference-equal) when the event is ignored.
 */
export function transition(ctx: CprContext, event: CprEvent, config: MachineConfig): CprContext {
  const target = lookupTransition(ctx.state, event.type);
  if (target === null) return ctx;

  // Mode guards.
  if (event.type === 'cycleDone' && ctx.mode !== 'trained') return ctx;

  // Beat counting while COMPRESSING.
  if (event.type === 'beat') {
    const next = ctx.count + 1;
    const perCycle = config.compressionsPerCycle;
    if (ctx.mode === 'trained' && perCycle > 0 && next >= perCycle) {
      return { ...ctx, state: 'BREATHS', count: 0, cycles: ctx.cycles + 1 };
    }
    return { ...ctx, count: next };
  }

  if (target === 'SAME') {
    // 'placed' re-anchor while COMPRESSING: state unchanged. Return a new object
    // so callers can see the event was accepted (count is kept).
    return { ...ctx };
  }

  if (target === 'RESUME') {
    if (ctx.pausedFrom === null) return ctx;
    return { ...ctx, state: ctx.pausedFrom, pausedFrom: null };
  }

  if (target === 'STOP_TARGET') {
    return {
      ...ctx,
      state: ctx.training ? 'SUMMARY' : 'IDLE',
      count: 0,
      pausedFrom: null,
    };
  }

  switch (event.type) {
    case 'placed': // PLACE_HANDS -> COMPRESSING
    case 'switched': // SWITCH_PROMPT -> COMPRESSING, new rescuer starts a fresh cycle
      return { ...ctx, state: target, count: 0 };
    case 'cycleDone': // manual end of cycle (trained): counts as a completed cycle
      return { ...ctx, state: target, count: 0, cycles: ctx.cycles + 1 };
    case 'breathsDone':
    case 'aedDone': // after AED steps, compressions resume with a fresh cycle count
      return { ...ctx, state: target, count: 0 };
    case 'pause':
      return { ...ctx, state: target, pausedFrom: ctx.state };
    default:
      if (ctx.state === 'SUMMARY') {
        // SUMMARY -> IDLE: fresh session context, same mode/training.
        return initialContext(ctx.mode, ctx.training);
      }
      if (ctx.state === 'IDLE' && event.type === 'start') {
        return { ...ctx, state: target, count: 0, cycles: 0, pausedFrom: null };
      }
      return { ...ctx, state: target };
  }
}
