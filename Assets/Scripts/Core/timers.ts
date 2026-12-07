// Pure timer helpers. Time is always passed in (ms); no clock reads, no imports.
// switchSecs / warnSecs come from GUIDELINES (SWITCH_SECS = 120, PAUSE_WARN_SECS = 10).

function nonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Ms left until the rescuer-switch prompt; never negative. */
export function switchRemainingMs(compressingElapsedMs: number, switchSecs: number): number {
  return Math.max(0, nonNeg(switchSecs) * 1000 - nonNeg(compressingElapsedMs));
}

/** True once compressing time reaches the switch interval. */
export function isSwitchDue(compressingElapsedMs: number, switchSecs: number): boolean {
  return nonNeg(compressingElapsedMs) >= nonNeg(switchSecs) * 1000;
}

/** True once a pause has lasted at least warnSecs (show red "resume"). */
export function pauseWarning(pausedMs: number, warnSecs: number): boolean {
  return nonNeg(pausedMs) >= nonNeg(warnSecs) * 1000;
}

/**
 * Format ms as M:SS, rounding UP to whole seconds so a countdown shows "0:01"
 * until it truly reaches zero. Never negative. 120000 -> "2:00", 9000 -> "0:09".
 */
export function formatMMSS(ms: number): string {
  const totalSecs = Math.ceil(nonNeg(ms) / 1000);
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return m + ':' + (s < 10 ? '0' + s : String(s));
}
