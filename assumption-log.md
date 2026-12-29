# LiveTown: assumption log

**Date:** 2026-12-27 · **Framework:** Gate A

**Success definition [proposed]:** of 50 Claude inventions, at least 35 work (first try or after repair), at least 35 are used by a citizen other than the inventor, and 3 outside people recognise at least half of them with the name hidden. *The targets are placeholders chosen by Claude.*

**Status:** Untested · Valid · Invalid · Accepted (untested, carried forward on purpose, with a reason)

| # | Assumption | Consequence if wrong | Cheap test | Test by | Owner | Status |
|---|---|---|---|---|---|---|
| A1 | Claude's inventions pass the checks and look like what they are | The premise fails | 50 inventions; 3 people name them blind | Before the choice of tier | Leo | Untested |
| A2 | Inventions change what people do | They are decoration | Same town with and without the invention, several seeds | With A1 | Claude | Untested |
| A3 | Waiting for an invention is acceptable | The "live" promise fails | Average wait, shown in the Things tab, during A1 | With A1 | Leo | Untested |
| A4 | Different prompts give different societies, not only different looks | No reason to play twice | 5 prompts; compare laws, crime and feud on day 5 | Before the choice of tier | Claude | Untested |
| A5 | Claude reads typed laws as the player meant them | The town votes on something else | 20 typed laws, checked by hand | Before the choice of tier | Leo | Untested |
| A6 | It runs smoothly on ordinary devices | It cannot be used | Open it on Leo's phone and computer at 1× and 10× | Next session | Leo | Untested |

**What the built-in rules already show.** 48 of 50 rule-based inventions passed the checks first time, and 30 of 30 rule-made characters passed their trial. This says that the checks can be met. It says nothing about Claude.

A1, A2, A3 and A5 need the real Claude and use Leo's own usage. How much is **not known**; measuring it is part of A1.

## Known risks
On the Lite tier these stay here. Moving to Standard turns each into a decision and a task.

| Risk | Impact | What reduces it today | Gap |
|---|---|---|---|
| Text typed by a player reaches Claude with instructions hidden in it | Strange or unsuitable content | It is marked as a request for fiction, shortened, and stripped of tags; everything that comes back is checked by the engine | Never attacked on purpose |
| A saved town from somebody else contains harmful data | Script or breakage in the page | Saves are checked before use; text is escaped; drawings are cleaned | Never attacked on purpose |
| An API key is stored in the browser of a local copy | Whoever uses that browser can read it | Only if the player asks for it, with a warning; never in saves, never on the public page | None known |
| The page breaks on visitors' devices without anybody noticing | Visitors leave; nobody learns why | One failing detail no longer stops the picture | No monitoring: see `ops.md` |
| 3D library and fonts come from other companies' servers | No picture if one is down or blocked | Text falls back to another font | The 3D library has no fallback and no integrity check |
| Results are taken as evidence about real societies | Wrong conclusions | A warning at the top of `model.md` | No such warning on the page itself |
