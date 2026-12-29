/* LiveTown, interface: the Town tab: how the town is doing and what is happening. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, AI, $, esc, when, list, set, named, box } = App;

  App.SHELL.town = () =>
    `<h2 id="p-t"></h2><p class="mut" id="p-pr" style="margin:6px 0 0"></p>
    ${box('', '', '<div class="big" id="p-big"></div>')}<div id="p-now-ev"></div>
    ${box('Chronicle', '', '<div id="p-log"></div>')}
    <div id="p-ideas" hidden>${box('Citizens’ own ideas', 'ideas', '<p class="mut sm" id="p-idea"></p><div id="p-ideab"></div>')}</div>`;
  App.FILL.town = sim => {
    const s = sim.s,
      w = s.card,
      f = Math.round(sim.feud()),
      hungry = s.cits.filter(c => sim.starving(c)).length;
    set('p-t', esc(w.name));
    set('p-pr', esc(w.premise) + (w.changed ? `<br><span class="sm">Adjusted to fit: ${esc(w.changed)}</span>` : ''));
    set(
      'p-big',
      `<div><b>${Math.round(sim.avgMood())}</b>Average mood of 100</div><div><b>${f > 0 ? '+' : ''}${f}</b>${esc(w.groups.slice(0, 2).join(' and '))} feeling, −100 to 100</div><div><b>${s.cits.length}</b>Citizens${(n => (n ? `, ${n} ${n === 1 ? 'child' : 'children'}` : ''))(s.cits.filter(c => c.child).length)}${hungry ? `, <span class="bad">${hungry} starving</span>` : ''}${(n => (n ? `, ${n} ill` : ''))(s.cits.filter(c => c.sick?.v > 28).length)}</div><div><b>${Math.round(s.treasury)}</b>Coins in the treasury</div>`
    );
    const E = s.events || [],
      RC = s.recur || [];
    set(
      'p-now-ev',
      (s.proposal
        ? `<section class="box"><h3>Town meeting in ${Math.max(1, Math.ceil((s.proposal.vote - s.t) / 12))} h</h3><p>${s.proposal.repeal ? 'To repeal: ' : ''}${esc(L.lawText(s.proposal, w))}</p><button data-tab="laws">See the laws</button></section>`
        : '') +
        (E.length
          ? '<section class="box"><h3>Happening now</h3>' +
            E.map(
              e =>
                `<div class="say"><b>${esc(e.card.name)}</b>${e.card.effect ? `<br>${esc(e.card.effect)}` : ''}<div class="sm mut" style="margin-top:4px">${Math.max(1, Math.ceil((e.until - s.t) / 12))} h left. People reached: ${Object.keys(e.hit).length}. Buildings hit: ${Object.keys(e.hurt).length}.</div></div>`
            ).join('') +
            '</section>'
          : '') +
        (RC.length
          ? '<section class="box"><h3>Comes back</h3>' +
            RC.map(
              r =>
                `<div class="li"><b>${esc(r.card.name)}</b><br><span class="sm mut">Every ${r.card.every === 1 ? 'day' : r.card.every + ' days'}, next on ${when(r.next)}</span> <button data-unrec="${r.id}" style="min-height:32px;padding:2px 9px;margin-top:5px;display:block">Stop it coming back</button></div>`
            ).join('') +
            '</section>'
          : '')
    );
    const on = AI.state === 'on';
    $('p-ideas').hidden = !on;
    set(
      'p-idea',
      on
        ? s.aiIdeas > 0
          ? `Claude will design the next ${s.aiIdeas} thing${s.aiIdeas > 1 ? 's' : ''} citizens dream up.`
          : ''
        : ''
    );
    set(
      'p-ideab',
      on
        ? s.aiIdeas > 0
          ? '<button data-act="noideas">Stop</button>'
          : '<button data-act="ideas">Give them 3 Claude ideas</button>'
        : ''
    );
    set(
      'p-log',
      list(
        s.log.slice(-40).reverse(),
        l => {
          const t = `<span class="mut sm">${when(l.t)}</span><br>${named(l.text)}`;
          return `<div class="li">${t}</div>`;
        },
        'Nothing has happened yet.'
      )
    );
  };
})();
