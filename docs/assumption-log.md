# LiveTown: assumption log

**Date:** 2026-12-30 · **Framework:** Gate A · Replaces A1 to A6 of 2026-12-27, which were for the demo.

**Success definition (confirmed by Leo, 2026-12-30):** three friends, without help, each make something, a thing or a rule, and see it change what someone does within 5 minutes, and at least two of them come back on another day or show their town to somebody.

**Status:** Untested · Valid · Invalid · Accepted (untested, carried forward on purpose, with a reason)

| # | Assumption | Consequence if wrong | Cheap test | Test by | Owner | Status |
|---|---|---|---|---|---|---|
| B1 | A new thing or rule changes what people do in a way a player notices and enjoys | The premise fails | 5 rules written by hand, run in the town, watched | Before the specification | Claude builds, Leo judges | Untested |
| B2 | Parts and building blocks can express most of what players wish for, in looks and behaviour | Players hit walls and leave | 3 friends each write 10 wishes, things and rules; sort into possible and not. Needs no code | Before the block list is fixed | Leo | Untested |
| B3 | The AI turns a sentence into the rule the player meant | Players do not trust it | 20 of those wishes, translated and checked by hand | Before the rule interface is designed | Leo | Untested |
| B4 | Cost and waiting per rule are acceptable | Friends stop, strangers cannot be let in | Record tokens and seconds during B3 | With B3 | Claude | Untested |
| B5 | It runs smoothly on friends' devices | It cannot be shared | Open the demo on 3 devices at 1× and 10× | Before the specification | Leo | Untested |
| B6 | The AI can put blocks together into behaviour as amusing as hand-written ones | The game is only as varied as what is written by hand | 10 requests expressed in blocks by the AI, on paper; Leo judges | Before the rule system is built | Claude | Split accepted (ADR-022); amusement not judged |

**B1, first try (2026-12-30).** Leo found the five ready-made rules neither fun nor interesting. They mostly add or subtract hidden numbers. B1 stays untested for rules that visibly change what people do.

**B1, second try (2026-12-30).** Four rules that make people act (drum, crown, truth well, love potion), chosen by Leo. Built; not yet judged.

**Leo, after playing (2026-12-30):** amusing, a little funny. Missing: direct control over building the town, as most sim games give. One player, the project's owner, so B1 is not yet tested.

**B6, paper test (2026-12-30).** On Leo's 11 wishes (`rule-requests.md`), how a thing is got, passed on and ended combines freely; new powers have to be written in code. Not marked Valid or Invalid until Leo accepts that split.

**B6 (2026-12-30).** Leo approved the split with the specification (ADR-022): powers are written in code and the rest is combined.

**B6, what is still open.** The split is accepted, which meets "B6 accepted" for Phase 2 in the roadmap (`spec.md`, §16) [proposed reading]. Whether combined behaviour is as amusing as hand-written behaviour has not been judged by Leo.

## Known risks
The project is now on the Standard tier, so each is to become a decision and a task in the specification.

| Risk | Impact | What reduces it today | Gap |
|---|---|---|---|
| Text typed by a player reaches Claude with instructions hidden in it | Strange or unsuitable content | It is marked as a request for fiction, shortened, and stripped of tags; everything that comes back is checked by the engine | Never attacked on purpose |
| A saved town from somebody else contains harmful data | Script or breakage in the page | Saves are checked before use; text is escaped; drawings are cleaned | Never attacked on purpose |
| An API key is stored in the browser of a local copy | Whoever uses that browser can read it | Only if the player asks for it, with a warning; never in saves, never on the public page | None known |
| The page breaks on visitors' devices without anybody noticing | Visitors leave; nobody learns why | One failing detail no longer stops the picture | No monitoring: see `ops.md` |
| 3D library and fonts come from other companies' servers | No picture if one is down or blocked | Text falls back to another font | The 3D library has no fallback and no integrity check |
| Results are taken as evidence about real societies | Wrong conclusions | A warning at the top of `model.md` | No such warning on the page itself |
