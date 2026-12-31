/* LiveTown, interface: the menu, and the API key for a copy that runs on your own computer. */
import { App } from './ns.js';
import { AI } from './ai.js';

const { $, esc } = App;

const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const kept = () =>
  !App.kept
    ? 'Your town is kept in this browser as you play.'
    : App.kept.error
      ? 'This browser does not keep your town. Save it to a file before you leave.'
      : App.kept.away
        ? 'Another tab is keeping the town, so this one is not kept. Reload to continue from the kept town.'
      : `Kept in this browser. Last saved at ${clock(App.kept.at)}.`;

function menu(open) {
  const m = $('newm'),
    item = (attr, title, says) =>
      `<button role="menuitem" ${attr}><b>${title}</b>${says ? `<span class="mut sm">${says}</span>` : ''}</button>`;
  $('newb').setAttribute('aria-expanded', !!open);
  m.hidden = !open;
  if (!open) return;
  App.save();
  const other = App.cur ? 'A' : 'B',
    now = App.cur ? 'B' : 'A';
  m.innerHTML =
    item('data-d="new"', 'New game', 'Describe a place and start from there') +
    item('data-d="download"', 'Save', 'Download this town as a file') +
    item('data-d="load"', 'Load', 'Open a saved town') +
    '<hr>' +
    (App.sims.length < 2
      ? item('data-act="branch"', 'Branch this town', 'Two copies from this moment, to compare')
      : item(`data-fut="${1 - App.cur}"`, `See future ${other}`, `You are watching future ${now}`) +
        item('data-act="keep"', `Keep only future ${now}`, 'The other copy is dropped')) +
    '<hr>' +
    item('data-d="settings"', 'Simulation settings', 'How fast hunger grows, what fines do, and more') +
    item(
      'data-d="key"',
      'API key',
      App.LOCAL ? (AI.key ? 'In use' : 'Connect this copy to Claude') : window.claude ? 'Only for a copy on your computer' : 'Claude is not set up here'
    ) +
    `<p class="sm ${App.kept?.error || App.kept?.away ? 'bad' : 'mut'}">${kept()}</p>`;
  const right = $('newb').getBoundingClientRect().right < 300; // open toward the side that has room
  m.style.left = right ? 0 : 'auto';
  m.style.right = right ? 'auto' : 0;
  m.querySelector('button').focus({ preventScroll: true });
}

function keyDlg(msg) {
  const head = '<h2 id="dh">API key</h2>',
    close = '<button data-d="close" type="button">Close</button>';
  $('dbody').innerHTML = !App.LOCAL && !window.claude
    ? `${head}<p>This site has no Claude yet, so built-in rules make things, characters and events from your words.</p><p>Never type an API key into a page on the web.</p>${close}`
    : !App.LOCAL
    ? `${head}<p>You do not need a key here. On claude.ai the town uses Claude through your own account.</p><p>A key is only for a copy of LiveTown that runs on your own computer. Open this same menu there to enter it. Never type an API key into a page on the web.</p>${close}`
    : `${head}<p>The key goes from this computer straight to Anthropic, and every idea, thought or order that Claude answers is charged to it. It is never written into saved towns.</p>
        <form id="keyf"><label for="k-key">Anthropic API key</label><input id="k-key" type="password" autocomplete="off" spellcheck="false" placeholder="${AI.key ? 'A key is in use. Enter another to replace it.' : 'sk-ant-…'}">
        <label for="k-model">Model</label><select id="k-model">${Object.entries(AI.MODELS)
        .map(([k, v]) => `<option value="${k}"${k === AI.model ? ' selected' : ''}>${esc(v)}</option>`)
        .join('')}</select>
        <label style="display:flex;gap:9px;align-items:center;font-weight:400"><input type="checkbox" id="k-keep" style="width:20px;min-height:20px;margin:0">Remember it in this browser. Anyone who uses this browser could then read it.</label>
        <p id="k-m" role="status" class="bad">${esc(msg || '')}</p><div class="row"><button class="go">Use this key</button>${AI.key ? '<button type="button" data-d="keyoff">Remove key</button>' : ''}${close}</div></form>`;
  if (!$('dlg').open) $('dlg').showModal();
}
function useKey() {
  const key = $('k-key').value.trim() || AI.key;
  if (!key) return ($('k-m').textContent = 'Enter a key first.');
  AI.connect(key, $('k-model').value, $('k-keep').checked);
  $('dlg').close();
  App.idle('Claude is connected with your key.');
}
function dropKey() {
  AI.disconnect();
  $('dlg').close();
  App.idle();
}
Object.assign(App, { menu, keyDlg, useKey, dropKey });
