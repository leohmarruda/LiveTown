# Generative Society (working title)

*A city invented by its citizens*

**Status:** first draft · **Genre:** open-ended AI society sandbox · **Platform:** browser

## Summary

Describe a place in your own words, and the game builds it as a small isometric city. Its citizens have needs, memories, relationships and ambitions. They work, argue, fall in love and invent things nobody planned: objects, businesses, customs and laws.

The look and the basic dynamics are always the same. What the society becomes is not.

> **Example prompt:** "A poor fishing village on a frozen lake, where lying is illegal and two families hate each other."

## Design principles

1. **Citizens and players propose, the world decides.** Ideas can come from the AI or the player. Code decides whether they are possible and what they cause.
2. **Open possibilities, fixed physics.** Space, time, money and materials follow stable rules.
3. **Nothing is only decoration.** Every invention must affect at least one need, rule or relationship.
4. **The simulation never waits for the AI.** The city always has something valid to show.
5. **Thoughts have consequences.** A followed citizen's reasoning can change what they do. It is not just narration added afterward.

## Starting a world

The player writes a free prompt. The AI turns it into a **world card**, which the player can review and edit before starting.

| World card field | Frozen lake example |
|---|---|
| Place and climate | Frozen lake, long winters |
| Resources | Fish and ice are plentiful; wood is scarce |
| Economy | Poor, mostly barter |
| Starting laws | Citizens must not lie, or they pay a fine |
| Social tensions | Two rival families |
| Population | 30 citizens with linked histories |
| Visual theme | Cold palette, wooden huts, family emblems |

**The prompt can change:** setting, era, climate, resources, culture, laws, conflicts, population, and names.

**The prompt cannot change:** the isometric view, art style, scale, core physics, or how needs, money and time work.

If a request goes beyond these limits, the game offers the closest version it supports and says what changed. For example, "a city in zero gravity" might become a space station with artificial gravity.

## The player's role

The player chooses how much to control, and can switch at any time, separately for each citizen:

| Mode | What the player does | What the citizen does |
|---|---|---|
| Watch | Observes | Acts alone |
| Suggest | Offers an idea | May accept, change or refuse it |
| Control | Gives direct orders or types any action | Carries it out if the world allows it |

Controlled citizens follow the same world rules as everyone else: they still need money, materials, time and skills. They keep their own feelings and memories, so being ordered to betray a friend can leave guilt or a broken friendship. When control ends, they continue from the new situation.

In any mode, the player can also:

- follow any citizen and see their thoughts, memories and relationships
- trigger events such as a drought, a festival or a stranger's arrival
- pause, change speed, or branch the city to compare two futures

There is no fixed way to win. Optional goals could include surviving a winter or ending a feud.

## Citizens

Every citizen has needs, traits, skills, possessions, relationships, beliefs and memories. Depth varies to control cost:

| Level | Who | How they decide |
|---|---|---|
| Background | Most citizens | Rules and probabilities |
| Followed | About 5 at a time | Rules, plus AI for thoughts and important choices |
| Turning point | Anyone in a major event | AI decides from the options the world allows |

A background citizen can become a followed one at any time. Their recorded history provides the basis for their thoughts.

## The ontology

The world is built from small concepts, not a list of finished objects.

- **Properties:** floats, flammable, edible, private, fragrant, sacred
- **Affordances:** sit, store, sell, hide, teach, worship
- **Rules:** fire + flammable = burns
- **Needs:** food, rest, safety, belonging, status, meaning

Combining them creates inventions. *Raft + oven + sell* becomes a floating bakery, which can also catch fire, because it has an oven and a wooden raft.

### Changing the ontology

| Change | Approval |
|---|---|
| New combination | Automatic tests |
| New property | Automatic tests |
| New affordance | Tests, plus a trial in a copy of the city |
| New rule | Longer trial, limited to one area first |
| Core dynamics | Not allowed |

New concepts must have an effect, must not duplicate an existing concept, and expire if nobody uses them. They begin as local discoveries that citizens can teach, copy, forbid or forget.

## Institutions

Citizens can also invent laws, customs, contracts and organizations. Each rule has five parts:

**Who · may / must / must not · does what · under which conditions · or else**

> Bakers · must not · sell on the river · at night · or pay a fine of 50.

The code can apply these rules directly. Citizens can propose, vote on, obey, break or repeal them.

## From idea to object

1. **Idea:** a citizen proposes something based on their situation.
2. **Object card:** the AI defines its parts, cost, placement, actions and side effects.
3. **World check:** code tests money, materials, space and laws.
4. **Assembly:** the object is built from the parts kit and gets its SVG details.
5. **Glitch test:** a test citizen uses it in a copy of the city.
6. **Construction:** the city shows a building site while this happens.
7. **Opening:** citizens can use, copy, tax, criticize or ban it.

If an object fails its tests, the AI gets the error and tries to repair it, up to three times. After that, the game uses a simpler version, or the project fails within the story.

## Visual system

- **View:** fixed isometric camera over simple low-poly 3D. This handles depth and overlap automatically.
- **Parts:** a shared kit of walls, roofs, wheels, plants, furniture and machines, joined at fixed snap points.
- **Color:** one limited palette per world, chosen from the prompt.
- **SVG textures:** AI-made signs, flags, posters, windows, clothing and patterns.
- **Ready-made materials:** wood, grass, water and stone.
- **Animation:** a fixed set at first, including walk, sit, carry, talk, work, eat and celebrate.

SVGs have limits on size and number of shapes. They are cleaned of scripts and external links, converted to pixels once, and stored for reuse.

## Technology (proposed)

- TypeScript and React for the interface; Three.js for the city
- a simulation engine separate from the graphics, with saved random seeds and a full event log
- a small model for routine thoughts, and a stronger one for inventions and turning points
- a spending limit per world, with rule-based behavior if it is reached

## First prototype

**Scope:** one street, 10 citizens, 30 parts, 20 properties, 25 affordances, 15 rules and one starting prompt. The ontology stays fixed, and ideas it cannot express are logged.

**Test:** generate 50 inventions and measure:

- how many pass on the first attempt, and after repairs
- how many people recognize the object without its name
- how many change at least one citizen's behavior
- average cost and waiting time per invention

**Move on if** most inventions work, are recognizable and have a visible effect. The exact targets should be set before testing.

## Main risks

| Risk | Response |
|---|---|
| Inventions look new but change nothing | Require effects and measure behavior change |
| AI ideas become repetitive | Vary citizens' histories; reward novelty; use scarcity |
| Worlds feel alike despite different prompts | Let the prompt change resources, laws and tensions, not only the look |
| The ontology becomes messy | Merge, expire and version concepts |
| Costs grow with the population | Limit followed citizens and reuse approved objects |
| Harmful prompts or citizen content | Check prompts, inventions and text against clear content rules |
| Players mistake results for real predictions | Present worlds as fiction, not policy evidence |

## Open questions

1. Is this mainly a game to play or a world to watch?
2. Should controlled citizens ever resist orders that go strongly against their personality, or always obey?
3. Can citizens die, have children and form new generations?
4. Can players share worlds, inventions or whole ontologies?
5. Who pays for AI use: the player, a subscription or a local model?
