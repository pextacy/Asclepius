# PHASES — Asclepius delivery plan

Today: 2026-11-18 · Deadline **Dec 7, 2026 PT** (Istanbul **Dec 8, 01:00**) · target submit **Dec 7, 18:00
Istanbul**. This runs in parallel with other projects, so it is planned as ~1.5 focused days of work spread over
three weeks.

Owner rules: **no git commit/push without explicit approval** · **tests (LEAF) are written and run in the final
build phase** · **no `.env` files**.

---

## Phase 0 — Set up (Nov 18–21)

- [ ] Register on Devpost; join the SPECS Discord channel.
- [ ] Install Lens Studio (5.24, or 5.23.2), Node.js, Git; Lens Studio MCP; CLAD plugin.
- [ ] Install the skill pack: `npx skills add challengepost/learn-specs --all -y` (review what it installs).
- [ ] Watch the concept video and the build-session recording.
- [ ] Verify voice/keyword and hand-tracking support in the preview; record: `________`

**Exit:** a blank Lens opens in the preview through CLAD.

## Phase 1 — Plan with the skill pack (Nov 21–24)

- [ ] "Run the plan-lens skill"; answer its interview using `docs/PRD.md`; let it write `devpost/` docs.
- [ ] Reconcile the brief with `docs/PLAN.md` (state machine, constants, invariants).

**Exit:** design brief in `devpost/` approved by the owner.

## Phase 2 — Build through CLAD (Nov 24 – Dec 1)

- [ ] Call card + persistent 112 badge.
- [ ] Beat clock + metronome + counter (trained/untrained modes).
- [ ] Chest anchor by pinch + hands overlay.
- [ ] Switch timer, pause warning, AED cards.
- [ ] Voice commands (or pinch fallback).
- [ ] Training mode + session summary.

**Exit:** the full flow runs in the preview in under 3 minutes.

## Phase 3 — Review and polish (Dec 1–4)

- [ ] Post to `#devpost-learn-feedback` before the **Dec 3 Live Review**; apply feedback.
- [ ] Readability pass: type size, contrast, edge-of-view placement.

**Exit:** reviewers' points addressed.

## Phase 4 — Tests (final build phase) (Dec 4–5)

Per the owner, tests are written and run now, after the features exist.

- [ ] LEAF tests for the Lens flow (start → compress → switch → AED → stop).
- [ ] Unit tests for `state.ts` (every transition, invalid events ignored) and the beat clock (no drift over
      10 minutes, bpm bounds 100–120).
- [ ] Constants test: values match `guidelines.ts` sources.
- [ ] Fix failures until green.

**Exit:** all tests green.

## Phase 5 — Ship (Dec 5–7)

- [ ] Record the video (< 3 min) on a manikin or simulated scene.
- [ ] With owner approval: push the repo (public, or private shared with the two Devpost addresses) with Lens
      Studio project files and `devpost/` at the root.
- [ ] Description: what it does, who it's for, what we learned.
- [ ] Submit before Dec 8, 01:00 Istanbul.

---

## Video (< 3 min)

1. 15s: "Someone collapses. Your hands belong on their chest — not on your phone."
2. 20s: start card: Call 112, speaker on.
3. 60s: preview: pinch the chest → hands overlay; metronome at 110; counter; untrained continuous mode.
4. 30s: two minutes pass → SWITCH; voice "AED" → pad cards → resume.
5. 30s: design process: skill-pack brief, CLAD building it, what we changed after the live review.
6. 15s: who it's for; not a medical device; always call 112.

## Submission checklist

- [ ] YouTube video < 3 min (public) · [ ] repo with Lens Studio files + `devpost/` (approved) · [ ] private
  repo shared with testing@devpost.com and jholmes@devpost.com if private · [ ] description
