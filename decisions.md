# LiveTown: decisions

**Date:** 2026-12-27 · **Framework:** §2, architecture decision log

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
- **By:** Leo
- **To undo:** Easy in the code, Costly in effect: prices, ageing and family life were balanced around it.
- **Still open:** `spec.md`, open decision 4.

## ADR-010: Content limits
- **By:** Claude
- **Decision:** The limits in `model.md`, section 13. No sexual coercion of any kind; nothing sexual is shown; children are never attacked and never die; no self-harm; prejudice only between invented groups.
- **To undo:** Not open for change by settings or orders.

## ADR-011: English only for now
- **By:** Claude [proposed], without asking the framework's required question (§2.3a)
- **To undo:** Costly: text is written directly into the code of the panel, the engine and the log.
- **Still open:** `spec.md`, open decision 3.
