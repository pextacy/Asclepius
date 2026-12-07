---
status: approved
---

# Design brief: Asclepius

<!-- Drafted by the agent from the owner's docs/PRD.md and docs/PLAN.md at the owner's request (no interview). Values the owner did not write down are marked (default). -->

## The one spatial moment
You kneel next to someone who has collapsed (in the demo, a manikin on the floor), hands locked on the centre of the chest. Looking down at your hands you see a two-hand outline on the lower half of the sternum, a ring that pulses at 110/min around it, and a big count of 1…30 just above it, so you keep the rhythm without ever looking at a phone. Every two minutes it tells you to switch rescuers, and when someone brings an AED, step cards walk you through it.

## Why it belongs on glasses
- Uses: draws in the world (the overlay sits on the chest) and leaves your body free (both hands stay on the chest, eyes stay on the person).
- Why it's better than the phone or laptop version: a phone app or dispatcher call needs a hand or a look at a screen. During CPR both hands have to be on the chest, and the rescuer needs to keep watching the person.

## Product or overlay
- Type: overlay. It responds to a real person's chest.
- What the real version would sense: nothing is detected. The rescuer marks the chest with one pinch. The app never measures rhythm, breathing, depth or rate; everything it shows is a guideline target.
- Stand-in for the preview: a virtual adult CPR manikin (torso and head, real size, about 85 cm long (default)) lying on the floor of the preview room, about 1 m in front of the start position (default). Pinching its chest is the "place hands" step. The manikin is clearly a training manikin, not a realistic person.

## Where things live
- Where the user is looking during the main task: down at the chest of the manikin on the floor, about 1 m away and well below eye level.
- Call card: at the start, 70 cm in front of the user and 15 cm below eye level (default), about 30 × 18 cm. Shows "Call 112 — speaker on" in red and a big "Called" button. After that it shrinks into a small red "112" badge next to the counter.
- Mode card: right after the call card, at the same spot. Two big buttons: "Trained (30:2)" and "Not trained (continuous)" (default).
- Hands overlay: two-hand outline plus a centre dot, lying flat on the manikin's chest where it was pinched, about 18 × 12 cm (default), light colours.
- Metronome ring: a ring around the hands overlay, about 25 cm across (default), pulsing on every beat at 110/min (100–120 adjustable). An audio click on each beat, on by default (default).
- Counter: large white numerals, about 10 cm tall (default), floating 15 cm above the chest and turned toward the user. Trained mode: 1…30, then a "2 breaths" card, then back to 1. Untrained mode: 1…30 wrapping around with no breath pause.
- Switch timer: small 2:00 countdown under the counter. At 0:00 a large red "SWITCH" card appears at the same spot.
- Control dock: a short row of big buttons (about 6 cm each (default)) on the floor-side edge, 20 cm to the user's side of the chest: Pause/Resume, AED, Switch, Stop, Slower, Faster.
- AED cards: one at a time, 30 × 20 cm, about 60 cm above the manikin's chest, angled toward the user (default): 1 "Switch the AED on", 2 "Pads: upper right chest, lower left side" with a simple pad-position picture, 3 "Stand clear — don't touch", 4 "Resume compressions". A big "Next" button on each card.
- Summary card (training mode): after Stop, 70 cm in front at eye level minus 15 cm (default): average set rate, number of pauses, longest pause, switches.

## Hands and input
- Confirm the call: pinch "Called" on the call card.
- Choose mode: pinch one of the two mode buttons.
- Place hands: pinch on the manikin's chest. Pinching again moves the overlay there (re-anchor).
- Pause, resume, AED, switch, stop, slower, faster: pinch the matching big button on the control dock.
- AED steps: pinch "Next" on each card.
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: keywords start, pause, resume, AED, switch, stop, faster, slower, each with the matching button above. Saying "switch" before 2:00 restarts the timer early (default). Voice may not work in the preview, so the demo runs on buttons and voice is shown as the planned glasses interaction.

## When things show
- Call card: shows at start, shrinks into the 112 badge once "Called" is pinched.
- Mode card: shows after the call card, hides once a mode is picked.
- "Pinch the chest" hint: a small arrow and text over the manikin until the chest is placed.
- Hands overlay, ring, counter, timer and 112 badge: show from placement until Stop.
- "Push hard, 5–6 cm" text cue: shows under the counter for 3 s every 30 s (default), as a reminder, not a measurement.
- "2 breaths" card (trained only): after count 30, for about 5 s (default) or until "Resume" is pinched (default), then counting starts again.
- SWITCH card: shows at every 2:00; hides when "Switch" is pinched or after 10 s (default); the timer restarts.
- Pause: the ring and counter freeze and turn grey. After 10 s a red "Resume compressions" banner appears in the same spot.
- AED cards: show when "AED" is pinched or said, one at a time; counting is paused, with no pause warning during the AED steps (default); after the last card, compressions resume.
- Summary card: shows after Stop in training mode; pinching "Start" there starts a new session in one step (default).
- Training mode label: a small "TRAINING — not a medical device" tag on the call card and the summary (default).
- If something needs attention out of view: the SWITCH card and the pause banner come with a short chime (default); everything sits around the chest, which the user is already looking at.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. At start the call card shows "Call 112 — speaker on"; pinching "Called" turns it into a small "112" badge, and the mode card appears.
2. After picking a mode, pinching the manikin's chest places the two-hand outline there, and the ring starts pulsing at 110 beats per minute with the counter going up one per beat.
3. In trained mode, after 30 the counter shows "2 breaths" and then starts again at 1; in untrained mode it goes from 30 back to 1 without stopping.
4. With the switch timer shortened for the demo, a red "SWITCH" card appears when it reaches 0:00, and pinching "Switch" restarts the timer.
5. Pinching "AED" pauses counting and shows the four AED step cards one at a time with "Next"; after the last one, counting resumes.
6. Pinching "Pause" freezes the ring and counter; after 10 s a red "Resume compressions" banner appears, and pinching "Resume" starts counting again.

## Out of scope
- Detecting a real person, a chest, breathing, a heart rhythm, or compression depth or rate.
- Voice as the only way to do anything (every voice word has a button).
- Child or infant CPR, rescue-breath technique, recovery position.
- Saving sessions between runs, sharing with a dispatcher, or more than one pair of glasses.
- Recording video or audio of anyone.

## Risks and open questions
- This brief was drafted by the agent from the owner's PRD and plan at the owner's request rather than through the plan-lens interview; values marked (default) are agent choices.
- A two-minute switch is too long for a 3-minute video. Add a clearly labelled "Demo: switch every 20 s" toggle on the mode card (default) and keep 2:00 as the real value.
- SWITCH_SECS (120) and PAUSE_WARN_SECS (10) are marked UNVERIFIED in `src/guidelines.ts`; check them before release.
- Voice keywords may not work in the preview; the buttons carry the demo.
- Feel unproven: whether the overlay stays put while the head bobs with compressions, and whether the text is readable during real compressions. Only real glasses can tell.
- Medical sensitivity: guideline values only, cited in `src/guidelines.ts`; always "Call 112"; not a medical device.

## Existing code to reuse
- `src/` holds the pure TypeScript core, already tested (`npm test`): `guidelines.ts` (constants and sources), `state.ts` (state machine), `beatClock.ts` (drift-free beat schedule), `timers.ts` (switch and pause timers), `session.ts` (training summary), `copy.ts` (all on-screen text). Lens scripts should call these modules instead of re-implementing the logic, and keep them free of Lens Studio APIs.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
