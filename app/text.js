/* LiveTown, interface: the text of new screens, in English and Portuguese (decisions.md, ADR-018).
   The player's own choice comes first, then the browser's language, then English. Older screens still hold their text in the code. */
(() => {
  'use strict';
  const App = window.LGAPP,
    KEY = 'livetown-lang';
  const TEXT = {
    en: {
      rules: 'Rules',
      remove: 'Remove the rules',
      bring: 'Bring in the strange things',
      intro: 'Four strange things, each with a rule that changes what people do.',
      acted: 'Acted {n} times.'
    },
    pt: {
      rules: 'Regras',
      remove: 'Remover as regras',
      bring: 'Trazer as coisas estranhas',
      intro: 'Quatro coisas estranhas, cada uma com uma regra que muda o que as pessoas fazem.',
      acted: 'Agiu {n} vezes.'
    }
  };
  const chosen = () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null; // some browsers keep nothing for a page
    }
  };
  App.lang = [chosen(), navigator.language?.slice(0, 2), 'en'].find(l => Object.hasOwn(TEXT, l));
  App.setLang = l => {
    if (!Object.hasOwn(TEXT, l)) return;
    App.lang = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {} // the choice then lasts until the page is closed
  };
  App.t = (key, vars = {}) => (TEXT[App.lang][key] ?? TEXT.en[key] ?? key).replace(/\{(\w+)\}/g, (m, v) => vars[v] ?? m);
})();
