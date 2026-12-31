# Context: LiveTown

LiveTown is a simple community game in a 3D browser town: fun first, no strong tie to realism. Players and characters change its assets and institutions using AI; Claude proposes, fixed rules decide.

**Stack:** plain JavaScript without a build step, Three.js r147, Node.js only for tests.
**Phase:** Standard tier; ideation is being done again. Build nothing new before it. `dev-plan.md` is out of date.

**Structure**
- `engine/`: the simulation. `core/` and 14 themes, each with a `module.js`. No graphics, no AI, no page.
- `view/`: drawing and sound. Only reads the engine.
- `app/`: the page. Only `ai.js` calls Claude.

**Rules**
- Chance comes only from `this.rnd()`. Same seed, same history.
- The order of steps, choices and results is in `engine/core/modules.js`.
- Files are listed in `index.html` and in `engine/index.js`, in the same order.
- Coins are moved, never made; treasury changes go into the books with `book()`.
- Everything from Claude or from a file is checked before use, and escaped before it is shown.
- The content limits in `model.md`, section 13, are not negotiable.
- The AI writes data, never code. New modules follow the contract in `modding.md`.
- `../SocialSim` is a source of ideas only; no code is shared.
- New screens take text from a catalogue, in English and Portuguese (ADR-018).
- Build only what was asked for. If an input is missing, stop and ask.
- No figure without a measurement or a source.

**Commands:** `node test.js` (10 minutes to an hour) · `node docs/themes.js` (renews `themes.md`)

**Read as needed:** `spec.md`, `modding.md`, `framework-review.md`, `model.md`, `themes.md`, `decisions.md`, `patterns.md`, `ops.md`. Propose changes to these; do not make them as a side effect.
