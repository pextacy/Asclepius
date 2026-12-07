# PLAN — Asclepius technical design

SPECS / Lens Studio component names marked **verify** must be confirmed with the skill pack, CLAD and the
Lens Studio docs in Phase 0.

## 1. Build pipeline (mandated)

```
idea → Devpost Learn skill pack ("Run the plan-lens skill") → devpost/ planning docs (design brief)
     → coding agent (Claude Code) → CLAD plugin + Lens Studio MCP → Lens Studio project
     → Lens Studio preview (SPECS simulation) → LEAF tests (final phase) → video
```

## 2. Scene structure

| Object | Purpose |
|---|---|
| `CallCard` | head-locked card at start; persistent small "112" badge afterwards |
| `ChestAnchor` | world anchor set by pinch on the person's chest (or manikin) |
| `HandsOverlay` | two-hand outline + centre marker on `ChestAnchor` |
| `Metronome` | pulsing ring at the edge of view, synced to the beat clock |
| `Counter` | large numeral 1–30 near `ChestAnchor`, then "2 breaths" card (trained mode) |
| `SwitchTimer` | 2:00 countdown at the edge of view; full-width "SWITCH" at zero |
| `AEDCards` | step cards on voice "AED" |
| `VoiceController` | keyword commands → state machine events |
| `SessionLog` | training mode only: beats, pauses, switches (local) |

## 3. State machine

```
IDLE → CALL_FIRST → PLACE_HANDS → COMPRESSING ⇄ BREATHS (trained mode only)
                                    │  every 120 s → SWITCH_PROMPT → COMPRESSING
                                    │  "AED"      → AED_STEPS → COMPRESSING
                                    │  "pause"    → PAUSED (red "resume" after 10 s)
                                    └  "stop"     → SUMMARY (training) / IDLE
```

Pure transition table in `src/state.ts` (deterministic; events: `start, placed, beat, cycleDone, breathsDone,
switchDue, aed, aedDone, pause, resume, stop`).

## 4. Beat clock

Single clock: `period_ms = 60000 / bpm`, `bpm ∈ [100, 120]`, default 110. Beats are scheduled from a start time
(`t0 + n·period`) to avoid drift; visual pulse and optional click both read the same clock. Counter increments
on each beat; after 30 → `cycleDone` (trained) or continue (untrained, continuous mode).

## 5. Interaction

- Voice keywords (Lens voice/keyword features — **verify** availability in SPECS preview): start, pause,
  resume, AED, switch, stop, faster, slower.
- Pinch (hand tracking — **verify** component) to place `ChestAnchor` and as fallback for start/stop.
- No small buttons; no text longer than 4 words during compressions.

## 6. Visual design

High-contrast, large numerals, minimal colour coding (white numbers, red only for "112" and "SWITCH"), content
at the edge of view except the hands overlay. Readable while the head moves with compressions.

## 7. Content constants (`src/guidelines.ts`)

| Constant | Value | Source |
|---|---|---|
| `BPM_MIN` / `BPM_MAX` / `BPM_DEFAULT` | 100 / 120 / 110 | ERC/AHA adult BLS |
| `DEPTH_TEXT` | "5–6 cm" | ERC/AHA |
| `RATIO` | 30:2 (trained) · continuous (untrained) | ERC/AHA |
| `SWITCH_SECS` | 120 | ERC/AHA |
| `PAUSE_WARN_SECS` | 10 | minimise interruptions |
| Emergency number | 112 (TR/EU) — configurable | |

## 8. Risks

| Risk | Mitigation |
|---|---|
| Voice not available in preview | Pinch fallback; show voice in video as planned SPECS interaction |
| World anchor jitter | Re-anchor with one pinch; overlay is a guide, not a measurement |
| Medical sensitivity | Guideline-only content, no detection claims, "not a medical device" |
| Lens Studio 5.24 sign-in issue | Use 5.23.2 as the event page advises |
