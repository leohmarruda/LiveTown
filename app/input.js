/* LiveTown, interface: clicks, keys, forms, menu and touch. */
import { LGSound } from '../view/sound.js';
import { L } from '../engine/index.js';
import { $, S, ui } from './state.js';
import { firstWorld, adopt, openWorld, download, upload, loadDlg } from './storage.js';
import { think, act, tell } from './minds.js';
import { tabsUI, panel } from './panel.js';
import { SIZE, askWorld, writeWorld, found } from './worlds.js';
import { menu, keyDlg, dropKey, useKey } from './menu.js';
import { speedUI, meet, follow, sndUI, roseUI } from './overlay.js';
import { showPart } from './tabs/people.js';
import { lawForm, readLaw } from './tabs/laws.js';
import { settingsDlg, usual } from './settings.js';

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset,
    sim = S(),
    c = sim.c(ui.sel);
  if (d.sp) {
    ui.speed = +d.sp;
    speedUI();
  } else if (d.tab) {
    ui.tab = d.tab;
    if (ui.tab === 'person' && c == null) ui.sel = null;
    tabsUI();
    panel(true);
    $('tab-' + ui.tab)?.focus({ preventScroll: true });
  } else if (d.sub) showPart(d.sub);
  else if (d.act === 'lawopen') {
    const f = $('lawf');
    f.hidden = !f.hidden;
    $('l-open').hidden = !f.hidden;
    $('l-open').setAttribute('aria-expanded', !f.hidden);
    $('l-msg').textContent = '';
    lawForm();
    $(f.hidden ? 'l-open' : 'l-by').focus({ preventScroll: true });
    f.scrollIntoView({ block: 'nearest' });
  } else if (d.repealing) {
    ui.repeal = +d.repealing;
    panel(true);
    document.querySelector('[data-repeal]')?.focus();
  } else if (d.act === 'norepeal') {
    const id = ui.repeal;
    ui.repeal = null;
    panel(true);
    document.querySelector(`[data-repealing="${id}"]`)?.focus();
  } else if (d.cit) follow(d.cit);
  else if (d.obj) {
    ui.selObj = +d.obj;
    ui.sel = null;
    const o = sim.o(ui.selObj);
    if (o && ui.view) ui.view.focus(o.x + 1, o.y + 1, Math.min(ui.view.zoom, 13));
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
    ui.cur = +d.fut;
    menu(0);
    if (ui.view) ui.view.setGhost(null);
    adopt();
  } else if (d.act === 'mend') {
    const o = sim.o(ui.selObj),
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
    ui.tossing = d.toss;
    panel(true);
    document.querySelector('.toss [data-act=keepit]')?.focus();
  } else if (d.act === 'keepit') {
    ui.tossing = null;
    panel(true);
  } else if (d.act === 'toss' && ui.tossing) {
    const id = +ui.tossing.slice(1);
    if (ui.tossing[0] === 'o') {
      const o = sim.o(id);
      if (o) sim.scrap(o);
      ui.selObj = null;
    } else {
      const r = (sim.s.rides || []).find(r => r.id === id);
      if (r) sim.scrapRide(r);
      ui.seen = null;
    }
    ui.tossing = null;
    panel(true);
  } else if (d.act === 'vendor') {
    const V = sim.callVendor();
    if (V && ui.view) ui.view.focus(V.x, V.y, 11);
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
      ui.view && ui.view.focus(p.x, p.y, 9);
      panel();
    }
  } else if (d.power) {
    const P = sim.s.power;
    if (d.power === 'knock') {
      const p = sim.knock();
      if (p) ui.view && ui.view.focus(p.x, p.y, 9);
    } else P.rate = Math.max(1, Math.min(12, P.rate + (d.power === 'up' ? 1 : -1)));
    b.blur();
    panel();
  } else if (d.gen) {
    sim.give(sim.o(ui.selObj), d.gen);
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
      ui.view && ui.view.focus(r.x, r.y, 10);
      panel();
    }
  } else if (d.look) {
    const r = sim.s.rides.find(r => r.id === +d.look);
    if (r) {
      ui.seen = r.id;
      if (r.rider) follow(r.rider, 10);
      else ui.view && ui.view.focus(r.x, r.y, 9);
    }
  } else if (d.unrec) {
    sim.cancelRecurring(+d.unrec);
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
      ui.sel = null;
      panel(true);
    }
  } else if (d.act === 'all') {
    ui.sel = null;
    ui.selPet = null;
    panel(true);
  } else if (d.act === 'ideas') {
    sim.allowAiIdeas(3);
    b.blur();
    panel();
  } else if (d.act === 'bringcrown') {
    sim.bringItem('crown');
    b.blur();
    panel(true);
  } else if (d.act === 'finditem') {
    const i = sim.s.items?.find(i => i.id === +d.id);
    if (i?.at) ui.view && ui.view.focus(i.at.x, i.at.y, 9);
  } else if (d.act === 'dropitem') {
    sim.removeItem(+d.id);
    b.blur();
    panel(true);
  } else if (d.act === 'tryrules') {
    sim.addStarterRules();
    b.blur();
    panel(true);
  } else if (d.act === 'droprules') {
    sim.removeRules();
    b.blur();
    panel(true);
  } else if (d.act === 'noideas') {
    sim.stopAiIdeas();
    b.blur();
    panel();
  } else if (d.act === 'look') {
    const o = sim.o(ui.selObj);
    o && ui.view && ui.view.focus(o.x + 1, o.y + 1, 9);
  } else if (d.act === 'burn') {
    sim.ignite(sim.o(ui.selObj));
    b.blur();
    panel();
  } else if (d.act === 'branch') {
    ui.sims[0] = S();
    const k = S().clone();
    ui.sims[0].s.split = k.s.split = k.s.t;
    ui.sims = [ui.sims[0], k];
    ui.cur = 1;
    ui.tab = 'futures';
    menu(0);
    adopt();
  } else if (d.act === 'keep') {
    ui.sims = [S()];
    ui.cur = 0;
    menu(0);
    adopt();
  } else if (d.ex) {
    $('wt').value = d.ex;
    $('wt').focus();
  } else if (d.d === 'close') $('dlg').close();
  else if (d.d === 'again') askWorld();
  else if (d.d === 'stop') ui.wctl?.abort();
  else if (d.d === 'found') found();
  else if (d.d === 'kettle') {
    const s = firstWorld(ui.wsize);
    openWorld(s);
  } else if (b.id === 'newb') menu($('newm').hidden);
  else if (d.d === 'new') {
    menu(0);
    askWorld();
  } else if (d.d === 'load') {
    menu(0);
    loadDlg();
  } else if (d.d === 'key') {
    menu(0);
    keyDlg();
  } else if (d.d === 'settings') {
    menu(0);
    settingsDlg();
  } else if (d.d === 'usual') usual();
  else if (d.d === 'keyoff') dropKey();
  else if (d.d === 'download') {
    menu(0);
    download();
  } else if (b.id === 'rose') {
    if (ui.view) {
      ui.view.turn(1);
      roseUI();
    }
  } else if (b.id === 'snd') {
    LGSound.mute(!LGSound.muted);
    sndUI();
  } else if (b.id === 'zin') {
    ui.view?.zoomBy(0.78);
  } else if (b.id === 'zout') ui.view?.zoomBy(1.28);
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
  if (e.target.id === 'keyf') return useKey();
  if (e.target.id === 'wf') {
    const t = $('wt').value.trim();
    if (t) writeWorld(t);
    else $('wm').textContent = 'Write a sentence first, or pick an example.';
  }
  if (e.target.id === 'tellf') {
    const t = $('tellt').value.trim();
    $('tellt').value = '';
    tell(S().c(ui.sel), t);
  }
  if (e.target.id === 'lawf') {
    const own = $('l-act').value === 'other';
    if (own && !ui.lawRead) return readLaw();
    const l = L.normLaw(
        {
          ...(own ? { deed: ui.lawRead } : {}),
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
      ui.lawRead = null;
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
    ui.wsize = e.target.value;
    const p = $('w-pop');
    if (p) p.value = SIZE[ui.wsize][2];
    return;
  }
  if (e.target.dataset?.repeal) {
    const l = S().s.laws.find(l => l.id === +e.target.dataset.repeal),
      q = S().c(+e.target.value);
    if (l && q) {
      const r = S().propose({ ...l, repeal: l.id }, q);
      ui.repeal = null;
      if (!r.ok) {
        $('l-msg').textContent = r.why;
      }
    }
    e.target.blur();
    panel();
    return;
  }
  if (['l-act', 'l-modal', 'l-pen', 'l-who'].includes(e.target.id)) {
    if (e.target.id === 'l-act' || e.target.id === 'l-modal') ui.lawRead = null;
    lawForm();
    return;
  }
  if (e.target.id === 'sv-up') return upload(e.target.files[0]);
  const c = S().c(ui.sel);
  if (e.target.id === 'p-gen' && c) {
    c.gender = e.target.value;
    panel();
  }
});
document.addEventListener('input', e => {
  if (e.target.id !== 'l-text') return;
  ui.lawRead = null; // the words changed, so Claude has to read them again
  ui.lawSay = '';
  lawForm();
});
$('dlg').addEventListener('close', () => {
  ui.wctl?.abort();
});
addEventListener('pointerdown', () => (ui.down = true), true);
for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => setTimeout(() => (ui.down = false), 60), true);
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
    if (ui.view) ui.view.goal = null;
  };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId);
    if (!p || !ui.view) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1 && moved > 5) ui.view.pan(dx, dy);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) ui.view.zoomBy(pd / d);
      pd = d;
      ui.view.pan(dx / 2, dy / 2);
    }
  };
  cv.onpointerup = cv.onpointercancel = e => {
    pts.delete(e.pointerId);
    if (moved < 6 && e.type === 'pointerup' && ui.view) {
      const r = cv.getBoundingClientRect(),
        h = ui.view.pickAt(e.clientX - r.left, e.clientY - r.top, ui.acc);
      if (h?.pet) meet(h.pet, ui.view.zoom);
      else if (h?.citizen) follow(h.citizen, ui.view.zoom);
      else if (h?.object) {
        ui.selObj = h.object;
        ui.sel = null;
        ui.selPet = null;
        ui.tab = 'things';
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
      ui.view && ui.view.zoomBy(Math.exp(e.deltaY * 0.0012));
    },
    { passive: false }
  );
  cv.onkeydown = e => {
    const m = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    if (m && ui.view) {
      e.preventDefault();
      ui.view.pan(...m);
    }
    if (e.key === '+' || e.key === '=') ui.view?.zoomBy(0.8);
    if (e.key === '-') ui.view?.zoomBy(1.25);
  };
}
