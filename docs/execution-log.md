# LiveTown: execution log

Moved out of `spec.md` on 2026-12-27, because the framework (§3.6) keeps change entries here. Older entries were shortened; decisions, rules and measurements were kept. Newest first.

**How to read it**
- Every class below is **[proposed]** by Claude. In every entry so far, no tasks were invalidated (there is no dev-plan yet) and the change was made in place.
- All measurements use the **built-in rules**. Claude's own replies have never been measured.
- A figure describes the version of its day. Later changes may have moved it.

## 2027-01-01

### The crown: more surprising thoughts, and giving it up | Moderate | engine, view, app, test, decisions
- **Asked by Leo:** thoughts were dull (mostly who dislikes whom); wearers might not want the crown and leave it for others.
- **Built:** ADR-033.
- **Measured:** over 10 days in five towns the crown was left about 20 times and nearly always picked up again. Dreams and what animals think are still the commonest news; affairs, crushes and debts are rare. The long tests were not run.

### The crown without a stand | Moderate | engine, view, app, test, spec, decisions
- **Asked by Leo:** make the crown clearly visible, drop the stand, go to the wearer from the tab, and have wearers be surprised and think about what they learn.
- **Built:** ADR-032; a large crown over the wearer; surprise and a thought at each mind read, forgotten with the crown.
- **Measured:** fast tests pass. One headless browser run showed the crown, the click and a thought, without errors. The long tests were not run.

## 2026-12-31

### The first item: a crown of thoughts | Moderate | engine, view, app, test, spec, decisions
- **Asked by Leo:** start Phase 2 with a crown whose wearer knows everyone's thoughts and secrets, and forgets them on taking it off.
- **Built:** `engine/items/`; a `powers` part in a theme's `module.js`; the power to read minds in Relationships; a box for items in the Things tab, in English and Portuguese. The text of the thoughts themselves is English only, like the rest of the engine.
- **How it plays:** the wearer reads one mind every three hours and reacts to what they learn. After three pieces of bad news, or five days, they take it off; the same person leaves it alone for four days.
- **Found:** things unused for six days were thrown away even when a rule needed them. Things with a rule or an item are now kept.
- **Measured:** over 30 days in three towns, wearers kept the crown about one or two days. One headless browser run showed it worn and removed, without errors.

## 2026-12-30

### From demo to game | Major | decisions, spec, model, proposal, assumptions, plan, patterns, modding, review, engine
- **Decided by Leo:** ADR-012 to ADR-018, and the new success definition.
- **Class:** Major, as a change of direction, so it loops back to Module 1. Proposed by Claude.
- **Built:** grown-ups age a year every 4 days, with a setting per town; saved towns keep everyone's age. A separate check of the age calculations passed, and so did the full test suite. No test of the change was added to `test.js`.
- **Documents:** moved to `docs/`; `modding.md` and `framework-review.md` added.

### Rules through the themes, first test | Moderate | engine, app, test, modding, spec
- **Asked by Leo:** add five rules to the current game, operating through the theme modules.
- **Built:** `engine/rules/`, declarations in six themes' `module.js`, buttons in the Things tab, tests.
- **Measured:** over 8 days in three towns (seeds 1 to 3) every rule acted; coins were conserved and a copied town stayed identical.
- **Found:** new things went unused and people dismantled them. A thing with a rule now draws people and is kept.
- **Deviation:** the new text is English only, against ADR-018.

### Four strange things in place of the five rules | Moderate | engine, view, app, test, modding
- **Why:** Leo found the five rules neither fun nor interesting. Leo chose the replacements.
- **Built:** `does` as a third thing a theme declares; drum, crown, truth well and love potion; words over heads; the crown on the figure; hearts for the smitten.
- **Limit:** while a potion lasts, `romance` is false between the two (ADR-010).
- **Measured:** in four towns over 8 days no coins were made, and copied towns stayed identical. One headless screenshot showed the dancing and the words.

## 2026-12-29

