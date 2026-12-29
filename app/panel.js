/* LiveTown, interface: the side panel, how it updates, and its building blocks. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, $, esc, S, when, live } = App;

  /* ---------- panel ---------- */
  const shapes = m => {
    const n = m.name.split(' ')[0];
    return {
      cheated: `Finds it hard to trust ${n}, who was unfaithful`,
      robbed: m.who
        ? `Keeps away from ${n}, who robbed them, and may confront them`
        : 'Is wary of the place where they were robbed',
      attacked: `Avoids ${n} and the place where ${n} attacked them`,
      deceived: `No longer trusts ${n}, who lied to them`,
      rejected: `Keeps a distance from ${n}, who turned them down`,
      bereaved: `Holds ${n} responsible for a death`,
      helped: m.paid ? `Is still fond of ${n}, who helped them` : `Wants to repay ${n}, who helped them`,
      lost: `Grieves for ${m.name} and visits the grave`,
      scared: 'Avoids the place where they heard gunshots'
    }[m.k];
  };
  function pyramid(sim, c) {
    const F = sim.focus(c),
      txt = ['Food and rest', 'Safety', 'Belonging', 'Esteem', 'Purpose'];
    return `<div class="pyr" role="list">${L.LEVELS.map((l, i) => i)
      .reverse()
      .map(i => {
        const v = Math.round(sim.level(c, i)),
          g = sim.gate(c, i);
        return `<div role="listitem" class="${i === F ? 'now' : ''}" style="width:${100 - i * 13}%;${g < 0.75 ? 'opacity:.55' : ''}"><i style="width:${v}%"></i><span>${txt[i]}</span><b>${v}</b></div>`;
      })
      .join('')}</div><p class="sm mut">Food ${Math.round(c.needs.food)}, rest ${Math.round(c.needs.rest)}</p>`;
  }
  // Explanations sit behind a small "i" beside the heading, so they take no room
  const TIPS = {
    market:
      'Homes own their food and firewood. Producers sell what they do not need; households buy what they lack. Every night the price moves with what was wanted and what was offered. When a trade pays better, some people switch to it. People who cannot pay may ask a friend, cut their own wood, steal, or go hungry.',
    store:
      'What belongs to everyone. The town buys food for the common kitchen and wood for building with tax money. Stone, metal and cloth are still shared.',
    books:
      'Taxes, fines, electricity and meals bring coins in; wages, pensions, food and wood take them out. A fine is paid from the household’s money. Someone who was harmed gets half of it. Who cannot pay owes the rest, and half of what they earn goes to it until it is paid.',
    visitors: 'A vendor sells and buys for a few hours. Wild animals wander about and run from people; they hurt nobody.',
    power:
      'Electricity comes from outside town over the power lines. Each home pays for what it uses, or puts up solar panels or a wind turbine and sells what is left over for half price. After three unpaid days a home is cut off. A broken pole darkens everything behind it until someone repairs it.',
    people: `Choose someone to follow, or select them in the city. Signs over their heads show strong feelings: <b style="color:#d99a00">★ joyful</b>, <b style="color:#e23d2e">✖ angry</b>, <b style="color:#2f8fd0"><svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true" style="vertical-align:-2px"><path d="M5 0C6 4 10 6 10 9.300A5 4.700 0 0 1 0 9.300C0 6 4 4 5 0Z" fill="currentColor"/></svg> sad or crying</b>, <b style="color:#8a5bd6">! afraid</b>, and a <b style="color:#2f8a48">green thermometer</b> means ill. A <b style="color:#e0406c">♥</b> means newly in love. People in black are in mourning. Two days here are one year of life, for people and animals. You can also select any animal in the city.`,
    events:
      'A festival takes a few hours to prepare: people bring decorations, celebrate, and clear up afterwards. If you ask after 14:00, it is held the next day. You can also type any event under the city, such as a tornado or a silent day every week.',
    weather:
      'Each season lasts four days. The climate decides which weather is likely. Choosing one here lasts about nine hours.',
    animals: 'Select an animal in the city or in this list to see who it is. Wild animals come by on their own now and then.',
    ideas:
      'Citizens build from simple rules, a little less than once a day. You can give them Claude for a few ideas; each uses some of your Claude usage.',
    control:
      '<b>Watch</b>: they live their own life. <b>Suggest</b>: you can propose something, and they may say no. <b>Control</b>: they do what you say, and feelings and laws catch up with them afterwards.',
    mind: 'They think it through, then act on what they decide.',
    feelings: 'The bars are moods that fade over hours. Below them are feelings about particular people, which last for days.',
    needs: 'Lower levels come first. While one is badly unmet, it is outlined and the levels above it matter less.',
    relations:
      'Prejudice is what someone thinks of a whole group. Good contact wears it down, harm and blame feed it, and children take it from their parents. Affection, trust and attraction are separate, so someone can love a person they do not trust. Each drifts back to its own usual level unless something renews it, and hurt fades more slowly than kindness.',
    mindset:
      'Stress rises with unmet needs, grief, fear and shame, and falls with rest and company. Resilience is how well someone copes: it grows with friends, purpose and hardship they came through. Stress that lasts for days can make a person ill; support and rest help them recover.',
    talk: 'People judge others by what they see and by what they hear, true or not. You can see which stories are false; they cannot.',
    pers: 'Personality shapes choices and comes partly from the parents. Principles are the town’s unwritten rules: the bar shows how strongly this person feels bound by each one.',
    norms:
      'Unwritten rules. Nobody has to vote on them: people feel ashamed when they break one, and others judge them. A rule grows weaker when it is broken without consequences.',
    law: 'A proposal needs a meeting in the square at 18:00. If enough people come and most of them agree, someone writes it in the book, and only then does it count. To enforce it, someone has to see the deed, report it, and someone has to act.',
    things: 'Things that citizens or you have invented. Characters you create are under People.',
    lab: 'Measured in this world since it was founded.'
  };
  const tip = k => `<button type="button" class="tipb" data-tip="${k}" aria-expanded="false" aria-label="Explanation">i</button>`;
  {
    const box = document.createElement('div');
    box.id = 'tip';
    box.role = 'tooltip';
    box.hidden = true;
    document.body.append(box);
    let cur = null,
      pin = false;
    const show = b => {
        cur = b;
        box.innerHTML = TIPS[b.dataset.tip];
        box.hidden = false;
        const r = b.getBoundingClientRect(),
          w = Math.min(290, innerWidth - 20);
        box.style.width = w + 'px';
        box.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
        const h = box.offsetHeight;
        box.style.top = (r.bottom + h + 14 > innerHeight ? Math.max(8, r.top - h - 8) : r.bottom + 8) + 'px';
        b.setAttribute('aria-expanded', 'true');
        b.setAttribute('aria-describedby', 'tip');
      },
      hide = () => {
        if (!cur) return;
        cur.setAttribute('aria-expanded', 'false');
        cur.removeAttribute('aria-describedby');
        cur = null;
        pin = false;
        box.hidden = true;
      };
    const of = e => e.target.closest?.('.tipb');
    document.addEventListener('pointerover', e => {
      const b = of(e);
      if (b && e.pointerType === 'mouse' && !pin) show(b);
    });
    document.addEventListener('pointerout', e => {
      if (of(e) && e.pointerType === 'mouse' && !pin) hide();
    });
    document.addEventListener('focusin', e => {
      const b = of(e);
      if (b && b.matches(':focus-visible')) show(b);
    });
    document.addEventListener('focusout', e => {
      if (of(e)) hide();
    });
    document.addEventListener(
      'click',
      e => {
        const b = of(e);
        if (!b) return hide();
        e.stopPropagation();
        if (pin && cur === b) hide();
        else {
          show(b);
          pin = true;
        }
      },
      true
    );
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') hide();
    });
    document.addEventListener('scroll', hide, true);
  }
  App.SHELL = {}; // what each tab is made of: app/tabs/*.js
  App.FILL = {};
  const box = (title, k, h) => `<section class="box">${title ? `<h3>${title}${k ? tip(k) : ''}</h3>` : ''}${h}</section>`;
  const TABS = {
    town: ['Town', '<path d="M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-6h4v6"/>'],
    person: [
      'People',
      '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4.500 3.800-6.500 7.500-6.500s6.700 2 7.500 6.500"/>'
    ],
    money: [
      'Money',
      '<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.300c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.800.8-2.800 2s1 1.700 2.800 2.100 2.900.9 2.900 2.200-1.300 2-2.900 2c-1.400 0-2.500-.5-3.100-1.600M12 6.300v11.400"/>'
    ],
    laws: [
      'Laws',
      '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6.500a2.800 2.800 0 0 0 5 0zM19 7l-2.500 6.500a2.800 2.800 0 0 0 5 0z"/>'
    ],
    things: ['Things', '<path d="M12 3.500 20 8v8l-8 4.500L4 16V8zM4 8l8 4.500L20 8M12 12.500v8"/>'],
    world: [
      'World',
      '<path d="M7.500 18.500a4 4 0 0 1-.4-8 5.300 5.300 0 0 1 10.200 1 3.600 3.600 0 0 1-.3 7z"/><path d="M17 5.500l1.500-1.500M20 9h2M12.500 3V1.500"/>'
    ]
  };
  function tabsUI() {
    if (App.tab === 'futures' && App.sims.length < 2) App.tab = 'town';
    const two = App.sims.length > 1;
    $('fut').hidden = !two;
    if (two)
      $('fut').innerHTML =
        `<b>Two futures</b><div class="seg" role="group" aria-label="Which future you see"><button data-fut="0" aria-pressed="${App.cur === 0}">A</button><button data-fut="1" aria-pressed="${App.cur === 1}">B</button></div><button data-tab="futures" id="tab-futures" aria-pressed="${App.tab === 'futures'}">Compare</button>`;
    $('tabs').innerHTML = Object.entries(TABS)
      .map(
        ([k, [v, icon]]) =>
          `<button role="tab" id="tab-${k}" data-tab="${k}" aria-selected="${App.tab === k}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${k === 'person' ? '<img id="tabpic" alt="" hidden>' : ''}<span>${v}</span></button>`
      )
      .join('');
  }
  const bar = (n, v, lo) =>
    `<div class="bar"><span>${n}</span><i><b class="${v < (lo ?? 30) ? 'lo' : ''}" style="width:${L.clamp(v)}%"></b></i><span>${Math.round(v)}</span></div>`;
  const list = (a, f, e) => (a.length ? a.map(f).join('') : `<p class="mut">${e}</p>`);
  // Update in place, so buttons keep their identity and focus while the city runs
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
    if (a.nodeType === 3) {
      if (a.data !== b.data) a.data = b.data;
      return;
    }
    if (a.nodeType !== 1) return;
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    kids(a, b);
  }
  function kids(a, b) {
    const A = [...a.childNodes],
      B = [...b.childNodes];
    B.forEach((n, i) => (A[i] ? morph(A[i], n) : a.append(n)));
    A.slice(B.length).forEach(n => n.remove());
  }
  function set(id, h) {
    const e = $(id);
    if (!e || e._h === h) return;
    e._h = h;
    const d = document.createElement('template');
    d.innerHTML = h;
    kids(e, d.content);
  }
  let shape = ''; // a small picture of whoever is selected, on their page and on the People tab
  function pics(sim, c) {
    const w = App.selPet && (sim.s.wild || []).find(q => q.id === App.selPet),
      p = App.selPet && sim.s.pets.find(q => q.id === App.selPet),
      u = !App.view
        ? ''
        : w
          ? App.view.portrait('wild', w)
          : p
            ? App.view.portrait('pet', p)
            : c
              ? App.view.portrait('person', c)
              : '';
    setTimeout(() => {
      for (const id of ['p-pic', 'tabpic']) {
        const e = $(id);
        if (!e) continue;
        e.hidden = !u;
        if (id === 'tabpic') e.previousElementSibling.toggleAttribute('hidden', !!u);
        if (u && e._u !== u) {
          e._u = u;
          e.src = u;
        }
      }
    }, 0);
  }
  function panel(force) {
    const sim = S(),
      s = sim.s,
      c = sim.c(App.sel);
    if (App.down && !force) return;
    pics(sim, c);
    const want =
      App.tab +
      (App.tab === 'person' ? (App.selPet ? 'pet' + App.selPet : c ? c.id + c.mode : '') : '') +
      App.cur +
      App.sims.length;
    const P = $('panel');
    if (force || want !== shape) {
      const keep = shape === want ? P.scrollTop : 0;
      shape = want;
      P.innerHTML = App.SHELL[App.tab](sim, c);
      P.scrollTop = keep;
    }
    App.FILL[App.tab](sim, c);
    if (App.tab === 'laws') App.lawForm();
  }
  const who = c =>
    c
      ? `<button class="li" data-cit="${c.id}"><b>${esc(c.name)}</b> <span class="mut">${esc(c.job)}, ${esc(S().s.card.groups[c.group])}</span></button>`
      : '';
  const EVENTS = {
    festival: 'Festival',
    stranger: 'Stranger arrives',
    drought: 'Food shortage',
    fire: 'Start a fire',
    treasure: 'Find treasure'
  };
  const diff = (a, b) => {
    const t = new Set(b.s.log.map(l => l.text));
    return list(
      a.s.log
        .filter(l => l.t > (App.sims[1].s.split || 0) && !t.has(l.text))
        .slice(-6)
        .reverse(),
      l => `<p class="sm"><span class="mut">${when(l.t)}</span> ${esc(l.text)}</p>`,
      'No difference yet.'
    );
  };
  const state = (sim, o) =>
    o.status === 'site'
      ? o.wait
        ? `Waiting for ${o.wait.join(' and ')}`
        : `Under construction, ${Math.round(o.prog * 100)}%`
      : o.fire
        ? 'On fire'
        : (o.hp < 92 ? `${o.burnt && o.hp < 75 ? 'Burnt' : 'Damaged'}, ${Math.max(1, Math.round(o.hp))}% standing. ` : '') +
          `Used ${o.n} time${o.n === 1 ? '' : 's'} by ${Object.keys(o.uses).length} ${Object.keys(o.uses).length === 1 ? 'person' : 'people'}; known to ${sim.known(o)}`;
  const rx = q => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function named(text) {
    // names of people who live here become links to their page
    const C = S()
      .s.cits.filter(c => c.name && text.includes(c.name))
      .sort((a, b) => b.name.length - a.name.length);
    if (!C.length) return esc(text);
    const by = new Map(C.map(c => [c.name, c.id]));
    return text
      .split(new RegExp('(' + C.map(c => rx(c.name)).join('|') + ')', 'u'))
      .map((p, i, A) =>
        by.has(p) && !/[\p{L}\d]$/u.test(A[i - 1] || '') && !/^[\p{L}\d]/u.test(A[i + 1] || '')
          ? `<button type="button" class="nm" data-cit="${by.get(p)}">${esc(p)}</button>`
          : esc(p)
      )
      .join('');
  }
  const authors = sim =>
    sim.s.cits
      .filter(c => !L.isChild(c) && !['beast', 'bird'].includes(c.body))
      .map(c => `<option value="${c.id}">${esc(c.name)}, ${esc(c.job)}</option>`)
      .join('');
  const spark = h => {
    const H = h.slice(-30),
      a = Math.min(...H),
      b = Math.max(...H, a + 0.4),
      P = H.map(
        (v, i) => `${((i / Math.max(1, H.length - 1)) * 84).toFixed(1)},${(22 - ((v - a) / (b - a)) * 19).toFixed(1)}`
      ).join(' ');
    return `<svg viewBox="0 0 88 25" width="88" height="25" aria-hidden="true" style="vertical-align:middle"><polyline points="${P}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  };
  function marketUI(sim) {
    const s = sim.s,
      M = sim.mk,
      H = s.objs.filter(o => o.card.home && o.pan),
      sum = g => Math.round(H.reduce((a, o) => a + o.pan[g], 0)),
      row = (g, n) => {
        const m = M[g],
          h = m.hist,
          d = m.p - (h[h.length - 4] ?? h[0]);
        return `<div class="mk"><b>${n}</b><span><b>${L.coin(m.p)}</b> <span class="sm mut">${Math.abs(d) < 0.06 ? 'steady' : d > 0 ? 'rising' : 'falling'}</span></span>${spark(h)}<span class="sm mut" style="grid-column:1/-1">${m.stock < 1 ? '<b class="bad">Sold out</b>' : Math.round(m.stock) + ' for sale'}, ${sum(g)} in homes, ${(n => (n === 1 ? '1 person works' : n + ' people work'))(s.cits.filter(c => !L.isChild(c) && !c.retired && L.JOBS[c.job] === g).length)} in it</span></div>`;
      },
      empty = H.filter(o => o.pan.food < 1 && s.cits.some(c => c.home === o.id)).length,
      cold = H.filter(o => o.cold).length;
    return (
      row('food', 'Food') +
      row('wood', 'Firewood') +
      (empty || cold
        ? `<p class="sm" style="margin-top:8px">${empty ? `<b class="bad">${empty} home${empty > 1 ? 's have' : ' has'} no food.</b> ` : ''}${cold ? `<b class="bad">${cold} home${cold > 1 ? 's are' : ' is'} cold.</b>` : ''}</p>`
        : '')
    );
  }
  const pantry = (sim, o) =>
    o?.card.home && o.pan
      ? `<p class="sm" style="margin-top:4px"><b>Pantry</b> ${o.pan.food < 1 ? '<b class="bad">empty</b>' : `${Math.round(o.pan.food)} meals`}, <b>woodpile</b> ${o.pan.wood < 0.3 ? (o.cold ? '<b class="bad">empty, and the house is cold</b>' : 'empty') : Math.max(1, Math.round(o.pan.wood))}.</p>`
      : '';
  const GENS = w => [w.solar && 'solar panels', w.turbine && 'a wind turbine'].filter(Boolean).join(' and ');
  function powerTown(sim) {
    const s = sim.s,
      P = s.power;
    if (!P) return '<p class="mut">None yet.</p>';
    const H = s.objs.filter(o => o.pw && o.card.home && o.status === 'open'),
      n = f => H.filter(f).length,
      down = P.poles.filter(p => !p.up && !p.plan).length,
      plan = P.poles.filter(p => p.plan).length,
      row = (a, b) => `<tr><td>${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`;
    return `<p>${down ? '' : 'All lines are up.'}${down ? ` <b class="bad">${down} pole${down > 1 ? 's are' : ' is'} down.</b>` : ''}${plan ? ` ${plan} new pole${plan > 1 ? 's' : ''} to put up.` : ''}</p>
  <table class="sm" style="width:100%">${row('Homes with light now', `${n(o => o.pw.on)} of ${H.length}`)}${row(
    'Buy all their electricity',
    n(o => !o.pw.solar && !o.pw.turbine)
  )}${row(
    'Have solar panels',
    n(o => o.pw.solar)
  )}${row(
    'Have a wind turbine',
    n(o => o.pw.turbine)
  )}${row(
    'Behind on the bill',
    n(o => o.pw.due > 0 && o.pw.late > 1)
  )}${row(
    'Cut off',
    n(o => o.pw.cut)
  )}${row('Price for a usual day', `${P.rate} coin${P.rate === 1 ? '' : 's'}`)}</table>
  <div class="chips" style="margin-top:10px"><button data-power="down" ${P.rate <= 1 ? 'disabled' : ''}>Lower the price</button><button data-power="up" ${P.rate >= 12 ? 'disabled' : ''}>Raise the price</button><button data-power="knock">Knock down a pole</button></div>`;
  }
  function powerHome(sim, o, own) {
    const w = o.pw,
      s = sim.s;
    if (!w) return '';
    if (!o.card.home) return `<p class="sm"><b>Electricity</b> ${sim.onLine(o) ? 'On the town line.' : 'The line is dead.'}</p>`;
    const g = GENS(w),
      d = w.last;
    return `${own ? '' : pantry(sim, o)}<${own ? 'h3' : 'p'}>${own ? 'Electricity</h3>' : '<b>Electricity</b></p>'}<p class="sm" style="margin-top:4px">${w.on ? '' : '<b class="bad">No light. </b>'}${g ? `Has ${g}${sim.onLine(o) && !w.cut ? ', and the town line when that is not enough' : ''}.` : w.cut ? 'Cut off.' : sim.onLine(o) ? 'Buys it from the town.' : 'The town line is dead.'} ${w.due > 0 ? `Owes ${w.due} coin${w.due > 1 ? 's' : ''}${w.cut ? '' : w.late > 1 ? `, unpaid for ${w.late} days` : ''}.` : ''}${d ? ` Yesterday: bought ${d.use}${g ? `, made ${d.made}, sold ${d.sold}` : ''} units.` : ''}</p>${g ? bar('Battery', (w.bat / L.CAP) * 100, 10) : ''}${own ? '' : `<div class="chips">${w.solar ? '' : '<button data-gen="solar">Give it solar panels</button>'}${w.turbine ? '' : '<button data-gen="turbine">Give it a wind turbine</button>'}</div>`}`;
  }
  App.seen = null;
  App.tossing = null;
  // what the player is about to throw away
  function loses(sim, o) {
    // what goes with it, said before it happens
    const s = sim.s,
      n = s.cits.filter(c => c.home === o.id).length,
      w = sim.c(o.owner),
      a = o.card.aff,
      last = !s.objs.some(
        q =>
          q !== o &&
          q.source === 'founding' &&
          q.status === 'open' &&
          ((a.includes('eat') && q.card.aff.includes('eat') && !q.card.home) ||
            (a.includes('trade') && q.card.aff.includes('trade')))
      );
    return [
      n ? `${n === 1 ? 'One person lives' : n + ' people live'} here and will need another home.` : '',
      o.source === 'founding' && !o.card.home && (a.includes('eat') || a.includes('trade')) && last
        ? 'The town will start to rebuild it at midnight.'
        : '',
      w ? `${esc(w.name)} made it and will miss it.` : '',
      o.card.grave
        ? 'The name moves to the shrine, if there is one.'
        : o.source !== 'founding' || n
          ? 'The town gets back up to half of the materials.'
          : ''
    ]
      .filter(Boolean)
      .join(' ');
  }
  const live0 = o => !o.gone && o.status !== 'ruin';
  const tossRow = (k, id, t, say, ask) =>
    App.tossing === k + id
      ? `<div class="toss"><p><b>${ask}</b> ${say} This cannot be undone.</p><div class="row"><button data-act="toss" class="danger">${t}</button><button data-act="keepit">Keep it</button></div></div>`
      : '';
  function thing(sim, o) {
    const c = o.card,
      w = sim.c(o.owner),
      src = {
        claude: 'Designed by Claude',
        rules: 'Designed by built-in rules',
        sample: 'Sample invention from the brief',
        founding: 'Part of the founding town'
      }[o.source];
    const cost = L.MATS.filter(m => c.cost[m])
      .map(m => `${c.cost[m]} ${m}`)
      .join(', ');
    const hung = (sim.s.art || []).filter(q => q.at === o.id);
    return `<section class="box"><h2>${esc(c.name)}</h2><p class="mut" style="margin:5px 0">${state(sim, o)}</p>${c.idea ? `<div class="say">“${esc(c.idea)}”${w ? `<div class="sm mut" style="margin-top:4px">${esc(w.name)}</div>` : ''}</div>` : ''}${c.effect ? `<p>${esc(c.effect)}</p>` : ''}${powerHome(sim, o)}${
      hung.length
        ? `<p><b>On the walls</b> ${hung
            .slice(-6)
            .map(q => `“${esc(q.title)}” by ${esc(q.by)}`)
            .join(', ')}.</p>`
        : ''
    }${o.names?.length ? `<p><b>Remembers</b> ${o.names.map(esc).join(', ')}.</p>` : ''}<div class="chips">${c.aff.map(a => `<span>${L.cap(a)}</span>`).join('')}</div>
  <p class="sm" style="margin-top:10px">${c.props.map(p => `<b>${L.cap(p)}</b> ${L.PROPS[p]}.`).join(' ')}</p><p class="sm mut">${c.price ? `Costs ${c.price} coin${c.price > 1 ? 's' : ''} to use${o.earned ? ` and has earned ${o.earned}` : ''}. ` : 'Free to use. '}${live(o) && cost ? `Built from ${cost}. ` : ''}${src}${o.tries && o.tries < 9 ? `, repaired ${o.tries} time${o.tries > 1 ? 's' : ''}` : o.tries === 9 ? ', then simplified by code' : ''}.${o.notes?.length ? ' ' + esc(L.cap(o.notes.join('; '))) + '.' : ''}</p>
  ${o.trial?.ok ? `<p class="sm mut">Glitch test: ${esc(o.trial.who)} tried it in a copy of the city. ${o.trial.uses.map(u => `${L.cap(u.a)}${u.gained.length ? ' gave ' + u.gained.map(g => `${g[0]} +${g[1]}`).join(', ') : ' paid a wage'}`).join('; ')}.</p>` : ''}<div class="row"><button data-act="look">Show in city</button>${c.props.includes('flammable') && !c.props.includes('wet') && o.status === 'open' && !o.fire ? '<button data-act="burn">Set on fire</button>' : ''}${o.status === 'open' && !o.fire && o.hp < 92 ? '<button data-act="mend">Ask someone to repair it</button>' : ''}${w ? `<button data-cit="${w.id}">See ${esc(w.name.split(' ')[0])}</button>` : ''}${live0(o) && App.tossing !== 'o' + o.id ? `<button data-toss="o${o.id}">Throw away</button>` : ''}</div>${live0(o) ? tossRow('o', o.id, 'Throw it away', loses(sim, o), `Throw away ${esc(c.name)}?`) : ''}</section>`;
  }
  Object.assign(App, {
    shapes,
    pyramid,
    tip,
    box,
    tabsUI,
    bar,
    list,
    set,
    panel,
    EVENTS,
    diff,
    state,
    named,
    authors,
    marketUI,
    pantry,
    powerTown,
    powerHome,
    tossRow,
    thing
  });
})();
