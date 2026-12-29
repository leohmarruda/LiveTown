/* LiveTown, interface: starting, keeping the town in this browser, and files. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, Sim, DAY, $, SIZE0, esc, KEY, OLDKEY, S, when, pack } = App;

  /* ---------- starting world ---------- */
  function firstWorld(size = 'medium') {
    const s = Sim.create({ ...L.normWorld(L.DEFAULT), size, pop: SIZE0[size] }, 11);
    for (let i = 0; i < 40; i++) s.step();
    const raw = {
      name: 'Floating bakery',
      idea: 'Bread smells the same to an Isk and a Morrow. So I put the oven where neither family owns the ground.',
      size: 2,
      place: 'water',
      uses: ['eat', 'trade', 'warm'],
      price: 2,
      effect: 'Both families queue on the same shore. It also puts a hot oven on a wooden raft.',
      parts: [
        { p: 'raft', s: [1.96, 0.16, 1.96] },
        { p: 'wall', x: -0.35, y: 0.16, z: -0.7, s: [1.15, 0.85, 0.1], c: 'wall' },
        { p: 'wall', x: -0.88, y: 0.16, z: -0.25, s: [0.1, 0.85, 0.95], c: 'wall' },
        { p: 'oven', x: -0.4, y: 0.16, z: -0.3, s: [0.75, 0.7, 0.65], c: 'light' },
        { p: 'gable', x: -0.35, y: 1.12, z: -0.25, s: [1.4, 0.5, 1.25], c: 'accent' },
        { p: 'pillar', x: 0.18, y: 0.16, z: 0.26, s: [0.09, 0.96, 0.09], m: 'wood', c: 'trim' },
        { p: 'pillar', x: -0.86, y: 0.16, z: 0.3, s: [0.09, 0.96, 0.09], m: 'wood', c: 'trim' },
        { p: 'counter', x: -0.35, y: 0.16, z: 0.56, s: [1.05, 0.4, 0.3], c: 'trim' },
        { p: 'sign', x: 0.62, y: 0.72, z: 0.62, s: [0.6, 0.42, 0.06], c: 'trim' },
        { p: 'pillar', x: 0.62, y: 0.16, z: 0.58, s: [0.08, 0.6, 0.08], m: 'wood', c: 'trim' },
        { p: 'crate', x: 0.65, y: 0.16, z: -0.5 },
        { p: 'barrel', x: 0.3, y: 0.16, z: -0.72 },
        { p: 'lantern', x: 0.78, y: 0.16, z: 0.1 }
      ],
      sign: "<svg viewBox='0 0 120 80'><rect width='120' height='80' fill='#f4ead8'/><path d='M22 56 C14 24 106 24 98 56 Z' fill='#d98f3f'/><path d='M42 38 L50 54 M58 34 L66 54 M75 36 L82 54' stroke='#8a4c22' stroke-width='5'/><rect x='14' y='60' width='92' height='7' fill='#37506b'/></svg>"
    };
    const r = L.checkCard(raw, s.s),
      who = s.s.cits.find(c => c.name.startsWith('Tove')),
      sp = s.findSpot(r.card),
      o = s.place(r.card, sp, who, 'sample');
    s.log('invent', `${who.name} has an idea: Floating bakery.`, [who.id]);
    o.trial = null;
    for (let i = 0; i < DAY - 20; i++) s.step();
    s.s.auto = 1;
    return s;
  }
  /* One tab keeps the town: the one opened last, or the one that last opened a town. Others stop writing. */
  const OWNER = KEY + '-tab',
    TAB = `${Date.now()}-${Math.random()}`;
  function claim() {
    try {
      localStorage.setItem(OWNER, TAB);
    } catch {}
  }
  /* A stored town that cannot be opened is copied aside before anything writes over it */
  let held = false; // true when there was no room for the copy, so the original must stay
  function setAside(data) {
    try {
      const k = KEY + '-unreadable',
        there = localStorage.getItem(k);
      localStorage.setItem(there && there !== data ? `${k}-${Date.now()}` : k, data);
    } catch {
      held = true;
    }
  }
  function boot(d) {
    let lost = false,
      raw = null;
    claim();
    d = d && d.sims ? d : null;
    try {
      raw = localStorage.getItem(KEY) || localStorage.getItem(OLDKEY);
      d = d || JSON.parse(raw);
    } catch {
      d = null;
    }
    try {
      if (d?.sims?.length) {
        App.sims = d.sims.map(s => new Sim(s));
        App.sims[0].avgMood();
        App.cur = Math.min(d.cur | 0, App.sims.length - 1);
        App.sel = d.sel ?? null;
        App.tab = d.tab || 'town';
      }
    } catch {
      App.sims = [];
    }
    if (!App.sims.length) {
      if (raw) {
        setAside(raw);
        lost = true;
      }
      App.sims = [firstWorld()];
      App.cur = 0;
      App.sel = S().s.cits.find(c => c.name.startsWith('Tove'))?.id ?? null;
    }
    try {
      App.view = new window.LGView.View($('cv'));
    } catch {
      $('tick').innerHTML = '<div>This browser cannot draw 3D graphics, so the city stays hidden. The panel still works.</div>';
    }
    adopt();
    document.fonts?.ready.then(() => App.view && App.view.setSim(S()));
    requestAnimationFrame(App.loop);
    setInterval(save, 8000);
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => document.hidden && save());
    if (lost)
      App.idle(
        held
          ? 'The town kept in this browser could not be opened, and there is no room to copy it aside. It is left untouched, so this new town is not kept. Use Save in the menu.'
          : 'The town kept in this browser could not be opened, so a new one starts. The old data was set aside, not deleted.'
      );
  }
  /* The town being played lives in this browser: every 8 seconds, and whenever the page is hidden or closed */
  App.kept = null; // { at } after a save, { error } when this browser refuses, { away } when another tab keeps the town
  function save() {
    const failed = App.kept?.error;
    if (held) return void (App.kept = { error: 1 });
    try {
      const owner = localStorage.getItem(OWNER);
      if (owner && owner !== TAB) {
        if (!App.kept?.away)
          App.idle('This town is open in another tab, so this tab is no longer kept. Reload to continue from the kept town.');
        App.kept = { away: 1 };
        return;
      }
      localStorage.setItem(KEY, JSON.stringify(pack()));
      App.kept = { at: Date.now() };
    } catch {
      App.kept = { error: 1 };
      if (!failed) App.idle('This browser does not let the page keep your town. Use Save in the menu before you close it.');
    }
  }
  function adopt() {
    App.view && App.view.setSim(S());
    const w = S().s.card;
    $('wname').textContent = w.name;
    document.documentElement.style.setProperty('--w', w.palette.accent);
    $('stage').style.background = w.palette.sky;
    if (!S().c(App.sel)) App.sel = null;
    App.selPet = null;
    App.selObj = null;
    App.bubs();
    App.tabsUI();
    App.panel(true);
  }
  function open2(s) {
    s.s.auto = 1;
    App.job?.ctl.abort();
    App.sims = [s];
    App.cur = 0;
    App.sel = null;
    App.tab = 'town';
    App.busy = {};
    App.says = {};
    App.speed = 1;
    App.sp();
    $('dlg').close();
    if (App.view) {
      App.view.zoom = L.N;
      App.view.at.set(0, 0, 0);
      App.view.focus(L.N / 2, L.N / 2, L.N * 0.73);
    }
    adopt();
    App.idle();
    claim();
    save();
  }

  /* ---------- events ---------- */
  let dl = null;
  (async () => {
    try {
      dl = window.claude?.use ? await window.claude.use('downloads') : null;
    } catch {
      dl = null;
    }
  })();
  /* A town as a file. On claude.ai the page has to ask for a download; a copy on your own computer can simply save it. */
  const fileName = s =>
    `${(
      s.card.name
        .normalize('NFD')
        .replace(/[^a-zA-Z0-9 ]/g, '')
        .trim()
        .replace(/ +/g, '-') || 'town'
    ).toLowerCase()}-day-${Math.floor(s.t / DAY) + 1}.json`;
  async function download() {
    const filename = fileName(S().s),
      data = L.writeSave(pack());
    if (!dl && !App.LOCAL)
      return App.idle(
        'Files cannot be saved in this view. Open the page in Claude, signed in, and try again. Your town is still kept in this browser.'
      );
    App.idle('Preparing the file…');
    try {
      if (dl) await dl.save({ filename, data });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      App.idle(`Saved as ${filename}.`);
    } catch (e) {
      App.idle(
        /declin|cancel|denied|abort/i.test((e?.code || '') + (e?.message || ''))
          ? 'Saving was cancelled.'
          : 'The file could not be saved. Try again.'
      );
    }
  }
  function loadDlg() {
    const w = S().s.card;
    $('dbody').innerHTML =
      `<h2 id="dh">Load a saved town</h2><p>This replaces ${esc(w.name)}, the town you are playing now. If you want to keep it, close this and choose Save first.</p><label for="sv-up">Saved town (.json)</label><input type="file" id="sv-up" accept=".json,application/json"><p id="sv-m" role="status" class="mut" style="margin-top:12px"></p><button data-d="close" style="margin-top:8px">Close</button>`;
    if (!$('dlg').open) $('dlg').showModal();
  }
  async function upload(f) {
    if (!f) return;
    const m = $('sv-m');
    m.className = 'mut';
    m.textContent = 'Checking the file…';
    if (f.size > 12e6) {
      m.className = 'bad';
      m.textContent = 'This file is too large to be a saved town.';
      return;
    }
    try {
      const d = L.openSave(await f.text()),
        next = d.sims.map(s => new Sim(s));
      App.job?.ctl.abort();
      App.sims = next;
      App.cur = d.cur;
      App.sel = d.sel;
      App.tab = 'town';
      App.busy = {};
      App.says = {};
      App.speed = 1;
      App.sp();
      $('dlg').close();
      if (App.view) {
        App.view.zoom = L.N;
        App.view.at.set(0, 0, 0);
        App.view.focus(L.N / 2, L.N / 2, L.N * 0.73);
      }
      adopt();
      App.idle(`${S().s.card.name} is open, on ${when(S().s.t)}.`);
      claim();
      save();
    } catch (e) {
      m.className = 'bad';
      m.textContent = `${e?.message || 'This file could not be opened.'} Your current town is unchanged.`;
      $('sv-up').value = '';
    }
  }
  Object.assign(App, { firstWorld, boot, adopt, open2, loadDlg, download, upload, save });
})();
