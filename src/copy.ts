/**
 * copy.ts — every UI string the Lens shows, in one place.
 *
 * Pure data + pure helpers. No Lens Studio APIs, no imports, no I/O.
 * Erasable TypeScript only (no enums / namespaces / parameter properties).
 *
 * Rules enforced by this module's shape (tests come in the final phase):
 * - Any string shown during COMPRESSING / BREATHS / SWITCH_PROMPT / PAUSED is
 *   at most 4 words (after placeholder substitution). Those keys are listed in
 *   DURING_COMPRESSION_KEYS.
 * - No string contains any FORBIDDEN_TERMS: the Lens never claims to detect or
 *   measure heartbeat, breathing, depth or the rescuer's compressions.
 * - The emergency call always comes first; no copy suggests delaying it.
 * - Guideline values (number, depth, breaths) are passed in as parameters by
 *   the caller (from guidelines.ts) rather than hard-coded here.
 *
 * Placeholders use {name} and are filled with fillTemplate().
 * Word counting: dashes and other punctuation-only tokens are not words.
 */

export type ColorHint = 'red' | 'white';

export const COPY = {
  // ---- Start card (IDLE) ----------------------------------------------------
  appTitle: 'CPR Coach',
  startCallFirst: 'Call {number} first',
  startNotMedicalDevice: 'Not a medical device',
  startPurpose: 'Guidance and training aid only',
  startFollowDispatcher: 'Always follow the dispatcher',
  startDataNote: 'No data leaves this device',
  startButton: 'Start',
  startVoiceHint: 'Say "start" or pinch',
  modeTrained: 'Trained: {compressions} and {breaths}',
  modeUntrained: 'Untrained: hands only',
  trainingLabel: 'TRAINING',
  trainingNote: 'Practice on a manikin only',

  // ---- Call card (CALL_FIRST) + persistent badge ----------------------------
  callCardTitle: 'Call {number} — speaker on',
  callCardBody: 'Follow the dispatcher',
  callConfirmButton: 'Called — continue',
  callConfirmHint: 'Keep the call on speaker',
  callBadge: 'Call {number}',

  // ---- Hand placement (PLACE_HANDS) -----------------------------------------
  placeHandsTitle: 'Hands on chest centre',
  placeHandsBody: 'Lower half of breastbone',
  placeHandsArms: 'Arms straight, shoulders above',
  placeHandsHint: 'Pinch when hands placed',

  // ---- Compressing (COMPRESSING) — max 4 words each -------------------------
  compressTitle: 'Push hard, push fast',
  compressDepth: 'Push {depth} deep',
  compressRecoil: 'Let chest rise fully',
  compressKeepGoing: 'Keep pushing',
  compressVoiceHint: 'Say pause, AED, switch',
  cycleLabel: 'Cycle {n}',
  tempoLabel: '{bpm} per minute',
  tempoFaster: 'Faster',
  tempoSlower: 'Slower',
  switchCountdown: 'Switch in {time}',

  // ---- Breaths (BREATHS, trained mode) — max 4 words each -------------------
  breathsTitle: 'Give {n} breaths',
  breathsTilt: 'Tilt head, lift chin',
  breathsWatch: 'Watch chest rise',
  breathsResume: 'Then push again',

  // ---- Switch prompt (SWITCH_PROMPT) — max 4 words each ---------------------
  switchTitle: 'SWITCH',
  switchBody: 'Swap rescuers now',
  switchKeepShort: 'Keep pauses short',
  switchHint: 'Say "switch" when done',

  // ---- Paused (PAUSED) — max 4 words each -----------------------------------
  pausedTitle: 'Paused',
  pausedTimer: 'Paused {time}',
  pausedResumeHint: 'Say "resume" to continue',
  pausedWarning: 'Resume compressions now',

  // ---- AED step cards (AED_STEPS) -------------------------------------------
  aedTitle: 'AED steps',
  aedStepSwitchOn: 'Switch on the AED',
  aedStepAttachPads: 'Attach pads as pictured',
  aedStepFollowPrompts: 'Follow the AED prompts',
  aedStepStandClear: 'Everyone stand clear',
  aedStepResume: 'Resume compressions now',
  aedStepCounter: 'Step {n} of {total}',
  aedNextHint: 'Pinch for next step',

  // ---- Stop / summary (SUMMARY, training mode) ------------------------------
  stoppedTitle: 'Stopped',
  summaryTitle: 'Training summary',
  summaryDisclaimer: 'App timings only, not your technique',
  summaryDuration: 'Session time',
  summaryCompressing: 'Time in compression phase',
  summaryPauses: 'Pauses',
  summaryTotalPause: 'Total pause time',
  summaryLongestPause: 'Longest pause',
  summaryPausesOver: 'Pauses over {secs} s',
  summarySwitches: 'Rescuer switches',
  summaryAedUsed: 'AED steps used',
  summaryBpmUsed: 'Metronome tempo used',
  summaryYes: 'Yes',
  summaryNo: 'No',
  summaryPracticeAgain: 'Practice again',
  summaryDone: 'Done',
  summaryAvgBpm: 'Average set tempo',

  // ---- SPECS Lens (devpost/design-brief.md) ----------------------------------
  // Call / mode cards (shown before compressions start).
  calledButton: 'Called',
  trainingTag: 'TRAINING — not a medical device',
  modeCardTitle: 'Choose mode',
  modeTrainedButton: 'Trained ({compressions}:{breaths})',
  modeUntrainedButton: 'Not trained (continuous)',
  demoSwitchOff: 'Demo: switch every {secs} s — off',
  demoSwitchOn: 'Demo: switch every {secs} s — on',
  pinchChestHint: 'Pinch the chest',
  // Control dock — max 4 words each (visible during compressions).
  dockPause: 'Pause',
  dockResume: 'Resume',
  dockAed: 'AED',
  dockSwitch: 'Switch',
  dockStop: 'Stop',
  pushHardCue: 'Push hard, {depth}',
  // AED cards (brief: four cards, one at a time).
  aedCardSwitchOn: 'Switch the AED on',
  aedCardPads: 'Pads: upper right chest, lower left side',
  aedCardStandClear: "Stand clear — don't touch",
  aedCardResume: 'Resume compressions',
  aedNextButton: 'Next',
  // Polish pass (2026-12-06): flow steps and mode explanations.
  flowStep: 'Step {n} of {total}',
  modeTrainedSub: '{compressions} compressions, then {breaths} breaths',
  modeUntrainedSub: 'Hands only, nonstop',
  summaryEyebrow: 'Session complete',
} as const;