### Fix: a kept town could be overwritten; git repository | Minor | app, log, README
- **Asked by Leo:** review the project, set up git and fix the two save bugs.
- **Damaged autosave.** Stored data that could not be read was replaced by a new town. It is now copied aside first, and left untouched if there is no room for the copy.
- **Two tabs.** Each overwrote the other's town. Now only the tab opened last, or the one that last opened a town, saves.
- **Tested** with a stand-in browser only; not yet in a real one. The full test suite passed before the change, and does not cover the files changed.

## 2026-12-27

### Missing framework documents | Minor | proposal, assumptions, decisions, patterns, plan, operations, prompts, spec, package
- **Asked by Leo:** add the framework's missing documents to the package.
- **Written afterwards,** from the brief, this log and the code. What Leo has not confirmed is marked [proposed].
- **Found while writing:** typed laws are not counted among the calls to Claude in the Things tab; the 3D library loads without an integrity check; the required question on language (§2.3a) was never asked; no market check was done. None is corrected yet: see `dev-plan.md` and `assumption-log.md`.
- **Still missing:** `/design/` and `/validation/`, because nothing exists to put there.

### Documentation review and package | Minor | spec, model, log, package
- **Asked by Leo:** update the documents and export the project as a package.
- **Corrected:** the model said a town has two groups; it can have two or three.
- **Added to the spec:** what happens when something fails, the missing monitoring as a problem that has already occurred, two known issues about laws, and the framework files that do not exist yet.
- **Package.** `LiveTown-package.zip` holds the code, these documents and the brief, laid out as a repository.

### Fix: the picture froze and portraits went missing | Minor | log, demo
- **Reported by Leo.** Both had one cause. When a travelling vendor left town, removing the vendor's figure failed, because two things in that part of the code shared a name. The page then gave up drawing altogether, which also removed the portraits.
- **Introduced** with the memory fix of the same day (see "Menu, leaves in the wind"). The checks then did not include a vendor leaving while the town was on screen.
- **Fixed,** and one failing detail can no longer stop the view: the rest is still drawn, and if it keeps failing the town's picture is built again.
- **Tested:** 4 towns, 5 days each, with 2 to 3 vendor visits per town and no drawing error; the view kept drawing while two parts were made to fail on purpose.

### Themes, fines in the economy, laws in own words, new panel | Moderate | spec, model, themes, log, demo
- **Asked by Leo:** a Repeal button and a Propose a law button instead of open forms; "other (type)" for what a law is about; better stumps, with birds standing on them properly; no black rivers; fines as part of the economy; the simulation organised into themes for later work on single aspects; a better organised and designed interface.
- **Themes.** `engine/` is now sorted into 13 theme folders plus `core/`. Each theme lists its assets, properties, variables, dynamics and integrations. 41 numbers that were buried in the code are variables with limits; a town can have its own, through **Simulation settings** in the menu. Reference: `themes.md`.
- **Proof that the sorting changed nothing.** Six towns gave byte-identical histories before and after. The changes below came later and do change histories.
- **Fines.** Paid from the household's money, half to the person harmed, the rest to the town; what is missing is a debt paid from half of earnings. An expected fine makes people think twice, the poor more than the rich. The Money tab shows the town's coins by kind.
- **Laws in own words.** Claude turns the words into a deed; the engine checks it and the player sees the reading before the vote. Without Claude the option says so.
- **Black river, cause.** A new town had no value for ice until its first step. The colour became an invalid number and stayed so. Fixed, and such a number now resets itself.
- **Panel.** Six tabs instead of four; a person's page has four parts. The Town tab had grown into one very long page.

| Measured, built-in rules | Before | After |
|---|---|---|
| Proposals dropped because too few people came, 24 towns | 11 | 1 |
| Coins paid in fines, 12 towns, 20 days, four laws | 176 | 210 (before the higher attendance) |

- **Rule set by Claude:** people are more willing to go to town meetings, because almost half of the player's proposals never came to a vote.
- **Fines are still rare,** about one per town every nine days with four laws, because laws are seldom broken and not every breach is reported.
- **Tested:** all checks pass, including the squares of small and large towns, which last time had only a shorter check; the panel at 1280 and 400 px, light and dark; older saves.
- **Not tested:** what the real Claude makes of typed laws. The tests used a stand-in reply.

