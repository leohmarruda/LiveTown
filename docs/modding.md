# LiveTown: changing the town with AI

**Date:** 2026-12-30 · **Status:** a first test is built (see below); the rest is design. The building blocks and the wish for more modules are decided (ADR-016); the details here are proposed.

## Aim
Players and characters give the town new behaviour without changing code. They combine building blocks that modules offer. The AI writes data, never code.

## Built on 2026-12-30: a first test
`engine/rules/` runs rules through what other themes declare in their `module.js`:

| Declared | Is | So far |
|---|---|---|
| `shares` | values to read and ask to change | six needs, four feelings, affection, trust, coins, night, first day of a season |
| `triggers` | moments a rule can wait for | somebody used a thing, morning |
| `does` | behaviour a theme carries out | dance (culture), crown (law), truth and love potion (relations) |

Four ready-made rules, each with a new thing, are added with **Bring in the strange things** in the Things tab: the cursed drum, the crown stand, the truth well and the potion table. They replace a first set of five that only changed numbers, which Leo found dull. There is no AI and no editor.

Where the test differs from the design below: effects are applied at once through the owning theme, not gathered and settled; a behaviour is written in code by its theme, so a rule can call it but not build a new one from smaller blocks; themes' own code still changes the same values directly; the only way to undo is removing all rules, which leaves a crown or potion already given; a thing with a rule draws curious people and is never thrown away as unused, though a guard may smash the drum.

## Things as well as rules
Players make assets too, with as few limits as possible. An asset has a shape, built from parts, and a behaviour, given by rules. The demo's kit of parts, properties and uses is fixed in code (`engine/core/tables.js`). Moving it into data the town carries (ADR-013) is how it can grow. That design is not done yet.

## A rule
A rule is plain data saved with the town.

```json
{
  "id": 12,
  "name": "Gossip bench",
  "on": "thing:bench-7",
  "when": "two_people_sit",
  "if": [{ "trust_between": { "atLeast": 30 } }],
  "then": [{ "share_memory": { "from": "a", "to": "b" } }],
  "limit": { "perDay": 3 }
}
```

| Part | Holds | First blocks |
|---|---|---|
| `on` | What the rule belongs to | a thing, a law, a group, the whole town |
| `when` | One trigger | someone uses it, two people sit, a day starts, a law is broken |
| `if` | Up to 3 conditions, all true | hour, season, weather, a need, a feeling, trust, affection, trait, coins |
| `then` | Up to 3 effects | change a need, a feeling, a relationship; move coins; create a memory; share a memory; say a line |
| `limit` | How often | times a day, per person or per town |

The bench and the block names are examples. No rule of this kind runs today.

## Limits
- Amounts have a lowest and highest value per effect. Coins only move; none are made.
- An effect cannot set off another rule in the same step, so rules cannot loop.
- No block can kill, start a romance or cause violence. The limits in `model.md`, section 13, therefore do not depend on the AI behaving.
- Text a person will read passes the same filter as typed laws (`L.ownDeed`).
- A town holds a fixed number of rules (to be set by measuring the cost per step).

## One path for every change
| Step | What happens |
|---|---|
| Propose | A player, or a character, offers a change |
| Check | Unknown blocks and values out of range are refused with a reason. The AI may repair it |
| Try | It runs in a copy of the town, as inventions do now (`engine/town/invent.js`, `trial`) |
| Apply | It is added to the town. The player sees it in plain words |
| Record | Who proposed it, when, and the rule, saved with the town. Replay calls no AI |
| Undo | The rule is removed and stops acting. What it already did stays in the town's history |

Chance inside a rule comes from the town's seeded source, and rules run in the order they were added, so the same town gives the same history.

## Modules
A module adds behaviour in one area and, with it, blocks that rules can use. It is safe to add because it can only act in ways the engine already knows. The contract is the one in `../SocialSim` (`src/engine.rs`, `Domain`; `src/domains/vocabulary.rs`):

| Rule of the contract | What it prevents |
|---|---|
| Shared values are listed in one vocabulary, each with a unit and limits | two modules meaning different things by one name |
| A module keeps the rest of its state to itself | hidden dependencies |
| It declares what it reads and writes; each shared value has one writer | two modules overwriting each other |
| It asks for changes, and the engine settles them | results that depend on who ran first |
| A value nobody writes reads as empty, and the reader has a default | a town breaking when a module is off |

The engine stops the run if a module writes what it did not declare, or writes outside the limits. This catches broken wiring, not dull or unbalanced behaviour.

LiveTown does not work this way yet: its themes change shared state directly, in a fixed order (`core/modules.js`). New modules follow the contract from the start; existing themes move over only when a rule needs their values. The vocabulary is also the list of blocks: conditions read its values, and effects ask the owner of a value to change it, which also keeps one writer when several rules act on the same value.

SocialSim's modules are not ready to use as they are. They are in Rust, step once a day, and several work on town-wide figures: its `association` is a catch limit for shared fishing water, not clubs, and its `customs` is a vote on two fixed rules. For the game, a module has to show in what individual people do.

To stay compatible with ADR-014, a new module is small, off unless a town or a rule needs it, and worth keeping only if it produces stories.

Candidates, written for LiveTown:

| Order | Module | What rules could do with it |
|---|---|---|
| 1 | Groups | clubs, guilds, a secret society: join, leave, meet |
| 2 | Customs and habits | "every first day of spring, neighbours swap gifts" |
| 3 | Offices | a mayor or a judge, how they are chosen, what they may do |
| 4 | Beliefs and the supernatural | a lucky well, a haunted house, omens |
| 5 | Knowledge and technology | skills that are taught, discoveries that unlock blocks |
| 6 | History | the town remembers and celebrates what happened |

## Build order
1. The module contract and vocabulary, then the rule format, its checker and the record, using blocks for things that already exist (needs, feelings, relationships, coins, memories).
2. Rules on inventions, written by the AI and shown to the player.
3. Rules on laws and on the town.
4. The Groups module, as the test that a module can add blocks without touching the rule engine.
5. Characters proposing rules. This reopens ADR-005, since calls would no longer all follow something the player does, and it needs a spending limit.

The uses the game could not express are already logged (`s.stats.unexpressed`). Read them before choosing more blocks.

## Open
- How many AI calls a town may make for its characters, and who pays.
- Whether players can write rules by hand, without AI.
