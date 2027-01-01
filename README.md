# LiveTown

A community game in the browser: a small town whose people live by their own needs, memories and laws, and which players and characters are to change using AI. From a handful of neighbours to a crowd of 100, each town runs on its own, can be saved as a file and shared with friends.

**[Play it in your browser](https://livetowngame.vercel.app/)**

![A winter town seen from above, with its people, houses and the town panel](docs/screenshot.png)

Made by **Leo H M Arruda** ([leohmarruda.dev](https://leohmarruda.dev)), with Claude as a coding assistant. Plain JavaScript and Three.js, with no framework and no build step to play it locally.

## Run it on your computer
Run `node serve.js` and open http://localhost:8080. There is nothing to install. Opening `index.html` straight from disk does not work, because browsers do not load JavaScript modules that way. The fonts come from Google Fonts; everything else is in this repository.

To have an AI write ideas, open the menu (three lines, top right), choose **AI connection** and give a key for Claude, OpenAI or OpenRouter. The key goes only to that company, and what it answers is charged to it. Without a key, built-in rules do the work.

## The documents
| File | Holds |
|---|---|
| [`spec.md`](docs/spec.md) | Scope, status, architecture, decisions made and still open. Start here |
| [`model.md`](docs/model.md) | How the simulated town works, without code |
| [`themes.md`](docs/themes.md) | The 14 themes with every variable and its limits. Made from the code |
| [`execution-log.md`](docs/execution-log.md) | What changed, why, and what was measured |
| [`project-proposal.md`](docs/project-proposal.md) | Problem, solution, user and name |
| [`assumption-log.md`](docs/assumption-log.md) | What is assumed and untested, and the known risks |
| [`decisions.md`](docs/decisions.md) | Decisions, who made them, and how hard they are to undo |
| [`patterns.md`](docs/patterns.md) | Where the code follows the framework's defaults and where not |
| [`dev-plan.md`](docs/dev-plan.md) | The phases, where each stands and the next tasks |
| [`ops.md`](docs/ops.md) | What to do when something breaks, and past incidents |
| [`modding.md`](docs/modding.md) | Design: how players and characters change the town with AI. Not built |
| [`framework-review.md`](docs/framework-review.md) | What the development framework asks for that is missing |
| [`references.md`](docs/references.md) | Similar projects, for comparison and ideas |
| [`build-mode.md`](docs/build-mode.md) | Plan for placing and moving things directly. Not built |
| [`library.md`](docs/library.md) | Plan for a library of parametric models and themed collections. Not built |
| [`rule-requests.md`](docs/rule-requests.md) | Ten rule requests that test what the blocks can express |
| [`idea-list.md`](docs/idea-list.md) | Ideas for things to make, and the modules they need |
| [`prompts/`](docs/prompts/) | Prompts for working on the project with an AI |
| [`generative-society-game-brief.md`](docs/generative-society-game-brief.md) | The first brief |

The demo on the web: https://claude.ai/artifact/R7Eb1sUZXXbuEAWAWMQEmt

## Where things are
| Folder | Holds | May use |
|---|---|---|
| `engine/` | The simulation, one folder per theme: plain data, a fixed seed, no graphics and no AI | nothing else |
| `view/` | Drawing and sound; only reads the engine | `engine/` |
| `app/` | The page: menu, panel (`tabs/` has one file per tab), saving, input. `ai.js` is the only file that talks to Claude | `engine/`, `view/` |

The files are JavaScript modules, and each one imports what it uses. `engine/index.js` puts the engine together: it loads every theme and offers it all to the page and the tests as one object, `L`. `app/boot.js`, which the page loads, imports the tabs, the input handlers and the main loop, and they import the rest. A test fails if a file is never loaded, or if a folder uses one it should not.

## The themes
`engine/core/` runs the town. Every other folder is one theme, and its `module.js` lists the five parts: assets, properties, variables, dynamics and integrations. `docs/themes.md` shows them all on one page; make it again with `node docs/themes.js`.

`environment` `nature` `town` `movement` `energy` `life` `mind` `relations` `health` `economy` `law` `conflict` `culture` `rules`

**Change a number for one kind of simulation.** Each variable has a usual value and limits. The player can change it under Simulation settings, and code can with `sim.setNumber('law', 'garnish', 0.2)`. The change is saved with that town only.

**Add a variable.** Add a line to `variables` in the theme's `module.js` and read it as `this.P.<theme>.<name>`. It appears in the settings by itself.

**Add something people can do.** Write a method in the theme's folder that offers the choice and one that carries out the result, then name them in `L.CHOICES` and `L.RESULTS` in `core/modules.js`. Something that runs by itself goes in `L.STEP`. The order there is the order in which things happen.

**Add a file.** Import what it uses at its top. For the engine, also add it to the imports and to `parts` in `engine/index.js`. Start from the first lines of `engine/town/dispose.js`. A page file needs nothing more than being imported by another one.

**Change what a shared method does.** Where a theme adds to a method others also change, such as `resolve` or `coins`, it exports a function that wraps the earlier one, and `engine/index.js` lists it in `WRAPS`. The last in a list is asked first.

## Test
`npm run test:fast` runs the linter and checks the basics in a few seconds (run `npm install` once first). `node test.js` takes 10 minutes to an hour, depending on the computer, and prints `all ok` at the end.

The tests need only Node.js; the linter is a development package. They cover the simulation. Drawing and the panel have to be looked at in a browser.

## Licence
[MIT](LICENSE), copyright 2026 Leo H M Arruda. `vendor/three.min.js` is Three.js, also MIT, by its own authors.
