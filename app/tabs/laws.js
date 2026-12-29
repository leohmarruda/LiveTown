/* LiveTown, interface: the Laws tab. */
(() => {
  'use strict';
  const App = window.LGAPP;
  const { L, AI, $, esc, S, bar, list, set, authors, box } = App;

  App.repeal = null; // the law whose Repeal button was pressed
  App.SHELL.laws = sim =>
    `<div id="p-vote"></div>` +
    box(
      'Laws',
      'law',
      `<p class="mut" id="p-office"></p><div id="p-laws"></div><button class="go" data-act="lawopen" id="l-open" aria-expanded="false" aria-controls="lawf" style="margin-top:14px">Propose a law</button>
      <form id="lawf" hidden><label>Who proposes it<select id="l-by" required><option value="">Choose a person</option>${authors(sim)}</select></label>
      <label>Who it is for<select id="l-who">${['everyone', ...sim.s.card.groups.map(g => g.toLowerCase()), ...new Set(sim.s.cits.map(c => c.job)), ...Object.keys(L.TRAITS)].map(w => `<option value="${esc(w)}">${esc(L.whoText(w, sim.s.card))}</option>`).join('')}</select></label>
      <div class="two"><label>Rule<select id="l-modal"><option>must not</option><option>must</option><option>may</option></select></label><label>Does what<select id="l-act">${L.LAWACTS.map(a => `<option value="${a}"${a === 'argue' ? ' selected' : ''}>${L.LAWSAY[a] || a}</option>`).join('')}<option value="other">other (type)</option></select></label></div>
      <div id="l-own" hidden><label>Say it in your own words<textarea id="l-text" maxlength="200" placeholder="whistle, feed the birds, wear red in the square…"></textarea></label><div id="l-read" role="status"></div></div>
      <div class="two" id="l-rest"><label>When or where<select id="l-cond">${L.CONDS.map(a => `<option>${a}</option>`).join('')}</select></label><label>Or else<select id="l-pen">${L.PENS.map(a => `<option>${a}</option>`).join('')}</select></label></div>
      <label id="l-finel">Fine, in coins<input id="l-fine" type="number" min="1" max="30" value="6"></label>
      <div class="row" style="margin-top:12px"><button class="go" id="l-go">Put it to a vote</button><button type="button" data-act="lawopen">Cancel</button></div></form><p id="l-msg" class="sm" role="status" style="margin-top:8px"></p>`
    ) +
    `<div id="p-cases"></div>` +
    box('Unwritten rules', 'norms', '<div id="p-norms"></div>');
  /* The form shows only what the chosen law needs */
  App.lawForm = () => {
    if (!$('lawf')) return;
    const own = $('l-act').value === 'other',
      may = $('l-modal').value === 'may',
      fine = $('l-pen').value === 'pay a fine',
      off = own && AI.state !== 'on';
    $('l-own').hidden = !own;
    $('l-cond').parentNode.hidden = $('l-modal').value === 'must';
    $('l-pen').parentNode.hidden = may;
    $('l-finel').hidden = may || !fine;
    const d = App.lawRead;
    $('l-text').disabled = off;
    $('l-go').disabled = off || !!App.lawBusy;
    $('l-go').textContent = App.lawBusy ? 'Claude is reading it…' : own && !d ? 'Let Claude read it' : 'Put it to a vote';
    set(
      'l-read',
      !own
        ? ''
        : off
          ? '<p class="sm bad">A rule in your own words needs Claude, which is not available here.</p>'
          : d
            ? `<div class="say"><b>${esc(L.cap(L.whoText($('l-who').value, S().s.card)))} ${$('l-modal').value} ${esc(d.say)}</b><br><span class="sm">${$('l-modal').value === 'must' ? `Once a day each of them ${esc(d.does)}.` : d.covers.length ? `This includes what the town already knows as: ${d.covers.map(a => esc(L.LAWSAY[a] || a)).join('; ')}.` : ''} ${$('l-modal').value === 'must' ? '' : d.tempt > 0.6 ? 'Many will feel like doing it.' : d.tempt > 0.25 ? 'Some will feel like doing it.' : 'Few will feel like doing it.'}</span></div>`
            : `<p class="sm mut">${esc(App.lawSay || 'Claude turns your words into something people here can do, see and forbid. You see its reading before the vote.')}</p>`
    );
  };
  App.readLaw = async () => {
    const text = $('l-text').value.trim();
    if (!text) return void ((App.lawSay = 'Write what they must or must not do first.'), App.lawForm());
    App.lawBusy = true;
    App.lawForm();
    try {
      const r = await AI.law(S(), text, $('l-modal').value),
        d = r?.ok === false ? null : L.ownDeed(r);
      App.lawRead = d;
      App.lawSay = d ? '' : String(r?.why || 'That cannot be done or seen in this town. Try other words.').slice(0, 200);
    } catch (e) {
      App.lawSay = AI.why(e) + '.';
    }
    App.lawBusy = false;
    App.lawForm();
  };
  App.FILL.laws = sim => {
    const s = sim.s;
    set(
      'p-laws',
      list(
        s.laws,
        l =>
          `<div class="li"><b>${esc(L.lawText(l, s.card))}</b><br><span class="sm mut">${l.written === false ? '<b>Not written down yet, so it does not count.</b> ' : ''}${l.day ? `Passed on day ${l.day}, ${l.yes} to ${l.no}` : 'Founding law'}. ${l.modal === 'may' ? 'A permission' : l.broken ? `Broken ${l.broken} time${l.broken === 1 ? '' : 's'}` : 'Never broken'}${l.kept ? `, enforced ${l.kept} time${l.kept === 1 ? '' : 's'}` : ''}${l.raised ? `, ${l.raised} coins in fines` : ''}.</span> ${App.repeal === l.id && !s.proposal ? `<label>Who proposes to repeal it?<select data-repeal="${l.id}"><option value="">Choose a person</option>${authors(sim)}</select></label><button data-act="norepeal" class="small">Cancel</button>` : `<button data-repealing="${l.id}" class="small" ${s.proposal ? 'disabled' : ''}>Repeal</button>`}</div>`,
        'There are no laws here.'
      )
    );
    {
      const g = sim.guards(),
        b = sim.clerk(),
        un = s.laws.some(l => l.written === false);
      set(
        'p-office',
        `${b ? `${esc(b.name)} keeps the book of laws${un ? ' and still has to write one down' : ''}.` : 'Nobody keeps the book of laws.'} ${g.length ? `${g.map(q => esc(q.name)).join(' and ')} keep${g.length > 1 ? '' : 's'} order.` : 'Nobody keeps order.'}`
      );
      set(
        'p-cases',
        s.cases?.length
          ? '<section class="box"><h3>Open cases</h3>' +
              s.cases
                .map(q => {
                  const c = sim.c(q.who),
                    w = sim.c(q.by);
                  return c
                    ? `<button class="li" data-cit="${c.id}"><b>${esc(c.name)}</b> ${esc(q.why)}<br><span class="sm mut">${q.st === 'seen' ? `${w ? esc(w.name) : 'Someone'} saw it and has not told anyone in charge` : 'Reported. Someone has to act on it'}</span></button>`
                    : '';
                })
                .join('') +
              '</section>'
          : ''
      );
      set(
        'p-norms',
        Object.entries(sim.norms())
          .sort((a, b) => b[1] - a[1])
          .map(
            ([k, v]) =>
              `<div class="bar" style="grid-template-columns:1fr 90px 26px"><span>${L.NORMS[k].name}</span><i><b style="width:${v}%"></b></i><span>${Math.round(v)}</span></div>`
          )
          .join('')
      );
    }
    const p = s.proposal,
      v = s.lastVote,
      nm = a =>
        a
          .map(i => sim.c(i)?.name.split(' ')[0])
          .filter(Boolean)
          .map(esc)
          .join(', ');
    set(
      'p-vote',
      p
        ? `<section class="box"><b>Town meeting in ${Math.max(1, Math.ceil((p.vote - s.t) / 12))} h${p.repeal ? ', to repeal' : ''}</b><br>${esc(L.lawText(p, s.card))}<br><span class="sm mut">One proposal at a time: the next can come after the vote.</span></section>`
        : v
          ? `<section class="box"><h3>Last vote: ${v.pass ? 'passed' : 'rejected'}</h3><p>${v.repeal ? 'Repeal: ' : ''}${esc(v.text)}</p>${bar('For', (v.yes.length / (v.yes.length + v.no.length)) * 100, 0)}<p class="sm mut">${v.came ? `${v.came} of ${v.of} adults came. ` : ''}For: ${nm(v.yes) || 'nobody'}.<br>Against: ${nm(v.no) || 'nobody'}.</p></section>`
          : ''
    );
  };
})();
