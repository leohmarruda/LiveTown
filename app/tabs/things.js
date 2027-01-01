/* LiveTown, interface: the Things tab: inventions and vehicles. */
import { L } from '../../engine/index.js';
import { esc, live, ui } from '../state.js';
import { list, set, state, tossRow, thing, box, SHELL, FILL } from '../panel.js';
import { t as say } from '../text.js';

SHELL.things = () =>
  `<div id="p-sel"></div>` +
  box(say('items'), '', '<div id="p-items"></div>') +
  box(say('rules'), '', '<div id="p-rules"></div>') +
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
FILL.things = sim => {
  const s = sim.s,
    o = sim.o(ui.selObj);
  set('p-sel', o ? thing(sim, o) : '');
  const I = s.items || [];
  set(
    'p-items',
    I.map(i => {
      const c = sim.c(i.holder);
      const body = `<b>${esc(i.name)}</b><br><span class="sm mut">${say(i.power)} ${c ? say('wornBy', { name: esc(c.name.split(' ')[0]) }) : say(i.at ? 'lying' : 'unworn')}</span>`;
      // clicking a worn item goes to whoever has it
      return `${c ? `<button class="li" data-cit="${c.id}">${body}</button>` : i.at ? `<button class="li" data-act="finditem" data-id="${i.id}">${body}</button>` : `<p class="sm">${body}</p>`}<button data-act="dropitem" data-id="${i.id}">${say('removeItem')}</button>`;
    }).join('') + (I.length ? '' : `<p class="mut sm">${say('crownIntro')}</p><button data-act="bringcrown">${say('bringCrown')}</button>`)
  );
  const R = s.rules || [];
  set(
    'p-rules',
    R.map(r => `<p class="sm"><b>${esc(r.name)}</b><br><span class="mut">${esc(L.ruleText(r))} ${say('acted', { n: r.total })}</span></p>`).join('') +
      (R.length
        ? `<button data-act="droprules">${say('remove')}</button>`
        : `<p class="mut sm">${say('intro')}</p><button data-act="tryrules">${say('bring')}</button>`)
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
    `<div><b>${t.first} of ${t.attempts}</b>Worked first time</div><div><b>${t.repaired}</b>Worked after repair</div><div><b>${t.simplified}</b>Simplified by code</div><div><b>${used} of ${u.length}</b>Standing now and used by someone</div><div><b>${w}</b>Average wait for yours</div><div><b>${t.aiCalls}</b>Calls to the AI</div>`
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
        return `<button class="li" data-look="${r.id}"><b>${esc(r.name)}</b><br><span class="sm mut">${r.owner && sim.c(r.owner) ? `Belongs to ${esc(sim.c(r.owner).name)}${r.holder && sim.c(r.holder) ? `, <span class="bad">stolen by ${esc(sim.c(r.holder).name)}</span>` : ''}. ` : 'Shared. '}${c ? esc(c.name) + ' is using it' : 'Parked'}. ${r.trips} trip${r.trips === 1 ? '' : 's'}, ${L.RIDES[r.kind].says}</span></button>${ui.seen === r.id ? (ui.tossing === 'r' + r.id ? tossRow('r', r.id, r.kind === 'horse' ? 'Send it away' : 'Throw it away', `${r.kind === 'horse' ? 'It goes to a farm outside town.' : ''}${r.owner && sim.c(r.owner) ? ` ${esc(sim.c(r.owner).name)} owns it and will miss it.` : ''}${c ? ` ${esc(c.name)} has to walk from here.` : ''}`, `${r.kind === 'horse' ? 'Send away' : 'Throw away'} ${esc(r.name)}?`) : `<div class="row" style="margin:0 0 10px"><button data-toss="r${r.id}">${r.kind === 'horse' ? 'Send away' : 'Throw away'}</button></div>`) : ''}`;
      },
      'None yet.'
    )
  );
};
