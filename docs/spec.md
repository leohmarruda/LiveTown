# LiveTown: spec

**Date:** 2026-12-30 · **Framework:** Module 2 · **Status: approved by Leo on 2026-12-30** (ADR-022), including what is marked **[proposed]**. Built so far is marked in §2; the rest does not exist.

**Still blocking, by the framework:** assumptions B1 (the effects are noticed and enjoyed) and B5 (runs on friends' devices) were to be tested before this document. B1 has one player, B5 none. Test them, or accept them as untested.

Companions: `project-proposal.md`, `assumption-log.md`, `decisions.md`, `patterns.md`, `ops.md`, `modding.md`, `build-mode.md`, `idea-list.md`, `model.md`, `themes.md`.

# A. What we are building

## 1. The product
A community game in the browser, fun before realism. You make things and give them odd powers; residents with their own will get them, pass them on and fall out over them. You watch, meddle and show friends.

**For:** Leo and friends first, then portfolio visitors, then strangers.

**Success:** three friends, without help, each make something and see it change what someone does within 5 minutes, and at least two come back or show their town to somebody.

## 2. Features by scope
| Feature | Scope **[proposed]** | State |
|---|---|---|
| Town with residents, needs, relationships, laws, economy | Core | Built |
| Make things, characters, animals, events in plain words | Core | Built |
| Items: how a power is got, passed on and ended | Core | First one built (crown of thoughts): goes onto a head by itself, ended by taking off, then goes to another. No stand |
| Four powers: orders, dance, read thoughts, love | Core | Built as fixed rules. Reading thoughts also built as an item; orders, dance and love not yet |
| Attach a power to a thing, in plain words or from a list | Core | Not built |
| See who did what because of it | Core | Partly: words over heads, town log |
| Undo: remove an item and end its effects | Core | Not built (all rules can be removed, effects stay) |
| Place, move and remove things directly | Core | Not built (`build-mode.md`) |
| Ready-made items that need no key | Core | Partly: four strange things |
| Save a town to a file a friend can open | Core | Built |
| English and Portuguese | Core | Not built |
| Qualities and skills, body changes | Full | Not built |
| Truth and secrets as their own module; creatures; contests | Full | Not built |
| Simpler needs, illness, economy, law (ADR-014) | Full | Not built |
| Buildings, terrain; characters proposing items; sharing by link | Extended | Not built |

## 3. Screens **[proposed]**
| Screen | Holds | New |
|---|---|---|
| Town view | the town, words over heads, speed | words over heads are new |
| Make | one box: say what you want; shows what the AI made of it before it enters | extends today's box |
| Build | the list of things; place, move, remove | yes |
| Item card | what it does in plain words, who has it, how it passes and ends, remove | yes |
| Town log | what happened and why | exists |

No design pass has been made (framework Module 2D). Pass A (wireframes) comes before these are built.

## 4. Language
English and Portuguese. Order: the player's choice, then the browser's language, then English; a switcher is always visible. The AI answers in the interface language. New screens take text from a catalogue; existing text is moved later (ADR-018).

# B. How it is structured

## 5. Architecture and stack
Unchanged: layers `engine/`, `view/`, `app/`, plain JavaScript modules without a build step, Three.js for drawing, Node.js for tests (ADR-001, ADR-003, ADR-024). State is one plain object with one seeded source of chance.

**Model for the AI:** today's calls are in `app/ai.js`. Which model writes items is to be chosen by trying a set of requests (§11), not by reputation.

## 6. Data
| Entity | Holds | Kept in |
|---|---|---|
| Thing | shape and uses | `s.objs` |
| Item | powers, how got, passed, ended; who has it | `s.items` (new; replaces `s.rules`) |
| Power | what a holder can do; written in code by a module | the code |
| Person | needs, ties, memories, what is on them | `s.cits` |
| Change record | who made what, when | with the town (ADR-013) |
| Library entry | a parametric recipe that returns a card; themed collections | the code; the player's own in the browser (`library.md`, planned) |

## 7. Hosting
A static page: the demo on claude.ai, or a copy served on one's own computer with `node serve.js`; a public copy on Vercel is prepared (ADR-028). No server, no accounts. Claude calls use the visitor's own usage, or a key in a local copy.

# C. How it is organised

## 8. Modules
A module declares, in its `module.js`, what others may use (`shares`, `triggers`, `does`). Each shared value has one owner. `../SocialSim` is a source of ideas only.

| Module | Owns | Order (ADR-021) |
|---|---|---|
| items (grows from `rules`) | having, passing, ending | 1 |
| qualities and skills | traits, skill | 2 |
| body | looks, shape | 3 |
| truth and secrets | what is known, told and hidden | 4 |
| buildings | changing and moving them | 5 |
| terrain | the ground | 6 |

## 9. The item contract
The one format shared by the engine, the AI and saved towns. **The AI combines; it does not invent powers.** A wish no power covers is refused with a reason and logged.

```json
{
  "name": "Mayor's hat",
  "thing": 41,
  "get":  { "how": "win", "contest": "art" },
  "pass": [ { "how": "win", "contest": "art" } ],
  "powers": [ "orders" ],
  "ends": []
}
```

| Part | Choices, first set **[proposed]** |
|---|---|
| `get` | use the thing, wear it, eat it, win a contest, be cursed |
| `pass` | given at will, stolen, won, passed by touch |
| `ends` | after a time, when taken off, when a deed is done (confess), never |
| `powers` | names that modules declare; each has a start, a step and an **end** |

Because every power has an end, removing an item also removes what it did to people. Money moved, memories and grudges stay.

**Refused:** unknown names, values out of range, more than 2 powers on an item, more than 20 items in a town.

## 10. Main workflows
| Flow | Steps |
|---|---|
| Make an item | say the wish → AI picks the thing and the parts → shown in plain words → accept or change → it appears where you put it |
| Watch | a resident gets it → uses the power → words over heads and the log say why → it passes on |
| Undo | open the item card → remove → holders' powers end |
| Share | save the town → a friend opens the file → it runs without calling the AI |

## 11. Interfaces
| Between | Contract |
|---|---|
| `app/ai.js` → engine | returns an item as data; `checkItem` accepts it or gives reasons; up to 3 repairs |
| modules → items | `powers: { name: { says, step, end } }` (a `start` will be added when a power needs one) |
| saved file → engine | everything is checked on opening; anything malformed is dropped |

**Tests of the AI:** a set of 20 requests with the item expected, starting from `rule-requests.md`. Run when the prompt or model changes. The pass mark is to be set after the first run.

# D. How it ships

## 12. Needed before building
A linter, a remote copy of the repository, and an API key for the request set. The fast tests exist: `test-fast.js`, about 2 seconds.

## 13. Security and privacy
| Risk | Impact | Mitigation | Task in |
|---|---|---|---|
| A town file from someone else carries harmful data | script or breakage in the page | check every field, escape text, try to break it on purpose | Phase 1 |
| A player's words steer the AI into unsuitable content | content the game should not show | the AI only picks from declared parts; names and lines pass the word filter; content limits are in the engine | Phase 2 |
| An API key kept in the browser is read by another user of it, or by a script on the page | someone else spends it | stored only if asked, never in town files; no other company's script on the page | exists |
| The trial code spreads | the owner pays for strangers | size limits, small prepaid balance, change the code | exists |

A friend's saved town can contain names and lines they typed. No data is collected by us.

## 14. Cost
- **Unit cost per item: not measured.** It is recorded during Phase 2 (assumption B4).
- **Who pays:** each visitor's own usage, or the key of a local copy.
- **Cap [proposed]:** calls follow only something the player does; a visible count; a limit per session, set once the unit cost is known. Required before characters call the AI.
- **Revisit:** when a call costs or takes more than friends accept.

## 15. Monitoring
Until strangers are invited, less than the Standard tier asks: a message to the player when something fails, with a button to copy the details (`ops.md`). An error collector and an uptime check before the page is promoted.

## 16. Roadmap
| Phase | Goal | Can start when | Done when |
|---|---|---|---|
| 1. Safety net | changes are checked quickly | now | linter, fast tests, hostile save files tried (all done); remote |
| 2. Item contract | the four powers work as items, with undo | Phase 1; B6 accepted | removing an item ends its powers; 20 requests run |
| 2b. UI and UX review and redesign **[proposed]** | the screens are reviewed and redesigned, new ones included | Phase 1; can run beside Phase 2 | findings listed; wireframes approved, keyboard and screen reader considered; existing screens match them |
| 3. Make and place | a player makes an item and puts it somewhere; library steps 1 to 3 | wireframes approved | Leo does it without help |
| 4. Friends | three friends try it, in their language | Phase 3; Portuguese for new screens | success definition measured |
| 5. Next modules | qualities, then body | Phase 4 results | per module |

## 17. Done means
For a task: it does what this document says, tests pass, histories are identical where nothing should change, coins are accounted for, older saves open, the new text is in both languages, and the documents say what is built.

# Today's demo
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

# Decided by Leo
| Topic | Decision |
|---|---|
| Name | LiveTown |
| Purpose | A fun and interesting community game, with no strong tie to realism. Players and characters can change assets and institutions using AI |
| Outside source | `../SocialSim`, for dynamics and experiment ideas; no shared code |
| Size of a town | Aim for 100 people, though most towns are smaller; lower the aim if it proves too hard |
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

# Known issues
- Ageing and the seasons run on different clocks (`model.md`, section 1).
- Food gets dearer as a town ages. The cause is known and partly corrected (`execution-log.md`, 2026-12-27).
- Fines are rare: about one per town every nine days with four laws in force.
- A deed that only exists through a typed law disappears from town life if that law is rejected or repealed.
- Drawing holds 60 frames a second with 100 people on one laptop (Intel Iris Xe). Weaker devices are not measured.
- A town of 100 is held up by gentler rules (ADR-027): without them it loses two thirds of its people in its first winter.
- With real keys, only the free trial has been tried (2026-12-31). The other providers have been tested with stand-in replies.
- Parameters are chosen by hand, not fitted to data.
- Text on the page is in English only.
- The page needs the internet for the 3D library and the fonts, also as a local copy.

# Open
1. Approved (ADR-022).
2. B1 and B5: test now, or accept as untested.
3. Time scale of seasons against ageing (`model.md`, section 1).
4. Anything about your time, friends or portfolio deadline that changes the order?
