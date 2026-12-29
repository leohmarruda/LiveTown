/* LiveTown, interface: what the player is looking at, and small helpers. */
(() => {
  'use strict';
  const App = (window.LGAPP = {});

  const L = window.LG,
    AI = window.LGAI,
    { Sim, NEEDS, DAY } = L,
    $ = i => document.getElementById(i);
  const SIZE0 = { small: 9, medium: 14, large: 24 };
  const esc = t =>
      String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
    KEY = 'livetown-1',
    OLDKEY = 'livegen-simworld-1';
  App.selPet = null;
  App.sims = [];
  App.cur = 0;
  App.sel = null;
  App.selObj = null;
  App.tab = 'town';
  App.speed = 1;
  App.acc = 0;
  App.job = null;
  App.busy = {};
  App.says = {};
  App.view = null;
  App.draft = null;
  App.down = false;

  const S = () => App.sims[App.cur],
    when = t => {
      const h = Math.floor((t % DAY) / 12),
        m = Math.floor(t % 12) * 5;
      return `day ${Math.floor(t / DAY) + 1}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };
  const live = o => o.source !== 'founding';
  const pack = () => ({ sims: App.sims.map(s => s.s), cur: App.cur, sel: App.sel, tab: App.tab });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /* A copy opened from a disk or a local server, as opposed to the page on claude.ai */
  App.LOCAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  Object.assign(App, { L, AI, Sim, NEEDS, DAY, $, SIZE0, esc, KEY, OLDKEY, S, when, live, pack, sleep });
})();
