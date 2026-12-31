# LiveTown: project proposal

**Date:** 2026-12-30 · **Framework:** Module 1 · **Status: draft.** From Leo's answers of 2026-12-30; everything marked **[proposed]** was filled in by Claude. It replaces the proposal of 2026-12-27, written for the demo.

## Problem
In sim games you cultivate a town, but only with the rules and pieces its makers built. **[proposed]**

## Solution
A small town where you can make almost anything by describing it in plain words: things, people, animals, events and the rules they live by. AI designs it, the town lives with it, and you watch, adjust and share what grew. The aim is to put as few limits as possible on what can be made.

## Who it is for
| Order | Who | What they need |
|---|---|---|
| 1 | Leo and friends | to make something of their own and show it |
| 2 | Someone looking at Leo's portfolio | to understand it in two minutes, with no API key **[proposed]** |
| 3 | People on the internet, if it is good enough | to start without help and at no surprise cost **[proposed]** |

## What the player does
Cultivates an experimental town, as in sim games: makes assets and rules, experiments with them, sees the creation alive and shows it to others.

**The loop [proposed]:** watch the town → have an idea → say it → read what the AI made of it → watch who does what because of it → keep, change or undo → share.

**Why come back:** to see your own creation alive and show it to others, as with Minecraft.

## Approaches considered
| Approach | What it is | Verdict |
|---|---|---|
| **A creation garden** | The town is yours to fill and to rule; no winning | **Chosen**, from Leo's answers |
| A life in the town | You are one inhabitant and change things from inside | Not now. Controlling a person already exists |
| Challenges | Reach a goal by writing rules ("make the town last the winter") | Later, if players want a reason to experiment **[proposed]** |

## Existing products
A short web search on 2026-12-30, not a market study. Notes and more projects are in `references.md`.

| Product | What it shares with LiveTown | What it lacks, as far as the search showed |
|---|---|---|
| [Infinite Craft](https://en.wikipedia.org/wiki/Infinite_Craft) | AI invents things that are kept | nothing lives by them |
| [inZOI](https://en.wikipedia.org/wiki/InZOI) | life sim, creations are shared | the AI is not described as making new rules |
| [AI town projects](https://github.com/topics/ai-town) | residents driven by language models | no sign of rules the player invents |

No product was found where a player's words become rules a town then lives by. That does not show there is none.

## What sets it apart [proposed]
- New behaviour, not only new objects or dialogue.
- You can always see what a rule is, and undo it.
- A shared town runs without calling the AI, so showing it costs nothing (ADR-013).

## Smallest version (Core) [proposed]
1. Say what you want, a thing or a rule, in your own words and read what the AI made of it.
2. See it act: the town shows who did something because of it.
3. Undo it.
4. Save the town to a file that a friend can open.
5. A few ready-made things and rules that work without a key.
6. In English and Portuguese (ADR-018).

Making things already works in the demo. Rules do not.

**Left out of Core:** characters proposing rules, new modules, goals, sharing online, the simplifications of ADR-014 except where they make rules easier to see.

## Limits on creation
The aim is open, the demo is not: things are built from 49 parts, with 20 properties and 25 uses. Rules (`modding.md`) widen what a thing can do; what it can look like depends on widening the parts. The content limits of `model.md`, section 13, stay.

## Name
LiveTown, chosen by Leo. A search for products with the same name is still owed before strangers use it.

## What could sink it
Watching may not be enough. In Minecraft you see the block you placed; a rule about who trusts whom can change the town without anyone noticing. Showing cause and effect is therefore part of Core, not polish.
