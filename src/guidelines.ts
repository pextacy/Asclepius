/*
 * guidelines.ts — single source of truth for guideline-derived content constants.
 *
 * Pure data. No imports, no Lens Studio APIs, no I/O. Erasable TypeScript only.
 *
 * SOURCES (checked 2026-11-18):
 *
 * [ERC-BLS-2025] Smyth MA, van Goor S, Hansen CM, et al., on behalf of the ERC Adult Basic Life
 *   Support Collaborators. "European Resuscitation Council Guidelines 2025 Adult Basic Life
 *   Support." Resuscitation 2025;215(Suppl 1):110771. doi:10.1016/j.resuscitation.2025.110771
 *   Read via the Resuscitation Council UK 2025 adult BLS guideline (published 27 Oct 2025),
 *   which reproduces the ERC recommendations word for word and cites the ERC paper:
 *   https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines
 *   The publisher full text (resuscitationjournal.com) returned HTTP 403 and could not be read.
 *
 * [AHA-BLS-2025] Kleinman ME, et al. "Part 7: Adult Basic Life Support: 2025 American Heart
 *   Association Guidelines for Cardiopulmonary Resuscitation and Emergency Cardiovascular Care."
 *   Circulation 2025;152(16_suppl_2):S448–S478. doi:10.1161/CIR.0000000000001369 (PMID 41122888)
 *   https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support
 *   Title, citation and abstract were confirmed through Europe PMC. Every AHA / ahajournals URL
 *   returned HTTP 403, so the recommendation text was NOT read first-hand. Where an AHA value is
 *   given below, it comes from secondary summaries and is labelled that way.
 *
 * [ILCOR-BLS-2025] "2025 International Consensus on Cardiopulmonary Resuscitation and Emergency
 *   Cardiovascular Care Science With Treatment Recommendations", Adult BLS chapter
 *   (© AHA, ERC, ILCOR). https://ilcor.org/uploads/BLS-2025-COSTR-Full-Chapter.pdf
 *   Read first-hand. This is the evidence base both ERC 2025 and AHA 2025 build on.
 *
 * Anything marked "UNVERIFIED — check" could not be confirmed from a 2025 primary text and has
 * to be checked by a human before release. Values are guideline TARGETS shown to the rescuer.
 * The app never detects or measures heart rhythm, breathing, compression depth or the
 * rescuer's actual compression rate.
 */

export interface GuidelineSource {
  value: string;
  source: string;
  section: string;
  url: string;
  note?: string;
}

/** Lower bound of the guideline compression rate (per minute). */
export const BPM_MIN = 100;
/** Upper bound of the guideline compression rate (per minute). */
export const BPM_MAX = 120;
/** Metronome default: the midpoint of the 100–120/min guideline range (a choice inside the range). */
export const BPM_DEFAULT = 110;
/** UX CHOICE, NOT A GUIDELINE VALUE: step size for the "faster"/"slower" metronome controls. */
export const BPM_STEP = 5;
/** Guideline compression depth, shown as text only (never measured). */
export const DEPTH_TEXT = "5–6 cm";
/** Compressions per cycle for trained rescuers (30:2). */
export const COMPRESSIONS_PER_CYCLE = 30;
/** Rescue breaths per cycle for trained rescuers (30:2). */
export const BREATHS_PER_CYCLE = 2;
/** Prompt to switch the person doing compressions, in seconds. */
export const SWITCH_SECS = 120;
/** Show a warning after a pause in compressions lasts this many seconds. */
export const PAUSE_WARN_SECS = 10;
/** Default emergency number (EU / Türkiye). Configurable by locale; not a resuscitation guideline value. */
export const EMERGENCY_NUMBER = "112";

export const GUIDELINES = {
  BPM_MIN,
  BPM_MAX,
  BPM_DEFAULT,
  BPM_STEP,
  DEPTH_TEXT,
  COMPRESSIONS_PER_CYCLE,
  BREATHS_PER_CYCLE,
  SWITCH_SECS,
  PAUSE_WARN_SECS,
  EMERGENCY_NUMBER,
} as const;

export type GuidelineName = keyof typeof GUIDELINES;

const ERC_URL =
  "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines";
const ERC_SRC =
  "European Resuscitation Council Guidelines 2025 Adult Basic Life Support (Resuscitation 2025;215 Suppl 1:110771), as reproduced in Resuscitation Council UK 2025 Adult basic life support guidelines";
const AHA_URL =
  "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support";
const ILCOR_URL = "https://ilcor.org/uploads/BLS-2025-COSTR-Full-Chapter.pdf";

