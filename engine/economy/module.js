/* LiveTown, theme: economy. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'economy',
    shares: {
      coins: {
        by: 5,
        get: (sim, a) => a.money,
        // coins are moved between a person and the town, never made
        change: (sim, a, d) => {
          const v = d > 0 ? Math.min(d, Math.max(0, sim.s.treasury)) : -Math.min(-d, Math.max(0, a.money));
          a.money += v;
          sim.s.treasury -= v;
          sim.book('rules', -v);
        }
      }
    },
    name: 'Economy',
    about: 'Who owns what, prices, work, wages, taxes and the town’s money.',
    assets: {
      goods: 'food and wood are traded; stone, metal and cloth are shared',
      trades: '18 trades',
      coins: 'never created or destroyed'
    },
    properties: {
      'person: c.money, c.debt, c.sack, c.job, c.skill': 'coins, unpaid fines, goods carried, work',
      'home: o.pan': 'pantry and woodpile',
      'town: s.mk': 'prices, stock, demand and supply',
      'town: s.treasury, s.books': 'the town’s coins, and where they came from and went'
    },
    variables: {
      priceSpeed: [0.2, 0, 0.6, 0.02, 'Speed of prices', 'How strongly a shortage or surplus moves the price in a day'],
      cut: [0.08, 0, 0.4, 0.01, 'Market fee', 'Share of a sale the market keeps'],
      tax: [0.25, 0, 0.8, 0.05, 'Tax rate', 'Daily tax on coins above the tax-free amount'],
      taxFree: [15, 0, 60, 1, 'Tax-free amount', 'Coins nobody pays tax on'],
      wage: [5, 1, 12, 1, 'Wage', 'Coins for a round of work paid by the town'],
      pension: [2, 0, 8, 1, 'Pension', 'Coins a day for the retired'],
      harvest: [1, 0.3, 2, 0.1, 'Yield of work', 'Food and wood per round of work'],
      spoil: [0.1, 0, 0.5, 0.02, 'Food going off', 'Share of the food for sale lost each day'],
      loyalty: [1.3, 1, 3, 0.1, 'Attachment to a trade', 'How much better another trade must pay before people change']
    },
    dynamics: [
      { run: 'stepEconomy', when: 'every step', says: 'stoves burn wood, hunger and cold are felt, the town buys' },
      { run: 'marketDay', when: 'at midnight', says: 'prices move and food goes off' },
      { run: 'changeTrades', when: 'at midnight', says: 'people compare earnings and may change trade' },
      { run: 'economyOptions', when: 'when choosing', says: 'people sell, buy, beg or steal food' },
      { run: 'workChoices', when: 'when choosing', says: 'people go to work' },
      { run: 'worked', when: 'after an action', says: 'what a round of work brings in' },
      { run: 'stepVendor', when: 'every step', says: 'travelling vendors sell and buy' }
    ],
    integrations: [
      { with: 'law', how: 'fines go to the town or the victim, and unpaid ones become debt' },
      { with: 'energy', how: 'bills' },
      { with: 'environment', how: 'season and drought change the harvest' },
      { with: 'life', how: 'hunger and pensions' },
      { with: 'health', how: 'illness keeps people from work' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
