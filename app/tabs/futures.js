/* LiveTown, interface: the comparison of two futures. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, when, live, set, diff, box } = App;

  App.SHELL.futures = () =>
    box('What differs', '', '<div id="p-cmp"></div>') +
    '<button data-act="keep" style="margin-top:14px">Keep only this one</button>';
  App.FILL.futures = () => {
    if (App.sims.length < 2) return;
    const [a, b] = App.sims,
      f = s => [
        ['Mood', s.avgMood(), 0, 100],
        ['Feeling between families', s.feud(), -100, 100],
        ['Food in town', s.storeOf('food') + s.s.objs.reduce((a, o) => a + (o.pan?.food || 0), 0), 0, 200],
        ['Price of food', s.mk.food.p, 0, 6],
        ['Coins in treasury', s.s.treasury, 0, 300],
        ['Inventions standing', s.s.objs.filter(live).length, 0, 16],
        ['Laws', s.s.laws.length, 0, 9],
        ['Crimes so far', s.s.stats.crimes, 0, 60],
        ['Children', s.s.cits.filter(c => c.child).length, 0, 10],
        ['Deaths', (s.s.dead || []).length, 0, 8],
        ['Couples', s.s.cits.filter(c => c.partner).length / 2, 0, 8]
      ],
      A = f(a),
      B = f(b);
    set(
      'p-cmp',
      `<p class="mut sm">Split on ${when(b.s.split || 0)}. Now ${when(b.s.t)}.</p>` +
        A.map(
          (x, i) =>
            `<h3 style="font-size:15px;margin:14px 0 2px">${x[0]}</h3>` +
            [
              ['A', x[1]],
              ['B', B[i][1]]
            ]
              .map(
                ([n, v]) =>
                  `<div class="bar" style="grid-template-columns:16px 1fr 40px"><span>${n}</span><i><b style="width:${L.clamp(((v - x[2]) / (x[3] - x[2])) * 100)}%;${n === 'B' ? 'background:var(--w)' : ''}"></b></i><span>${Math.round(v)}</span></div>`
              )
              .join('')
        ).join('') +
        `<h3>Only in A</h3>${diff(a, b)}<h3>Only in B</h3>${diff(b, a)}`
    );
  };
})();
