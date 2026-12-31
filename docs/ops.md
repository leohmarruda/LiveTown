# LiveTown: operations

**Date:** 2026-12-27 · **Framework:** §2.14b and §5.10

**State: there is no monitoring.** The page is public, and a fault is known only when somebody tells us.

## What runs where
| Part | Where | If it fails |
|---|---|---|
| The page | Artifact on claude.ai | The town cannot be opened. Nothing we can do but wait |
| The simulation and the drawing | The visitor's browser | A failing detail is skipped; the error goes to the browser's console |
| Claude | The visitor's own usage; a key in local copies | Built-in rules take over, and the player is told |
| 3D library | cdn.jsdelivr.net | No picture; the panel still works |
| Fonts | fonts.googleapis.com | Another font is used |
| Saved towns | The visitor's browser, or a file | The player is told if the browser refuses |

No server of ours, no scheduled jobs, no database, no backups to test.

## Plan [proposed]
| Element | Lite, now | If it becomes a product |
|---|---|---|
| Finding out | A message to the player with a button to copy the details, sent to us by hand | Errors collected automatically, without personal data |
| Is it up | Open the link after each update | A check from outside at a fixed interval |
| Alerts | None | One channel, chosen by Leo |
| Cost | None for us: each visitor's usage | Measured per invention |
| Availability target | None | To be set by Leo |

**Not checked:** whether an outside error tracker can be reached from an artifact on claude.ai. If not, errors could be kept in the artifact's own storage. That needs a decision on privacy first.

## After each update
1. Open the page and let a town run for a day at 10×.
2. Open a person's page and look for the portrait.
3. Load a saved town.

## If something breaks
| Sign | Meaning | First action |
|---|---|---|
| The picture stands still or portraits are missing | The drawing fails | Put the last good version back: `LiveTown-package.zip` or the artifact's history. Then look at the browser's console |
| "Claude is not available here" | No permission, usage used up, or Claude is down | Nothing to repair; built-in rules work |
| A town does not open | Damaged or foreign file | The old data is set aside in the browser, not deleted |

Before undoing an update, make sure that towns saved since then still open in the older version.

## Incidents
### 2026-12-27: picture frozen, portraits missing
- **Impact:** the 3D view stopped for good once a vendor left town. The panel and the saved towns were not affected. How many visitors met it: unknown.
- **Start:** with the memory fix earlier that day. **Noticed:** by Leo, by using it. **Fixed:** the same evening.
- **Cause:** inside one function, the town's vendor had the same name as the drawing tools, so removing the figure failed. The page then gave up drawing.
- **Why it was not caught:** no check drew a town while a vendor left, and no linter was in use.
- **Done:** corrected; one failing detail no longer stops the view; a test looks for this exact mistake.
- **Still to do:** `dev-plan.md`, tasks 1.2, 1.3 and 1.5.

## Putting it on a server
1. `npm run test:fast`, then `npm run build`.
2. `node serve.js dist` and look at http://localhost:8080.
3. The host is Vercel; `vercel.json` tells it to run `publish.js` and serve `dist/`. Either:
   - connect the GitHub repository to a Vercel project, so each push to the main branch goes live; or
   - from this folder, `npx vercel` for a trial address, then `npx vercel --prod`. Both ask you to sign in.

On such a site, built-in rules answer until a player connects their own key (Claude, OpenAI or OpenRouter) or enters the trial code.

**The free trial.** In the Vercel project, under Settings, Environment Variables, add `OPENROUTER_API_KEY` (a key made only for the trial) and `TRIAL_CODE` (a long word you give to friends), then redeploy. Without both, the trial is off. On openrouter.ai give that key a credit limit that resets daily, such as 1 dollar: that is the real limit on spending. To shut the trial off, or if the code spreads, change or delete `TRIAL_CODE` and redeploy. Towns are kept in each visitor's browser and can be saved as files. The page loads Three.js from jsdelivr and fonts from Google, so those two services see each visitor's address.
