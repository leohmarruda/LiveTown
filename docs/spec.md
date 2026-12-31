# LiveTown: spec

**Reviewed:** 2026-12-30 · **Input:** `generative-society-game-brief.md` (first draft) · **Demo:** https://claude.ai/artifact/R7Eb1sUZXXbuEAWAWMQEmt

| Document | Holds |
|---|---|
| This file | Scope, status, architecture, decisions still open |
| `model.md` | How the simulated town works |
| `themes.md` | The 14 themes of the simulation, each with its assets, properties, variables, dynamics and integrations. Made from the code |
| `execution-log.md` | What changed, why, and what was measured |
| `project-proposal.md` | Problem, solution, user and name, written after the fact |
| `assumption-log.md` | What is assumed and untested, and the known risks |
| `decisions.md` | Decisions, who made them, and how hard they are to undo |
| `modding.md` | Design of changing the town with AI. Not built |
| `references.md` | Similar projects, for comparison and ideas |
| `framework-review.md` | What the development framework asks for that is missing |
| `patterns.md` | Where the code follows the framework's defaults and where not |
| `dev-plan.md` | Proposed next phases |
| `ops.md` | What runs where, what to do when something breaks, incidents |
| `LiveTown-package.zip` | All of the above with the code, the brief and `/prompts/`, laid out as a repository |

> **Who decided what.** Leo's decisions are listed below. Everything marked **[proposed]** was chosen by Claude to get the demo running and is still open. The folder keeps the project's old name, LiveGen SimWorld.

## What it is
A simple community game in the browser, meant to be fun and interesting, with no strong tie to realism. Players and characters change the town's assets and institutions using AI (ADR-012). Today's demo is the starting point: the player watches, suggests or takes control, and can describe new things, people and events in plain words, which Claude designs and the simulation checks.

## Status
A working demo, built before the gates were closed, now turning into a game.

**Tier:** Standard (ADR-017). **Next:** ideation again (framework Module 1 and Gate A). What the demo does and what has only been decided are listed apart below.

## Success definition
Three friends, without help, each make something, a thing or a rule, and see it change what someone does within 5 minutes, and at least two of them come back on another day or show their town to somebody. Confirmed by Leo on 2026-12-30.

## What the demo does
| Area | Today |
|---|---|
| Making a town | From a sentence, or the default town. Three sizes: 20, 26 or 36 tiles per side, about 9, 14 or 24 people. At most 30 people |
| Per person | Watch, suggest (can be refused) or control (always obeyed, up to 5 steps, with consequences) |
| Ideas in plain words | Things, characters, animals, vehicles and events. Each passes checks and a trial in a copy of the town; Claude gets up to 3 repairs, then a simpler version is built |
| Building kit | Fixed: 49 parts, 20 properties, 25 uses (19 can be offered by a character). Uses it cannot express are logged |
| Throwing away | The player can remove anything built and any vehicle, with a second click to confirm. People clear away what is broken or unused |
| Laws | Proposed through an adult, voted on, written down and enforced by people. A rule can be typed in the player's own words; Claude turns it into a deed people can do, see and forbid, and the player sees that reading before the vote |
| Economy | Homes own food and wood; one market with one price per good; people change trades. Stone, metal and cloth are shared. Fines go to the victim and the town, and unpaid ones become debt. The Money tab shows where the town's coins came from and went |
| Panel | Six tabs: Town, People, Money, Laws, Things, World. A person's page has four parts: Now, Mind, Bonds, Life |
| Time | Pause, 0.5×, 1×, 3×, 10×; one day lasts 90 seconds at 1×. Two futures side by side |
| Menu | New game, Save, Load, Branch this town, Simulation settings, API key |
| Simulation settings | 42 numbers in 14 themes, each with limits and a usual value. Kept with the town, so different towns can run on different numbers |
| Saving | The current town is kept in the browser: every 8 seconds, and when the page is hidden or closed. Save and Load use a file. Nothing is stored online |

## Decided, not built yet
| Change | Decision |
|---|---|
| Changes made with AI go through one path: propose, check, apply, record, undo | ADR-013 |
| Four needs, simpler illness, economy and law enforcement. Enforcement first | ADR-014 |
| The player places, moves and removes things directly | ADR-019, `build-mode.md` |
| The AI writes rules from building blocks; more modules, on a shared contract | ADR-016, `modding.md` |

Of the decisions of 2026-12-30, the slower ageing of grown-ups is built (ADR-015), and a first test of rules with four ready-made ones (`modding.md`).

**Different from the brief**
- 14 citizens and a small square, not 10 and one street.
- Four view directions, not one fixed camera.
- Plain JavaScript, not TypeScript and React.
- Thoughts written by Claude come on request, not continuously, to limit usage. Everyday thoughts come from built-in rules.

**Not built:** changing the building kit, sharing worlds inside the app, automatic measurement of how recognisable an invention is or what it costs, a hard spending cap, trade in goods other than food and wood.

