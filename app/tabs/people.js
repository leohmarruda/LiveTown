/* LiveTown, interface: the People tab: everyone, one person, or one animal. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, $, esc, when, menuFor, orderUI, shapes, pyramid, tip, bar, list, set, panel, pantry, powerHome, box } = App;

  const SUBS = { now: 'Now', mind: 'Mind', bonds: 'Bonds', life: 'Life' };
  App.sub = 'now';
  const part = (k, h) => `<div data-part="${k}"${App.sub === k ? '' : ' hidden'}>${h}</div>`;
  App.showPart = k => {
    App.sub = k;
    for (const e of document.querySelectorAll('[data-part]')) e.hidden = e.dataset.part !== k;
    for (const e of document.querySelectorAll('[data-sub]')) e.setAttribute('aria-pressed', e.dataset.sub === k);
  };
  const petList = sim =>
    list(
      sim.s.pets || [],
      p => {
        const c = sim.c(p.owner);
        return `<button class="li" data-seepet="${p.id}"><b>${esc(p.name)}</b> <span class="mut">${sim.petWord(p)}${sim.petAge(p) >= 1 ? ', ' + Math.floor(sim.petAge(p)) : ''}${c ? ', with ' + esc(c.name) : ''}</span><br><span class="sm mut">${esc(sim.petDoing(p))}</span></button>`;
      },
      'None yet.'
    );
  const back = '<button data-act="all" class="small">Everyone</button>';
  App.SHELL.person = (sim, c) =>
    App.selPet
      ? `${back}<div class="who"><img id="p-pic" alt="" hidden><div><h2 id="a-n"></h2><p class="mut" id="a-s"></p></div></div><div id="a-now"></div><section class="box" id="ah-need"><h3>Needs</h3><div id="a-need"></div></section><div id="a-fam"></div><section class="box" id="ah-fans"><h3>Friends among people</h3><div id="a-fans"></div></section><section class="box" id="ah-late"><h3>Lately</h3><div id="a-tale"></div></section>${box('Other animals', '', '<div id="a-all"></div>')}`
      : !c
        ? box('People', 'people', '<div id="p-ppl"></div>') +
          box('Animals', 'animals', '<div id="p-pets"></div><button data-tab="world" style="margin-top:10px">Add one</button>') +
          '<div id="p-dead"></div>'
        : `${back}<div class="who"><img id="p-pic" alt="" hidden><div><h2>${esc(c.name)}</h2><p class="mut" id="p-sub"></p></div></div><div id="p-made"></div>
    <section class="box"><div id="p-now"></div><div class="row" style="margin:10px 0"><div class="seg fill" role="group" aria-label="How much you control ${esc(c.name)}">${['watch', 'suggest', 'control'].map(m => `<button data-mode="${m}" aria-pressed="${c.mode === m}">${L.cap(m)}</button>`).join('')}</div>${tip('control')}</div>
    ${c.mode === 'watch' ? '' : `<form id="tellf" class="row" style="flex-wrap:nowrap"><input id="tellt" maxlength="200" autocomplete="off" aria-label="${c.mode === 'control' ? 'Order' : 'Suggestion'}" placeholder="${c.mode === 'control' ? 'Pet the dog, then hug Wren' : 'Make peace with Edda'}"><button class="go">${c.mode === 'control' ? 'Order' : 'Suggest'}</button></form><div id="p-reply"></div>`}
    ${c.mode === 'control' ? '<h4>What the world allows now</h4><div class="chips" id="p-ops" style="margin-bottom:12px"></div>' : ''}<div id="p-th"></div><button id="thinkb" data-act="think">Read their mind</button>${tip('mind')}</section>
    <div class="seg fill" role="group" aria-label="About ${esc(c.name)}" style="margin-top:14px">${Object.entries(SUBS)
      .map(([k, v]) => `<button data-sub="${k}" aria-pressed="${App.sub === k}">${v}</button>`)
      .join('')}</div>
    ${part('now', box('Needs', 'needs', '<div id="p-needs"></div>') + box('Feelings', 'feelings', '<div id="p-feel"></div>') + box('On their mind', '', '<div id="p-muse"></div><div id="p-goal"></div>'))}
    ${part('mind', box('Mind', 'mindset', '<div id="p-mind"></div>') + '<div id="p-marks"></div>' + box('Personality and principles', 'pers', '<div id="p-per"></div>'))}
    ${part('bonds', box('Relationships', 'relations', '<div id="p-bias"></div><div id="p-rel"></div>') + box('What people say about them', 'talk', '<div id="p-talk"></div>'))}
    ${part('life', '<section class="box" id="p-home"></section><div id="p-loss"></div>' + box('Memories', '', '<div id="p-mem"></div>') + box('', '', `<label style="margin-top:0">Gender<select id="p-gen">${L.GENDERS.map(x => `<option value="${x}"${c.gender === x ? ' selected' : ''}>${L.cap(x)}</option>`).join('')}</select></label>`))}`;
  App.FILL.person = (sim, c) => {
    if (App.selPet) {
      const s0 = sim.s,
        wl = (s0.wild || []).find(w => w.id === App.selPet);
      if (wl) {
        set('a-n', L.cap(wl.kind));
        set('a-s', `Wild animal. ${esc(L.WILD[wl.kind].is)}`);
        set('a-now', `<p class="say" style="margin:10px 0">${esc(sim.wildDoing(wl))}</p>`);
        set('a-tale', '<p class="mut">It belongs to nobody and runs from people.</p>');
        set('a-need', '');
        set(
          'a-all',
          s0.pets
            .map(
              q =>
                `<button class="li" data-seepet="${q.id}"><b>${esc(q.name)}</b> <span class="mut">${sim.petWord(q)}</span></button>`
            )
            .join('')
        );
        for (const i of ['ah-need', 'ah-fans', 'a-fans', 'ah-late']) $(i).hidden = true;
        return;
      }
      const p = s0.pets.find(p => p.id === App.selPet);
      if (!p) {
        App.selPet = null;
        return panel(true);
      }
      const a = sim.petAge(p),
        W = sim.petWord(p),
        own = sim.c(p.owner),
        O = p.sex === 'f' ? 'Female' : 'Male',
        name = id => s0.pets.find(q => q.id === id),
        link = (id, n) =>
          name(id)
            ? `<button class="li" data-seepet="${id}"><b>${esc(name(id).name)}</b>`
            : n
              ? `<div class="li"><b>${esc(n)}</b>`
              : '',
        end = id => (name(id) ? '</button>' : '</div>'),
        kids = s0.pets.filter(q => q.mom === p.id || q.dad === p.id);
      set('a-n', esc(p.name));
      set(
        'a-s',
        `${L.cap(W)}. ${O}, ${a < 1 ? 'less than a year' : Math.floor(a) + (Math.floor(a) === 1 ? ' year' : ' years')} old${a > L.BREED[p.kind].life * 0.72 ? ', and getting old' : ''}.${own ? ` Lives with <b>${esc(own.name)}</b>.` : p.kind === 'dog' || p.kind === 'cat' ? ' Belongs to nobody in particular.' : ' Looked after by the town.'}${p.preg ? ' <b>Expecting young.</b>' : ''}${p.eggs ? ` Has laid ${p.eggs} egg${p.eggs > 1 ? 's' : ''}.` : ''}${p.kind === 'cow' && p.sex === 'f' && sim.grownPet(p) ? (p.milk > 70 ? ' Ready to be milked.' : ' Was milked not long ago.') : ''}`
      );
      set('a-now', `<p class="say" style="margin:10px 0">${esc(sim.petDoing(p))}</p>`);
      set('a-need', bar('Food', p.food, 25) + bar('Rest', p.rest, 15) + bar('Health', p.hp, 40));
      set(
        'a-fam',
        p.momn || kids.length
          ? '<section class="box"><h3>Family</h3>' +
              (p.momn ? link(p.mom, p.momn) + ' <span class="mut">mother</span>' + end(p.mom) : '') +
              (p.dadn ? link(p.dad, p.dadn) + ' <span class="mut">father</span>' + end(p.dad) : '') +
              kids
                .map(
                  q =>
                    `<button class="li" data-seepet="${q.id}"><b>${esc(q.name)}</b> <span class="mut">${sim.grownPet(q) ? (q.sex === 'f' ? 'daughter' : 'son') : L.BREED[q.kind].baby}</span></button>`
                )
                .join('') +
              '</section>'
          : ''
      );
      set(
        'a-fans',
        list(
          Object.entries(p.fans || {})
            .map(([k, v]) => [sim.c(+k), v])
            .filter(q => q[0])
            .sort((x, y) => y[1] - x[1])
            .slice(0, 5),
          ([q, v]) =>
            `<button class="li" data-cit="${q.id}"><b>${esc(q.name)}</b> <span class="mut">spent time together ${v} time${v > 1 ? 's' : ''}</span></button>`,
          'Nobody has spent time with this animal yet.'
        )
      );
      set(
        'a-tale',
        list(
          (p.tale || []).slice().reverse(),
          q => `<p class="sm"><span class="mut">${when(q.t)}</span><br>${esc(q.x)}.</p>`,
          'Nothing much has happened yet.'
        )
      );
      set(
        'a-all',
        s0.pets
          .filter(q => q !== p)
          .map(
            q =>
              `<button class="li" data-seepet="${q.id}"><b>${esc(q.name)}</b> <span class="mut">${sim.petWord(q)}</span></button>`
          )
          .join('')
      );
      return;
    }
    const s = sim.s;
    if (!c) {
      set(
        'p-ppl',
        s.cits
          .map(
            k =>
              `<button class="li" data-cit="${k.id}"><b>${esc(k.name)}</b> <span class="mut">${k.made ? 'newcomer, ' : ''}${sim.age(k) != null ? (k.baby ? 'baby' : sim.age(k)) + (k.baby ? '' : ', ') : ''}${k.baby ? '' : k.child ? (k.learn ? `learning to be a ${k.learn.job}` : 'child') : (k.retired ? 'retired ' : '') + esc(k.job)}${k.sorrow > 0.3 ? ', grieving' : ''}${k.sick?.v > 28 ? ', ill' : ''}${sim.smitten(k) ? ', in love' : ''}</span><br><span class="sm mut">${esc(k.act?.label || 'Idle')}</span></button>`
          )
          .join('')
      );
      set('p-pets', petList(sim));
      set(
        'p-dead',
        s.dead?.length
          ? '<section class="box"><h3>Remembered</h3>' +
              s.dead
                .slice()
                .reverse()
                .map(
                  q =>
                    `<div class="li"><b>${esc(q.name)}</b> <span class="mut">${esc(q.job)}</span><br><span class="sm mut">Died on ${when(q.t)}${q.age != null ? `, aged ${q.age}` : ''}. ${q.cause ? 'Old age' : q.by ? 'Killed by ' + esc(q.by) : 'Nobody knows who did it'}.</span></div>`
                )
                .join('') +
              '</section>'
          : ''
      );
      return;
    }
    const p = c.partner && sim.c(c.partner);
    set(
      'p-sub',
      (c.baby ? 'Baby. ' : sim.age(c) != null ? `${sim.age(c)} years old. ` : '') +
        `${c.child ? { woman: 'Girl, ', man: 'Boy, ' }[c.gender] || '' : { woman: 'Woman, ', man: 'Man, ' }[c.gender] || ''}${c.child ? (c.learn ? `learning to be a ${c.learn.job} with ${esc(sim.c(c.learn.with)?.name || c.learn.of)}, ` : '') : (c.retired ? 'retired ' : '') + esc(c.job) + ', '}${esc(s.card.groups[c.group])}. ${esc(L.cap(c.traits.join(' and ')))}. ${c.married && sim.c(c.partner) ? `${sim.purse(c)} coins, shared with ${esc(sim.c(c.partner).name.split(' ')[0])}.` : `${c.money} coins.`}${c.debt ? ` <b class="bad">Still owes ${c.debt} of a fine.</b>` : ''}${c.weapon ? ` Carries a ${c.weapon}.` : ''}${p ? (c.married ? ' Married to ' : ' Together with ') + esc(p.name) + (sim.agreed(c) ? ', and both are open to others' : '') + '.' : ''}${sim
          .lovers(c)
          .map(q => (sim.secret(c, q) ? ` Secretly seeing ${esc(q.name)}.` : ` Also seeing ${esc(q.name)}.`))
          .join(
            ''
          )}${c.widow && !c.partner ? ' Widowed.' : ''}${c.expecting ? ` <b>Expecting a baby</b>, due in ${Math.max(1, Math.ceil((c.expecting.due - s.t) / 288))} day${Math.ceil((c.expecting.due - s.t) / 288) > 1 ? 's' : ''}.` : ''}${
          c.parents?.length
            ? ' Child of ' +
              c.parents
                .map(i => sim.c(i)?.name)
                .filter(Boolean)
                .map(esc)
                .join(' and ') +
              '.'
            : ''
        }<br>Wants to: ${esc(c.ambition[0].toLowerCase() + c.ambition.slice(1))}`
    );
    const F = c.feel || {},
      fk = sim.feeling(c, 20);
    set(
      'p-feel',
      c.baby
        ? ''
        : (fk
            ? `<p><b>Feeling ${F[fk] > 65 ? 'very ' : F[fk] < 35 ? 'a little ' : ''}${fk}</b>${fk === 'angry' && sim.c(c.madAt) ? ` at ${esc(sim.c(c.madAt).name)}` : ''}</p>`
            : '<p class="mut">Feeling calm</p>') +
            (S3 =>
              S3.length
                ? `<div class="chips" style="margin:0 0 10px">${S3.map(([k, q]) => {
                    const n = q ? esc(q.name.split(' ')[0]) : '';
                    return q
                      ? `<button data-cit="${q.id}">${{ love: 'Loves ' + n, 'family love': 'Loves ' + n, hatred: 'Hates ' + n, jealousy: 'Jealous of ' + n, envy: 'Envies ' + n, compassion: 'Compassion for ' + n, compersion: 'Happy for ' + n + '’s love', desire: 'Desires ' + n }[k]}</button>`
                      : '<span>Desire</span>';
                  }).join('')}</div>`
                : '')(sim.sentiments(c).slice(0, 6)) +
            ['joyful', 'sad', 'angry', 'fearful']
              .map(
                q =>
                  `<div class="bar"><span>${L.cap(q)}</span><i><b style="width:${L.clamp(F[q] || 0)}%;background:${{ joyful: '#e0a100', sad: '#3f8fd6', angry: '#d9382b', fearful: '#7d4fd0' }[q]}"></b></i><span>${Math.round(F[q] || 0)}</span></div>`
              )
              .join('')
    );
    set(
      'p-now',
      `<p style="margin-top:10px"><b>${esc(c.act?.label || 'Deciding what to do')}</b>${c.act?.why ? `<br><span class="mut sm">Because: ${esc(c.act.why[0].toLowerCase() + c.act.why.slice(1))}</span>` : ''}</p>`
    );
    const M = c.made;
    set(
      'p-made',
      M
        ? `${M.idea ? `<div class="say">“${esc(M.idea)}”</div>` : ''}${M.effect ? `<p>${esc(M.effect)}</p>` : ''}<div class="chips">${c.offers.map(a => `<span>${esc(L.OFFER[a])} them</span>`).join('')}</div>${c.props.length ? `<p class="sm" style="margin-top:10px">${c.props.map(p => `<b>${L.cap(p)}</b> ${L.CPROPS[p]}.`).join(' ')}</p>` : ''}<p class="sm mut" style="margin-top:8px">${c.price ? `Asks ${c.price} coin${c.price > 1 ? 's' : ''}. ` : ''}Has met ${Object.keys(c.met || {}).length} ${Object.keys(c.met || {}).length === 1 ? 'person' : 'people'} this way. ${M.src === 'claude' ? 'Imagined by Claude' : 'Made by built-in rules'}${M.tries === 9 ? ', then simplified by code' : M.tries ? `, repaired ${M.tries} time${M.tries > 1 ? 's' : ''}` : ''}.</p><button data-act="leave">Send ${esc(c.name)} away</button>`
        : ''
    );
    const th = c.thought;
    set(
      'p-th',
      App.busy[c.id]
        ? '<div class="say">Thinking…</div>'
        : th
          ? `<div class="say">${esc(th.text)}<div class="sm mut" style="margin-top:6px">${th.did ? `Then chose: ${esc(th.did)}. ` : ''}${esc(th.src)}, ${when(th.t)}</div></div>`
          : ''
    );
    const b = $('thinkb');
    if (b) b.disabled = !!App.busy[c.id];
    const r = c.reply;
    set(
      'p-reply',
      r
        ? `<div class="say">“${esc(r.say)}”${r.verdict ? `<div class="sm" style="margin-top:6px"><b>${{ accept: c.order?.steps.length && c.order.steps.every(x => x.state === 'failed') ? 'This cannot happen' : r.ctl ? 'Obeys' : 'Accepted', change: 'Does it their own way', refuse: 'Refused' }[r.verdict]}</b>${r.did ? ': ' + esc(r.did) : ''}</div>` : ''}${orderUI(c)}${r.verdict === 'refuse' ? '<button data-act="force" style="margin-top:8px">Order it anyway</button>' : ''}${r.feel ? `<div class="sm mut">Feels: ${esc(r.feel)}</div>` : ''}${r.src ? `<div class="sm mut">${esc(r.src)}</div>` : ''}</div>`
        : ''
    );
    if ($('p-ops')) {
      const ops = menuFor(sim, c).slice(0, 9);
      c.ops = undefined;
      $('p-ops')._ops =
        $('p-ops')._t && performance.now() - $('p-ops')._t < 5000 ? $('p-ops')._ops : (($('p-ops')._t = performance.now()), ops);
      set(
        'p-ops',
        $('p-ops')
          ._ops.map((o, i) => `<button data-op="${i}">${esc(o.label)}</button>`)
          .join('')
      );
    }
    if (c.baby || c.stress == null) {
      set('p-mind', '<p class="mut">Calm.</p>');
      set('p-muse', '');
      set('p-per', '');
    } else {
      const I = c.ill,
        P = sim.pers(c),
        KN = { thought: 'Thought', idea: 'Idea', reflection: 'Looking back', memory: 'It came back' };
      set(
        'p-mind',
        (I
          ? `<div class="say"><b>${L.ILL[I.k].name}</b>${I.v > 65 ? ', severe' : I.v < 28 ? ', getting better' : ''}<br>${L.ILL[I.k].does} It began ${when(I.since)}.</div>`
          : '') +
          bar('Stress', c.stress, -1) +
          bar('Resilience', sim.resilience(c), 30) +
          (c.trauma || [])
            .map(
              q =>
                `<p class="sm" style="margin:6px 0 0">${q.v > 0.6 ? 'Deeply marked' : q.v > 0.3 ? 'Still marked' : 'Slowly healing'} by ${esc(q.what)}.</p>`
            )
            .join('') +
          ((c.shame || 0) > 15 ? '<p class="sm" style="margin:6px 0 0">Ashamed of something they did.</p>' : '')
      );
      set(
        'p-muse',
        list(
          (c.muse || []).slice(-5).reverse(),
          m => `<div class="li"><span class="mut sm">${KN[m.kind] || 'Thought'}, ${when(m.t)}</span><br>${esc(m.text)}</div>`,
          'Nothing in particular.'
        )
      );
      set(
        'p-per',
        Object.entries(L.FIVE)
          .map(
            ([k, [n, hi, lo]]) =>
              `<div class="bar"><span>${n}</span><i><b style="width:${P[k]}%"></b></i><span>${P[k]}</span></div>${P[k] > 66 || P[k] < 34 ? `<p class="sm mut" style="margin:-2px 0 6px 95px">${P[k] > 66 ? hi : lo}</p>` : ''}`
          )
          .join('') +
          (c.child
            ? ''
            : '<h4>Principles</h4>' +
              Object.keys(L.NORMS)
                .map(
                  k =>
                    `<div class="bar" style="grid-template-columns:1fr 90px 26px"><span>${L.NORMS[k].name}</span><i><b style="width:${sim.adherence(c, k)}%"></b></i><span>${sim.adherence(c, k)}</span></div>`
                )
                .join(''))
      );
    }
    {
      const rp = sim.repute(c),
        T = (s.talk || []).filter(r => r.who === c.id);
      set(
        'p-talk',
        `<p style="margin-top:8px">${rp > 40 ? 'Widely trusted' : rp > 18 ? 'Well thought of' : rp > 0 ? 'People have mixed views' : rp > -20 ? 'People are wary of them' : 'Has a bad name'}. Average trust ${rp > 0 ? '+' : ''}${rp}.</p>` +
          list(
            T.slice().reverse(),
            r => {
              const B = Object.values(r.B),
                y = B.filter(Boolean).length;
              return `<div class="li">“${esc(c.name.split(' ')[0])} ${esc((L.NORMS[r.k] || L.GOOD[r.k]).say)}.” <span class="${r.real ? 'mut' : 'bad'} sm">${r.real ? 'True' : 'Not true'}</span><br><span class="sm mut">${y} believe${y === 1 ? 's' : ''} it${B.length > y ? `, ${B.length - y} doubt${B.length - y === 1 ? 's' : ''} it` : ''}${r.real ? '' : r.out ? '. The lie has come out' : `. Started by ${esc(sim.c(r.by)?.name || 'someone who is gone')}`}</span></div>`;
            },
            'Nobody is talking about them.'
          )
      );
    }
    set(
      'p-needs',
      bar('Health', c.health ?? 100, 50) +
        (c.sick
          ? `<p style="margin:4px 0 10px"><b class="${c.sick.v > 55 ? 'bad' : ''}">Has ${esc(sim.sickName(c))}</b>, ${c.sick.v > 80 ? 'dangerously ill' : c.sick.v > 55 ? 'very ill' : c.sick.v > 28 ? 'ill' : 'a light case'}. ${c.sick.doc > s.t - 60 ? 'A doctor has treated them.' : sim.medics().length ? 'No doctor has seen them yet.' : 'There is no doctor in town.'}</p>`
          : '') +
        pyramid(sim, c)
    );
    const G = !c.child && c.goal && L.GOALS[c.goal.type],
      F0 = sim.focus(c);
    set(
      'p-goal',
      G
        ? `<h4>Life goal</h4><p><b>${esc(c.ambition)}</b>${F0 < 3 ? `<br><span class="sm mut">On hold for now: ${L.LEVELS[F0].name.toLowerCase()} comes first.</span>` : ''}</p><ol class="steps">${G.steps.map((x, i) => `<li class="${i < c.goal.step ? 'done' : i === c.goal.step ? 'now' : ''}">${esc(x.t)}${i === c.goal.step ? ` <span class="mut">${x.show ? esc(x.show(sim, c)) : x.n > 1 ? `${Math.max(0, Math.min(x.n, c.goal.n))} of ${x.n}` : ''}</span>` : ''}</li>`).join('')}</ol>${c.reached?.length ? `<p class="sm mut">Already reached: ${c.reached.map(esc).join('; ')}</p>` : ''}`
        : ''
    );
    const MK = sim.marksOf(c).slice(0, 5);
    set(
      'p-marks',
      MK.length
        ? '<section class="box"><h3>What shapes them</h3>' +
            MK.map(
              ({ m, s }) =>
                `<div class="li">${esc(shapes(m))}<br><span class="sm mut">Day ${Math.floor(m.t / 288) + 1}, ${s > 0.8 ? 'still fresh' : s > 0.4 ? 'fading' : 'almost forgotten'}</span></div>`
            ).join('') +
            '</section>'
        : ''
    );
    const R = Object.entries(c.rel)
        .map(([i, v]) => [sim.c(+i), v])
        .filter(x => x[0])
        .sort((a, b) => b[1] - a[1]),
      top = R.length > 7 ? [...R.slice(0, 4), ...R.slice(-3)] : R;
    set(
      'p-loss',
      c.loss?.length
        ? '<section class="box"><h3>Grief</h3>' +
            c.loss
              .slice()
              .reverse()
              .map(l => {
                const d = Math.floor((s.t - l.t) / 288),
                  v = sim.sorrowFor(l);
                return `<p><b>${esc(l.name)}</b> <span class="mut">${esc({ partner: 'partner', child: 'child', parent: 'parent', sibling: 'sibling', friend: 'friend', kin: 'relative' }[l.tie] || l.tie)}, died ${d < 1 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'}</span><br><span class="sm mut">${v > 0.6 ? 'It weighs on everything they do' : v > 0.3 ? 'Still comes back in waves' : v > 0.1 ? 'Easing, slowly' : 'Remembered with some peace'}</span></p>`;
              })
              .join('') +
            '</section>'
        : ''
    );
    {
      const F = sim.family(c),
        H = sim.o(c.home),
        kids = s.cits.filter(k => k !== c && k.child && sim.minds(c, k) >= 0.8);
      set(
        'p-home',
        H
          ? `<h3>Household</h3><p class="mut">${esc(H.card.name)}${F.length ? '' : `. ${c.child ? '' : 'Lives without family.'}`}</p>` +
              F.map(
                k =>
                  `<button class="li" data-cit="${k.id}"><b>${esc(k.name)}</b> <span class="mut">${sim.tie(c, k)}${sim.age(k) != null ? `, ${k.baby ? 'baby' : sim.age(k)}` : ''}</span></button>`
              ).join('') +
              (kids.length
                ? `<p class="sm mut" style="margin-top:6px">Looks after ${kids
                    .map(k => esc(k.name.split(' ')[0]))
                    .join(', ')
                    .replace(/, ([^,]*)$/, ' and $1')}.</p>`
                : '') +
              pantry(sim, H) +
              (c.child || c.baby
                ? ''
                : `<p class="sm">${c.earn != null ? `Earns about ${Math.round(c.earn)} coin${Math.round(c.earn) === 1 ? '' : 's'} a day.` : ''}${(c.sack?.food || 0) + (c.sack?.wood || 0) >= 1 ? ` Has ${[c.sack.food >= 1 && Math.round(c.sack.food) + ' food', c.sack.wood >= 1 && Math.round(c.sack.wood) + ' wood'].filter(Boolean).join(' and ')} to take home or sell.` : ''}</p>`) +
              powerHome(sim, H, 1)
          : '<h3>Household</h3><p class="mut">Has no home.</p>'
      );
    }
    {
      const word = (k, v) => {
          const tr = sim.trust(c, k),
            at = sim.drawn(c, k),
            tie = sim.tie(c, k),
            w =
              tie === 'partner'
                ? c.married
                  ? 'married'
                  : 'partner'
                : tie === 'lover'
                  ? sim.secret(c, k)
                    ? 'secret lover'
                    : 'lover'
                  : ['child', 'parent', 'sibling'].includes(tie)
                    ? tie
                    : v < -55
                      ? 'hated'
                      : v < -20
                        ? 'disliked'
                        : v > 50
                          ? 'close'
                          : v > 15
                            ? 'friendly'
                            : 'neutral';
          return (
            w +
            (v > 40 && at > 40 ? ', in love' : '') +
            (v > 25 && tr < -5 ? ', not trusted' : v < 0 && tr > 30 ? ', but trusted' : '')
          );
        },
        m = (n, v, both) =>
          `<span class="rb"><i>${n}</i><b><u class="${v < 0 ? 'n' : ''}" style="${both ? `left:${v < 0 ? 50 + v / 2 : 50}%;width:${Math.abs(v) / 2}%` : `left:0;width:${v}%`}"></u></b><em>${Math.round(v)}</em></span>`;
      {
        const G = s.card.groups.map((g, i) => [g, i]).filter(([g, i]) => i !== c.group),
          m = sim.smitten(c);
        set(
          'p-bias',
          (m
            ? `<p><b>In love with</b> <button type="button" class="nm" data-cit="${m.id}">${esc(m.name)}</button>${m.crush?.id === c.id ? ', who loves them too' : ''}.</p>`
            : '') + (c.baby ? '' : G.map(([g, i]) => bar(`Prejudice, ${esc(g)}`, sim.biasTo(c, i), -1)).join(''))
        );
      }
      set(
        'p-rel',
        top
          .map(
            ([k, v]) =>
              `<button class="li" data-cit="${k.id}"><b>${esc(k.name)}</b> <span class="mut sm">${word(k, v)}</span><span class="r3">${m('Affection', v, 1)}${m('Trust', sim.trust(c, k), 1)}${L.romance(c, k) ? m('Attraction', sim.drawn(c, k)) : ''}</span></button>`
          )
          .join('')
      );
    }
    set(
      'p-mem',
      (c.belief ? `<div class="li"><span class="mut sm">Believes</span><br>${esc(c.belief)}</div>` : '') +
        list(
          c.mem.slice(-12).reverse(),
          m => `<div class="li"><span class="mut sm">${when(m.t)}</span><br>${esc(m.text)}</div>`,
          'Nothing worth keeping yet.'
        )
    );
  };
})();
