/* LiveTown, interface: the Things tab: inventions and vehicles. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, esc, live, list, set, state, tossRow, thing, box } = App;

  App.SHELL.things = () =>
    `<div id="p-sel"></div>` +
    box('Rules', '', '<div id="p-rules"></div>') +
    box('Inventions', 'things', '<div id="p-things"></div>') +
    box('Vehicles', '', '<div id="p-rides"></div><button data-tab="world" style="margin-top:10px">Add one</button>') +
    box(
      'Prototype test',
      'lab',
      `<div class="big" id="p-lab"></div><p class="mut sm" id="p-un"></p><details><summary>What the world is made of</summary><p class="mut sm" style="margin-top:8px">${Object.keys(L.PARTS).length} parts, ${Object.keys(L.PROPS).length} properties and ${Object.keys(L.AFF).length} uses. The set is fixed in this prototype.</p>${Object.entries(
        L.PROPS
      )
        .map(([k, v]) => `<p class="sm"><b>${L.cap(k)}</b> ${v}</p>`)
        .join('')}</details>`
    );
  App.FILL.things = sim => {
    const s = sim.s,
      o = sim.o(App.selObj);
    set('p-sel', o ? thing(sim, o) : '');
    const R = s.rules || [];
    set(
      'p-rules',
      R.map(r => `<p class="sm"><b>${esc(r.name)}</b><br><span class="mut">${esc(L.ruleText(r))} Acted ${r.total} times.</span></p>`).join('') +
        (R.length
          ? '<button data-act="droprules">Remove the rules</button>'
          : '<p class="mut sm">Four strange things, each with a rule that changes what people do.</p><button data-act="tryrules">Bring in the strange things</button>')
    );
    const L1 = s.objs.filter(live).sort((a, b) => b.born - a.born);
    set(
      'p-things',
      list(
        L1.filter(x => x !== o),
        x =>
          `<button class="li" data-obj="${x.id}"><b>${esc(x.card.name)}</b><br><span class="sm mut">${state(sim, x)}</span></button>`,
        o && live(o) ? 'Nothing else yet.' : 'Nobody has invented anything yet.'
      )
    );
    const t = s.stats,
      u = L1.filter(x => x.status === 'open'),
      used = u.filter(x => Object.keys(x.uses).length).length,
      w = t.waits.length ? (t.waits.reduce((a, b) => a + b, 0) / t.waits.length).toFixed(1) + ' s' : 'none yet';
    set(
      'p-lab',
      `<div><b>${t.first} of ${t.attempts}</b>Worked first time</div><div><b>${t.repaired}</b>Worked after repair</div><div><b>${t.simplified}</b>Simplified by code</div><div><b>${used} of ${u.length}</b>Standing now and used by someone</div><div><b>${w}</b>Average wait for yours</div><div><b>${t.aiCalls}</b>Calls to Claude</div>`
    );
    set(
      'p-un',
      t.unexpressed.length ? 'Uses this world cannot express yet: ' + esc([...new Set(t.unexpressed)].slice(-10).join(', ')) : ''
    );
    set(
      'p-rides',
      list(
        s.rides || [],
        r => {
          const c = sim.c(r.rider);
          return `<button class="li" data-look="${r.id}"><b>${esc(r.name)}</b><br><span class="sm mut">${r.owner && sim.c(r.owner) ? `Belongs to ${esc(sim.c(r.owner).name)}${r.holder && sim.c(r.holder) ? `, <span class="bad">stolen by ${esc(sim.c(r.holder).name)}</span>` : ''}. ` : 'Shared. '}${c ? esc(c.name) + ' is using it' : 'Parked'}. ${r.trips} trip${r.trips === 1 ? '' : 's'}, ${L.RIDES[r.kind].says}</span></button>${App.seen === r.id ? (App.tossing === 'r' + r.id ? tossRow('r', r.id, r.kind === 'horse' ? 'Send it away' : 'Throw it away', `${r.kind === 'horse' ? 'It goes to a farm outside town.' : ''}${r.owner && sim.c(r.owner) ? ` ${esc(sim.c(r.owner).name)} owns it and will miss it.` : ''}${c ? ` ${esc(c.name)} has to walk from here.` : ''}`, `${r.kind === 'horse' ? 'Send away' : 'Throw away'} ${esc(r.name)}?`) : `<div class="row" style="margin:0 0 10px"><button data-toss="r${r.id}">${r.kind === 'horse' ? 'Send away' : 'Throw away'}</button></div>`) : ''}`;
        },
        'None yet.'
      )
    );
  };
})();
