/* LiveTown, interface: the text of new screens, in English and Portuguese (decisions.md, ADR-018).
   The player's own choice comes first, then the browser's language, then English. Older screens still hold their text in the code. */
import { ui } from './state.js';

const KEY = 'livetown-lang';
const TEXT = {
  en: {
    rules: 'Rules',
    remove: 'Remove the rules',
    bring: 'Bring in the strange things',
    intro: 'Four strange things, each with a rule that changes what people do.',
    acted: 'Acted {n} times.',
    items: 'Items',
    crownIntro: 'A crown that lets its wearer hear what people think and hide. Taking it off makes them forget all of it.',
    bringCrown: 'Bring in the crown of thoughts',
    minds: 'Whoever puts it on hears what people think and hide. Taking it off makes them forget all of it.',
    wornBy: '{name} is wearing it.',
    unworn: 'Nobody is wearing it.',
    lying: 'It is lying where it was left.',
    removeItem: 'Remove the item'
  },
  pt: {
    rules: 'Regras',
    remove: 'Remover as regras',
    bring: 'Trazer as coisas estranhas',
    intro: 'Quatro coisas estranhas, cada uma com uma regra que muda o que as pessoas fazem.',
    acted: 'Agiu {n} vezes.',
    items: 'Itens',
    crownIntro: 'Uma coroa que faz quem a usa ouvir o que as pessoas pensam e escondem. Ao tirá-la, esquece tudo.',
    bringCrown: 'Trazer a coroa dos pensamentos',
    minds: 'Quem a coloca ouve o que as pessoas pensam e escondem. Ao tirá-la, esquece tudo.',
    wornBy: '{name} a está usando.',
    unworn: 'Ninguém a está usando.',
    lying: 'Está no chão, onde a deixaram.',
    removeItem: 'Remover o item'
  }
};
const chosen = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // some browsers keep nothing for a page
  }
};
ui.lang = [chosen(), navigator.language?.slice(0, 2), 'en'].find(l => Object.hasOwn(TEXT, l));
export const setLang = l => {
  if (!Object.hasOwn(TEXT, l)) return;
  ui.lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {} // the choice then lasts until the page is closed
};
export const t = (key, vars = {}) => (TEXT[ui.lang][key] ?? TEXT.en[key] ?? key).replace(/\{(\w+)\}/g, (m, v) => vars[v] ?? m);
