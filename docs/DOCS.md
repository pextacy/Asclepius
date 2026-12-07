# DOCS — Asclepius reference

Facts gathered 2026-11-18 from the Devpost page. **verify** = confirm in Phase 0.

## 1. Hackathon

| Item | Value |
|---|---|
| Name | Learn AR with SPECS — Round 2 |
| Organizer | Devpost (managed by Devpost) |
| Page | https://learn-specs.devpost.com/ |
| Round 1 | moved to https://learn-specs-10-26.devpost.com |
| Deadline | Dec 7, 2026 PT (shown as Dec 8, 01:00 GMT+3) |
| Participants | 312 (2026-11-18) |
| Eligibility | age of majority; all countries except standard exceptions |
| Prizes | 1st $1,250 · 2nd $750 · 3rd $500; newsletter + social feature for winners; Devpost Learn badge + Discord role for every eligible submitter |
| Judges | Darlyze Calixte, Joe Holmes (Devpost) |

**Requirements:** new project started during the submission period (old ideas fine, old code not) · planned with
the skill pack (repo includes the planning docs the skill pack writes to `devpost/`) · built with CLAD (coding
agent builds the Lens in Lens Studio through the CLAD plugin and the Lens Studio MCP) · runs in the Lens Studio
preview (no SPECS needed).

**Submit:** public YouTube demo video < 3 min with a screen recording of the Lens Studio preview showing what it's
like on SPECS (design process welcome) · repo on GitHub/GitLab/Bitbucket — public, or private on GitHub/GitLab
shared with `testing@devpost.com` and `jholmes@devpost.com` before the deadline — with Lens Studio project files
and `devpost/` folder at the root · short description (what the Lens does, who it's for, what you learned).
Reviewers won't clone or run the project — the video must show it working.

**Judging:** Design · Technical Implementation (use of CLAD, Lens Studio, Lens Studio MCP) · Innovation/Idea ·
Presentation.

**Support:** Devpost Discord SPECS channel · **SPECS Live Review: Thursday Dec 3, 12 PM ET** (post in
`#devpost-learn-feedback`, tag "Learn AR with SPECS" and "Will It Ship") · recorded build session "Build for
SPECS: AR Design with Lens Studio and CLAD" · Resources tab quick start.

## 2. Tools

| Tool | Note |
|---|---|
| Lens Studio | 5.24; use **5.23.2** if developer-platform sign-in fails on 5.24 |
| Skill pack | `npx skills add challengepost/learn-specs --all -y` → "Run the plan-lens skill" (`challengepost` is Devpost's GitHub org) |
| CLAD | Snap's agent plugin that builds Lenses from a brief |
| Lens Studio MCP | MCP server used by the coding agent |
| LEAF | Snap's Lens testing — used in the final test phase |
| Requirements | computer that runs Lens Studio, Node.js, Git, a coding agent that supports skills |
| SPECS hand tracking / voice components | **verify** names and preview support |

## 3. Guideline sources (cite; verify current editions)

| Source | Content used |
|---|---|
| European Resuscitation Council (ERC) Guidelines — Adult Basic Life Support | rate, depth, ratio, switching, AED steps |
| American Heart Association (AHA) Guidelines for CPR and ECC | same values, bystander compression-only CPR |
| Emergency number | 112 (Türkiye, EU) |

## 4. Constants

| Name | Default |
|---|---|
| Metronome | 110 bpm (range 100–120) |
| Switch | every 120 s |
| Pause warning | 10 s |
| Max words on screen during compressions | 4 |