### Menu, leaves in the wind, new structure and faster engine | Moderate | spec, log, demo
- **Asked by Leo:** small leaves among the pollen in the wind; new game, save, load and an API key (for later local use) in one menu; the current town kept in the browser; a review of the architecture for organisation and performance.
- **Structure.** Three files held 560 KB of the code, with lines thousands of characters long. They are now split by topic into `engine/`, `view/` and `app/`, 47 files in all. The split was done by a script that resolved every shared name with a parser.
- **Proof that nothing changed.** Six towns, 8 to 30 days each, gave byte-identical histories before and after the split and the speed work.
- **Removed:** five methods that later files had completely replaced.

| Measured | Before | After |
|---|---|---|
| Shapes held on the graphics card after 6 town days | 1,665 and growing | 270, steady |
| The same after opening a town 5 more times | 2,810 | 252 |
| Engine time per step | 0.51 ms | 0.48 ms |

- **Why these changes** (framework: measure first). Removed shapes were never freed. Looking for work places searched for paths that were already known to exist, and splitting family names took 5% of engine time. Shadows took about 9% of drawing time in a browser without a graphics card; they are now redrawn every second frame.
- **Not measured:** drawing speed on a real graphics card.
- **Saving.** It already happened every 8 seconds, without telling the player. The menu now shows when the town was last kept, the player is told if the browser refuses, and a kept town that cannot be opened is set aside instead of overwritten.
- **Bug found in the review:** paths treated the square of small and large towns as if they were medium. Fixed; histories of small and large towns therefore differ from before.

### Throwing things away, food price, documentation review | Moderate | spec, model, log, demo
- **Asked by Leo:** find the cause of the slow price rise; let the player and the people dispose of objects; review the spec; write a document on the model alone.
- **Food price, cause.** The rise had three parts, tested by switching off one at a time in 20 towns over 64 days. The average price rose by 0.69 from the first to the last quarter.

| Switched off | Rise |
|---|---|
| Nothing | 0.69 |
| Ageing | 0.31 |
| Loss of skill when changing trade | 0.35 |
| Counting a household's demand more than once a day | 0.51 |
| Older people's reluctance to change trade | 0.67 |
| Fewer newcomers (more of them let in) | 0.82 |

- **Food price, fix.** People keep the skill of trades they have left and learn new ones faster; a household's demand counts once a day. In 20 other towns the last quarter fell from 1.55 to 1.46. What remains follows from ageing: fewer workers for the same number of people. An earlier version was followed for 128 days in 16 towns: the price rose again to about 1.8 to 2.4 around days 80 to 112, with a wave of births, and then fell.
- **Bad harvest, repeated** in 16 towns with and without a six-day drought: the food price was 1.95 times that of the towns without drought just after it, and 1.14 times by the end (days 31 to 35). It rose in 15 of 16. Food workers: 3.4 against 2.7.
- **Disposal.** The player can remove anything built and any vehicle, after a second click that says what will be lost. People take apart what is broken or unused. In 6 towns over 24 days people cleared away 41 things and 2 fell apart unnoticed. Orders to throw something away: 31 of 32 carried out.
- **Bugs found in the review.** Food in the town store never spoiled, because the rule sat inside a comment; it now loses 6% a day unless something cold stands in town. Two property descriptions promised effects that do not exist (theft of objects) and were corrected.
- **60 days in 6 towns, after all this:** children hungry 3.0% of the time, adults 5.6%, mean age at death 66.
- **Test changes.** The check "after a bad harvest the price comes back" was failing in single towns because they vary too much. It now compares averages of 16 towns with the same towns without a drought.

## 2026-12-26

### A real economy for food and wood | Moderate | spec, demo
- **Decided by Leo:** build steps 1 to 4 (ownership, using things up, one market, changing trades); people can go hungry.
- **Rules set by Claude:** hunger does not kill directly, it lowers health; children never die of it. Children eat first, and couples hold off on another child when food is short or dear.
- **Measured**, 24 towns with and without a six-day drought: average food price from 0.82 to 1.83 (1.08 without drought); food workers about 4.5 (3.2 without); level with the other towns 20 days after the drought (1.37 and 1.35).

