/* LiveTown, interface: from an idea to a thing, a character or an event. */
import { L } from '../engine/index.js';
import { AI } from './ai.js';
import { $, S, sleep, ui, mind } from './state.js';
import { tabsUI, panel } from './panel.js';
import { follow } from './overlay.js';

/* ---------- from idea to object ---------- */
const STEPS = ['Idea', 'Object card', 'World check', 'Glitch test', 'Construction'];
function jobUI() {
  const j = ui.job;
  $('steps').hidden = !j;
  if (j)
    $('steps').innerHTML = STEPS.map(
      (n, i) => `<i class="${i <= j.step ? (j.err && i === j.step ? 'no' : 'on') : ''}" title="${n}"></i>`
    ).join('');
  $('invb').textContent = j ? 'Stop' : 'Invent it';
  if (j) $('jobt').textContent = j.text;
}

export function idle(t) {
  ui.told = !!t;
  $('jobt').textContent =
    t ||
    (AI.state === 'on'
      ? 'A thing, a character, a vehicle or an event.'
      : AI.state === 'off'
        ? 'AI is not available here, so built-in rules make things, characters and events from your words.'
        : 'Connecting to the AI…');
}
export async function invent(text, citizen) {
  if (ui.job) return;
  const sim = S(),
    c =
      citizen || sim.c(ui.sel) || sim.one(sim.s.cits.filter(k => k.traits.includes('curious')).concat(sim.s.cits.slice(0, 3)));
  const j = (ui.job = {
      sim,
      c,
      step: 0,
      text: `${c.name} is thinking about ${text ? `“${text}”` : 'something new'}.`,
      ctl: new AbortController(),
      parts: []
    }),
    t0 = performance.now(),
    st = sim.s.stats,
    on = () => ui.sims.includes(sim) && !j.ctl.signal.aborted;
  jobUI();
  const site = sim.findSpot({ size: 2, water: false }, [13 + Math.random() * 5, 13 + Math.random() * 5]);
  j.kind =
    AI.state === 'on'
      ? null
      : L.eventOf(text)
        ? 'event'
        : L.petOf(text)
          ? 'animal'
          : L.rideOf(text)
            ? 'ride'
            : L.beingOf(text)
              ? 'character'
              : 'thing';
  const make = () =>
      L.eventOf(text)
        ? L.ruleEvent(sim, text)
        : L.petOf(text)
          ? { kind: 'animal', type: L.petOf(text) }
          : L.rideOf(text)
            ? L.ruleRide(sim, text)
            : L.beingOf(text)
              ? L.ruleCharacter(sim, text)
              : L.ruleInvention(sim, text),
    ghost = () => {
      if (['event', 'ride', 'animal'].includes(j.kind)) {
        ui.view && ui.view.setGhost(null);
        j.site = null;
        return;
      }
      if (j.kind === 'character') {
        ui.view && ui.view.setGhost(null);
        j.site = [12, 1];
        return;
      }
      if (j.kind && ui.view && S() === sim && site)
        ui.view.setGhost({ x: site[0], y: site[1], size: 2, parts: L.normParts(j.parts, 2, []) });
    };
  j.site = site;
  ghost();
  let raw = null,
    res = null,
    spot = null,
    trial = null,
    tries = 0,
    byAI = AI.state === 'on',
    note = '';
  const onText = ({ text: t }) => {
    const n = t.match(/"name"\s*:\s*"([^"]+)"/)?.[1],
      kd = t.match(/"kind"\s*:\s*"(\w+)"/)?.[1];
    if (kd && kd !== j.kind) {
      j.kind = ['character', 'event', 'ride', 'animal'].includes(kd) ? kd : 'thing';
      ghost();
    }
    const found = (t.match(/\{[^{}]*"p"\s*:[^{}]*\}/g) || [])
      .map(x => {
        try {
          return JSON.parse(x);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    j.name = n || j.name;
    if (j.step < 1) j.step = 1;
    if (found.length !== j.parts.length) {
      j.parts = found;
      ghost();
    }
    j.text =
      j.kind === 'event'
        ? `The AI is gathering ${j.name ? `“${j.name}”` : 'the clouds'}.`
        : j.kind === 'character'
          ? `The AI is imagining ${j.name || 'someone new'}.`
          : `The AI is drawing up ${j.name ? `“${j.name}”` : 'a design'}${found.length ? `: ${found.length} parts so far` : ''}.`;
    jobUI();
  };
  try {
    for (;;) {
      j.err = 0;
      j.step = 0;
      jobUI();
      if (byAI) {
        try {
          sim.s.stats.aiCalls++;
          raw = await AI.invent(sim, c, text, raw && res ? { raw, errors: res.errors } : null, {
            signal: j.ctl.signal,
            onText
          });
        } catch (e) {
          if (e?.code === 'cancelled' || !on()) throw e;
          note = AI.why(e) + ', so built-in rules made this one. ';
          if (e?.code === 'refused') {
            idle('The AI declined that idea. Try describing it another way.');
            throw { code: 'told' };
          }
          if (raw) {
            tries = 3;
          } else {
            byAI = false;
            raw = make();
          }
        }
      } else if (!raw) {
        await sleep(500);
        raw = make();
      }
      if (!on()) throw { code: 'cancelled' };
      j.kind = ['character', 'event', 'ride', 'animal'].includes(raw?.kind) ? raw.kind : 'thing';
      if (j.kind === 'animal') {
        j.name = L.str(raw.name, 22, 'Someone small');
        ghost();
        j.step = 2;
        res = L.checkPet(raw, sim.s);
        if (!res.errors.length) break;
        st.attempts++;
        st.failed++;
        idle(res.errors[0]);
        throw { code: 'told' };
      }
      if (j.kind === 'ride') {
        j.name = L.str(raw.name, 28, 'Something with legs or wheels');
        ghost();
        j.step = 3;
        j.text = `A test citizen takes “${j.name}” across a copy of the city.`;
        jobUI();
        await sleep(700);
        res = L.checkRide(raw, sim.s);
        if (!res.errors.length) {
          trial = sim.trialRide(res.card);
          if (!trial.ok) res.errors.push(trial.error);
        }
        if (!res.errors.length) break;
        j.err = 1;
        j.text = 'It failed: ' + res.errors[0];
        jobUI();
        await sleep(1400);
        if (byAI && tries < 3 && AI.state === 'on' && sim.s.rides.length < 14) {
          tries++;
          continue;
        }
        st.attempts++;
        st.failed++;
        idle(res.errors[0]);
        throw { code: 'told' };
      }
      if (j.kind === 'event') {
        j.name = L.str(raw.name, 34, 'Something');
        ghost();
        j.step = 2;
        j.text = `The world checks “${j.name}”: what it can do, and to whom.`;
        jobUI();
        await sleep(450);
        if ((sim.s.events || []).length > 2) {
          idle('Three events are already happening. Wait for one to pass.');
          throw { code: 'told' };
        }
        res = L.checkEvent(raw, sim.s);
        if (!res.errors.length) {
          j.step = 3;
          j.text = `“${j.name}” hits a copy of the city first.`;
          jobUI();
          await sleep(350);
          trial = sim.trialEvent(res.card);
          if (!trial.ok) res.errors.push(trial.error);
        }
        if (!res.errors.length) break;
        j.err = 1;
        j.text = 'It failed: ' + res.errors[0];
        jobUI();
        await sleep(1500);
        if (!on()) throw { code: 'cancelled' };
        if (byAI && tries < 3 && AI.state === 'on') {
          tries++;
          continue;
        }
        res = L.simplifyEvent(raw, sim.s);
        trial = sim.trialEvent(res.card);
        tries = 9;
        if (res.errors.length || !trial.ok) {
          st.attempts++;
          st.failed++;
          idle(`“${j.name}” could not happen here. ${res.errors[0] || trial.error}`);
          throw { code: 'told' };
        }
        break;
      }
      if (j.kind === 'character') {
        j.name = L.str(raw.name, 26, 'Someone');
        ghost();
        j.step = 2;
        j.text = `The world checks ${j.name}: who they are, what they would change.`;
        jobUI();
        await sleep(450);
        if (sim.s.cits.length >= 30) {
          idle('The town is full at 30 citizens. Send someone away first, from their page.');
          throw { code: 'told' };
        }
        res = L.checkCharacter(raw, sim.s);
        if (!res.errors.length) {
          j.step = 3;
          j.text = `${j.name} lives in a copy of the city for a few hours.`;
          jobUI();
          await sleep(350);
          trial = sim.trialCharacter(res.card);
          if (!trial.ok) res.errors.push(trial.error);
        }
        if (!res.errors.length) break;
        j.err = 1;
        j.text = 'It failed: ' + res.errors[0];
        jobUI();
        await sleep(1500);
        if (!on()) throw { code: 'cancelled' };
        if (byAI && tries < 3 && AI.state === 'on') {
          tries++;
          continue;
        }
        res = L.simplifyCharacter(raw, sim.s);
        trial = sim.trialCharacter(res.card);
        tries = 9;
        if (res.errors.length || !trial.ok) {
          st.attempts++;
          st.failed++;
          idle(`${j.name} could not live here. ${res.errors[0] || trial.error}`);
          throw { code: 'told' };
        }
        break;
      }
      j.parts = Array.isArray(raw?.parts) ? raw.parts : [];
      j.name = L.str(raw?.name, 36, 'Unnamed thing');
      ghost();
      j.step = 2;
      j.text = `The world checks “${j.name}”: materials, space, physics.`;
      jobUI();
      await sleep(450);
      res = L.checkCard(raw, sim.s);
      spot = sim.findSpot(res.card, site && !res.card.water ? site : null);
      if (!spot)
        res.errors.push(
          `There is no free ${res.card.size}×${res.card.size} plot ${res.card.water ? 'on the water' : 'on land'}. Make it smaller${res.card.water ? ' or place it on land' : ''}.`
        );
      if (!res.errors.length) {
        j.step = 3;
        j.text = `A test citizen tries “${j.name}” in a copy of the city.`;
        jobUI();
        await sleep(350);
        trial = sim.trial(res.card, spot);
        if (!trial.ok) res.errors.push(trial.error);
      }
      if (!res.errors.length) break;
      j.err = 1;
      j.text = 'It failed: ' + res.errors[0];
      jobUI();
      await sleep(1500);
      if (!on()) throw { code: 'cancelled' };
      if (byAI && tries < 3 && AI.state === 'on') {
        tries++;
        j.text = `The AI repairs it, attempt ${tries} of 3.`;
        jobUI();
        continue;
      }
      res = L.simplify(raw, sim.s);
      spot = sim.findSpot(res.card);
      trial = spot && sim.trial(res.card, spot);
      tries = 9;
      if (res.errors.length || !spot || !trial.ok) {
        st.attempts++;
        st.failed++;
        sim.log('invent', `${c.name} gives up on ${j.name}. ${res.errors[0] || 'There was no room for it.'}`, [c.id]);
        idle(`“${j.name}” could not be built here. ${res.errors[0] || 'There is no room left.'}`);
        throw { code: 'told' };
      }
      break;
    }
    if (!on()) throw { code: 'cancelled' };
    const count = () => {
      st.attempts++;
      if (tries === 9) st.simplified++;
      else if (tries) st.repaired++;
      else st.first++;
      byAI ? st.byAI++ : st.byRules++;
      st.waits.push(+((performance.now() - t0) / 1000).toFixed(1));
    };
    if (j.kind === 'animal') {
      count();
      const p = sim.addPet(res.card, [L.mid() + 1, L.mid()], res.card.type === 'dog' ? c : null);
      sim.log('love', `${p.name} the ${p.kind} arrives${p.owner ? ` with ${c.name}` : ''}. ${res.card.effect}`.trim(), [c.id]);
      if (S() === sim) {
        ui.tab = 'person';
        ui.sel = null;
        ui.selPet = p.id;
        tabsUI();
        panel(true);
        ui.view && ui.view.focus(p.x, p.y, 8);
      }
      idle(`${note}${p.name} the ${p.kind} is here.`);
      throw { code: 'told' };
    }
    if (j.kind === 'ride') {
      count();
      const r = sim.addRide(res.card, [L.mid() + 1, L.mid() - 1], c);
      sim.log('event', `${r.name} is in town. ${res.card.effect}`.trim());
      if (S() === sim) {
        ui.tab = 'things';
        tabsUI();
        panel(true);
        ui.view && ui.view.focus(r.x, r.y, 9);
      }
      idle(`${note}“${r.name}” is ready. In a test trip across town it was ${trial.speed} times faster than walking.`);
      throw { code: 'told' };
    }
    if (j.kind === 'event') {
      count();
      const e = sim.startEvent(res.card, byAI ? 'claude' : 'rules', null);
      if (S() === sim) {
        ui.tab = 'town';
        tabsUI();
        panel(true);
        if (ui.view) ui.view.focus(L.N / 2, L.N / 2, L.N * 0.85);
      }
      idle(
        `${note}${tries === 9 ? 'A milder version of ' : ''}“${e.card.name}” is here${e.card.every ? `, and will return every ${e.card.every === 1 ? 'day' : e.card.every + ' days'}` : ''}.${ui.speed ? '' : ' Unpause to see it.'}`
      );
      throw { code: 'told' };
    }
    if (j.kind === 'character') {
      count();
      const k = sim.welcome(res.card, byAI ? 'claude' : 'rules', c);
      k.made.trial = trial;
      k.made.tries = tries;
      k.made.notes = res.notes;
      if (res.card.idea) mind(k, 'say', res.card.idea);
      if (S() === sim) follow(k.id, 11);
      idle(`${note}${k.name} has arrived on the north road.`);
      throw { code: 'told' };
    }
    // the simulation kept running: check the plot again before building
    spot = sim.findSpot(res.card, site && !res.card.water ? site : null) || spot;
    count();
    const o = sim.place(res.card, spot, c, byAI ? 'claude' : 'rules');
    o.trial = trial;
    o.tries = tries;
    o.notes = res.notes;
    sim.log('invent', `${c.name} starts building ${o.card.name}.`, [c.id]);
    if (S() === sim) {
      ui.view && ui.view.focus(o.x + 1, o.y + 1);
      ui.selObj = o.id;
      ui.sel = null;
      ui.tab = 'things';
      tabsUI();
      panel(true);
    }
    const miss = L.MATS.filter(m => sim.s.res[m] < o.card.cost[m]);
    idle(
      `${note}${tries === 9 ? 'A simpler version of ' : ''}“${o.card.name}” ${miss.length ? `waits for ${miss.join(' and ')}` : 'is under construction'}.${ui.speed ? '' : ' Unpause to see it finished.'}`
    );
  } catch (e) {
    if (e?.code === 'cancelled') idle('Stopped. Nothing was built.');
    else if (e?.code !== 'told') {
      console.error(e);
      idle('Something went wrong while building that. Try again.');
    }
  }
  if (ui.view) ui.view.setGhost(null);
  ui.job = null;
  jobUI();
  AI.onState();
}
$('invf').onsubmit = e => {
  e.preventDefault();
  if (ui.job) return ui.job.ctl.abort();
  const t = $('inv').value.trim();
  $('inv').value = '';
  invent(t);
};
