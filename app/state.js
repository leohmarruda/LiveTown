/* LiveTown, interface: what the player is looking at, and small helpers. */
import { L } from '../engine/index.js';

const { DAY } = L;

export const $ = i => document.getElementById(i);
export const SIZE0 = { small: 9, medium: 14, large: 24, crowd: 100 };
export const esc = t =>
    String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
  KEY = 'livetown-1',
  OLDKEY = 'livegen-simworld-1';

/* Everything the page remembers while it is open. The town itself is in ui.sims. */
export const ui = {
  // the towns being played (two when branched), and what is selected in them
  sims: [],
  cur: 0,
  sel: null,
  selPet: null,
  selObj: null,
  seen: null, // the vehicle whose row is open
  tossing: null, // what a second click would throw away
  repeal: null, // the law whose Repeal button was pressed
  tab: 'town',
  sub: 'now', // the part of a person's page
  view: null, // the drawing, when this browser can draw
  // the clock
  speed: 1,
  acc: 0,
  last: 0,
  slow: 0,
  down: false, // a pointer is held: the panel waits
  // what is already on screen
  shownNorth: null,
  tickHtml: '',
  kept: null, // { at } after a save, { error } when this browser refuses, { away } when another tab keeps the town
  // asking for ideas and thoughts
  job: null,
  told: false,
  busy: {},
  says: {},
  // the new game form
  draft: null,
  wsize: 'medium',
  wctl: null
};

export const S = () => ui.sims[ui.cur],
  when = t => {
    const h = Math.floor((t % DAY) / 12),
      m = Math.floor(t % 12) * 5;
    return `day ${Math.floor(t / DAY) + 1}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
/* What someone is thinking or saying, for the panel and the bubbles */
export function mind(c, k, v) {
  ui.says[c.id] = { ...(ui.says[c.id] || {}), [k]: v, at: performance.now() };
}
export const live = o => o.source !== 'founding';
export const pack = () => ({ sims: ui.sims.map(s => s.s), cur: ui.cur, sel: ui.sel, tab: ui.tab });
export const sleep = ms => new Promise(r => setTimeout(r, ms));
/* A copy opened from a disk or a local server, as opposed to the page on claude.ai */
export const LOCAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
