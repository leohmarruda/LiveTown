# Context: LiveTown

LiveTown is a small 3D town in the browser whose people live by needs, memories and laws. Players describe things, events and laws in plain words; Claude proposes, fixed rules decide.

**Stack:** plain JavaScript without a build step, Three.js r147, Node.js only for tests.
**Phase:** demo; the next phase is not decided. See `dev-plan.md`.

**Structure**
- `engine/`: the simulation. `core/` and 13 themes, each with a `module.js`. No graphics, no AI, no page.
- `view/`: drawing and sound. Only reads the engine.
- `app/`: the page. Only `ai.js` calls Claude.

**Rules**
- Chance comes only from `this.rnd()`. Same seed, same history.
- The order of steps, choices and results is in `engine/core/modules.js`.
- Files are listed in `index.html` and in `engine/index.js`, in the same order.
- Coins are moved, never made; treasury changes go into the books with `book()`.
- Everything from Claude or from a file is checked before use, and escaped before it is shown.
- The content limits in `model.md`, section 13, are not negotiable.
- Build only what was asked for. If an input is missing, stop and ask.
- No figure without a measurement or a source.

**Commands:** `node test.js` (10 to 20 minutes) · `node docs/themes.js` (renews `themes.md`)

**Read as needed:** `spec.md`, `model.md`, `themes.md`, `decisions.md`, `patterns.md`, `ops.md`. Propose changes to these; do not make them as a side effect.
