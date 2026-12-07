/**
 * Beat clock (docs/PLAN.md §4).
 *
 * Pure, framework-agnostic metronome math. No Lens Studio APIs, no globals, no I/O,
 * no Date.now(): callers always pass the current time in milliseconds.
 *
 * Beats are scheduled from an anchor time: beat n happens at t0 + n * periodMs.
 * Beat times are never accumulated by repeatedly adding the period, so the clock
 * does not drift. The visual pulse and the optional click must both read this clock.
 *
 * The clock is a metronome the app controls. It does not detect or measure the
 * rescuer's compressions in any way.
 *
 * This module has no imports. BPM limits are passed in (wire them from
 * src/guidelines.ts: BPM_MIN, BPM_MAX, BPM_STEP).
 */

export interface BpmLimits {
  min: number;
  max: number;
  /** UX step for "faster" / "slower". Not a guideline value. */
  step: number;
}

export interface BeatClock {
  /** Anchor time in ms: beat 0 happens exactly at t0. */
  t0: number;
  /** Beats per minute; always already clamped to the limits it was created with. */
  bpm: number;
}

const MS_PER_MINUTE = 60000;

/**
 * Tolerance (in beats) for floating-point error in beatIndexAt. Without it,
 * nowMs === beatTime(t0, n, bpm) can floor to n - 1 (e.g. at 110 bpm the period
 * is not an exact float), which would make setBpm re-anchor onto a beat that has
 * already fired and play it twice.
 */
const BEAT_EPSILON = 1e-9;

/**
 * Clamp bpm into [limits.min, limits.max].
 * Non-finite bpm (NaN, Infinity, -Infinity) falls back to limits.min.
 */
export function clampBpm(bpm: number, limits: BpmLimits): number {
  if (!Number.isFinite(bpm)) return limits.min;
  if (bpm < limits.min) return limits.min;
  if (bpm > limits.max) return limits.max;
  return bpm;
}

/** Milliseconds between beats. Callers should pass a clamped, positive bpm. */
export function periodMs(bpm: number): number {
  return MS_PER_MINUTE / bpm;
}

/** Time of beat n (beat 0 is at t0). Computed directly, never accumulated. */
export function beatTime(t0: number, n: number, bpm: number): number {
  return t0 + n * periodMs(bpm);
}

/**
 * Index of the most recent beat at or before nowMs: floor((now - t0) / period).
 * Returns -1 before t0 (no beat has happened yet), and -1 for non-finite input.
 */
export function beatIndexAt(t0: number, nowMs: number, bpm: number): number {
  if (!Number.isFinite(t0) || !Number.isFinite(nowMs) || !Number.isFinite(bpm) || bpm <= 0) {
    return -1;
  }
  if (nowMs < t0) return -1;
  return Math.floor((nowMs - t0) / periodMs(bpm) + BEAT_EPSILON);
}

/** Time of the first beat strictly after nowMs on this clock (t0 itself if nowMs < t0). */
export function nextBeatTime(clock: BeatClock, nowMs: number): number {
  const index = beatIndexAt(clock.t0, nowMs, clock.bpm);
  return beatTime(clock.t0, index + 1, clock.bpm);
}

/** Create a clock whose beat 0 is at t0. bpm is clamped (non-finite -> limits.min). */
export function createClock(t0: number, bpm: number, limits: BpmLimits): BeatClock {
  return { t0, bpm: clampBpm(bpm, limits) };
}

/**
 * Change tempo without a jump or drift.
 *
 * The returned clock is re-anchored: its t0 is the previous clock's next beat after
 * nowMs, so the very next beat still lands where the user expects it, and every
 * beat after that follows the new period.
 *
 * Note: beat numbering restarts at 0 on the new clock (beatIndexAt is -1 until the
 * re-anchored beat arrives). Callers that remember the "last fired beat index" must
 * reset it to -1 when they swap in the new clock. The compression counter lives in
 * the state machine, not here, so it is unaffected.
 *
 * If the clamped bpm equals the current bpm, the same clock object is returned.
 */
export function setBpm(clock: BeatClock, nowMs: number, bpm: number, limits: BpmLimits): BeatClock {
  const next = clampBpm(bpm, limits);
  if (next === clock.bpm) return clock;
  return { t0: nextBeatTime(clock, nowMs), bpm: next };
}

/** Raise tempo by limits.step (clamped to limits.max), re-anchored at nowMs. */
export function faster(clock: BeatClock, nowMs: number, limits: BpmLimits): BeatClock {
  return setBpm(clock, nowMs, clock.bpm + limits.step, limits);
}

/** Lower tempo by limits.step (clamped to limits.min), re-anchored at nowMs. */
export function slower(clock: BeatClock, nowMs: number, limits: BpmLimits): BeatClock {
  return setBpm(clock, nowMs, clock.bpm - limits.step, limits);
}
