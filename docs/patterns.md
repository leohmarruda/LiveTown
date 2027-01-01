# LiveTown: pattern register

**Date:** 2026-12-27 · **Framework:** Appendix A, which holds the full text of each default

| Pattern | Framework default | Here | State |
|---|---|---|---|
| Application architecture | Layered | `engine/` → `view/` → `app/` | Follows (ADR-001) |
| Module boundaries | One responsibility, arrows checked by a tool | One folder per theme; a test checks the arrows between the three folders | Follows. Arrows between themes are not checked: themes share one state |
| Data access | Repository | None. The state is one plain object, stored as text | Not applicable: no database |
| HTTP API | REST and OpenAPI | None | Not applicable |
| Interface state | Start local | One object, `ui` in `app/state.js`, for what is selected and shown | Deviation, no reason recorded |
| Error handling | Typed results inside; exceptions at the edges; never swallowed | Proposals and checks return `{ ok, why }`. Errors in drawing and in a step of the simulation are caught and written to the browser's console | **Deviation:** nobody is told. See `ops.md` |
| Configuration | Environment variables | None needed. Simulation numbers are declared per theme, with limits | Not applicable |
| Asynchronous code | async/await | Used for all calls to Claude | Follows |
| Testing | Many small tests, some larger | One long file, mostly whole towns over many days, 10 to 20 minutes | **Deviation:** slow, and it covers only the engine |
| LLM invocation | One layer, checked output, prompts in files, tests of answers, record of cost | One layer and checked output | **Partly:** no prompt files, no tests of answers, no cost |
| Internationalisation | Text in a catalogue | Text in the code | Decided: English and Portuguese (ADR-018). Not built |
| Accessibility | WCAG 2.2 AA | Labels, visible focus, reduced motion and keyboard control of the view are built in | **Not audited:** no conformance claim |
| Monitoring | Health check, error tracker | None | **Gap:** see `ops.md` |
| Interface components | Composition | Small functions that return HTML; updated in place | Adapted, no framework (ADR-003) |
| External integrations | A layer of our own around them | `app/ai.js` around Claude. Three.js is used directly in `view/` | Follows for Claude |
| Module contract (project's own) | None | Not yet. New modules declare what they read and write, one writer per shared value (`modding.md`) | Decided (ADR-016). Existing themes keep changing shared state directly |
| Only what is needed now | Yes | The themes were made at Leo's request for planned work | Trigger: the first simulation that needs its own numbers |
| Performance | Measure first | Each speed change has a measurement in the log | Follows. Never measured on a real graphics card |

## Rules of this project
- In the engine, chance comes only from `this.rnd()`.
- A new mechanism is named in its theme's `module.js` and in the lists of `core/modules.js`.
- Coins are moved, never made. A change to the treasury is also entered in the books.
- A change meant to alter nothing is proved by identical histories, not by reading.
- The AI writes data, never code.
- A mechanic stays if removing it would cost fun or stories.