### Festival law, orders without Claude, vendors, blame, prejudice, fear, nature | Moderate | spec, demo
- Every town, older saves included, starts with the law "The town must hold a festival every autumn". It can be repealed.
- Short plain orders in Control are read by the built-in rules and use no Claude.
- Seven soils, nine small plants, seeding, three rounds of cutting per tree, stumps. New trees never close a path.
- Vendors, blame, prejudice between invented groups only, falling in love (adults only, never family), exercise, fear that can leave a trauma.
- **Measured**, 8 towns, 16 days: 5 people fell in love, 17 cases of blame, 6 of extreme fear, 289 workouts; 47 of 47 vehicle stops gentle.

### Renamed LiveTown; tree fires, art, outside power, town sizes, sickness, festivals, 0.5×, law authors | Moderate | spec, demo
- **Decided by Leo:** the name; electricity comes from outside (replaces the power house); a law needs a person as author.
- Town sizes: small 20 × 20 (about 9 people), medium 26 × 26 (14), large 36 × 36 (24). Older saves are medium.
- **Rule set by Claude:** children never die of illness.
- **Measured:** with a severe flu, 13 of 60 healthy people died, 59 of 60 in poor health, and 32 of 60 in poor health with a doctor. In 300 town days 2 people died of illness with a doctor in town and 11 without.

### Electricity, contagious fire, bucket line, no circling | Moderate | spec, demo
- Homes pay a shared bill or generate their own; a fallen pole cuts everything behind it; fire jumps with wind and heat; up to seven adults pass buckets.
- **Measured:** rapid turning fell from 1,097 to 91 cases in 24 town days; 10 of 10 single fires put out; in 8 windy towns fire jumped to a building 19 times, in 8 rainy towns never; 13 solar and 19 turbine installations and 785 coins in bills in 6 towns over about two weeks.

### Two days per year, living animals, sound, richer relationships, inner life, laws carried out by people | Moderate | spec, demo
- **Decided by Leo:** two days are one year of life (replaces one day).
- Affection, trust and attraction with separate half-lives; personality, stress, resilience, trauma, five mental illnesses; meetings, clerk, witnesses, guards, bribes, ten unwritten rules, gossip.
- **Rules set by Claude:** children get no diagnosis; self-harm and suicide are never shown; wild animals never hurt people; attraction only between unrelated adults.
- **Measured**, 5 towns, 45 days: 34 votes, 23 laws written down, 75 deeds reported, 68 punished, 13 bribes, 9 liars exposed; people were ill 4.7% of the time.

### Lasting loss, households, life stages (steps 4 and 5 of the review) | Moderate | spec, demo
- People now die of old age and generations follow, which changes the brief's open question 3. Shared purse, inheritance, family suppers, care for children, orphans taken in, funerals.
- **Rules set by Claude:** children never die; nobody can be matched with an adult who knew them as a child.
- **Bug fixed:** a building could go up on the only food-gathering place, and the town slowly starved.
- **Measured** at the old speed of ageing, 6 towns, 60 days: population 16 to 19, mean age at natural death 78, 31 children grew up, all with a trade.

### Ice, seasons, "sleep together" | Moderate | spec, demo
- **Decided by Leo:** water freezes in winter and can be walked and skated on; seasons stay at 4 days; "sleep together" is the wording where it means sex.
- **Measured**, one frozen town, 6 seeds, 16 days: 6 freezes, 6 thaws, 173 skating trips; 18 of 18 skating and winter-swim orders carried out.

### Weather, seasons, clothes, darker nights, legend | Moderate | spec, demo
- Eight kinds of weather, four seasons, five outfits.
- **Measured**, 5 climates, 2 seeds, 16 days: right clothes 99% of the time below −4° and 96% above 27°; outdoors by day 86% when sunny, 40% in storms, 81% in rain.

