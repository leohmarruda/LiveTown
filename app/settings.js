/* LiveTown, interface: the numbers behind each theme, which the player can change for this town. */
(() => {
  'use strict';
  const App = window.LGAPP,
    { L, $, S, esc } = App;
  const M = Object.values(L.MODULES),
    show = v => String(Math.round(v * 1000) / 1000).replace('-', '−'),
    row = (m, k, [usual, lo, hi, step, name, says]) => {
      const v = S().P[m.id][k];
      return `<div class="set${v === usual ? '' : ' own'}"><label for="set-${m.id}-${k}">${esc(name)}</label><output id="out-${m.id}-${k}">${show(v)}</output><input type="range" id="set-${m.id}-${k}" data-set="${m.id}.${k}" min="${lo}" max="${hi}" step="${step}" value="${v}" aria-describedby="say-${m.id}-${k}"><p class="sm mut" id="say-${m.id}-${k}">${esc(says)}. Usually ${show(usual)}.</p></div>`;
    };
  function settingsDlg() {
    const own = id => Object.keys(S().s.tune?.[id] || {}).length;
    const open = new Set([...document.querySelectorAll('.theme[open]')].map(e => e.dataset.theme));
    $('dbody').innerHTML =
      `<h2 id="dh">Simulation settings</h2><p>These numbers steer ${esc(S().s.card.name)} and are saved with it. A change counts from the next moment on.</p>${M.filter(
        m => Object.keys(m.variables).length
      )
        .map(
          m =>
            `<details class="theme" data-theme="${m.id}"${open.has(m.id) ? ' open' : ''}><summary>${esc(m.name)}${own(m.id) ? ` <span class="sm mut">${own(m.id)} changed</span>` : ''}</summary><p class="sm mut">${esc(m.about)}</p>${Object.entries(
              m.variables
            )
              .map(([k, v]) => row(m, k, v))
              .join('')}</details>`
        )
        .join(
          ''
        )}<div class="row" style="margin-top:20px"><button class="go" data-d="close">Done</button><button data-d="usual"${S().s.tune ? '' : ' disabled'}>Back to the usual numbers</button></div>`;
    if (!$('dlg').open) $('dlg').showModal();
  }
  function setOne(e) {
    const [id, k] = e.dataset.set.split('.'),
      v = S().setNumber(id, k, +e.value);
    $(`out-${id}-${k}`).textContent = show(S().P[id][k] ?? v);
    e.parentNode.classList.toggle('own', S().P[id][k] !== L.MODULES[id].variables[k][0]);
    document.querySelector('[data-d=usual]').disabled = !S().s.tune;
  }
  function usual() {
    for (const m of M) for (const k in m.variables) S().setNumber(m.id, k, m.variables[k][0]);
    settingsDlg();
    $('dbody').querySelector('.go').focus();
  }
  document.addEventListener('input', e => {
    if (e.target.dataset?.set) setOne(e.target);
  });
  Object.assign(App, { settingsDlg, usual });
})();