export type CopyKey = keyof typeof COPY;

/**
 * Keys whose strings may appear while the rescuer is compressing, giving
 * breaths, switching or paused. Each must be <= MAX_WORDS_DURING_COMPRESSION
 * words. The persistent emergency badge is included because it stays visible.
 */
export const DURING_COMPRESSION_KEYS: readonly CopyKey[] = [
  'callBadge',
  'trainingLabel',
  // COMPRESSING
  'compressTitle',
  'compressDepth',
  'compressRecoil',
  'compressKeepGoing',
  'compressVoiceHint',
  'cycleLabel',
  'tempoLabel',
  'tempoFaster',
  'tempoSlower',
  'switchCountdown',
  // BREATHS
  'breathsTitle',
  'breathsTilt',
  'breathsWatch',
  'breathsResume',
  // SWITCH_PROMPT
  'switchTitle',
  'switchBody',
  'switchKeepShort',
  'switchHint',
  // PAUSED
  'pausedTitle',
  'pausedTimer',
  'pausedResumeHint',
  'pausedWarning',
  // SPECS Lens control dock + cue
  'dockPause',
  'dockResume',
  'dockAed',
  'dockSwitch',
  'dockStop',
  'pushHardCue',
];

export const MAX_WORDS_DURING_COMPRESSION = 4;

/** AED step cards in display order. */
export const AED_STEP_KEYS: readonly CopyKey[] = [
  'aedStepSwitchOn',
  'aedStepAttachPads',
  'aedStepFollowPrompts',
  'aedStepStandClear',
  'aedStepResume',
];

/** AED step cards shown by the SPECS Lens (devpost/design-brief.md: four cards). */
export const AED_CARD_KEYS: readonly CopyKey[] = [
  'aedCardSwitchOn',
  'aedCardPads',
  'aedCardStandClear',
  'aedCardResume',
];

/**
 * Lower-case substrings that no copy string may contain. The Lens only gives
 * timing and steps; it never senses the patient or the rescuer.
 */
export const FORBIDDEN_TERMS: readonly string[] = [
  'detect',
  'detected',
  'detecting',
  'measured',
  'measuring',
  'diagnos',
  'heartbeat',
  'heart rate',
  'pulse found',
  'pulse detected',
  'breathing detected',
  'your rate',
  'your depth',
  'depth reached',
  'wait before calling',
  'call later',
];

/** Keys drawn in red. Everything else is white. */
const RED_KEYS: readonly CopyKey[] = [
  'startCallFirst',
  'callBadge',
  'callCardTitle',
  'switchTitle',
  'pausedWarning',
];