### Orange dots, daily duties, hunger news, branching, compass | Moderate | spec, demo
- **Decided by Leo:** people step aside for cars. Laws use plain words. "Starving" means eight hours with nothing in the body.
- **Measured**, 6 seeds, 10 days: penalties for a daily duty fell from 561 to 86 in 840 person-days.

### Hunger, walking, traffic | Moderate | spec, demo
- Meals at home, packed lunch at work, faster walking, right-hand lane, kerb parking.
- **Measured:** food below 20 about 3% of the time (8 to 10% before), walking 26 to 27% (32 to 33%); correct lane 96%; road accidents 36 in 400 town days (103).

### People dynamics, steps 1 and 2 | Moderate | spec, demo
- Needs after Maslow in a soft version, personal clocks, memories that steer choices, 11 kinds of life goal. One day lasts 90 seconds at 1× (72 before).

| Measure | Before | After |
|---|---|---|
| Asleep at 08:00 | 44 to 48% | 36 to 39% |
| Status below 20 | 70 to 73% of the time | under 1% |
| Time spent walking | 42 to 43% | 32 to 33% |
| Chats per person per day | 0.8 | 1.1 |
| Chats with the top 3 partners | 80 to 89% | 58 to 66% |
| Food below 20 | 1 to 2% | 8 to 10% (worse; fixed later) |
| Choices driven by a goal / a memory | 0% | 23 to 30% / 2 to 6% |
| Family mood 5 days after a killing | about level (day 4) | 5 points lower |

- **Measured:** robbed people had 0 friendly contacts with the robber in 4 days (17 without the memory); 72 of 72 mourners visited the grave within 5 days.

### Review of people dynamics, before those changes
2 towns, 8 seeds, 20 days each; grief in 30 pairs of twin towns.
- Ambitions, secrets and memories did not drive everyday choices.
- Status averaged 16 to 17 of 100. Walking took 42 to 43% of the time.
- Relationships only drifted to extremes and never faded.
- Grief after a killing was gone by day 4.
- All five proposed steps are done.

### Smaller entries of the day
| Asked by Leo | What changed | Measured |
|---|---|---|
| Only women pregnant, animals, emotions, compass | Nonbinary citizens no longer conceive; feelings change choices and posture; four view directions (the brief says a fixed camera) | Visibly joyful 23% of the time, angry 10%, fearful 7%, sad 0.2% |
| Collisions; download and upload | People avoid each other; saves are JSON and are checked before use | 0.02% of close pairs overlap |
| Car stealing, running over, gender, smoother ground | Cars have owners; children and pregnant people are never run over | 40 of 40 orders carried out, 31 hit, 9 deaths |
| Romance, marriage, sex, rape, pregnancy, babies | Sex off-screen, only when both adults want it. **By design the game has no sexual coercion of any kind** | 61 marriages and 93 births in 24 towns over 25 days |
| Transport and swimming | Horse, wagon, car, bike | 80 of 80 orders carried out |
| Fights with fists, knives, guns | Health, weapons cost metal; no gore; children never fight | 40 ordered fights each: 0, 10 and 18 deaths |
| People can kill each other | Death is permanent; the last three cannot be killed | 27 of 40 ordered attempts succeed |
| Kissing, lying down, undressing | Undressing stops at underwear; no romance with children, animals or family | – |
| "Characters rarely comply" | Cause: Claude got a list cut at 90 actions, and many verbs were missing | 140 of 140 orders carried out |
| Events such as a tornado | 12 looks; events never kill | 54 of 54 runs recovered within six days |
| "Inventions only generate buildings" | Ideas can bring in characters | 30 of 30 runs passed the trial |

Also fixed: citizens could get stuck between buildings and go hungry.

### First demo
- The same seed gave the same history; coins were conserved over 5 to 6 days in 6 worlds.
- 48 of 50 rule-based inventions passed the checks first time.
- The interface was tested in Chrome at 1280 and 400 px with a simulated Claude reply, including one failed design that was repaired.

