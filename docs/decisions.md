# LiveTown: decisions

**Date:** 2026-12-27, updated 2026-12-30 · **Framework:** §2, architecture decision log

> **Recorded afterwards.** These decisions were made while building and are written down here from the log and the code. **By** says who decided. Where Claude decided, Leo can still change it.

**How hard to undo:** Easy · Costly · Near-impossible

## ADR-000: Decisions live in this file
- **By:** Claude [proposed]
- **Context:** The framework offers adr-tools or Log4brains.
- **Decision:** One plain file, no tool.
- **Rationale:** Few decisions, one project, no repository history yet.
- **To undo:** Easy

## ADR-001: The simulation knows nothing about graphics or AI
- **By:** Claude; follows the brief ("citizens and players propose, the world decides")
- **Decision:** Three folders, `engine/`, `view/`, `app/`, each using only the ones before it. A test enforces it.
- **Pattern:** Layered (default). No separate data layer: the state is one plain object.
- **Alternatives:** Three large files, as until 2026-12-27. They had become too hard to change.
- **To undo:** Costly
- **Consequences:** Towns can be simulated without a page, so thousands of days can be measured.

## ADR-002: Same start, same history
- **By:** the brief ("saved random seeds")
- **Decision:** All chance comes from one seeded source kept in the state.
- **To undo:** Near-impossible. Branching, trials in a copy, tests and every measurement depend on it.
- **Consequences:** No use of the clock or of `Math.random` in the engine. Claude's answers are outside this: a town replays only with the same interventions.

## ADR-003: Plain JavaScript without a build step
- **By:** Claude [proposed]; **differs from the brief**, which proposed TypeScript and React
- **Decision:** Plain scripts in the order given in `index.html`; Three.js r147 from a public server.
- **Rationale:** Runs as an artifact on claude.ai and from a disk without installing anything.
- **Alternatives:** TypeScript, React and a bundler. Better checks and components, at the cost of a build step.
- **To undo:** Costly, and more so with every addition
- **Consequences:** No type checking. This has cost something already: the freeze of 2026-12-27 came from two things with one name, which a linter would report.

## ADR-004: One place calls Claude, and never decides
- **By:** Claude; follows the brief
- **Decision:** `app/ai.js` holds every prompt and call. It returns data, which the engine checks and may refuse. Inventions get up to 3 repairs, then a simpler version.
- **Pattern:** LLM Invocation. Missing against the default: prompts in files of their own, tests of Claude's answers, a record of cost.
- **To undo:** Easy

## ADR-005: The town makes no calls by itself
- **By:** Claude [proposed]; differs from the brief, where followed citizens think with AI all the time
- **Decision:** Calls only follow something the player does. Everyday thoughts come from rules.
- **Rationale:** Each visitor's own usage pays.
- **To undo:** Easy

## ADR-006: Towns stay in the browser or in a file
- **By:** Leo (kept in the browser); Claude (nothing online)
- **Decision:** Saved in the browser every 8 seconds; Save and Load use a file.
- **Alternatives:** Shared storage on claude.ai.
- **To undo:** Easy to add to
- **Consequences:** No accounts and no personal data held by us. Towns cannot be shared inside the app.

## ADR-007: API key only in a local copy
- **By:** Leo (for later local use); Claude (never on the public page)
- **To undo:** Easy
- **Tag:** security-constraint

## ADR-008: The simulation is organised by theme
- **By:** Leo
- **Decision:** 13 themes, each declaring assets, properties, variables, dynamics and integrations. The order in which they run is one written list.
- **Alternatives:** Themes that register themselves. Shorter, but the order would be hidden, and the order changes the history.
- **To undo:** Costly

## ADR-009: Two days are one year of life
> Changed for grown-ups by ADR-015.

- **By:** Leo
- **To undo:** Easy in the code, Costly in effect: prices, ageing and family life were balanced around it.
- **Still open:** `spec.md`, open decision 4.

## ADR-010: Content limits
- **By:** Claude
- **Decision:** The limits in `model.md`, section 13. No sexual coercion of any kind; nothing sexual is shown; children are never attacked and never die; no self-harm; prejudice only between invented groups.
- **To undo:** Not open for change by settings or orders.

## ADR-011: English only for now
> Replaced by ADR-018.

- **By:** Claude [proposed], without asking the framework's required question (§2.3a)
- **To undo:** Costly: text is written directly into the code of the panel, the engine and the log.
- **Still open:** `spec.md`, open decision 3.

## ADR-012: LiveTown is a game
- **By:** Leo (2026-12-30)
- **Decision:** A simple community simulation game, meant to be fun and interesting, with no strong tie to realism. Players and characters can change its assets and institutions using AI.
- **Rationale:** The realistic simulation became a separate project, `../SocialSim`, which stays an outside source of ideas for dynamics and experiments. None of its code is shared.
- **To undo:** Costly
- **Consequences:** A mechanic stays if removing it would cost fun or stories. The content limits of ADR-010 stay.

