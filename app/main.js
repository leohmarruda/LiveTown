/* LiveTown, interface: the main loop. Loaded last. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, AI, $, S, when, boot, pack, idle, invent, panel, named, sp, drawRose, overlay } = App;

  function step(s) {
    // one moment that goes wrong must not stop the town
    try {
      s.step();
    } catch (e) {
      if (e?.message !== App.stepWhy) console.error(e);
      App.stepWhy = e?.message;
    }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - App.last) / 1000 || 0);
    App.last = now;
    const paused = !App.speed || $('dlg').open;
    if (!paused) {
      App.acc += dt * 3.2 * App.speed;
      let n = 0;
      while (App.acc >= 1) {
        App.acc--;
        if (n++ < 8) for (const s of App.sims) step(s);
      }
    }
    if (App.view) {
      try {
        App.view.selPet = App.selPet;
        App.view.frame(dt, paused ? Math.min(App.acc, 1) : App.acc, App.sel, App.selObj);
        overlay();
        const n = App.view.north.toFixed(1);
        if (n !== App.roseA) {
          App.roseA = n;
          drawRose(+n);
        }
        LGSound.frame(S(), App.view, App.speed, paused);
      } catch (e) {
        App.told2 || console.error(e);
        App.told2 = true;
      }
    }
    if (now - App.slow > 400) {
      App.slow = now;
      const s = S().s;
      $('clock').textContent =
        `${L.cap(when(s.t))} · ${L.cap(L.SEASONS[S().season])}, ${S().skyName.toLowerCase()} ${Math.round(S().temp)}°`.replace(
          '-',
          '−'
        );
      const T3 = s.log
        .filter(l => s.t - l.t < 60 && l.k !== 'talk')
        .slice(-3)
        .reverse()
        .map(l => `<div>${named(l.text)}</div>`)
        .join('');
      if (T3 !== App.tickN) {
        App.tickN = T3;
        $('tick').innerHTML = T3;
      }
      if (s.want && !App.job && AI.state === 'on') {
        const c = S().c(s.want);
        s.want = null;
        if (c && s.aiIdeas > 0) {
          s.aiIdeas--;
          invent('', c);
        }
      }
      if (AI.state === 'off' && s.aiIdeas) {
        s.aiIdeas = 0;
        s.want = null;
      }
      panel();
    }
  }
  Object.assign(App, { loop });
  AI.onState = () => {
    if (!App.job && !App.told) idle();
  };
  window.claude?.hot?.snapshot?.(pack);
  sp();
  idle();
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
  else boot(window.claude?.hot?.data);
})();
