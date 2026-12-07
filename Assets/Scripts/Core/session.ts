/**
 * Training-mode session log (local only; nothing leaves the device).
 *
 * Records ONLY what the app itself controls or knows: metronome tempo changes,
 * pause/resume, switch prompts, AED steps, breaths phases, start/stop.
 * It does NOT and cannot measure the rescuer's actual compression rate, depth,
 * or anything about the patient. `bpmUsed` is the metronome tempo the app played,
 * not the rescuer's rate.
 *
 * Pure and immutable: every function returns a new value and never mutates input.
 * No Lens Studio APIs, no globals, no I/O, no Date.now(): times are passed in as ms.
 * This module has no imports.
 */

export type LogKind =
  | 'start'
  | 'stop'
  | 'bpm' // metronome tempo changed (bpm required)
  | 'pause'
  | 'resume'
  | 'switchPrompt' // app showed the "switch rescuer" prompt
  | 'switched' // user confirmed the switch
  | 'aedStart' // AED step cards shown (metronome not running)
  | 'aedStep'
  | 'aedDone'
  | 'breathsStart' // trained mode: breaths phase (metronome not counting compressions)
  | 'breathsDone';

export interface LogEvent {
  kind: LogKind;
  atMs: number;
  /** Metronome tempo; meaningful for 'start' and 'bpm'. */
  bpm?: number;
}

export interface SessionLog {
  startMs: number;
  events: readonly LogEvent[];
}

export interface PauseRecord {
  startMs: number;
  endMs: number;
  durationMs: number;
}

export interface SessionSummary {
  /** Session start to stop (first 'stop' event, else endMs). */
  durationMs: number;
  /**
   * Time the metronome was guiding compressions: duration minus pauses, AED, breaths and
   * switch-prompt phases. Create the log when compressions begin (PLACE_HANDS -> COMPRESSING)
   * so call/hand-placement time is not counted.
   */
  compressingMs: number;
  /** Number of pauses. */
  pauses: number;
  /** Each pause with its start, end and duration (same order as they happened). */
  pauseList: readonly PauseRecord[];
  totalPauseMs: number;
  longestPauseMs: number;
  /** Pauses lasting at least warnSecs (same threshold as timers.pauseWarning). */
  pausesOverWarn: number;
  /** Number of switch prompts the app showed. */
  switches: number;
  aedUsed: boolean;
  /** Distinct metronome tempos played, in order of first use. */
  bpmUsed: number[];
}

export function createLog(startMs: number): SessionLog {
  return { startMs, events: [] };
}

/**
 * Append an event, returning a new log. Events with a non-finite time, or a 'bpm'
 * event without a finite bpm, are ignored (the same log object is returned).
 */
export function logEvent(log: SessionLog, event: LogEvent): SessionLog {
  if (!Number.isFinite(event.atMs)) return log;
  const hasBpm = event.bpm !== undefined && Number.isFinite(event.bpm);
  if (event.kind === 'bpm' && !hasBpm) return log;
  const copy: LogEvent = hasBpm
    ? { kind: event.kind, atMs: event.atMs, bpm: event.bpm }
    : { kind: event.kind, atMs: event.atMs };
  return { startMs: log.startMs, events: [...log.events, copy] };
}

/** Duration of [from, to] clipped to [lo, hi]; never negative. */
function clipped(from: number, to: number, lo: number, hi: number): number {
  const a = Math.max(from, lo);
  const b = Math.min(to, hi);
  return b > a ? b - a : 0;
}

/**
 * Collect closed intervals opened by `openKind` and closed by `closeKind`.
 * Repeated opens while already open are ignored; an interval still open at the
 * end is closed at `endMs`.
 */
function intervals(
  events: readonly LogEvent[],
  openKind: LogKind,
  closeKind: LogKind,
  endMs: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let openAt: number | null = null;
  for (const e of events) {
    if (e.kind === openKind && openAt === null) {
      openAt = e.atMs;
    } else if (e.kind === closeKind && openAt !== null) {
      out.push([openAt, Math.max(openAt, e.atMs)]);
      openAt = null;
    }
  }
  if (openAt !== null) out.push([openAt, Math.max(openAt, endMs)]);
  return out;
}

/**
 * Summarise a session. warnSecs is the pause-warning threshold (wire from
 * guidelines PAUSE_WARN_SECS). Events are considered in time order (stable for ties);
 * events after the effective end are ignored.
 */