export const GUIDELINE_SOURCES: Record<GuidelineName, GuidelineSource> = {
  BPM_MIN: {
    value: "100",
    source: ERC_SRC,
    section: "High-quality chest compressions",
    url: ERC_URL,
    note:
      'Confirmed (ERC): "Compress the chest at a rate of 100–120 min-1 with as few interruptions as possible." ' +
      "AHA 2025 Part 7 says the same per secondary summaries; AHA primary text not readable (HTTP 403).",
  },
  BPM_MAX: {
    value: "120",
    source: ERC_SRC,
    section: "High-quality chest compressions",
    url: ERC_URL,
    note: "Confirmed (ERC), same sentence as BPM_MIN.",
  },
  BPM_DEFAULT: {
    value: "110",
    source: ERC_SRC,
    section: "High-quality chest compressions",
    url: ERC_URL,
    note: "Not a guideline value in itself: the midpoint of the confirmed 100–120 min-1 range, picked as the metronome default.",
  },
  BPM_STEP: {
    value: "5",
    source: "Product UX choice (no guideline source)",
    section: "n/a",
    url: "",
    note: "UX CHOICE, NOT A GUIDELINE VALUE. Callers must clamp to BPM_MIN..BPM_MAX.",
  },
  DEPTH_TEXT: {
    value: "5–6 cm",
    source: ERC_SRC,
    section: "High-quality chest compressions",
    url: ERC_URL,
    note:
      'Confirmed (ERC): "Compress to a depth of at least 5 cm, but not more than 6 cm." ' +
      "AHA (secondary sources only): at least 2 in (5 cm), avoid more than 2.4 in (6 cm). Shown as text, never measured.",
  },
  COMPRESSIONS_PER_CYCLE: {
    value: "30",
    source: ERC_SRC,
    section: "Rescue breaths",
    url: ERC_URL,
    note:
      'Confirmed (ERC): "If you have been trained to provide rescue breaths, alternate 30 chest compressions with 2 rescue breaths." ' +
      "Also ILCOR 2025 CoSTR, Compression-Ventilation Ratio (BLS 2202): suggests 30:2 (unchanged from 2017). " +
      'For untrained rescuers ERC says: "perform continuous chest compressions without interruptions."',
  },
  BREATHS_PER_CYCLE: {
    value: "2",
    source: ERC_SRC,
    section: "Rescue breaths",
    url: ERC_URL,
    note: "Confirmed (ERC), same sentence as COMPRESSIONS_PER_CYCLE. Also ILCOR 2025 CoSTR BLS 2202.",
  },
  SWITCH_SECS: {
    value: "120",
    source:
      "Part 7: Adult Basic Life Support: 2025 AHA Guidelines for CPR and ECC (Circulation 2025;152:S448–S478)",
    section: "High-quality CPR: compressor rotation (exact heading not confirmed)",
    url: AHA_URL,
    note:
      "UNVERIFIED — check. Search excerpts of AHA 2025 Part 7 say switching compressors about every 2 min is reasonable, and the AHA 2025 adult cardiac arrest circular algorithm says " +
      '"Change compressor every 2 minutes, or sooner if fatigued"; neither could be opened (HTTP 403). ' +
      "The 2-min rescuer switch was not found in the ERC 2025 BLS text that could be read; the only ERC citation found was the 2021 edition. " +
      "ILCOR 2025 CoSTR, Duration of CPR Cycles (BLS 2212), suggests pausing every 2 min for rhythm assessment (a different topic). " +
      ILCOR_URL,
  },
  PAUSE_WARN_SECS: {
    value: "10",
    source: "No 2025 primary source confirmed",
    section: "n/a",
    url: ERC_URL,
    note:
      "UNVERIFIED — check. ERC 2025 says only \"as few interruptions as possible\". ILCOR 2025 CoSTR, Minimizing Pauses in Compressions (BLS 2504), " +
      "suggests pre-/post-shock pauses as short as possible and CPR fraction of at least 60%; it gives no 10-second figure. " +
      "A <10 s figure appears only on secondary training sites. Treat it as a UX warning threshold unless a 2025 primary source confirms it.",
  },
  EMERGENCY_NUMBER: {
    value: "112",
    source: "European single emergency number (EU) and Türkiye's national emergency number",
    section: "n/a (locale configuration, not a resuscitation guideline value)",
    url: "https://digital-strategy.ec.europa.eu/en/policies/112",
    note:
      'EU page verified 2026-11-19: "112 is the European emergency phone number, available everywhere in the EU, free of charge." Türkiye national use of 112 not separately verified against an official TR source. Keep configurable per locale. ERC 2025 guidance (RCUK edition, which uses 999) says to call for any unresponsive person and to put the phone on speaker.',
  },
};
