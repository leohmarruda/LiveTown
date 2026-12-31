/* LiveTown, theme: law and customs. What it consists of; see core/modules.js for the five parts. */
(root => {
  root.LG.module({
    id: 'law',
    does: { crown: { says: 'they take the crown if nobody wears it, and give orders until it is snatched', run: (sim, a) => sim.takeCrown(a) } },
    name: 'Law and customs',
    about: 'Unwritten rules, gossip, laws, meetings, reports and penalties.',
    assets: {
      norms: 'ten unwritten rules',
      laws: 'who, must or must not, what, when, and the penalty',
      offices: 'a clerk and a guard'
    },
    properties: {
      'town: s.laws, s.proposal, s.cases': 'laws, what is to be voted on, and open cases',
      'town: s.norms, s.talk': 'strength of each unwritten rule, and rumours',
      'person: c.shame, c.confined': 'what breaking a rule leaves behind'
    },
    variables: {
      quorum: [0.3, 0.05, 0.9, 0.05, 'Attendance needed', 'Share of adults who must come for a vote to count'],
      restitution: [0.5, 0, 1, 0.05, 'Share for the victim', 'Part of a fine that goes to whoever was harmed'],
      garnish: [0.5, 0, 1, 0.05, 'Paying off fines', 'Share of earnings that goes to an unpaid fine']
    },
    dynamics: [
      { run: 'stepCrown', when: 'every step', says: 'whoever wears the crown gives orders, or loses it' },
      { run: 'stepLaw', when: 'every step', says: 'the town meets and votes at the hour it was called' },
      { run: 'civicDay', when: 'at midnight', says: 'norms gain or lose strength; old cases lapse' },
      { run: 'politics', when: 'at 18:00', says: 'people propose laws out of their grievances' },
      { run: 'dutyChoices', when: 'when choosing', says: 'people do what a law asks for' },
      { run: 'civicOptions', when: 'when choosing', says: 'people attend, report and enforce' },
      { run: 'fineRisk', when: 'when choosing', says: 'an expected fine makes people think twice' },
      { run: 'punish', when: 'after an action', says: 'fines, shaming, confinement and banishment' }
    ],
    integrations: [
      { with: 'economy', how: 'fines, compensation and debt' },
      { with: 'relations', how: 'friends look away; reporting costs trust' },
      { with: 'mind', how: 'shame and anger' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
