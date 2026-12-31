# LiveTown: development plan

**Date:** 2026-12-27 · **Framework:** Module 3 · **Status: [proposed], nothing here is approved**

> **Out of date since 2026-12-30.** The plan predates the game. To be rewritten after ideation; the safety net of phase 1 is still needed. See `decisions.md`, ADR-012 and ADR-017.

> Phases 1 and 2 make sense whatever is decided next. Phase 4 depends on `spec.md`, open decisions 1 to 3. Effort is in sessions, as in the framework: S = 1, M = 2 to 4.

| Phase | Goal | Depends on | Can start when | Effort |
|---|---|---|---|---|
| 1. Safety net | Faults are found before a player finds them | Nothing | Now | M |
| 2. Does the premise hold? | The assumptions about Claude have an answer | Leo's usage and 3 people | Leo agrees to spend the usage | M |
| 3. Decide | Tier, game or simulation, language | Phase 2 | A1 to A5 have a result | S |
| 4a. Stay a prototype | Closed, with what was learned | Phase 3 | Lite is confirmed | S |
| 4b. Become a product | Ready for strangers | Phase 3 | Standard is chosen | To be planned then |

## Phase 1: Safety net
**Why:** the freeze of 2026-12-27 went live because nothing drew a town while a vendor left.

| Task | Done when |
|---|---|
| 1.1 Repository with history | The first commit exists |
| 1.2 Linter that reports shadowed names | It reports the fault of 2026-12-27 when that is put back, and is clean otherwise |
| 1.3 Automatic browser run: 4 towns, 5 days, all tabs, two window sizes | It fails when a drawing error is put in on purpose |
| 1.4 Fast tests, under 2 minutes, separate from the long ones | Both run with one command each |
| 1.5 Tell the player when something failed, with a button to copy the details | A forced error shows it |
| 1.6 Count typed laws among the calls to Claude shown in the Things tab | The number rises after a typed law |
| 1.7 Try it on Leo's devices at 1× and 10× (A6) | A result is written in `assumption-log.md` |

**Risks:** the browser run is slow without a graphics card.

## Phase 2: Does the premise hold?
| Task | Done when |
|---|---|
| 2.1 Confirm the targets of the success definition | Leo has set them, before any test |
| 2.2 50 inventions with the real Claude (A1, A3) | Share that work, repairs, waiting time and usage are recorded |
| 2.3 Same towns with and without the inventions (A2) | The difference in what people do is measured over several seeds |
| 2.4 3 people name the inventions with the name hidden (A1) | Their answers are recorded |
| 2.5 5 different prompts (A4) | Laws, crime and feud on day 5 are compared |
| 2.6 20 typed laws (A5) | Each is marked as meant, nearly, or wrong |

**Risks:** the usage per invention is unknown. Start with 5 and estimate from them.

## Phase 3: Decide
Run `prompts/PROMPT_CHALLENGE.md` on the results, then answer `spec.md`, open decisions 1 to 4.

## Phase 4b, if it becomes a product
To be planned after the decision. What the framework would then require: the proposal's open points (user, market, name), interface design passes, a decision on language, the best-practices checkup including keyboard and screen reader, monitoring as in `ops.md`, and tests with 5 people from outside.

## Ideas not planned
Guards who patrol · trade in more goods · sharing towns · a guided example for teaching · changing the building kit

## Definition of done
The framework's lists (§3.1) apply. For this project also: histories identical when nothing should change, coins conserved, older saves still open, both themes of the page and both window sizes looked at.
