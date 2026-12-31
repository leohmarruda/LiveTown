# LiveTown: build mode

**Date:** 2026-12-30 · **Status:** planned, not built. Leo liked the plan and asked not to build it yet (ADR-019).

## Why
Most sim games give direct control over building the town. LiveTown only gives indirect control: you describe a thing, the game picks the spot, and afterwards you can only remove it.

## The idea
You set the stage, residents keep their free will.

| You control directly | Residents still decide |
|---|---|
| Place any building or thing where you click | Whether to use it |
| Move, rotate and remove it | What they think of it |
| Pick from a list: houses, workshops, strange things, your earlier creations | What they build on their own |
| Attach a rule to any thing | How the rule plays out between them |

Placing is instant and free, as in a creative mode, because the aim is to experiment and see your creation alive. A mode where things cost materials and residents build them stays possible later.

## Order
1. Place, move and remove.
2. Rotate.
3. The list of things to pick from.
4. Attaching a rule to a thing.

## To settle before building
- What happens to the people using a thing that is moved or removed.
- Whether the founding buildings can be removed.
- Whether a saved town needs a new field for rotation.
- English and Portuguese text for the new controls (ADR-018).
