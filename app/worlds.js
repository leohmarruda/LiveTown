/* LiveTown, interface: making a new town. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, AI, Sim, $, esc, list, open2 } = App;

  /* ---------- new town ---------- */
  App.wsize = 'medium';
  const SIZE = {
    small: ['Small', 'about 9 people', 9],
    medium: ['Medium', 'about 14 people', 14],
    large: ['Large', 'about 24 people', 24]
  };
  const sizes = () =>
    `<fieldset style="border:0;padding:0;margin:0 0 16px"><legend style="font-size:14px;font-weight:600;padding:0;margin-bottom:6px">Size of the town</legend><div class="sizes">${Object.entries(
      SIZE
    )
      .map(
        ([k, v]) =>
          `<label><input type="radio" name="wsize" value="${k}"${App.wsize === k ? ' checked' : ''}><span><b>${v[0]}</b><br>${v[1]}</span></label>`
      )
      .join('')}</div></fieldset>`;
  const EX = [
    'A desert caravan stop where water is money and poets settle disputes',
    'A volcano monastery that has banned silence',
    'A city in zero gravity run by two rival gardeners’ guilds',
    'Um vilarejo ribeirinho onde é proibido se apaixonar'
  ];
  App.wctl = null;

  function askWorld(msg, text) {
    App.draft = null;
    $('dbody').innerHTML =
      `<h2 id="dh">Describe a place</h2><p class="mut">Say who lives there, what they lack, and what they fight about. You can edit everything before it starts.</p><form id="wf"><textarea id="wt" maxlength="500" aria-label="Describe a place" placeholder="A poor fishing village on a frozen lake, where lying is illegal and two families hate each other.">${esc(text || '')}</textarea><div class="chips" style="margin:10px 0 16px">${EX.map(e => `<button type="button" data-ex="${esc(e)}">${esc(e)}</button>`).join('')}</div>${sizes()}<div class="row"><button class="go">Write the town card</button><button type="button" data-d="kettle">Restart Kettle Ice</button><button type="button" data-d="close">Cancel</button></div><p id="wm" class="mut" role="status" style="margin-top:12px">${esc(msg || (AI.state === 'on' ? 'Claude writes the card. This usually takes under a minute.' : 'Claude is not available here, so built-in rules will read your description for keywords.'))}</p></form>`;
    if (!$('dlg').open) $('dlg').showModal();
    $('wt').focus();
  }
  async function writeWorld(text) {
    if (AI.state !== 'on') return editWorld(L.ruleWorld(text), 'Written by built-in rules.');
    App.wctl = new AbortController();
    $('dbody').innerHTML =
      `<h2 id="dh">Writing the town card</h2><p class="mut">${esc(text)}</p><div id="wl" style="min-height:220px" role="status"><p>Claude is imagining the place…</p></div><button data-d="stop">Stop</button>`;
    const g = (t, k) => t.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`))?.[1]?.replace(/\\"/g, '"');
    try {
      const r = await AI.world(text, {
        signal: App.wctl.signal,
        onText: ({ text: t }) => {
          if (!$('wl')) return;
          const cols = [...(t.match(/"palette"\s*:\s*\{[^}]*/)?.[0] || '').matchAll(/#[0-9a-f]{6}/gi)].map(m => m[0]),
            ppl = [...(t.split('"citizens"')[1] || '').matchAll(/"name"\s*:\s*"([^"]+)"[^{}]*?"job"\s*:\s*"([^"]+)"/g)];
          $('wl').innerHTML =
            `<h2 style="margin-top:14px">${esc(g(t, 'name') || '…')}</h2><p>${esc(g(t, 'premise') || '')}</p><div style="display:flex;height:34px;border-radius:9px;overflow:hidden;margin:10px 0">${cols.map(c => `<i style="flex:1;background:${c}"></i>`).join('')}</div><p>${esc(g(t, 'tension') || '')}</p><div class="chips">${ppl.map(p => `<span>${esc(p[1])}, ${esc(p[2])}</span>`).join('')}</div>`;
        }
      });
      if (!r || typeof r !== 'object' || !Array.isArray(r.citizens)) throw { code: 'invalid_json' };
      editWorld(L.normWorld(r, L.ruleWorld(text)), 'Written by Claude.');
    } catch (e) {
      if (e?.code === 'cancelled') return $('dlg').open && askWorld('Stopped.', text);
      if (e?.code === 'refused') return askWorld('Claude declined that description. Try another version.', text);
      editWorld(L.ruleWorld(text), AI.why(e) + '. Built-in rules wrote this card instead.');
    }
  }
  function editWorld(w, src) {
    if (!$('dlg').open) return;
    App.draft = w;
    w.size = App.wsize;
    w.pop = SIZE[App.wsize][2];
    const P = {
        ground: 'Ground',
        road: 'Road',
        water: 'Water',
        sky: 'Sky',
        wall: 'Walls',
        roof: 'Roofs',
        accent: 'Accent',
        plant: 'Plants'
      },
      inp = (k, l, n) => `<label>${l}<input id="w-${k}" maxlength="${n}" value="${esc(w[k])}"></label>`,
      sl = (id, l, v, a = 0, b = 100) => `<label>${l}<input type="range" id="${id}" min="${a}" max="${b}" value="${v}"></label>`,
      so = (k, l, a) =>
        `<label>${l}<select id="w-${k}">${a.map(x => `<option${w[k] === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
    $('dbody').innerHTML =
      `<h2 id="dh">Town card</h2><p class="mut">${esc(src)} Change anything you like.</p>${w.changed ? `<div class="say"><b>Adjusted to fit this town’s limits:</b> ${esc(w.changed)}</div>` : ''}<div class="two st">${inp('name', 'Name', 34)}${inp('economy', 'Economy', 90)}</div><label>Premise<input id="w-premise" maxlength="220" value="${esc(w.premise)}"></label><label>Tension<input id="w-tension" maxlength="120" value="${esc(w.tension)}"></label>
  ${sizes()}<h3>Look</h3><div class="sw">${Object.entries(P)
    .map(([k, l]) => `<label><input type="color" id="c-${k}" value="${w.palette[k]}">${l}</label>`)
    .join(
      ''
    )}</div><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${so('climate', 'Climate', Object.keys(L.CLIMATES))}${so('water', 'Water', ['none', 'pond', 'river', 'coast'])}${so('weather', 'Typical weather', ['none', 'snow', 'rain', 'dust', 'petals'])}${so('roof', 'Roofs', ['gable', 'flat', 'cone', 'dome'])}</div>
  <h3>Resources and mood</h3><div class="cc">${['food', ...L.MATS].map(k => sl('r-' + k, L.cap(k), w.res[k])).join('')}${sl('w-wealth', 'Wealth', w.wealth)}${sl('w-hostility', 'Hostility between groups', w.hostility)}${sl('w-pop', 'Population, 8 to 24', w.pop, 8, 24)}</div>
  <h3>Starting laws</h3><div id="w-laws">${list(w.laws, (l, i) => `<label style="font-weight:400;font-size:16px;display:flex;gap:9px;align-items:center"><input type="checkbox" id="law-${i}" checked style="width:20px;min-height:20px;margin:0;flex:none"> ${esc(L.lawText(l, w))}</label>`, 'None. Citizens can still propose some.')}</div>
  ${w.citizens.length ? `<h3>First citizens</h3><div class="cc">${w.citizens.map((c, i) => `<label>${L.cap(c.job)}, ${esc(w.groups[c.group])}<input id="cz-${i}" maxlength="20" value="${esc(c.name)}"><span class="sm mut" style="font-weight:400">${esc(L.cap(c.traits.join(', ')))}. ${esc(c.ambition)}</span></label>`).join('')}</div>` : ''}<div class="row" style="margin-top:22px"><button class="go" data-d="found">Found this town</button><button data-d="again">Describe another</button><button data-d="close">Cancel</button></div>`;
    $('dlg').scrollTop = 0;
    $('dh').tabIndex = -1;
    $('dh').focus();
  }
  function found() {
    const w = App.draft;
    w.size = App.wsize;
    for (const k of [
      'name',
      'economy',
      'premise',
      'tension',
      'climate',
      'water',
      'weather',
      'roof',
      'wealth',
      'hostility',
      'pop'
    ])
      w[k] = $('w-' + k).value;
    for (const k of ['ground', 'road', 'water', 'sky', 'wall', 'roof', 'accent', 'plant']) {
      const v = $('c-' + k).value;
      if (k === 'ground' && v !== w.palette.ground) w.palette.ground2 = v;
      w.palette[k] = v;
    }
    for (const k in w.res) w.res[k] = $('r-' + k).value;
    w.laws = w.laws.filter((l, i) => $('law-' + i).checked);
    w.citizens.forEach((c, i) => {
      c.name = $('cz-' + i).value.trim() || c.name;
      c.group = w.groups[c.group];
    });
    const ex = w.changed;
    open2(Sim.create({ ...L.normWorld(w), changed: ex }, Math.floor(Math.random() * 1e9)));
  }
  Object.assign(App, { SIZE, askWorld, writeWorld, found });
})();