function buildColorHints(): Record<CopyKey, ColorHint> {
  const out = {} as Record<CopyKey, ColorHint>;
  const keys = Object.keys(COPY) as CopyKey[];
  for (let i = 0; i < keys.length; i++) {
    out[keys[i]] = RED_KEYS.indexOf(keys[i]) >= 0 ? 'red' : 'white';
  }
  return out;
}

/** Colour per key: red only for the emergency number and SWITCH. */
export const COPY_COLOR_HINTS: Record<CopyKey, ColorHint> = buildColorHints();

// ---- Helpers ----------------------------------------------------------------

export type TemplateVars = Record<string, string | number>;

/** Replace {name} placeholders. Unknown placeholders are left as-is. */
export function fillTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{(\w+)\}/g, (match: string, name: string) => {
    const v = vars[name];
    return v === undefined ? match : String(v);
  });
}

/** Count words; tokens with no letter or digit (e.g. "—") are not words. */
export function countWords(text: string): number {
  const tokens = text.trim().split(/\s+/);
  let n = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (/[A-Za-z0-9]/.test(tokens[i])) n++;
  }
  return n;
}

/** True if text contains any FORBIDDEN_TERMS (case-insensitive). */
export function containsForbiddenTerm(text: string): boolean {
  const lower = text.toLowerCase();
  for (let i = 0; i < FORBIDDEN_TERMS.length; i++) {
    if (lower.indexOf(FORBIDDEN_TERMS[i]) >= 0) return true;
  }
  return false;
}

export function callCardTitle(number: string): string {
  return fillTemplate(COPY.callCardTitle, { number });
}

/** Start card (IDLE): the very first screen already tells the user to call. */
export function startCallFirst(number: string): string {
  return fillTemplate(COPY.startCallFirst, { number });
}

/** compressions / breaths come from guidelines (COMPRESSIONS_PER_CYCLE, BREATHS_PER_CYCLE). */
export function modeTrainedLabel(compressions: number, breaths: number): string {
  return fillTemplate(COPY.modeTrained, { compressions, breaths });
}

export function callBadge(number: string): string {
  return fillTemplate(COPY.callBadge, { number });
}

/** depthText comes from guidelines (e.g. "5–6 cm"). */
export function depthHint(depthText: string): string {
  return fillTemplate(COPY.compressDepth, { depth: depthText });
}

/** breaths comes from guidelines (BREATHS_PER_CYCLE). */
export function breathsTitle(breaths: number): string {
  return fillTemplate(COPY.breathsTitle, { n: breaths });
}

export function cycleLabel(cycle: number): string {
  return fillTemplate(COPY.cycleLabel, { n: cycle });
}

/** Metronome tempo the app is playing — not the rescuer's rate. */
export function tempoLabel(bpm: number): string {
  return fillTemplate(COPY.tempoLabel, { bpm: Math.round(bpm) });
}

/** mmss is pre-formatted by the caller (timers.formatMMSS). */
export function switchCountdown(mmss: string): string {
  return fillTemplate(COPY.switchCountdown, { time: mmss });
}

export function pausedTimer(mmss: string): string {
  return fillTemplate(COPY.pausedTimer, { time: mmss });
}

export function aedStepCounter(step: number, total: number): string {
  return fillTemplate(COPY.aedStepCounter, { n: step, total });
}

/** warnSecs comes from guidelines (PAUSE_WARN_SECS). */
export function summaryPausesOver(warnSecs: number): string {
  return fillTemplate(COPY.summaryPausesOver, { secs: warnSecs });
}

/** Push-hard cue shown under the counter; depthText from guidelines (DEPTH_TEXT). */
export function pushHardCue(depthText: string): string {
  return fillTemplate(COPY.pushHardCue, { depth: depthText });
}

export function modeTrainedButton(compressions: number, breaths: number): string {
  return fillTemplate(COPY.modeTrainedButton, { compressions, breaths });
}

export function demoSwitchLabel(on: boolean, secs: number): string {
  return fillTemplate(on ? COPY.demoSwitchOn : COPY.demoSwitchOff, { secs });
}

/** "Step 2 of 3" eyebrow on the pre-CPR cards (call → mode → hands). */
export function flowStep(n: number, total: number): string {
  return fillTemplate(COPY.flowStep, { n, total });
}

/** Explanation under the trained-mode button. */
export function modeTrainedSub(compressions: number, breaths: number): string {
  return fillTemplate(COPY.modeTrainedSub, { compressions, breaths });
}