## ADR-013: Changes made with AI go through one path
- **By:** Claude proposed, Leo accepted (2026-12-30)
- **Decision:** Players and characters use one path: propose, check, apply, record, undo. Accepted proposals are saved with the town, so replaying them calls no AI. A value out of range or unknown is refused with a reason, not silently changed. Items move to data that can change during play first, institutions after.
- **To undo:** Easy before it is built, Costly after
- **Consequences:** ADR-005 (the town makes no calls by itself) has to be reopened before characters can call the AI.

## ADR-014: Simpler mechanics, quicker consequences
- **By:** Claude proposed, Leo accepted (2026-12-30)
- **Decision:** Four needs (food, rest, company, standing) without levels. Illness becomes "sick" and "shaken". The economy keeps coins, food, wood, prices and fines; taxes, pensions, spoiling, electricity bills and solar power go. A broken law is seen, reported and punished, with traits deciding. Relationships, memories, gossip, the town vote, fire, disasters and inventions stay. Law enforcement is done first.
- **To undo:** Costly
- **Consequences:** Saved towns play out differently from then on. Wages, pensions and the treasury depend on the tax, so where town money comes from has to be designed before the tax goes. Not built yet.

## ADR-015: Grown-ups age at half the speed
- **By:** Leo (2026-12-30), on Claude's proposal
- **Decision:** Up to age 18 a year of life is 2 days; after that it is 4. The second number is a setting of each town, from 2 to 8. Animals are unchanged.
- **Rationale:** More time to get attached to people, and still several generations.
- **To undo:** Easy in the code. Births and family costs were balanced around the old pace.
- **Consequences:** A saved town keeps everyone's age. A couple can have children over twice as many days, so the town may fill up sooner. Not measured yet.

## ADR-016: New behaviour comes from combining building blocks
- **By:** Leo (2026-12-30), on Claude's proposal
- **Decision:** The AI writes rules as data (when, if, then) from blocks that modules offer, never code. There can be more modules, drawing on `../SocialSim` for ideas, so that more rules are possible without changing code. Design: `modding.md`.
- **To undo:** Costly once towns are saved with rules
- **Consequences:** Each module has to declare its blocks. ADR-014 still applies to what a module simulates.

## ADR-017: Standard tier, and ideation is done again
- **By:** Leo (2026-12-30), on Claude's proposal
- **Decision:** The project moves from the Lite to the Standard tier of the framework. Because it is now a game, it goes back to Module 1: a new proposal, success definition and assumption test, before anything more is built.
- **Rationale:** `framework-review.md`.
- **To undo:** Easy
- **Consequences:** What Lite skipped now applies. The success definition and assumptions of 2026-12-27 no longer steer the project.

## ADR-018: English and Portuguese, detected
- **By:** Leo (2026-12-30), on Claude's proposal. Replaces ADR-011
- **Decision:** The interface is in English and Portuguese. The language is chosen from the player's own choice, else the browser's, else English. A switcher is always shown. The AI answers in the interface language. **[proposed]:** the fallback order and the AI's language.
- **Rationale:** Friends first, then a portfolio.
- **To undo:** Costly
- **Consequences:** New screens take their text from a catalogue from the start. Existing text is written into the panel, the engine and the town's log, partly joined from pieces, so translating it is a task of its own.

## ADR-019: A build mode with direct control, planned
- **By:** Leo (2026-12-30), on Claude's proposal
- **Decision:** The player will place, move, rotate and remove things directly, instantly and free; residents keep deciding what to do with them. Plan: `build-mode.md`. Not to be built yet.
- **To undo:** Easy

## ADR-020: Ideation closed, proceed
- **By:** Leo (2026-12-30), on Claude's proposal. The decision of framework §1.8
- **Decision:** Proceed with the game. Before the rule system is built, test B6: ten rule requests, each expressed in building blocks on paper, judged by Leo.
- **To undo:** Easy

## ADR-021: Order of the modules
- **By:** Leo (2026-12-30), on Claude's proposal
- **Decision:** Items first, as the frame the others sit on; then qualities and skills; body; truth and secrets; buildings, with build mode; terrain last. Taken from `idea-list.md`.
- **Rationale:** How many ideas need a module, and what it looks likely to cost. The costs are a judgement, not an estimate from the code.
- **To undo:** Easy
- **Consequences:** An order for planning. Nothing here is approved to be built.

## ADR-022: The specification is approved
- **By:** Leo (2026-12-30)
- **Decision:** `spec.md` as drafted: its scope, the item contract and the roadmap. With it, the split of B6: powers are written in code, and players and the AI combine how they are got, passed on and ended.
- **To undo:** Easy before Phase 2, Costly once towns are saved with items
- **Still open:** B1 and B5 are neither tested nor accepted as untested.

## ADR-023: An asset library of parametric recipes
- **Date:** 2026-12-30
- **Status:** the library, parameters and themed collections asked for by Leo; the design is proposed
- **Decision:** `library.md`. A recipe returns a card; 3D meshes are the source and flat pictures are derived from them; styles begin as filters; no second renderer
- **To undo:** Easy now, Costly once players have saved collections