## Decided by Leo
| Topic | Decision |
|---|---|
| Name | LiveTown |
| Purpose | A fun and interesting community game, with no strong tie to realism. Players and characters can change assets and institutions using AI |
| Outside source | `../SocialSim`, for dynamics and experiment ideas; no shared code |
| Tier | Standard |
| Languages | English and Portuguese, detected, with a switcher |
| Creation | Assets and rules, with as few limits as possible; the content limits stay |
| Content limits | Kept as in `model.md`, section 13 |
| Life speed | A year of childhood is 2 days, a grown-up year 4 (a setting per town); a season lasts 4 days |
| Hunger | People can go hungry |
| Electricity | Comes from outside town |
| Laws | Need a person as author; every town starts with an autumn festival law; a rule can be typed freely, which uses Claude |
| Fines | Part of the economy |
| Code | The simulation is organised by theme |
| Traffic | People step aside for cars |
| Winter | Water freezes and can be walked on |
| Current town | Kept in the browser's memory |
| API key | Only for local use, later |

**Limits set by Claude** are listed in `model.md`, section 13. Sexual coercion will not be built.

## Architecture
Three folders, each allowed to use only the ones above it. A test enforces this.

| Folder | Holds | Rule |
|---|---|---|
| `engine/` | The simulation. `core/` runs the town; each of 14 themes has its own folder, whose `module.js` lists its five parts | Plain data and a fixed seed. No graphics, no AI |
| `view/` | Drawing (Three.js) and sound | Only reads the engine |
| `app/` | Menu, panel (one file per tab), settings, saving, input | `ai.js` is the only file that calls Claude. It returns data; the engine decides what is possible |

- **No build step.** Plain scripts, loaded in the order listed in `index.html`, so a copy also runs from a disk.
- **Changing or adding a theme:** see `README.md` in the code. The order of steps, choices and results is written out in `core/modules.js`, on purpose, so it can be read. A test fails if a variable is not used or a named mechanism does not exist.
- **When something fails.** A detail that cannot be drawn is skipped and the rest of the picture goes on; if drawing keeps failing, the picture is built again. A failing moment of the simulation does not stop the town. The error goes to the browser's console, not to the player and not to us.
- **Tests.** `test.js` holds the checks and is not part of the page. It covers the simulation. Drawing and the panel are checked by separate browser runs, which are not automated.

## Cost, privacy and monitoring
- **Cost.** The simulation makes no Claude calls by itself. Calls follow a player's action, such as an idea, an order Claude has to read, a law in the player's own words, or "Give them 3 Claude ideas". Each visitor's own usage pays. Cost per invention: **not measured**.
- **Privacy.** What a player types goes to Claude with that call. Towns stay in the browser unless downloaded.
- **API key.** The field exists only in a copy opened from a disk or a local server. The key goes only to Anthropic, is never written into saved towns, and is remembered only if the player asks. The public page has no such field.
- **Monitoring.** None. The page is public, so errors on visitors' devices go unnoticed. This has already happened: on 2026-12-27 the picture froze whenever a vendor left town, and it came to light only because Leo saw it.

## Riskiest assumptions
Kept in `assumption-log.md`, with a sixth about ordinary devices. All five below are still untested, and all five concern Claude's part. Every measurement so far covers the built-in rules only.

| Assumption | Why it matters | Cheap test |
|---|---|---|
| Claude's inventions pass the checks and look like what they are | It is the whole premise | 50 inventions, plus 3 people naming them blind |
| Inventions change behaviour, not only scenery | Otherwise it is decoration | Same town with and without the invention |
| Waiting time is acceptable | The "live" promise | Average wait in the Things tab |
| Prompts give different societies, not only different looks | Replay value | 5 prompts; compare laws, crime and feud on day 5 |
| Claude reads typed laws as the player meant them | Otherwise the vote is about something else | 20 typed laws, checked by hand |

## Known issues
- Ageing and the seasons run on different clocks (`model.md`, section 1).
- Food gets dearer as a town ages. The cause is known and partly corrected (`execution-log.md`, 2026-12-27).
- Fines are rare: about one per town every nine days with four laws in force.
- A deed that only exists through a typed law disappears from town life if that law is rejected or repealed.
- Drawing speed has only been measured without a graphics card. On real devices it is unknown.
- The API key has been tested with a stand-in server, not with a real key.
- Parameters are chosen by hand, not fitted to data.
- Text on the page is in English only.
- The page needs the internet for the 3D library and the fonts, also as a local copy.

## Skipped (Lite)
2D passes, CI, ADR tooling, screen-reader pass, collision check on the name. The proposal, decisions, patterns and operations were written after the demo, not before it. `/design/` and `/validation/` do not exist: there were no design passes and no tests with people.

## Open decisions
1. **Tier.** Decided on 2026-12-30: Standard (`decisions.md`, ADR-017).
2. **Game or simulation.** Decided on 2026-12-30: a game (`decisions.md`, ADR-012). The realistic simulation is the separate project `../SocialSim`.
3. **Language** (§2.3a). Decided on 2026-12-30: English and Portuguese, detected (`decisions.md`, ADR-018).
4. **Time scale.** Decided on 2026-12-30: grown-ups age a year every 4 days (`decisions.md`, ADR-015).
5. The brief's other open questions, once decision 2 is made.