export function summarize(log: SessionLog, endMs: number, warnSecs: number): SessionSummary {
  const start = log.startMs;
  const sorted = log.events
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.atMs - b.e.atMs || a.i - b.i)
    .map((x) => x.e);

  const stopEvent = sorted.find((e) => e.kind === 'stop' && e.atMs >= start);
  const rawEnd = stopEvent !== undefined ? stopEvent.atMs : endMs;
  const end = Number.isFinite(rawEnd) ? Math.max(start, rawEnd) : start;
  const inRange = sorted.filter((e) => e.atMs >= start && e.atMs <= end);

  const pauses: PauseRecord[] = intervals(inRange, 'pause', 'resume', end).map(([a, b]) => ({
    startMs: a,
    endMs: b,
    durationMs: b - a,
  }));
  const totalPauseMs = pauses.reduce((sum, p) => sum + p.durationMs, 0);
  const longestPauseMs = pauses.reduce((m, p) => Math.max(m, p.durationMs), 0);
  const warnMs = Number.isFinite(warnSecs) ? warnSecs * 1000 : Infinity;
  const pausesOverWarn = pauses.filter((p) => p.durationMs >= warnMs).length;

  // Non-compressing time: pauses, AED phases, breaths phases, rescuer-switch prompts. Merge overlaps so
  // nothing is subtracted twice (e.g. a pause during AED steps).
  const blocked: Array<[number, number]> = [
    ...pauses.map((p): [number, number] => [p.startMs, p.endMs]),
    ...intervals(inRange, 'aedStart', 'aedDone', end),
    ...intervals(inRange, 'breathsStart', 'breathsDone', end),
    ...intervals(inRange, 'switchPrompt', 'switched', end),
  ].sort((a, b) => a[0] - b[0]);
  let blockedMs = 0;
  let curA = -Infinity;
  let curB = -Infinity;
  for (const [a, b] of blocked) {
    if (a > curB) {
      blockedMs += clipped(curA, curB, start, end);
      curA = a;
      curB = b;
    } else if (b > curB) {
      curB = b;
    }
  }
  blockedMs += clipped(curA, curB, start, end);

  const durationMs = end - start;
  const compressingMs = Math.max(0, durationMs - blockedMs);

  const bpmUsed: number[] = [];
  for (const e of inRange) {
    if (e.bpm !== undefined && Number.isFinite(e.bpm) && bpmUsed.indexOf(e.bpm) === -1) {
      bpmUsed.push(e.bpm);
    }
  }

  return {
    durationMs,
    compressingMs,
    pauses: pauses.length,
    pauseList: pauses,
    totalPauseMs,
    longestPauseMs,
    pausesOverWarn,
    switches: inRange.filter((e) => e.kind === 'switchPrompt').length,
    aedUsed: inRange.some((e) => e.kind === 'aedStart' || e.kind === 'aedStep' || e.kind === 'aedDone'),
    bpmUsed,
  };
}

/**
 * Time-weighted average of the metronome tempo the app played (the "average set rate"
 * on the training summary). Only the app's own tempo setting is averaged; this is not
 * the rescuer's rate. Tempo comes from 'start' / 'bpm' events (piecewise constant from
 * each event to the next); time before the first tempo event uses defaultBpm.
 * The window is [log.startMs, first 'stop' or endMs]. Returns defaultBpm for an empty window.
 */
export function averageBpm(log: SessionLog, endMs: number, defaultBpm: number): number {
  const start = log.startMs;
  const sorted = log.events
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.atMs - b.e.atMs || a.i - b.i)
    .map((x) => x.e);
  const stopEvent = sorted.find((e) => e.kind === 'stop' && e.atMs >= start);
  const rawEnd = stopEvent !== undefined ? stopEvent.atMs : endMs;
  const end = Number.isFinite(rawEnd) ? Math.max(start, rawEnd) : start;
  if (end <= start) return defaultBpm;

  let current = defaultBpm;
  let cursor = start;
  let weighted = 0;
  for (const e of sorted) {
    if (e.bpm === undefined || !Number.isFinite(e.bpm)) continue;
    if (e.kind !== 'start' && e.kind !== 'bpm') continue;
    const at = Math.min(Math.max(e.atMs, start), end);
    weighted += current * (at - cursor);
    cursor = at;
    current = e.bpm;
  }
  weighted += current * (end - cursor);
  return weighted / (end - start);
}
