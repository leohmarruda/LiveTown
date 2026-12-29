/* LiveTown, interface: the World tab: weather and events the player can set off. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, DAY, set, EVENTS, box } = App;

  App.SHELL.world = () =>
    box(
      'Weather',
      'weather',
      `<p id="p-sky"></p><div class="chips">${L.SKIES.map(k => `<button data-sky="${k}">${L.SKYNAME[k]}</button>`).join('')}</div><button data-act="season" id="p-next" style="margin-top:10px"></button>`
    ) +
    box(
      'Make something happen',
      'events',
      `<div class="chips">${Object.entries(EVENTS)
        .map(([k, v]) => `<button data-ev="${k}">${v}</button>`)
        .join('')}</div>`
    ) +
    box(
      'Call a visitor',
      'visitors',
      `<div class="chips"><button data-act="vendor">Vendor</button>${['fox', 'wolf', 'bear'].map(k => `<button data-visit="${k}">${L.cap(k)}</button>`).join('')}</div>`
    ) +
    box(
      'Add to the town',
      '',
      `<h4>Animals</h4><div class="chips">${['dog', 'cat', 'chicken', 'cow'].map(k => `<button data-addpet="${k}">${L.cap(k)}</button>`).join('')}</div><h4>Vehicles</h4><div class="chips">${['horse', 'wagon', 'car', 'bike'].map(k => `<button data-ride="${k}">${L.cap(k)}</button>`).join('')}</div>`
    );
  App.FILL.world = sim => {
    const s = sim.s;
    {
      const left = L.SEASON - (Math.floor((s.t + s.sky.off) / DAY) % L.SEASON);
      set(
        'p-sky',
        `${L.cap(L.SEASONS[sim.season])}, ${left === 1 ? 'last day' : left + ' days left'}. <b>${sim.skyName}, ${String(Math.round(sim.temp)).replace('-', '−')}°</b>.`
      );
      set('p-next', `Skip to ${L.SEASONS[(sim.season + 1) % 4]}`);
    }
  };
})();
