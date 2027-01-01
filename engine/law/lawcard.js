/* LiveTown, what a law is: a proposal from a player or an AI is made into one, or refused. No town needed.
   deed: a law in the player's own words, { say: 'whistle', does: 'whistles a tune', did: 'whistled', covers: known acts it includes, tempt: 0 to 1, likes, hates: traits } */
import { str, num, pick, LAWACTS, TRAITS, JOBS, CONDS, PENS, DEEDS, NOTHERE } from '../core/tables.js';

export const ownDeed = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const line = (v, n) =>
      str(v, n)
        .replace(/[<>“”"]/g, '')
        .replace(/[.!]+$/, ''),
    d = { say: line(raw.say, 60), does: line(raw.does, 80), did: line(raw.did, 80) };
  if (!d.say || !d.does || !d.did || NOTHERE.test(`${d.say} ${d.does} ${d.did}`)) return null;
  const some = (a, of, n) => [...new Set((Array.isArray(a) ? a : []).filter(x => of.includes(x)))].slice(0, n);
  d.covers = some(raw.covers, LAWACTS, 6).filter(a => a !== 'festival');
  d.tempt = Math.round(num(raw.tempt, 0, 1, 0.3) * 100) / 100;
  d.likes = some(raw.likes, Object.keys(TRAITS), 4);
  d.hates = some(raw.hates, Object.keys(TRAITS), 4).filter(t => !d.likes.includes(t));
  return d;
};
export const ownAct = d => 'own ' + d.say.toLowerCase();

function normLaw(l, card) {
  if (!l || typeof l !== 'object') return null;
  const deed = l.deed ? ownDeed(l.deed) : null,
    act = deed
      ? ownAct(deed)
      : String(l.act || '')
          .toLowerCase()
          .trim();
  if (!deed && !LAWACTS.includes(act)) return null;
  const whoList = ['everyone', ...(card?.groups || []).map(g => g.toLowerCase()), ...Object.keys(JOBS), ...Object.keys(TRAITS)];
  const who = String(l.who || 'everyone')
    .toLowerCase()
    .trim();
  const w = whoList.find(x => x === who || x + 's' === who) || 'everyone';
  const law = {
    who: w,
    modal: pick(l.modal, ['must not', 'must', 'may'], 'must not'),
    act,
    cond: pick(l.cond, CONDS, 'at any time'),
    pen: pick(l.pen, PENS, 'pay a fine'),
    fine: Math.round(num(l.fine, 1, 30, 6)),
    ...(deed ? { deed } : {})
  };
  if (act === 'festival') {
    law.who = 'everyone';
    law.modal = 'must';
    law.cond = 'every autumn';
  } else if (law.cond === 'every autumn') law.cond = 'at any time';
  if (law.modal === 'must' && DEEDS.includes(act) && act !== 'gift') law.modal = 'must not';
  return law;
}

export { normLaw };
