/* LiveTown, interface: the Money tab: market, town purse, store and electricity. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, esc, bar, set, marketUI, powerTown, box } = App;

  const KINDS = {
    taxes: 'Taxes',
    fines: 'Fines',
    electricity: 'Electricity',
    'kitchen meals': 'Meals at the kitchen',
    fees: 'Fees',
    sales: 'Weapons sold',
    vendors: 'Vendors',
    estates: 'Left by the dead and departed',
    finds: 'Found',
    market: 'Market',
    wages: 'Wages',
    pensions: 'Pensions',
    'kitchen food': 'Food for the kitchen',
    'building wood': 'Wood for building'
  };
  function books(sim) {
    const s = sim.s,
      B = s.books || { now: {}, last: {} },
      n = v => (v ? `${v < 0 ? '−' : '+'}${Math.abs(Math.round(v))}` : '0'),
      sum = o => Object.values(o).reduce((a, v) => a + v, 0),
      R = Object.keys(KINDS).filter(k => B.now[k] || B.last[k]),
      owe = s.cits.filter(c => c.debt > 0);
    return `<p class="lead"><b>${Math.round(s.treasury)}</b> coins in the treasury</p>${
      R.length
        ? `<table class="led"><thead><tr><th scope="col"><span class="vh">Kind</span></th><th scope="col">Yesterday</th><th scope="col">Today</th></tr></thead><tbody>${R.map(
            k => `<tr><th scope="row">${KINDS[k]}</th><td>${n(B.last[k])}</td><td>${n(B.now[k])}</td></tr>`
          ).join(
            ''
          )}</tbody><tfoot><tr><th scope="row">In all</th><td>${n(sum(B.last))}</td><td>${n(sum(B.now))}</td></tr></tfoot></table>`
        : '<p class="mut">No coins have moved yet today.</p>'
    }${owe.length ? `<h4>Owe the town a fine</h4>${owe.map(c => `<button class="li" data-cit="${c.id}"><b>${esc(c.name)}</b> <span class="mut">${c.debt} coin${c.debt === 1 ? '' : 's'}</span></button>`).join('')}` : ''}`;
  }
  App.SHELL.money = () =>
    box('Market', 'market', '<div id="p-mk"></div>') +
    box('Town money', 'books', '<div id="p-books"></div>') +
    box('Town store', 'store', '<div id="p-res"></div>') +
    box('Electricity', 'power', '<div id="p-pow"></div>');
  App.FILL.money = sim => {
    set('p-mk', marketUI(sim));
    set('p-books', books(sim));
    set('p-res', ['food', ...L.MATS].map(k => bar(L.cap(k), sim.s.res[k], 10)).join(''));
    set('p-pow', powerTown(sim));
  };
})();
