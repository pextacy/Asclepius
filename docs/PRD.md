# PRD — Asclepius: CPR with your hands free and your eyes up

| | |
|---|---|
| Hackathon | **Learn AR with SPECS — Round 2** (managed by Devpost) |
| Link | https://learn-specs.devpost.com/ (Round 1 moved to learn-specs-10-26.devpost.com) |
| Deadline | Dec 7, 2026 PT (Istanbul Dec 8, 01:00) |
| Prizes | 1st $1,250 · 2nd $750 · 3rd $500 (+ Devpost newsletter and social feature); every eligible submitter gets a Devpost Learn badge |
| Tracks | Single ranking — we target all four judging criteria |
| Name | *Asclepius* (Ἀσκληπιός): the Greek god of medicine and healing, whose rod is still the symbol of emergency medicine. Asclepius stands at your shoulder when you're the one who has to help. |

---

## 1. Problem

Out-of-hospital cardiac arrest is one of the most common causes of death. Survival depends on what happens in
the minutes before professionals arrive: **early, good-quality chest compressions** by a bystander. Guidelines
from resuscitation councils say bystander CPR can double or more the chance of survival (exact figures —
**verify** and cite ERC/AHA before quoting).

But most bystanders hesitate or do it poorly:

- They don't remember the **rate** (100–120 per minute) and drift slower as they tire.
- They forget **where to put their hands**, the **30:2** rhythm, or to **switch** every two minutes.
- Phone apps and dispatcher instructions require looking at a screen or holding a phone — while both hands are
  supposed to be on the chest.

This is exactly the situation the hackathon describes for good AR: the app must **share your view, draw in
the world, and leave your body free**.

## 2. Solution

| Feature | On SPECS |
|---|---|
| **Start card** | "Call 112 — speaker on" with one glance-confirm; then "Start" |
| **Metronome** | Visual pulse at 110/min (adjustable 100–120) + optional audio click |
| **Hands overlay** | Two-hand outline anchored on the centre of the chest (lower half of the sternum), placed by a pinch on the person's chest |
| **Cycle counter** | 1…30 then "2 breaths" (trained) or continuous count (untrained mode) |
| **Fatigue and switch** | Timer: "Switch rescuers" every 2:00; "push harder, 5–6 cm" reminders as text cues, not measurements |
| **AED cards** | When "AED" is said: big step cards (switch on, pads position image, stand clear), compressions resume prompt |
| **Hands-free control** | Voice words: start · pause · AED · switch · stop; pinch as fallback |
| **Training mode** | Same flow on a manikin with a session summary (rate held, pauses) — clearly labelled |

## 3. Users

| User | Moment | Asclepius gives |
|---|---|---|
| Untrained bystander | Panic, no idea of rhythm | Rhythm, hands position, continuous-compression mode |
| Trained first-aider | Fatigue, forgets switches | Cycle count, 2-minute switch timer, AED steps |
| Instructors and learners | Practice | Training mode on manikins |

## 4. Goals

- **G1** Working Lens in the preview: start → metronome → overlay → counter → switch timer → AED cards.
- **G2** Every interaction possible without hands (voice) or with one pinch.
- **G3** Readable at a glance while moving (large type, high contrast, minimal text).
- **G4** Planning docs from the skill pack in `devpost/`; built through CLAD + Lens Studio MCP.
- **G5** Video < 3 min showing the preview as it would feel on SPECS.

## 5. Judging alignment

| Criterion | Asclepius |
|---|---|
| Design | One complete flow for one critical moment; nothing floats like a website — content sits on the chest and at the edge of view |
| Technical implementation | CLAD + Lens Studio MCP build, world-anchored overlay, voice control, timers, LEAF tests |
| Innovation/Idea | AR used where phones physically can't be: hands on the chest, eyes on the person |
| Presentation | Manikin demo, before/after rhythm comparison, clear "who it's for" |

## 6. Safety and honesty

Not a medical device; training and assistance only; always "Call 112 / follow the dispatcher"; guideline values
cited; no detection claims; no recording. Demo uses a manikin or simulated scene.
