/* LiveTown: what the page loads. The engine first, then the parts of the interface that nothing else asks for:
   the tabs, the input handlers and the main loop. They import everything else. */
import '../engine/index.js';
import './tabs/town.js';
import './tabs/people.js';
import './tabs/money.js';
import './tabs/laws.js';
import './tabs/things.js';
import './tabs/world.js';
import './tabs/futures.js';
import './input.js';
import './main.js';
