# LiveTown: asset library

> **Status: planned, not built (2026-12-30).** Leo asked for the library, parameters and themed collections, and raised styles, levels of detail and other renderers. How each is done below is **proposed**.

## What goes in
A model belongs in the library if it is hard to get right and used often, or if it should look the same everywhere.

| First candidates | Why |
|---|---|
| House, roof, shop or stall | the most repeated, and hardest to get right |
| Tree, fence, lamp, path piece | repeated all over a town |
| Bench, table and chair set, bed | people use them, so their size must be right |
| Well, fountain, stage, statue | centres of attention; rules and items attach to them |
| Things worn or carried: crown, hat, ring, sack, drum | items need them (spec §9) |

Simple one-off things stay as cards made on request. People, animals and vehicles are drawn by their own code in `view/` and are not part of the first library.

## An entry
A library entry is a **recipe**: it takes parameters and returns a card, the list of parts that the game already draws, checks and saves.

```js
L.asset({
  id: 'house', collection: 'village', uses: ['sleep'],
  params: {
    width:   { from: 1, to: 2.2, is: 1.4 },
    floors:  { from: 1, to: 2, is: 1 },
    roof:    { of: ['gable', 'flat', 'cone', 'dome'], is: 'gable' },
    wall:    { colour: 'wall' }
  },
  make(p) { return { size: 2, parts: [ /* from the kit */ ] }; }
});
```

Rules:
- The result passes `checkCard`, for every allowed value. A test tries the lowest, middle and highest of each.
- The same parameters give the same card.
- A placed object keeps its own copy of the card, as today, plus `from: {id, params, v}`. Changing a recipe never changes a saved town; "update to the new model" is something the player chooses.
- **Recipes written in code are ours only.** What players, the AI or friends add is data: a card, with colours and stretches marked as adjustable. A shared file never carries code.

## Collections
A collection is a named set of entries with a palette, in one file: `assets/village.js`, `assets/seaside.js`. An entry may be listed in more than one. The town picks which collections are offered; nothing is removed from a town when a collection is switched off.

Proposed order: village (what exists today, moved in), festival (for the art contests and the dancing), haunted (for the ghost and the werewolf), then by taste.

A player's own models form their own collection, kept in the browser, with export to and import from a file.

## Styles
A style is an aesthetic, such as gothic, art nouveau, fractal or blurred. It changes how things look, not how they work, and it usually needs code of its own.

| Kind | What the code does | Examples |
|---|---|---|
| Palette and material | swaps colours, materials, outline, light | pastel, night, toy |
| Screen effect | a shader over the whole picture | blur, sketch, pixel |
| Shape style | a function loaded with the style: takes a card and returns the shapes to draw | gothic, art nouveau, fractal |

- **Applied when drawing.** The card, the save and what people can do with a thing stay the same, so a town can change style at any time. A style may draw far more shapes than a card's 26 parts.
- **Its own shapes.** A style brings the geometry it needs, such as pointed arches, curves or repetition; the card's kit need not grow.
- **The same every time.** Any chance in a style is seeded from the object, and does not touch the town's source of chance.
- **Who writes them:** ours, in the repository. Styles written by players or the AI would mean running other people's code, which needs a sandbox and its own decision. A shared town names a style and carries no code.

## Levels of detail
A part may be marked as detail. From far away, or on a slow device, marked parts are not drawn. Built only if a measurement shows drawing is too slow; that measurement has not been made.

## Meshes or sprites
**3D meshes, built from the card.** The camera has four directions, parameters and recolouring change the model freely, and the AI only has to describe parts. Sprites would need a picture per direction, style, colour and parameter value.

Pictures are **derived** from the meshes where a flat image is better: library thumbnails and inventory icons, and later perhaps distant scenery.

## Other renderers
No second one now. A card says what a thing is made of and nothing about Three.js, so another renderer could read the same data. Keeping that true is the only preparation.

## Order of work
| Step | What | Done when |
|---|---|---|
| 1 | `L.asset`, the range test, and the founding buildings moved into the village collection | the same seed gives the same town as before |
| 2 | A catalogue screen with thumbnails, parameters and "place" | Leo places a changed model without help |
| 3 | Save a made thing to my collection; export and import | a friend opens the file |
| 4 | One palette style and one shape style; a second collection | judged by eye |

Steps 1 to 3 go with Phase 3 of the roadmap (make and place). Step 4 follows.

## Limits to keep in mind
- A card holds at most 26 parts and covers 1 to 3 tiles. Larger or finer models need these limits raised, which affects saves and checks.
- The kit has no curved or sloped shapes beyond roofs, domes and cones. Some styles will need new parts, written in code.
