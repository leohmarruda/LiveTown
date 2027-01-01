/* LiveTown, interface: the main loop. Loaded last. */
import { LGSound } from '../view/sound.js';
import { L } from '../engine/index.js';
import { AI } from './ai.js';
import { $, S, when, pack, ui } from './state.js';
import { boot } from './storage.js';
import { idle, invent } from './invent.js';
import { panel, named } from './panel.js';
import { speedUI, drawRose, overlay } from './overlay.js';

function step(s) {
  // one moment that goes wrong must not stop the town
  try {
    s.step();
  } catch (e) {
    if (e?.message !== ui.stepWhy) console.error(e);
    ui.stepWhy = e?.message;
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - ui.last) / 1000 || 0);
  ui.last = now;
  const paused = !ui.speed || $('dlg').open;
  if (!paused) {
    ui.acc += dt * 3.2 * ui.speed;
    let n = 0;
    while (ui.acc >= 1) {
      ui.acc--;
      if (n++ < 8) for (const s of ui.sims) step(s);
    }
  }
  if (ui.view) {
    try {
      ui.view.selPet = ui.selPet;
      ui.view.frame(dt, paused ? Math.min(ui.acc, 1) : ui.acc, ui.sel, ui.selObj);
      overlay();
      const n = ui.view.north.toFixed(1);
      if (n !== ui.shownNorth) {
        ui.shownNorth = n;
        drawRose(+n);
      }
      LGSound.frame(S(), ui.view, ui.speed, paused);
    } catch (e) {
      ui.viewFailed || console.error(e);
      ui.viewFailed = true;
    }
  }
  if (now - ui.slow > 400) {
    ui.slow = now;
    const s = S().s;
    $('clock').textContent =
      `${L.cap(when(s.t))} · ${L.cap(L.SEASONS[S().season])}, ${S().skyName.toLowerCase()} ${Math.round(S().temp)}°`.replace(
        '-',
        '−'
      );
    const recent = s.log
      .filter(l => s.t - l.t < 60 && l.k !== 'talk')
      .slice(-3)
      .reverse()
      .map(l => `<div>${named(l.text)}</div>`)
      .join('');
    if (recent !== ui.tickHtml) {
      ui.tickHtml = recent;
      $('tick').innerHTML = recent;
    }
    if (s.want && !ui.job && AI.state === 'on') {
      const c = S().takeIdeaRequest();
      if (c) invent('', c);
    }
    if (AI.state === 'off' && s.aiIdeas) S().stopAiIdeas();
    panel();
  }
}
const start = data => {
  boot(data);
  requestAnimationFrame(loop);
};
AI.onState = () => {
  if (!ui.job && !ui.told) idle();
};
window.claude?.hot?.snapshot?.(pack);
speedUI();
idle();
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