## 2026-12-30: five structural fixes
- A failing test run now sets a failing exit code.
- Two themes, or two drawing files, defining the same method is now an error at load.
- Festival decorations are `fest.deco`, so `items` is free for the item contract; old saves are converted.
- A first text catalogue in English and Portuguese (`app/text.js`), used by the rules box only. Rule names and descriptions are still English, and there is no language switch on screen yet.
- `test-fast.js`, about 2 seconds.

## 2026-12-30: JavaScript modules (ADR-024)
- 84 script files became modules, by a script. No text inside any file changed.
- Three towns run for 8 days give the same histories before and after.
- The page is loaded through `node serve.js`. In a headless browser the clock advances, the tabs open and there are no errors. Sound and motion were not checked by eye.
- Not checked: the demo on claude.ai, which has not been republished.
- `docs/themes.md` was out of date and was made again.

## 2026-12-31: linter and large towns
- ESLint, run by `npm run lint`. It found leftovers but no faults; they were removed.
- Type checking was tried and not adopted: 2,610 reports, 2,549 of them because files add to one shared object, which the checker cannot follow.
- A new town of 100 people cost 54 ms a step. Finding people and things by id through an index, and doing each pair's sums once in the hourly drift of feelings, brought it to 13 ms. Histories are unchanged, in small towns and in a town of 100.
- Drawing, Intel Iris Xe, headless Edge: 60 frames a second at 14, 50 and 100 people; 3 to 5 ms a frame. The speed buttons were not measured.
- Saved towns may now hold 150 people (was 40). A stranger can arrive while the town is under 4 above its founding size, or under 28.

## 2026-12-31: a town of 100 is not yet viable
- Added for large towns only: neighbourhoods (ADR-026), one healer for about 20 people, and less contagion per contact above 30 people. Towns of 24 or fewer have the same histories as before.
- Ten days, three seeds: 79 to 99 of 100 people left (before the contagion change 48 to 84), mood 42 to 54, 4 to 30% of samples starving. A town of 14 has mood 84.
- Walking is about 40 to 46% of the time, with or without neighbourhoods (26% at 24 people). Work and sleep trips are most of it: fields, wood and stone are still one place each.
- Fires take much of the time in some runs.
- So the new-town screen still stops at 24.

## 2026-12-31: a town of 100 holds
- The 36-tile map had room for only 17 of 34 homes, unnoticed. Crowds now get a 44-tile map.
- Each neighbourhood has a pond, a grove and rocks, and people work at the site nearest home. Work fell from 34% to 15% of walking.
- With natural rules, three towns fell from 100 to 29 to 34 people within 30 days: winter epidemics, fires, hunger.
- With ADR-027: 98 to 99 people after 30 days, mood 70 to 76, about 14 ms a step. Towns of 24 or fewer have the same histories as before.
- "Crowd" is on the new-town screen. Drawing a crowd town on Intel Iris Xe: 55 frames a second, about 10 ms a frame, with gaps up to 50 ms.

## 2026-12-31: hostile save files
- About 8,600 good saves, each with one field damaged, were opened and run for two days. 13 kinds of damaged file were accepted and then crashed the game, or saved a town that could not be reopened. All are fixed and in `test-fast.js`.
- A file with script in every free text was opened in the page: no element was injected, nothing ran, no errors.
- Not tried: files with several fields damaged at once, or very large but well-formed files.

## 2026-12-31: AI connection and trial
- Checked in a headless browser with stand-in replies for all four companies: each is reached with its own shape of request, and a wrong trial code is refused.
- Not checked with real keys: whether DeepSeek and other models write usable town cards, ideas and orders.
- OpenAI has no default model; the player types its name.

## 2026-12-31: refactor, and files import what they use (ADR-030)
- Fixed: the chosen person's speech bubble was not drawn when 16 or more others had one.
- Removed the shared objects `V` and `App` and the engine's use of `L`; removed one import cycle of five engine files, by moving the law normaliser to `engine/law/lawcard.js`.
- Four towns of 9 to 100 people, and a reloaded copy of each, end byte for byte as before the change.
- In headless Edge the tabs, a person's page, giving an order, the menu, inventing, branching and reloading work. Sound, motion and touch were not checked.
