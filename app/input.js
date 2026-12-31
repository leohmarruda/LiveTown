/* LiveTown, interface: clicks, keys, forms, menu and touch. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const {
    L,
    $,
    S,
    firstWorld,
    adopt,
    think,
    act,
    tell,
    tabsUI,
    panel,
    SIZE,
    askWorld,
    writeWorld,
    found,
    open2,
    download,
    upload,
    menu,
    sp,
    meet,
    follow,
    sndUI,
    roseUI
  } = App;

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset,
      sim = S(),
      c = sim.c(App.sel);
    if (d.sp) {
      App.speed = +d.sp;
      sp();
    } else if (d.tab) {
      App.tab = d.tab;
      if (App.tab === 'person' && c == null) App.sel = null;
      tabsUI();
      panel(true);
      $('tab-' + App.tab)?.focus({ preventScroll: true });
    } else if (d.sub) App.showPart(d.sub);
    else if (d.act === 'lawopen') {
      const f = $('lawf');
      f.hidden = !f.hidden;
      $('l-open').hidden = !f.hidden;
      $('l-open').setAttribute('aria-expanded', !f.hidden);
      $('l-msg').textContent = '';
      App.lawForm();
      $(f.hidden ? 'l-open' : 'l-by').focus({ preventScroll: true });
      f.scrollIntoView({ block: 'nearest' });
    } else if (d.repealing) {
      App.repeal = +d.repealing;
      panel(true);
      document.querySelector('[data-repeal]')?.focus();
    } else if (d.act === 'norepeal') {
      const id = App.repeal;
      App.repeal = null;
      panel(true);
      document.querySelector(`[data-repealing="${id}"]`)?.focus();
    } else if (d.cit) follow(d.cit);
    else if (d.obj) {
      App.selObj = +d.obj;
      App.sel = null;
      const o = sim.o(App.selObj);
      if (o && App.view) App.view.focus(o.x + 1, o.y + 1, Math.min(App.view.zoom, 13));
      panel(true);
      $('panel').scrollTop = 0;
    } else if (d.ev) {
      const k = sim.event(d.ev);
      if (k) follow(k.id);
      panel();
    } else if (d.mode && c) {
      c.mode = d.mode;
      if (c.act?.label === 'Waiting for your order') c.act = null;
      panel(true);
      $('tellt')?.focus();
    } else if (d.op) {
      const o = $('p-ops')._ops[+d.op];
      if (o) {
        c.order = null;
        c.reply = {
          ctl: true,
          say: 'As you say.',
          verdict: 'accept',
          did: act(sim, c, o, true) ? o.label : 'That is no longer possible.'
        };
        $('p-ops')._t = 0;
        b.blur();
        panel();
      }
    } else if (d.fut) {
      App.cur = +d.fut;
      menu(0);
      if (App.view) App.view.setGhost(null);
      adopt();
    } else if (d.act === 'mend') {
      const o = sim.o(App.selObj),
        q =
          o &&
          sim.s.cits
            .filter(
              q =>
                !L.isChild(q) &&
                !['beast', 'bird'].includes(q.body) &&
                !(q.sick?.v > 40) &&
                !['fight', 'douse', 'sleep'].includes(q.act?.act) &&
                !q.order?.steps.some(x => ['waiting', 'doing'].includes(x.state))
            )
            .sort(
              (x, y) =>
                (['carpenter', 'mason', 'smith'].includes(y.job) - ['carpenter', 'mason', 'smith'].includes(x.job)) * 6 +
                Math.hypot(x.x - o.x, x.y - o.y) -
                Math.hypot(y.x - o.x, y.y - o.y)
            )[0];
      if (q) {
        sim.order(
          q,
          'Repair ' + o.card.name,
          Array.from({ length: Math.min(3, Math.ceil((92 - o.hp) / 35)) }, () => ({ act: 'repair', target: o.card.name })),
          true
        );
        b.textContent = `${q.name} is on the way`;
        b.disabled = true;
      }
    } else if (d.toss) {
      App.tossing = d.toss;
      panel(true);
      document.querySelector('.toss [data-act=keepit]')?.focus();
    } else if (d.act === 'keepit') {
      App.tossing = null;
      panel(true);
    } else if (d.act === 'toss' && App.tossing) {
      const id = +App.tossing.slice(1);
      if (App.tossing[0] === 'o') {
        const o = sim.o(id);
        if (o) sim.scrap(o);
        App.selObj = null;
      } else {
        const r = (sim.s.rides || []).find(r => r.id === id);
        if (r) sim.scrapRide(r);
        App.seen = null;
      }
      App.tossing = null;
      panel(true);
    } else if (d.act === 'vendor') {
      const V = sim.callVendor();
      if (V && App.view) App.view.focus(V.x, V.y, 11);
      b.blur();
      panel();
    } else if (d.act === 'think') think(c);
    else if (d.sky) {
      sim.setSky(d.sky, 110);
      for (const q of sim.s.cits) sim.dress(q);
      b.blur();
      panel();
    } else if (d.act === 'season') {
      sim.nextSeason();
      for (const q of sim.s.cits) sim.dress(q);
      b.blur();
      panel();
    } else if (d.addpet) {
      if (sim.s.pets.length < 24) {
        const p = sim.addPet({ type: d.addpet }, [L.mid() + 1, L.mid()]);
        App.view && App.view.focus(p.x, p.y, 9);
        panel();
      }
    } else if (d.power) {
      const P = sim.s.power;
      if (d.power === 'knock') {
        const p = sim.knock();
        if (p) App.view && App.view.focus(p.x, p.y, 9);
      } else P.rate = Math.max(1, Math.min(12, P.rate + (d.power === 'up' ? 1 : -1)));
      b.blur();
      panel();
    } else if (d.gen) {
      sim.give(sim.o(App.selObj), d.gen);
      b.blur();
      panel();
    } else if (d.visit) {
      const w = sim.visit(d.visit) || sim.s.wild.find(w => L.VISITORS[w.kind]);
      if (w) meet(w.id, 12);
      b.blur();
    } else if (d.seepet) meet(d.seepet, 8);
    else if (d.ride) {
      if (sim.s.rides.length < 14) {
        const r = sim.addRide({ type: d.ride }, [L.mid() + 1, L.mid() - 1]);
        App.view && App.view.focus(r.x, r.y, 10);
        panel();
      }
    } else if (d.look) {
      const r = sim.s.rides.find(r => r.id === +d.look);
      if (r) {
        App.seen = r.id;
        if (r.rider) follow(r.rider, 10);
        else App.view && App.view.focus(r.x, r.y, 9);
      }
    } else if (d.unrec) {
      sim.s.recur = sim.s.recur.filter(r => r.id !== +d.unrec);
      panel();
    } else if (d.act === 'force') {
      if (c?.reply) {
        const q = c.reply.ask;
        c.mode = 'control';
        panel(true);
        tell(c, q);
      }
    } else if (d.act === 'leave') {
      if (c) {
        sim.leave(c);
        App.sel = null;
        panel(true);
      }
    } else if (d.act === 'all') {
      App.sel = null;
      App.selPet = null;
      panel(true);
    } else if (d.act === 'ideas') {
      sim.s.aiIdeas = 3;
      b.blur();
      panel();
    } else if (d.act === 'tryrules') {
      sim.addStarterRules();
      b.blur();
      panel(true);
    } else if (d.act === 'droprules') {
      sim.removeRules();
      b.blur();
      panel(true);
    } else if (d.act === 'noideas') {
      sim.s.aiIdeas = 0;
      sim.s.want = null;
      b.blur();
      panel();
    } else if (d.act === 'look') {
      const o = sim.o(App.selObj);
      o && App.view && App.view.focus(o.x + 1, o.y + 1, 9);
    } else if (d.act === 'burn') {
      sim.ignite(sim.o(App.selObj));
      b.blur();
      panel();
    } else if (d.act === 'branch') {
      App.sims[0] = S();
      const k = S().clone();
      App.sims[0].s.split = k.s.split = k.s.t;
      k.s.rng ^= 0;
      App.sims = [App.sims[0], k];
      App.cur = 1;
      App.tab = 'futures';
      menu(0);
      adopt();
    } else if (d.act === 'keep') {
      App.sims = [S()];
      App.cur = 0;
      menu(0);
      adopt();
    } else if (d.ex) {
      $('wt').value = d.ex;
      $('wt').focus();
    } else if (d.d === 'close') $('dlg').close();
    else if (d.d === 'again') askWorld();
    else if (d.d === 'stop') App.wctl?.abort();
    else if (d.d === 'found') found();
    else if (d.d === 'kettle') {
      const s = firstWorld(App.wsize);
      open2(s);
    } else if (b.id === 'newb') menu($('newm').hidden);
    else if (d.d === 'new') {
      menu(0);
      askWorld();
    } else if (d.d === 'load') {
      menu(0);
      App.loadDlg();
    } else if (d.d === 'key') {
      menu(0);
      App.keyDlg();
    } else if (d.d === 'settings') {
      menu(0);
      App.settingsDlg();
    } else if (d.d === 'usual') App.usual();
    else if (d.d === 'keyoff') App.dropKey();
    else if (d.d === 'download') {
      menu(0);
      download();
    } else if (b.id === 'rose') {
      if (App.view) {
        App.view.turn(1);
        roseUI();
      }
    } else if (b.id === 'snd') {
      LGSound.mute(!LGSound.muted);
      sndUI();
    } else if (b.id === 'zin') {
      App.view?.zoomBy(0.78);
    } else if (b.id === 'zout') App.view?.zoomBy(1.28);
  });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.drop')) menu(0);
  });
  $('newm').parentNode.addEventListener('keydown', e => {
    const m = $('newm');
    if (m.hidden) return;
    const L = [...m.children],
      i = L.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      menu(0);
      $('newb').focus();
    } else if (e.key === 'Tab') menu(0);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      L[(i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length].focus();
    }
  });
  document.addEventListener('submit', e => {
    if (e.target.id === 'invf') return;
    e.preventDefault();
    if (e.target.id === 'keyf') return App.useKey();
    if (e.target.id === 'wf') {
      const t = $('wt').value.trim();
      if (t) writeWorld(t);
      else $('wm').textContent = 'Write a sentence first, or pick an example.';
    }
    if (e.target.id === 'tellf') {
      const t = $('tellt').value.trim();
      $('tellt').value = '';
      tell(S().c(App.sel), t);
    }
    if (e.target.id === 'lawf') {
      const own = $('l-act').value === 'other';
      if (own && !App.lawRead) return App.readLaw();
      const l = L.normLaw(
          {
            ...(own ? { deed: App.lawRead } : {}),
            who: $('l-who').value,
            modal: $('l-modal').value,
            act: own ? '' : $('l-act').value,
            cond: $('l-modal').value === 'must' ? 'at any time' : $('l-cond').value,
            pen: $('l-pen').value,
            fine: $('l-fine').value
          },
          S().s.card
        ),
        r = S().propose(l, S().c(+$('l-by').value));
      $('l-msg').textContent = r.ok
        ? `${S().c(+$('l-by').value).name} proposes it. The town meets in the square at 18:00 to vote.`
        : r.why;
      if (r.ok) {
        App.lawRead = null;
        $('l-text').value = '';
        $('lawf').hidden = true;
        $('l-open').hidden = false;
        $('l-open').setAttribute('aria-expanded', false);
      }
      document.activeElement?.blur();
      panel();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'wsize') {
      App.wsize = e.target.value;
      const p = $('w-pop');
      if (p) p.value = SIZE[App.wsize][2];
      return;
    }
    if (e.target.dataset?.repeal) {
      const l = S().s.laws.find(l => l.id === +e.target.dataset.repeal),
        q = S().c(+e.target.value);
      if (l && q) {
        const r = S().propose({ ...l, repeal: l.id }, q);
        App.repeal = null;
        if (!r.ok) {
          $('l-msg').textContent = r.why;
        }
      }
      e.target.blur();
      panel();
      return;
    }
    if (['l-act', 'l-modal', 'l-pen', 'l-who'].includes(e.target.id)) {
      if (e.target.id === 'l-act' || e.target.id === 'l-modal') App.lawRead = null;
      App.lawForm();
      return;
    }
    if (e.target.id === 'sv-up') return upload(e.target.files[0]);
    const c = S().c(App.sel);
    if (e.target.id === 'p-gen' && c) {
      c.gender = e.target.value;
      panel();
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'l-text') return;
    App.lawRead = null; // the words changed, so Claude has to read them again
    App.lawSay = '';
    App.lawForm();
  });
  $('dlg').addEventListener('close', () => {
    App.wctl?.abort();
  });
  addEventListener('pointerdown', () => (App.down = true), true);
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => setTimeout(() => (App.down = false), 60), true);
  {
    const cv = $('cv'),
      pts = new Map();
    let moved = 0,
      pd = 0;
    cv.onpointerdown = e => {
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) moved = 0;
      else moved = 99;
      pd = 0;
      if (App.view) App.view.goal = null;
    };
    cv.onpointermove = e => {
      const p = pts.get(e.pointerId);
      if (!p || !App.view) return;
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1 && moved > 5) App.view.pan(dx, dy);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pd) App.view.zoomBy(pd / d);
        pd = d;
        App.view.pan(dx / 2, dy / 2);
      }
    };
    cv.onpointerup = cv.onpointercancel = e => {
      pts.delete(e.pointerId);
      if (moved < 6 && e.type === 'pointerup' && App.view) {
        const r = cv.getBoundingClientRect(),
          h = App.view.pickAt(e.clientX - r.left, e.clientY - r.top, App.acc);
        if (h?.pet) meet(h.pet, App.view.zoom);
        else if (h?.citizen) follow(h.citizen, App.view.zoom);
        else if (h?.object) {
          App.selObj = h.object;
          App.sel = null;
          App.selPet = null;
          App.tab = 'things';
          tabsUI();
          panel(true);
          $('panel').scrollTop = 0;
        }
      }
    };
    cv.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        App.view && App.view.zoomBy(Math.exp(e.deltaY * 0.0012));
      },
      { passive: false }
    );
    cv.onkeydown = e => {
      const m = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
      if (m && App.view) {
        e.preventDefault();
        App.view.pan(...m);
      }
      if (e.key === '+' || e.key === '=') App.view?.zoomBy(0.8);
      if (e.key === '-') App.view?.zoomBy(1.25);
    };
  }
})();
