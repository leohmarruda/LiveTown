# LiveTown: rule requests (test of assumption B6)

**Date:** 2026-12-30 · **Status:** Leo's list, after changing Claude's ten. Worked out on paper; nothing here is built.

## The list
| # | The wish | How it is held and passed | Power | It ends when |
|---|---|---|---|---|
| 1 | A hat that makes its wearer mayor | worn; taken only by **winning a challenge** (an art contest) | give orders | somebody wins it |
| 2 | Two people swap bodies for a day | a thing two people use | **swap bodies** | a day passes |
| 3 | A goose that chases whoever told the last lie | the goose | follow | the next lie |
| 5 | A pie that lets you read thoughts | eaten | read thoughts | time passes |
| 7 | A werewolf | a curse on a person | **change shape**, frighten | morning |
| 9 | A ghost that haunts liars | comes by itself to a liar | follow, frighten | they **confess to the person** |
| 10 | A dancing curse | on a person, who **passes it on at will** | compel to dance | passed on |
| 11 | An invisibility ring | worn | **not seen** | taken off |
| 12 | Teleport control | held | **move at once** | put down |
| 13 | A sack of money that never empties | held, can be stolen | **make coins** | never |
| 14 | A crown of all thoughts and secrets | worn | read thoughts | taken off, and the wearer **forgets** |

Dropped: the bench you cannot leave (4), the statue that changes the weather (6), the worst-singer contest (8).

## What the test shows
**The frame is shared.** Almost every wish is: somebody or something *gets* it (wear, eat, hold, curse), it *passes* (steal, win, give at will), and it *ends* (time, taken off, a deed). About 10 frame blocks cover the list, and they combine freely: a ring of invisibility that is won in a contest and ends when you confess.

**The powers are not.** Orders, follow, dance and reading thoughts exist in some form. Swapping bodies, changing shape, being unseen, teleporting and making coins are each used once, and each has to be written in code, in a module.

**So:** the AI can compose new things from written powers and a free frame. It cannot invent a new power. B6 holds for the first and not for the second.

## Limits these run into
- **Coins** are never made today (`patterns.md`). The sack breaks that on purpose: coins it makes are booked under their own name, and prices may rise.
- **Werewolf:** frightens and chases. It never attacks a child, as in `model.md`, section 13. **[proposed]:** it kills nobody.
- **Swapped bodies and unseen people:** adults only, and no courting while it lasts. **[proposed]**
