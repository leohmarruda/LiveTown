/* LiveTown, interface: thoughts, suggestions and orders for one person. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, AI, NEEDS, esc, S, invent } = App;

  /* ---------- followed citizens ---------- */
  function mind(c, k, v) {
    App.says[c.id] = { ...(App.says[c.id] || {}), [k]: v, at: performance.now() };
  }
  function menuFor(sim, c, all) {
    const o = sim.options(c, all).filter(x => x.act !== 'stroll'),
      seen = new Set(),
      out = [];
    for (const x of o) {
      if (seen.has(x.label)) continue;
      seen.add(x.label);
      out.push(x);
      if (out.length >= (all ? 90 : 9)) break;
    }
    return out;
  }
  function ruleThought(sim, c) {
    const low = NEEDS.filter(n => n !== 'food' || sim.starving(c)).reduce((a, b) => (c.needs[a] < c.needs[b] ? a : b)),
      m = c.mem.filter(m => m.w > 1).slice(-1)[0];
    const foe = Object.entries(c.rel).sort((a, b) => a[1] - b[1])[0];
    return `${{ food: 'I am starving.', rest: 'I am worn out.', safety: 'I do not feel safe.', belonging: 'I miss company.', status: 'Nobody notices what I do.', meaning: 'Some days it all feels pointless.' }[low]} ${m ? 'I keep going back to it: ' + m.text[0].toLowerCase().replace('i', 'I') + m.text.slice(1) : foe && foe[1] < -30 ? `And I do not trust ${sim.c(+foe[0]).name}.` : `But I still want to ${c.ambition[0].toLowerCase() + c.ambition.slice(1)}.`}`;
  }
  async function think(c) {
    if (App.busy[c.id]) return;
    const sim = S(),
      ops = menuFor(sim, c);
    App.busy[c.id] = 1;
    mind(c, 'thought', 'Thinking…');
    App.panel();
    let r = null,
      src = 'Claude';
    if (AI.state === 'on')
      try {
        sim.s.stats.aiCalls++;
        r = await AI.think(sim, c, ops, {});
      } catch (e) {
        src = AI.why(e) + '. Built-in rules';
      }
    else src = 'Built-in rules';
    if (!r || typeof r !== 'object') r = { thought: ruleThought(sim, c), choose: 0 };
    delete App.busy[c.id];
    if (!App.sims.includes(sim)) return;
    if (c.order?.steps.some(x => x.state === 'doing' || x.state === 'waiting')) ops.length = 0;
    c.thought = { text: L.str(r.thought, 340, '…'), src, t: sim.s.t };
    mind(c, 'thought', c.thought.text);
    if (r.belief) c.belief = L.str(r.belief, 140);
    const o = ops[Math.round(Number(r.choose))];
    if (o) act(sim, c, o, false, c.thought);
    App.panel();
  }
  function act(sim, c, o, forced, th) {
    const now = o.obj ? sim.o(o.obj) : o.to ? sim.c(o.to) : 1;
    if (!now) return false;
    const x = now === 1 ? o : { ...o, x: now.x, y: now.y };
    c.hold = 0;
    const h = Math.round(c.y) * L.N + Math.round(c.x);
    if (!sim.walk(h)) {
      const f = sim.freeNear(h);
      c.x = f % L.N;
      c.y = (f / L.N) | 0;
    }
    const ok = sim.start(c, x, forced);
    if (ok) {
      sim.remember(
        c,
        forced
          ? `Something made me ${o.label[0].toLowerCase() + o.label.slice(1)}.`
          : `I decided to ${o.label[0].toLowerCase() + o.label.slice(1)}.`,
        1
      );
      if (th) th.did = o.label;
    }
    return ok;
  }
  // Short, plain orders ("hug Edda, then go to the water") are read by the built-in rules: they start at once and use no Claude
  function simple(sim, c, text) {
    if (
      text.length > 90 ||
      /["“”?]|\b(say|tell|ask|if|until|unless|because|without|never|don'?t|not|like a|as if|pretend|secretly|every|diga|se|sem|não|porque)\b/i.test(
        text
      )
    )
      return null;
    const P = text.split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.,]\s+/i).filter(x => x.trim());
    if (P.length > 3 || P.some(p => p.trim().split(/\s+/).length > 7)) return null;
    const st = L.ruleOrder(sim, c, text);
    if (!st.length || st.length < P.length || st.some(x => !x.act || x.act === 'do')) return null;
    const NEED = [
      'chat',
      'argue',
      'gift',
      'steal',
      'apologise',
      'court',
      'kiss',
      'hug',
      'fight',
      'kill',
      'follow',
      'joke',
      'games',
      'blame',
      'marry',
      'runover'
    ];
    if (
      st.some(
        x =>
          (x.target &&
            !sim.find(x.target, c) &&
            !['go', 'ride', 'hijack', 'pet', 'milk', 'eggs', 'work', 'swim', 'skate'].includes(x.act)) ||
          (NEED.includes(x.act) && !x.target)
      )
    )
      return null;
    return st;
  }
  async function tell(c, text) {
    if (!text) return;
    const sim = S(),
      ctl = c.mode === 'control',
      id = (c.askId = (c.askId || 0) + 1);
    App.busy['t' + c.id] = 1;
    c.reply = { ask: text, say: '…' };
    App.panel();
    const plain = ctl && simple(sim, c, text);
    let r = plain ? { verdict: 'accept', say: 'As you say.', steps: plain } : null,
      src = plain ? 'Built-in rules' : 'Claude';
    if (!plain && AI.state === 'on')
      try {
        sim.s.stats.aiCalls++;
        r = await AI.tell(sim, c, text, ctl, {});
      } catch (e) {
        src = AI.why(e) + '. Built-in rules';
      }
    else if (!plain) src = 'Built-in rules';
    if (c.askId !== id) return;
    delete App.busy['t' + c.id];
    if (!App.sims.includes(sim) || !sim.s.cits.includes(c)) return;
    if (!r || typeof r !== 'object') {
      const inv = /\b(build|invent|create|design|bring|invite|summon|construa|invente|crie|traga)\b/i.test(text),
        steps = L.ruleOrder(sim, c, text),
        foe = steps.find(x => ['steal', 'fight', 'burn', 'kill'].includes(x.act)),
        no =
          !ctl &&
          ((foe && !c.traits.some(q => ['sly', 'hot-tempered'].includes(q))) ||
            (c.traits.includes('stubborn') && sim.rnd() < 0.25));
      r = inv
        ? { verdict: 'accept', say: 'I will see what I can do.', invent: text, steps: [] }
        : no
          ? { verdict: 'refuse', say: foe ? 'No. That is not who I am.' : 'No. I have my own plans.' }
          : { verdict: 'accept', say: ctl ? 'As you say.' : 'Yes, why not.', steps };
    }
    let steps = (Array.isArray(r.steps) ? r.steps : []).filter(x => x && typeof x === 'object'),
      v = ctl ? 'accept' : ['accept', 'change', 'refuse'].includes(r.verdict) ? r.verdict : 'accept';
    const law = v !== 'refuse' && L.normLaw(r.law, sim.s.card);
    if (ctl && !steps.length && !law && !r.invent && src !== 'Claude') steps = L.ruleOrder(sim, c, text); // an order is never left unanswered
    c.reply = {
      ask: text,
      say: L.str(r.say, 180, v === 'refuse' ? 'No.' : 'All right.'),
      feel: L.str(r.feel, 160),
      verdict: v,
      src,
      ctl
    };
    mind(c, 'say', c.reply.say);
    c.order = null;
    if (v === 'refuse') sim.remember(c, `A voice told me to: “${text.slice(0, 60)}”. I refused.`, 2);
    else {
      if (law) {
        const p = sim.propose(law, c);
        c.reply.did = p.ok ? 'Proposed a law: ' + L.lawText(law, sim.s.card) : p.why;
      }
      if (r.invent) {
        c.reply.did = App.job ? 'Another invention is still being built, so this one has to wait.' : 'Started an invention';
        if (!App.job) invent(L.str(r.invent, 200), c);
      }
      if (steps.length) {
        sim.order(c, text, steps, ctl);
        sim.remember(c, `${ctl ? 'Something made me' : 'A voice suggested, and I agreed'}: “${text.slice(0, 60)}”.`, 1);
      }
    }
    App.panel();
  }
  function orderUI(c) {
    const O = c.order;
    if (!O) return '';
    return `<div style="margin-top:8px">${O.steps.map(x => `<div class="sm">${{ done: '<b class="good">Done</b>', doing: '<b>Doing now</b>', failed: '<b class="bad">Could not</b>', waiting: '<span class="mut">Next</span>' }[x.state]} ${esc(x.label || x.what || L.cap(`${x.act} ${x.target}`.trim()))}${x.error ? `. ${esc(x.error)}` : ''}</div>`).join('')}</div>`;
  }
  Object.assign(App, { mind, menuFor, think, act, tell, orderUI });
})();
