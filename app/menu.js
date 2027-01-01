/* LiveTown, interface: the menu, and the API key for a copy that runs on your own computer. */
import { $, esc, ui } from './state.js';
import { save } from './storage.js';
import { idle } from './invent.js';
import { AI } from './ai.js';

const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const kept = () =>
  !ui.kept
    ? 'Your town is kept in this browser as you play.'
    : ui.kept.error
      ? 'This browser does not keep your town. Save it to a file before you leave.'
      : ui.kept.away
        ? 'Another tab is keeping the town, so this one is not kept. Reload to continue from the kept town.'
      : `Kept in this browser. Last saved at ${clock(ui.kept.at)}.`;

export function menu(open) {
  const m = $('newm'),
    item = (attr, title, says) =>
      `<button role="menuitem" ${attr}><b>${title}</b>${says ? `<span class="mut sm">${says}</span>` : ''}</button>`;
  $('newb').setAttribute('aria-expanded', !!open);
  m.hidden = !open;
  if (!open) return;
  save();
  const other = ui.cur ? 'A' : 'B',
    now = ui.cur ? 'B' : 'A';
  m.innerHTML =
    item('data-d="new"', 'New game', 'Describe a place and start from there') +
    item('data-d="download"', 'Save', 'Download this town as a file') +
    item('data-d="load"', 'Load', 'Open a saved town') +
    '<hr>' +
    (ui.sims.length < 2
      ? item('data-act="branch"', 'Branch this town', 'Two copies from this moment, to compare')
      : item(`data-fut="${1 - ui.cur}"`, `See future ${other}`, `You are watching future ${now}`) +
        item('data-act="keep"', `Keep only future ${now}`, 'The other copy is dropped')) +
    '<hr>' +
    item('data-d="settings"', 'Simulation settings', 'How fast hunger grows, what fines do, and more') +
    item(
      'data-d="key"',
      'AI connection',
      window.claude ? 'Provided by claude.ai' : AI.key ? `In use: ${AI.PROVIDERS[AI.provider].name}` : 'Choose who writes your ideas'
    ) +
    `<p class="sm ${ui.kept?.error || ui.kept?.away ? 'bad' : 'mut'}">${kept()}</p>`;
  const right = $('newb').getBoundingClientRect().right < 300; // open toward the side that has room
  m.style.left = right ? 0 : 'auto';
  m.style.right = right ? 'auto' : 0;
  m.querySelector('button').focus({ preventScroll: true });
}

export function keyDlg(msg) {
  const head = '<h2 id="dh">AI connection</h2>',
    close = '<button data-d="close" type="button">Close</button>';
  $('dbody').innerHTML = window.claude
    ? `${head}<p>You do not need a key here. On claude.ai the town uses Claude through your own account.</p>${close}`
    : `${head}<p id="k-about"></p>
        <form id="keyf"><label for="k-provider">Who answers</label><select id="k-provider">${Object.entries(AI.PROVIDERS)
        .map(([k, v]) => `<option value="${k}"${k === AI.provider ? ' selected' : ''}>${esc(v.name)}</option>`)
        .join('')}</select>
        <label for="k-key" id="k-key-l"></label><input id="k-key" type="password" autocomplete="off" spellcheck="false" placeholder="${AI.key ? 'One is in use. Enter another to replace it.' : ''}">
        <div id="k-model-box"></div>
        <label style="display:flex;gap:9px;align-items:center;font-weight:400"><input type="checkbox" id="k-keep" style="width:20px;min-height:20px;margin:0">Remember it in this browser. Anyone who uses this browser could then read it.</label>
        <p id="k-m" role="status" class="bad">${esc(msg || '')}</p><div class="row"><button class="go">Connect</button>${AI.key ? '<button type="button" data-d="keyoff">Disconnect</button>' : ''}${close}</div></form>`;
  if (!window.claude) {
    $('k-provider').addEventListener('change', keyFields);
    keyFields();
  }
  if (!$('dlg').open) $('dlg').showModal();
}
function keyFields() {
  const id = $('k-provider').value,
    P = AI.PROVIDERS[id],
    model = id === AI.provider ? AI.model : P.model || '';
  $('k-key-l').textContent = id === 'trial' ? 'Access code' : 'Your API key';
  $('k-about').textContent =
    id === 'trial'
      ? 'The trial is paid for by the maker of the game. What you write goes through our server to OpenRouter and a company it picks to run a DeepSeek model, so do not write anything private.'
      : `Your key goes from this browser straight to ${P.name}, and every idea, thought or order it answers is charged to your account. It is never written into saved towns.`;
  $('k-model-box').innerHTML =
    id === 'trial'
      ? ''
      : P.models
        ? `<label for="k-model">Model</label><select id="k-model">${Object.entries(P.models)
            .map(([k, v]) => `<option value="${k}"${k === model ? ' selected' : ''}>${esc(v)}</option>`)
            .join('')}</select>`
        : `<label for="k-model">Model name, as ${esc(P.name)} writes it</label><input id="k-model" value="${esc(model)}" maxlength="100" spellcheck="false" list="k-models"><datalist id="k-models">${(P.suggest || []).map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;
}
export function useKey() {
  const provider = $('k-provider').value,
    // a key belongs to one company: it is never carried over to another
    key = $('k-key').value.trim() || (provider === AI.provider ? AI.key : ''),
    model = $('k-model')?.value.trim();
  if (!key) return ($('k-m').textContent = provider === 'trial' ? 'Enter the access code first.' : 'Enter a key first.');
  if (model === '') return ($('k-m').textContent = 'Enter the name of a model.');
  AI.connect(provider, key, model, $('k-keep').checked);
  $('dlg').close();
  idle(`Connected: ${AI.PROVIDERS[provider].name}.`);
}
export function dropKey() {
  AI.disconnect();
  $('dlg').close();
  idle();
}
