# LiveTown: review against the development framework

**Date:** 2026-12-30 · **Framework:** `AI_project_development_framework` 1.10 · **Status:** Leo agreed to the Standard tier and to redoing ideation (ADR-017); the rest is open

The demo was built first and several framework documents were written afterwards, on the Lite tier. They describe a different project: the question "game or simulation" was open then, and players changing the rules with AI was not in scope.

## Main finding
Becoming a game with AI modding is a change of direction. The framework sends that back to Module 1 (§4.4), with a new success definition and a new assumption test (Gate A). That has not happened yet. Decisions ADR-012 to ADR-016 and the ageing change were made without it.

## What is missing, most important first
| # | Gap | Framework | Today | Why it matters here | First step |
|---|---|---|---|---|---|
| 1 | Who plays, and what is fun | §1.2–1.4, §1.6 | The proposal says the target user is not decided | "Fun and interesting" cannot be checked. Simplifications and modules have no test | A one-page new proposal: player, what they do in 10 minutes, what brings them back, smallest version |
| 2 | Success definition and riskiest assumptions | Gate A | About inventions looking like their names (A1 to A6), all untested | The new risk is untested: do AI-made rules cause things a player notices and enjoys | Write 5 rules by hand, run them, watch. No AI or rule engine polish needed |
| 3 | Tier | §0.1 | Decided on 2026-12-30: Standard | The skipped checks now apply | Done (ADR-017) |
| 4 | Cost and limits | §2.14a | No cost per call is recorded, no cap | Characters calling the AI means spending nobody clicked for | Record tokens per call; set a cap before characters propose anything |
| 5 | Security | §2.14 | Three risks listed, never attacked on purpose | Rules written by AI, shared save files, player text reaching the AI, a stored API key | Threat review of the rule format before building it |
| 6 | Tests of what the AI returns | Appendix A | No eval set, prompts inside `app/ai.js`, no record of calls | Rule writing is the core feature and cannot be checked by unit tests | 20 requests with expected behaviour, run on each prompt change |
| 7 | Interface design | Module 2D | Never done | Players must write, read, understand and undo rules. This is where the game is played | Wireframes of those four screens |
| 8 | Safety net for changes | §3.0 | No CI, linter or browser test; one test file taking 10 to 60 minutes; no remote copy of the repository | Every change is slow to verify, and the work exists on one computer | Fast tests under 2 minutes, a linter, a remote |
| 9 | Development plan | Module 3 | Dated before the pivot; nothing in it is the new work | No order, entry criteria or definition of done | Rewrite after 1 and 2 |
| 10 | Testing with people | Module 5 | Nobody but Leo | Fun cannot be judged by its builders | 3 informal players on the Lite tier, 5 on Standard |
| 11 | Knowing when it breaks | §2.14b | No monitoring | Already failed once unnoticed by us (`ops.md`) | Error message with a copy button |
| 12 | Agent instructions | §3.3c | `PROMPT_CONTEXT_livetown.md` is out of date and no tool reads it by itself | Sessions start without the current direction | Update it and include it from a `CLAUDE.md` |
| 13 | Accessibility, privacy notice, language, name check | §2.3a, §3.4a, §1.5 | Open or skipped | Required before strangers use a Standard product | Later |

## Second pass (2026-12-30, evening)

### Where the gaps stand
| Gap | Now |
|---|---|
| 1 Who plays, what is fun | **Mostly closed:** `project-proposal.md`, from Leo's answers. The critical evaluation is below; Leo decided to proceed (ADR-020) |
| 2 Success and assumptions | **Partly:** success confirmed. B1 has one player: amused. B2 to B5 untested |
| 3 Tier | **Closed** |
| 8 Safety net | **Worse:** much more uncommitted work, still no remote |
| 7 Interface design | **More needed:** build mode adds screens |
| 4, 5, 6, 9 to 13 | Unchanged. Rules now exist in saved towns, so 5 applies to code already written; `L.checkRules` and `L.checkSpells` refuse malformed data but nobody has attacked them |

**Deviation:** ADR-017 said ideation before anything more is built. The five rules, the four strange things and their module interface were built since, as tests of B1.

### Missed in the first pass
| Framework | Missing |
|---|---|
| §2.2 | No feature list by scope tier (Core, Full, Extended) |
| §2.10, §2.11 | The player's main workflows and the rule format, as a contract between engine, AI and saved files |
| §2.15, §3.1 | No roadmap with entry criteria and no definition of done for this project |
| Appendix A | `patterns.md` asks for typed errors at the edges; a failing step is still only written to the console |
| §3.3c | The agent should propose changes to `spec.md` and `decisions.md`, not make them alongside code. It has been doing both |
| §4.4a | No loop counter. The turn to a game starts a new cycle |

### Critical evaluation of ideation (§1.8)
**Three strongest reasons it fails**
1. The fun so far came from behaviour written by hand in code. The AI composing from blocks may only produce dull things, like the first five rules.
2. It amuses once. The same lines and the same theft repeat.
3. Too much for one person: a game, AI authoring, two languages, a build mode and new modules.

**The assumption that does most damage if false:** the AI can put blocks together into behaviour as amusing as the hand-written four. It is added to `assumption-log.md` as B6.

**A simpler version with the same goal:** a set of written behaviours that the player attaches to anything they make ("this hat makes its wearer mayor"). The AI designs the thing and picks the behaviour; it invents no new logic.

**What may be hard to see from inside:** ever more systems are being planned, while what made Leo laugh was four small, odd, concrete things.

**Recommendation:** proceed, and test B6 before building the rule system: write ten requests, and have the AI express each in blocks on paper.

## What is already in good shape
Decision log, separation of engine, view and interface, one place for AI calls with checks on what comes back, same start giving the same history, content limits, saves that keep older towns open.

## Where the framework falls short for a game
It is written for software in general. It has no step for the core loop, the player's goals or playtesting for fun. Gap 1 should cover these explicitly.

## Suggested order
1. Gaps 1 to 3, about one session, before building the rule system.
2. Gap 8, since everything after it depends on it.
3. Gap 2's hand-written rules as the first prototype.
4. Then `modding.md`, with 4 to 7 as part of its plan.