## ADR-024: Keep the stack, move to JavaScript modules
- **Date:** 2026-12-30
- **Status:** approved (modules, by Leo)
- **Decision:** plain JavaScript and Three.js, no rewrite and no build step. The files are ES modules. Each layer keeps one shared object (`L`, `V`, `App`) that its files add to (replaced by ADR-030)
- **Cost:** `index.html` no longer opens straight from disk; `node serve.js` serves it on this computer. Towns saved by a copy opened from disk are not seen at the new address: download them from the old version and open the file in the new one
- **Later:** type checking of the JavaScript as it is (`tsc --checkJs`); upgrading Three.js, now possible
- **Not chosen:** Godot or Unity (sharing through a link gets harder); another web 3D library (no clear gain); TypeScript (needs a build step)
- **To undo:** Easy

## ADR-025: Aim for towns of 100 people
- **Date:** 2026-12-31
- **Status:** approved (Leo); the aim may be lowered if it proves too hard
- **Decision:** the engine, saves and drawing should cope with 100 people, though most towns will be smaller
- **To undo:** Easy

## ADR-026: Large towns are laid out as neighbourhoods
- **Date:** 2026-12-31
- **Status:** proposed by Leo; built for new towns over 48 people; alone it was not enough (ADR-027)
- **Decision:** a centre and eight suburbs in a 3 by 3 pattern, repeating inside each suburb for bigger towns (9, then 81). Each has a kitchen, market, well, workshop and homes
- **Later:** a district may have another purpose, such as a market quarter, park, workshops or festival ground
- **To undo:** Easy; saved towns keep the buildings they have

## ADR-027: Gentler rules for crowd towns
- **Date:** 2026-12-31
- **Status:** approved (Leo: loosen the dynamics if a natural balance is too hard)
- **Decision:** in towns laid out in neighbourhoods, illness spreads and kills at 0.15 of the usual rate, fire starts and jumps at 0.15, and each night homes and the common store are topped up with food
- **Later:** return to the usual rules if a large town can be made to keep itself
- **To undo:** Easy

## ADR-028: Host on Vercel
- **Date:** 2026-12-31
- **Status:** approved (Leo); prepared, not deployed
- **Decision:** a static site built into `dist/`. No Claude on it for now: that would need a server function holding a key, with a limit on use (spec §13 and §14)
- **To undo:** Easy

## ADR-029: Players bring a key; a trial runs on the owner's
- **Date:** 2026-12-31
- **Status:** approved (Leo)
- **Decision:** a player picks Claude, OpenAI or OpenRouter and gives their own key, which goes from the browser to that company. The free trial goes through `api/ai.js` to DeepSeek V4.1 Flash on OpenRouter, with a key of Leo's that has a daily limit, using no host that keeps the text, behind an access code, with limits on request and reply. Three.js is now kept in `vendor/`, so no other company's script runs on a page that holds keys
- **Not used:** `../llmcall`, which is Python; the game calls from the browser
- **Risk accepted:** anyone with the code can use the trial for other requests; the key's daily limit bounds the loss
- **To undo:** Easy

## ADR-030: Files import what they use
- **Date:** 2026-12-31
- **Status:** approved (Leo)
- **Decision:** the shared objects `V` and `App` are gone and nothing inside the engine reaches through `L`: every file imports what it uses. `engine/index.js` puts the engine together and offers it to the page and the tests as a read-only `L`. Changes a theme makes to a shared method are listed there in order. What the page remembers is one object, `ui`, in `app/state.js`
- **Why:** dependencies were hidden, and behaviour depended on the order in which files happened to load
- **Kept:** themes still add their own methods to `Sim` and `View`; two files that define the same name are still refused
- **To undo:** Costly: it touched nearly every file

## ADR-031: The first item, built beside the rules
- **Date:** 2026-12-31
- **Status:** built on a branch; Leo has not played it
- **Decision:** items are kept in `s.items` beside `s.rules`, not in their place, until all four powers are items. A power is code in a theme, with a step and an end; the end takes back what the power did to its holder's own memories, affection and trust. What others came to feel stays
- **Choices to check:** the wearer takes the crown off themselves after three pieces of bad news or five days; the player removes it from the Things tab
- **To undo:** Easy

## ADR-032: The crown needs no stand
- **Date:** 2027-01-01
- **Status:** approved (Leo: no stand, clearly visible, the tab goes to the wearer, wearers are surprised and think about it)
- **Decision:** an item goes straight onto the head of a grown-up who would take it, and to another a moment after it is taken off. It replaces "put on by using its thing" in ADR-031
- **Chosen by Claude, to check:** who gets it is random; the player can no longer order somebody to put it on
- **To undo:** Easy

## ADR-033: A crown that can be given up
- **Date:** 2027-01-01
- **Status:** approved (Leo: more surprises; people may leave it for others)
- **Decision:** what is heard comes from many kinds of secret, with liking and disliking made rare. After unwelcome news the wearer may leave the crown on the ground, where somebody else picks it up
- **Chosen by Claude, to check:** 4 in 10 chance of giving it up after unwelcome news; no kind of news again within three; animals’ thoughts included
- **To undo:** Easy
