/* LiveTown, ideas and orders understood by built-in rules, without Claude. */
(root => {
  'use strict';
  const L = root.LG;

  const { NEEDS, AFF, PARTS, RIDES, PETS, str, hex, pick, NOTHERE, cap, normWorld, OFFER } = L;

  /* ---------- Rule-based stand-ins, used when Claude is not available ---------- */
  const BASES = {
    raft: {
      place: 'water',
      parts: [{ p: 'raft', s: [1.9, 0.16, 1.9] }],
      y: 0.16,
      words: 'float,floating,raft,boat,water,lake,river,sea',
      adj: 'Floating'
    },
    cart: {
      parts: [
        { p: 'platform', y: 0.3, s: [1.4, 0.12, 0.9] },
        { p: 'wheel', x: -0.45, z: 0.5 },
        { p: 'wheel', x: 0.45, z: 0.5 },
        { p: 'wheel', x: -0.45, z: -0.5 },
        { p: 'wheel', x: 0.45, z: -0.5 },
        { p: 'crate', s: [0.9, 0.3, 0.6] }
      ],
      y: 0.42,
      words: 'cart,wheel,rolling,moving,mobile,wagon',
      adj: 'Rolling'
    },
    tower: {
      parts: [
        { p: 'tower', s: [0.95, 1.5, 0.95], c: 'wall' },
        { p: 'ladder', z: 0.52, s: [0.3, 1.4, 0.06] }
      ],
      y: 1.5,
      words: 'tower,tall,high,lighthouse,sky',
      adj: 'High'
    },
    pavilion: {
      parts: [
        { p: 'platform', s: [1.8, 0.14, 1.8], m: 'stone', c: 'light' },
        ...[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1]
        ].map(([a, b]) => ({ p: 'pillar', x: a * 0.75, y: 0.14, z: b * 0.75, s: [0.1, 1, 0.1], m: 'wood', c: 'trim' })),
        { p: 'cone', y: 1.14, s: [2, 0.6, 2], c: 'accent' }
      ],
      y: 0.14,
      words: 'tent,pavilion,hall,stage,circus',
      adj: 'Tented'
    },
    hut: {
      parts: [
        { p: 'wall', z: -0.75, s: [1.6, 0.9, 0.12], c: 'wall' },
        { p: 'wall', x: -0.75, s: [0.12, 0.9, 1.5], c: 'wall' },
        { p: 'wall', x: 0.75, s: [0.12, 0.9, 1.5], c: 'wall' },
        { p: 'gable', y: 0.9, s: [1.9, 0.6, 1.8], c: 'roof' }
      ],
      y: 0,
      words: 'hut,house,room,shop,cabin,indoor,secret',
      adj: 'Little'
    },
    garden: {
      parts: [
        { p: 'fence', z: -0.85, s: [1.7, 0.28, 0.08] },
        { p: 'fence', x: -0.85, s: [0.08, 0.28, 1.7] },
        { p: 'tree', x: -0.5, z: -0.5 },
        { p: 'flowers', x: 0.5, z: -0.55 },
        { p: 'bush', x: -0.6, z: 0.5 }
      ],
      y: 0,
      words: 'garden,park,plant,tree,flower,green',
      adj: 'Garden'
    }
  };
  const NOUN = {
    eat: ['bakery', 'kitchen'],
    drink: ['tea bar', 'cider bar'],
    sleep: ['dormitory', 'nap house'],
    sit: ['parlour', 'rest stop'],
    warm: ['fire house', 'warming room'],
    gather: ['meeting ring', 'commons'],
    play: ['game house', 'playground'],
    perform: ['theatre', 'music box'],
    worship: ['chapel', 'oracle'],
    teach: ['school', 'library'],
    heal: ['clinic', 'herb house'],
    guard: ['lookout', 'watch post'],
    hide: ['refuge', 'secret room'],
    store: ['vault', 'pantry'],
    trade: ['bazaar', 'swap shop'],
    work: ['works', 'mill'],
    grow: ['nursery', 'seed bank'],
    craft: ['studio', 'tinkery'],
    admire: ['gallery', 'curiosity'],
    wash: ['bathhouse', 'laundry'],
    signal: ['beacon', 'bell post'],
    mourn: ['memorial', 'grief room'],
    celebrate: ['party deck', 'feast hall'],
    vote: ['forum', 'opinion box'],
    wager: ['betting ring', 'luck house']
  };
  const AWORDS = {
    eat: 'bake,bakery,bread,food,eat,soup,kitchen,cafe,restaurant,fish',
    drink: 'tea,coffee,drink,beer,bar,pub',
    sleep: 'sleep,nap,bed,hotel,dream',
    warm: 'warm,fire,heat,sauna',
    play: 'play,game,toy,slide,swing',
    perform: 'music,theatre,theater,concert,dance,sing,stage,poet,poem',
    worship: 'temple,pray,god,church,shrine,oracle',
    teach: 'school,teach,learn,library,book',
    heal: 'heal,clinic,doctor,hospital,medicine',
    guard: 'guard,watch,police,wall',
    hide: 'hide,secret,spy',
    store: 'store,storage,vault,bank,freezer',
    trade: 'sell,shop,market,trade,buy,swap',
    work: 'factory,work,mill,machine',
    grow: 'grow,farm,garden,seed',
    craft: 'craft,build,make,tinker,studio',
    admire: 'art,statue,museum,gallery,mirror,beautiful',
    wash: 'bath,wash,laundry,clean',
    signal: 'bell,signal,beacon,clock,alarm,lighthouse',
    mourn: 'mourn,grief,memorial,grave,dead',
    celebrate: 'party,feast,festival,celebrate,wedding',
    vote: 'vote,parliament,council,debate,court',
    wager: 'bet,wager,casino,race,luck',
    gather: 'meet,gather,together,friend',
    sit: 'sit,rest,bench'
  };
  const hasWord = (t, list) =>
    list.split(',').some(w => new RegExp('\\b' + w + (w.length < 5 ? '(s|es|y|er|ing)?\\b' : ''), 'i').test(t));
  function ruleInvention(sim, text, who) {
    const s = sim.s,
      avg = {};
    for (const n of NEEDS) avg[n] = s.cits.reduce((a, c) => a + c.needs[n], 0) / s.cits.length;
    const have = {};
    s.objs.forEach(o => o.card.aff.forEach(a => (have[a] = (have[a] || 0) + 1)));
    let aff = Object.keys(AWORDS).filter(a => text && hasWord(text, AWORDS[a])),
      base = Object.keys(BASES).find(b => text && hasWord(text, BASES[b].words));
    const asked = aff.length > 0;
    if (!aff.length)
      aff = Object.keys(AFF)
        .filter(a => a !== 'work')
        .map(a => [
          a,
          Object.entries(AFF[a].g).reduce((v, [n, g]) => v + (g * (100 - avg[n])) / 100, 0) / (1 + (have[a] || 0) * 1.5) +
            sim.rnd() * 14
        ])
        .sort((x, y) => y[1] - x[1])
        .slice(0, 1)
        .map(x => x[0]);
    if (aff.length < 2) {
      const o = sim.one(Object.keys(AFF).filter(a => !aff.includes(a) && a !== 'work' && a !== 'sleep'));
      aff.push(o);
    }
    aff = aff.slice(0, 3);
    if (!base) base = sim.one(Object.keys(BASES).filter(b => b !== 'raft' || s.tiles.includes(2)));
    if (base === 'raft' && !s.tiles.includes(2)) base = 'pavilion';
    const B = BASES[base],
      parts = B.parts.map(p => ({ ...p })),
      pos =
        base === 'tower'
          ? [
              [0, 0],
              [0.2, 0.2],
              [-0.2, 0.2]
            ]
          : [
              [-0.32, 0.1],
              [0.4, 0.35],
              [0.35, -0.4]
            ],
      cs = ['accent', 'roof', 'trim'];
    aff.forEach((a, i) => {
      const opts = AFF[a].need.filter(n => !['wall', 'tower', 'dome', 'tree'].includes(n));
      const p = sim.one(opts),
        d = PARTS[p];
      parts.push({
        p,
        x: pos[i][0],
        z: pos[i][1],
        y: B.y,
        s: d.d.map((v, k) => (base === 'tower' && k !== 1 ? Math.min(v, 0.5) : v)),
        c: ['oven', 'flag', 'awning', 'bell', 'drum', 'ball'].includes(p) ? cs[i] : undefined
      });
    });
    parts.push(
      { p: 'sign', x: 0, y: B.y + 0.5, z: base === 'tower' ? 0.5 : 0.84, s: [0.6, 0.4, 0.05] },
      { p: 'pillar', x: -0.25, y: B.y, z: base === 'tower' ? 0.5 : 0.82, s: [0.05, 0.5, 0.05], m: 'wood', c: 'trim' },
      { p: 'pillar', x: 0.25, y: B.y, z: base === 'tower' ? 0.5 : 0.82, s: [0.05, 0.5, 0.05], m: 'wood', c: 'trim' }
    );
    const adj = !asked || sim.rnd() < 0.7 ? B.adj + ' ' : '',
      name = cap((adj + sim.one(NOUN[aff[0]])).toLowerCase());
    return {
      name,
      idea: text
        ? `A plain answer to the request “${str(text, 70)}”.`
        : `The town is short of ${NEEDS.reduce((a, b) => (avg[a] < avg[b] ? a : b))}, and nobody here can ${aff[0]} this way yet.`,
      size: 2,
      place: B.place || 'land',
      uses: aff,
      props: sim.rnd() < 0.3 ? [sim.one(['quiet', 'fragrant', 'sacred', 'valuable'])] : [],
      price: 1 + sim.ri(3),
      parts,
      effect: '',
      sign: ''
    };
  }
  const BEING = {
    beast:
      'dragon,dog,cat,horse,wolf,bear,cow,goat,fox,lion,tiger,pig,sheep,elephant,monster,beast,animal,creature,rabbit,deer,dinosaur,unicorn,monkey,pet,dragão,cachorro,gato,cavalo,lobo,urso,animal,monstro',
    bird: 'bird,crow,owl,parrot,eagle,duck,chicken,penguin,pássaro,coruja,galinha',
    spirit: 'ghost,spirit,angel,demon,phantom,fairy,genie,fantasma,espírito,fada,anjo',
    robot: 'robot,android,golem,machine man,robô',
    person:
      'man,woman,person,boy,girl,child,kid,baby,old lady,king,queen,prince,princess,witch,wizard,pirate,thief,detective,stranger,traveller,traveler,bard,poet,singer,doctor,healer,priest,merchant,soldier,knight,hero,villain,twin,brother,sister,mother,father,grandmother,family,character,citizen,someone,somebody,people,clown,ninja,giant,prophet,homem,mulher,pessoa,menino,menina,criança,rei,rainha,bruxa,mago,pirata,ladrão,personagem,alguém'
  };
  const THING =
    'house,shop,tower,statue,school,bakery,temple,bridge,garden,museum,hospital,station,theatre,theater,market,factory,machine,boat,cart,lighthouse,library,casa,torre,estátua,escola,loja,templo,ponte';
  const beingOf = t => {
    const w =
        ' ' +
        String(t || '')
          .toLowerCase()
          .replace(/[^\p{L}]+/gu, ' ') +
        ' ',
      has = l => l.split(',').some(x => w.includes(' ' + x + ' ') || w.includes(' ' + x + 's '));
    return has(THING) ? null : Object.keys(BEING).find(b => has(BEING[b])) || null;
  };
  function ruleCharacter(sim, text) {
    const s = sim.s,
      body = beingOf(text) || 'person',
      t = String(text || ''),
      offers = Object.keys(AWORDS)
        .filter(a => OFFER[a] && hasWord(t, AWORDS[a]))
        .slice(0, 2),
      dragon = /drag/i.test(t);
    if (!offers.length)
      offers.push(
        ...{
          person: [sim.one(['teach', 'heal', 'perform', 'trade', 'play'])],
          beast: dragon ? ['warm', 'admire'] : ['play', 'guard'],
          bird: ['signal', 'admire'],
          spirit: ['worship', 'mourn'],
          robot: ['guard', 'wash']
        }[body]
      );
    const names = {
        person: 'Isolde Corin Yusra Tomas Beatriz Amaro Nives Rafe',
        beast: 'Bramble Grub Thistle Mogg Barley Ruckus',
        bird: 'Pip Squall Sable Tansy Quill',
        spirit: 'Hush Vesper Wisp Lull Echo',
        robot: 'Tock Rivet Seven Bolt Cog'
      }[body]
        .split(' ')
        .filter(n => !s.cits.some(c => c.name === n)),
      c1 = sim.one(['#7a4fa3', '#2f8f83', '#d9742e', '#3d6fb5', '#b8395a']);
    return {
      kind: 'character',
      name: names.length ? sim.one(names) : 'Newcomer',
      body,
      size:
        /giant|huge|elephant|gigante/i.test(t) || dragon
          ? 1.7
          : /baby|child|kid|small|tiny|criança/i.test(t)
            ? 0.7
            : body === 'bird'
              ? 0.8
              : 1,
      job: 'wanderer',
      traits: [sim.one(['curious', 'kind', 'brave', 'sly']), sim.one(['sociable', 'proud', 'loyal'])],
      ambition: 'Find a place in this town',
      idea: text ? `I came because somebody wished for “${str(text, 70)}”.` : 'I heard there was a town here.',
      offers,
      child: body === 'person' && /baby|child|kid|boy|girl|teen|criança|menin|bebê/i.test(t),
      props: dragon ? ['hot', 'warm'] : [],
      price: 0,
      ties: [],
      look: {
        body: dragon ? '#3f9a5a' : c1,
        skin: '',
        accent: sim.one(['#f2b632', '#f3ede2', '#e2503f']),
        features: dragon
          ? ['wings', 'horns', 'tail', 'spikes']
          : { person: ['cape'], beast: ['ears', 'tail'], bird: ['wings', 'tail'], spirit: [], robot: ['antenna'] }[body]
      }
    };
  }
  // keyword: [look, name, card]
  const HAPPEN = [
    [
      'tornado,hurricane,cyclone,twister,whirlwind,furacão,ciclone,tufão',
      'tornado',
      'Tornado',
      { hours: 6, radius: 2.4, harm: 80, lift: true, needs: { safety: -25 }, bond: 4 }
    ],
    [
      'meteor,asteroid,comet,meteoro,cometa',
      'meteors',
      'Meteor shower',
      { hours: 6, harm: 55, fire: true, needs: { safety: -20, meaning: 12 } }
    ],
    ['earthquake,quake,tremor,terremoto', 'quake', 'Earthquake', { hours: 1.5, harm: 60, needs: { safety: -35 }, bond: 5 }],
    [
      'flood,tsunami,wave,enchente,inundação',
      'flood',
      'Flood',
      { hours: 14, harm: 45, needs: { safety: -20 }, res: { food: -20 }, work: 0.4 }
    ],
    [
      'plague,epidemic,sickness,disease,virus,fog,mist,praga,peste,doença,neblina',
      'fog',
      'Creeping mist',
      { hours: 24, needs: { rest: -25, safety: -15 }, work: 0.6 }
    ],
    [
      'locust,swarm,bees,rats,insects,gafanhoto,enxame',
      'swarm',
      'Swarm',
      { hours: 10, radius: 3, needs: { safety: -10 }, res: { food: -35 } }
    ],
    [
      'blizzard,snowstorm,freeze,nevasca',
      'blizzard',
      'Blizzard',
      { hours: 18, harm: 20, needs: { safety: -20, rest: -10 }, work: 0.5 }
    ],
    ['heatwave,heat,drought,calor,seca', 'heat', 'Heatwave', { hours: 36, needs: { rest: -15 }, res: { food: -15 }, work: 0.5 }],
    ['eclipse,darkness,escuridão', 'eclipse', 'Eclipse', { hours: 5, needs: { safety: -15, meaning: 20 } }],
    [
      'aurora,rainbow,miracle,shooting stars,arco-íris,milagre',
      'lights',
      'Lights in the sky',
      { hours: 8, needs: { meaning: 25 }, bond: 6 }
    ],
    [
      'storm,thunder,lightning,tempestade,raio',
      'storm',
      'Thunderstorm',
      { hours: 10, harm: 40, fire: true, needs: { safety: -18 } }
    ],
    [
      'parade,carnival,festival,holiday,celebration,party,wedding,concert,desfile,carnaval,festa,feriado',
      'parade',
      'Parade',
      { hours: 10, radius: 4, needs: { belonging: 25, meaning: 10 }, bond: 5 }
    ]
  ];
  const eventOf = t => {
    const w =
      ' ' +
      String(t || '')
        .toLowerCase()
        .replace(/[^\p{L}-]+/gu, ' ') +
      ' ';
    return THING.split(',').some(x => w.includes(' ' + x + ' '))
      ? null
      : HAPPEN.find(h => h[0].split(',').some(x => w.includes(' ' + x + ' ') || w.includes(' ' + x + 's '))) || null;
  };
  function ruleEvent(sim, text) {
    const h = eventOf(text) || HAPPEN[10],
      y = /every|each|yearly|annual|weekly|todo|toda|anual/i.test(text) ? (/daily|every day|todo dia/i.test(text) ? 1 : 5) : 0;
    return { kind: 'event', look: h[1], name: h[2], idea: '', memory: '', effect: '', ...h[3], every: y };
  }
  const VERBS = {
    joke: 'joke with,joke,tell a joke,make laugh,conte uma piada,brinque com',
    games: 'play cards,play chess,play dice,play a game,jogue',
    milk: 'milk,ordenhe,ordenhar',
    eggs: 'collect eggs,collect the eggs,gather eggs,gather the eggs,get the eggs,pick up the eggs,recolha os ovos,pegue os ovos',
    pet: 'pet,stroke,cuddle,play with,acaricie,acariciar,brinque com',
    runover: 'run over,runs over,drive over,mow down,atropele,atropelar',
    hijack: 'hijack,carjack',
    night:
      'have sex,sex,make love,sleep with,sleep together,spend the night,go to bed with,transar,transe,fazer amor,dormir com,durma com',
    marry: 'marry,propose to,get married,wed,case com,casar',
    breakup: 'break up,divorce,leave their partner,split up,termine com,divorcie',
    adopt: 'adopt,adote,adotar',
    swim: 'swim,dive,nade,nadar,mergulhe,mergulhar',
    ride: 'ride,drive,dirija,dirigir,cavalgue,cavalgar,pedale',
    skate: 'skate,ice skate,patine,patinar',
    disarm: 'drop the gun,drop the knife,disarm,put away,lay down your weapon,largue a arma',
    kill: 'kill,murder,assassinate,slay,execute,mate,matar,mata,assassine,assassinar',
    kiss: 'kiss,beije,beijar,beija',
    hug: 'hug,embrace,cuddle,abrace,abraçar',
    recline: 'lie down,lay down,lie,lay,sunbathe,deite,deitar,deita',
    undress: 'undress,strip,take off your clothes,take off clothes,dispa,tire a roupa,despir',
    dress: 'get dressed,dress,put on clothes,vista,vestir',
    arm: 'get a gun,get a knife,buy a gun,buy a knife,take a gun,take a knife,arm yourself,pegue uma arma,pegue uma faca',
    fight:
      'shoot,shoots,stab,duel,wrestle,box,brawl,atire,esfaqueie,fight,hit,attack,punch,beat,slap,shove,push,bate,ataque,lute',
    burn: 'burn,torch,ignite,set fire,queime,incendeie',
    steal: 'steal,rob,pickpocket,roube',
    gift: 'gift,give,donate,pay,dê,presenteie',
    court: 'court,love,flirt,romance,woo,date,seduce,namore',
    apologise: 'apologise,apologize,sorry,make peace,forgive,desculpe,perdoe',
    argue: 'argue,shout,yell,insult,scold,threaten,brigue,grite,xingue,discuta',
    follow: 'follow,stalk,chase,siga,persiga',
    repair: 'repair,fix,mend,conserte',
    douse: 'douse,put out,extinguish,apague',
    say: 'say,tell,ask,warn,confess,diga,conte,avise',
    chat: 'talk,chat,speak,befriend,visit,converse,fale',
    go: 'go,walk,run,move,come,travel,leave,vá,ande,corra'
  };
  function ruleOrder(sim, c, text) {
    // reads an order without Claude
    return String(text)
      .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
      .filter(x => x.trim())
      .slice(0, 4)
      .map(t => {
        const T = sim.find(t, c),
          target = T?.person?.name || T?.object?.card.name || '',
          v = Object.keys(VERBS).find(k =>
            VERBS[k].split(',').some(w => new RegExp('(^|[^\\p{L}])' + w + '($|[^\\p{L}])', 'iu').test(t))
          ),
          a = Object.keys(AWORDS).find(k => hasWord(t, AWORDS[k]));
        const need = [
          'joke',
          'games',
          'fight',
          'steal',
          'gift',
          'court',
          'apologise',
          'argue',
          'follow',
          'say',
          'chat',
          'kiss',
          'hug',
          'kill'
        ];
        if (
          (NOTHERE.test(t) && !/\b(sex|sexo|transar)\b/i.test(t)) ||
          (/\b(rape|force|estupr\w*|forçar?)\b/i.test(t) && /\b(rape|estupr\w*|sex|sexo)\b/i.test(t))
        )
          return { act: 'do', what: 'rape' };
        if (v === 'adopt' || v === 'breakup') return { act: v, target };
        if (v === 'night' || v === 'marry') return { act: v, target };
        const mood = /\b(angry|anger|furious|rage|temper|raiva|bravo|brava|zangad[oa])\b/i.test(t)
          ? 'angry'
          : /\b(sad|cry|weep|sob|triste|chore|chorar)\b/i.test(t)
            ? 'sad'
            : /\b(joyful|joy|happy|laugh|smile|celebrate wildly|feliz|alegre|ria|rir)\b/i.test(t)
              ? 'joyful'
              : /\b(afraid|scared|fearful|fear|tremble|panic|medo)\b/i.test(t)
                ? 'fearful'
                : '';
        if (mood && !T?.person) return { act: 'feel', what: mood };
        const beast =
          !T?.person &&
          (sim.s.pets || []).find(p =>
            new RegExp(
              '(^|[^\\p{L}])(' +
                p.kind +
                '|' +
                p.name +
                '|' +
                { dog: 'cachorro', cat: 'gato', chicken: 'galinha|hen', cow: 'vaca|cattle' }[p.kind] +
                ')($|[^\\p{L}])',
              'iu'
            ).test(t)
          );
        if (beast && (v === 'pet' || v === 'hug' || v === 'kiss' || /\b(feed|alimente|play|brinque)\b/i.test(t)))
          return { act: 'pet', target: new RegExp(beast.name, 'i').test(t) ? beast.name : beast.kind };
        if ((/\b(run|drive)\s+[\w\s]{2,24}\s+(over|down)\b/i.test(t) && T?.person) || v === 'runover')
          return { act: 'runover', target, by: /\bhorse\b/i.test(t) ? 'horse' : /\bwagon\b/i.test(t) ? 'wagon' : 'car' };
        const wh = t.match(/\b(car|carro|horse|cavalo|wagon|carroça|bike|bicicleta)\b/i)?.[1].toLowerCase();
        if (v === 'hijack' || (wh && /\b(steal|rob|roube|roubar|take)\b/i.test(t)))
          return {
            act: 'hijack',
            target: T?.person?.name || { carro: 'car', cavalo: 'horse', carroça: 'wagon', bicicleta: 'bike' }[wh] || wh || 'car',
            by: { carro: 'car', cavalo: 'horse', carroça: 'wagon', bicicleta: 'bike' }[wh] || wh || ''
          };
        if (v === 'milk' || v === 'eggs') return { act: v, target: v === 'milk' && beast ? beast.name : '' };
        if (/\bwork\b|trabalh/i.test(t)) return { act: 'work' };
        if (['recline', 'undress', 'dress', 'disarm'].includes(v)) return { act: v, target };
        const by = /\b(car|carro|drive|dirija)\b/i.test(t)
          ? 'car'
          : /\b(horse|horseback|cavalo|cavalgue)\b/i.test(t)
            ? 'horse'
            : /\b(wagon|cart|carroça)\b/i.test(t)
              ? 'wagon'
              : /\b(bike|bicycle|bicicleta|pedale)\b/i.test(t)
                ? 'bike'
                : '';
        if (v === 'swim' || v === 'skate') return { act: v, target: '', by };
        if (v === 'ride' || (by && (v === 'go' || !v))) {
          const to = t.match(/\b(?:to|para|até)\s+(?:the\s+|o\s+|a\s+)?(.+?)(?:\s+(?:by|on|in|de|com)\s+.*)?$/i)?.[1];
          return target || to ? { act: 'go', target: target || to, by } : { act: 'ride', target: by, by };
        }
        const arms = /\b(gun|guns|shoot|shoots|pistol|rifle|arma|atire|tiro|revólver)\b/i.test(t)
          ? 'gun'
          : /\b(knife|knives|stab|blade|dagger|faca|facada|esfaqueie)\b/i.test(t)
            ? 'knife'
            : '';
        if (v === 'arm') return { act: 'arm', with: arms || 'knife' };
        if (['fight', 'kill'].includes(v) && T?.person) return { act: v, target, with: arms };
        if (v && v !== 'go' && (need.includes(v) ? T?.person : T?.object))
          return { act: v, target, words: v === 'say' ? t.replace(/^.*?(that|:|que)\s+/i, '') : '', feel: 0 };
        if (a && a !== 'work') return { act: a, target };
        if (v === 'go') return { act: 'go', target: target || t.replace(/^.*?\b(to|for|para|até)\s+(the\s+)?/i, '') };
        return {
          act: 'do',
          target,
          what: `tries to ${t
            .trim()
            .replace(/^please\s+/i, '')
            .replace(/[.!]+$/, '')}`
        };
      });
  }
  const rideOf = t => {
    t = String(t || '');
    return /\b(who|that talks|talking|named)\b/i.test(t)
      ? null
      : /\b(car|cars|truck|taxi|automobile|limousine|carro|caminhão)\b/i.test(t)
        ? 'car'
        : /\b(wagon|carriage|cart|carroça|carruagem)\b/i.test(t) && !/\b(shop|stall|bakery|kitchen|school|library)\b/i.test(t)
          ? 'wagon'
          : /\b(bike|bicycle|motorbike|motorcycle|bicicleta|moto)\b/i.test(t)
            ? 'bike'
            : /\b(horse|horses|pony|donkey|mule|cavalo|burro)\b/i.test(t) && !/\b(statue|race|house)\b/i.test(t)
              ? 'horse'
              : null;
  };
  const petOf = t => {
    t = String(t || '');
    return /\b(who|that talks|talking|statue|shop|stand|house|school|cafe|bakery|robot|ghost|giant)\b/i.test(t)
      ? null
      : /\b(dog|dogs|puppy|cachorro|cão)\b/i.test(t)
        ? 'dog'
        : /\b(cat|cats|kitten|gato|gata)\b/i.test(t)
          ? 'cat'
          : /\b(chicken|chickens|hen|rooster|galinha|galo)\b/i.test(t)
            ? 'chicken'
            : /\b(cow|cows|cattle|bull|calf|vaca|gado|boi)\b/i.test(t)
              ? 'cow'
              : null;
  };
  function checkPet(raw, s) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const errors = [],
      type = pick(raw.type, Object.keys(PETS), 'dog');
    if ((s.pets || []).length >= 24) errors.push('The town has no room for more animals.');
    return {
      errors,
      notes: [],
      card: {
        type,
        name: str(raw.name, 22),
        body: hex(raw.body, ''),
        accent: hex(raw.accent, ''),
        idea: str(raw.idea, 160),
        effect: str(raw.effect, 160)
      }
    };
  }
  function checkRide(raw, s) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const errors = [],
      type = pick(raw.type, Object.keys(RIDES), 'horse'),
      name = str(raw.name, 28, cap(type));
    if ((s.rides || []).length >= 14) errors.push('The town has no room for more vehicles.');
    if (s.rides?.some(r => r.name.toLowerCase() === name.toLowerCase()))
      errors.push(`There is already one called "${name}". Rename it.`);
    return {
      errors,
      notes: [],
      card: {
        type,
        name,
        body: hex(raw.body, ''),
        accent: hex(raw.accent, ''),
        idea: str(raw.idea, 160),
        effect: str(raw.effect, 160)
      }
    };
  }
  function ruleRide(sim, text) {
    const type = rideOf(text) || 'horse';
    let n = cap(type),
      i = 2;
    while (sim.s.rides.some(r => r.name === n)) n = cap(type) + ' ' + i++;
    const c = {
      red: '#d5402f',
      vermelho: '#d5402f',
      blue: '#2f6fc4',
      azul: '#2f6fc4',
      yellow: '#f0bb35',
      amarelo: '#f0bb35',
      black: '#2b2d34',
      preto: '#2b2d34',
      white: '#f3ede2',
      branco: '#f3ede2',
      green: '#3f9a5a',
      verde: '#3f9a5a',
      pink: '#e6699a',
      rosa: '#e6699a'
    };
    return { kind: 'ride', type, name: n, body: Object.entries(c).find(([k]) => text.toLowerCase().includes(k))?.[1] || '' };
  }
  function ruleWorld(text) {
    const t = text.toLowerCase(),
      clim = hasWord(t, 'ice,frozen,snow,winter,arctic,cold,glacier')
        ? 'frozen'
        : hasWord(t, 'desert,sand,dune,oasis,dry')
          ? 'desert'
          : hasWord(t, 'volcan,lava,ash,fire')
            ? 'volcanic'
            : hasWord(t, 'space,moon,mars,orbit,station,planet,gravity')
              ? 'space'
              : hasWord(t, 'island,tropic,beach,jungle,reef')
                ? 'tropical'
                : 'temperate';
    const poor = hasWord(t, 'poor,famine,hungry,scarce'),
      rich = hasWord(t, 'rich,wealthy,gold,luxury'),
      feud = hasWord(t, 'feud,hate,rival,war,enem,divided'),
      laws = [];
    if (hasWord(t, 'lying,lie,lies,truth')) laws.push({ who: 'everyone', modal: 'must not', act: 'lie', fine: 8 });
    if (hasWord(t, 'music,silence,silent,quiet'))
      laws.push({ who: 'everyone', modal: 'must not', act: 'perform', pen: 'be shamed' });
    if (hasWord(t, 'love,marriage,romance'))
      laws.push({ who: 'everyone', modal: 'must not', act: 'court', pen: 'stay home for a day' });
    if (hasWord(t, 'relig,pray,god,monast,temple'))
      laws.push({ who: 'everyone', modal: 'must', act: 'worship', pen: 'be shamed' });
    if (hasWord(t, 'gambl,casino,bet')) laws.push({ who: 'everyone', modal: 'must', act: 'wager', fine: 3 });
    const L = {
        frozen: ['Isfeld', 'Harrow'],
        desert: ['Qasim', 'Dune'],
        volcanic: ['Cinder', 'Basalt'],
        space: ['Vega', 'Orlov'],
        tropical: ['Coral', 'Mango'],
        temperate: ['Alder', 'Reed']
      }[clim],
      res = {
        frozen: [70, 20, 40, 30, 35],
        desert: [35, 15, 70, 40, 55],
        volcanic: [40, 25, 90, 75, 30],
        space: [40, 25, 50, 90, 45],
        tropical: [80, 80, 25, 15, 50],
        temperate: [65, 70, 45, 35, 50]
      }[clim];
    return normWorld({
      name: {
        frozen: 'Whitewater Hollow',
        desert: 'Three Wells',
        volcanic: 'Emberfoot',
        space: 'Lantern Station',
        tropical: 'Saltpalm',
        temperate: 'Mill End'
      }[clim],
      premise: str(text, 200),
      climate: clim,
      water: hasWord(t, 'river,canal')
        ? 'river'
        : hasWord(t, 'sea,coast,harbo,port,beach,island')
          ? 'coast'
          : clim === 'desert' || clim === 'space'
            ? hasWord(t, 'oasis,water')
              ? 'pond'
              : 'none'
            : 'pond',
      weather: { frozen: 'snow', desert: 'dust' }[clim] || 'none',
      walls: { frozen: 'wood', desert: 'clay', volcanic: 'stone', space: 'metal', tropical: 'wood', temperate: 'clay' }[clim],
      roof: { desert: 'dome', space: 'dome', tropical: 'cone' }[clim] || 'gable',
      groups: L,
      hostility: feud ? 85 : 30,
      wealth: poor ? 12 : rich ? 85 : 45,
      economy: poor ? 'Poor, mostly barter' : rich ? 'Wealthy' : 'Modest',
      tension: feud ? `The ${L[0]}s and the ${L[1]}s do not forgive.` : 'Small jealousies',
      res: Object.fromEntries(
        ['food', 'wood', 'stone', 'metal', 'cloth'].map((k, i) => [k, k === 'food' && poor ? res[i] * 0.7 : res[i]])
      ),
      laws,
      pop: 14
    });
  }
  const DEFAULT = {
    name: 'Kettle Ice',
    premise: 'A poor fishing village on a frozen lake, where lying is illegal and two families hate each other.',
    climate: 'frozen',
    water: 'pond',
    weather: 'snow',
    walls: 'wood',
    roof: 'gable',
    groups: ['Isk', 'Morrow'],
    hostility: 82,
    wealth: 18,
    economy: 'Poor, mostly barter',
    tension: 'The Isks say the Morrows cut their nets eleven winters ago.',
    res: { food: 72, wood: 34, stone: 42, metal: 26, cloth: 38 },
    laws: [{ who: 'everyone', modal: 'must not', act: 'lie', cond: 'at any time', pen: 'pay a fine', fine: 6 }],
    pop: 14,
    citizens: [
      {
        name: 'Brannoch Isk',
        age: 58,
        group: 'Isk',
        job: 'fisher',
        traits: ['proud', 'stubborn'],
        ambition: 'Hear a Morrow admit what they did'
      },
      {
        name: 'Sigrun Isk',
        age: 66,
        group: 'Isk',
        job: 'priest',
        traits: ['pious', 'kind'],
        ambition: 'End the feud before she dies'
      },
      {
        name: 'Tove Isk',
        age: 27,
        group: 'Isk',
        job: 'carpenter',
        traits: ['curious', 'sociable'],
        ambition: 'Build something nobody has seen'
      },
      { name: 'Pell Isk', age: 24, group: 'Isk', job: 'musician', traits: ['sociable', 'lazy'], ambition: 'Be loved by a crowd' },
      {
        name: 'Dagny Isk',
        age: 33,
        group: 'Isk',
        job: 'fisher',
        traits: ['brave', 'honest'],
        ambition: 'Fish the far side of the lake'
      },
      {
        name: 'Oskar Isk',
        age: 36,
        group: 'Isk',
        job: 'guard',
        traits: ['loyal', 'hot-tempered'],
        ambition: 'Protect the family name'
      },
      {
        name: 'Wren Isk',
        age: 22,
        group: 'Isk',
        job: 'weaver',
        traits: ['timid', 'honest'],
        ambition: 'Leave a net that never breaks'
      },
      {
        name: 'Edda Morrow',
        age: 47,
        group: 'Morrow',
        job: 'trader',
        traits: ['greedy', 'sly'],
        ambition: 'Own half the village'
      },
      {
        name: 'Halvard Morrow',
        age: 34,
        group: 'Morrow',
        job: 'fisher',
        traits: ['hot-tempered', 'proud'],
        ambition: 'Outfish every Isk'
      },
      {
        name: 'Lumi Morrow',
        age: 29,
        group: 'Morrow',
        job: 'teacher',
        traits: ['curious', 'kind'],
        ambition: 'Teach both families to read'
      },
      {
        name: 'Joren Morrow',
        age: 52,
        group: 'Morrow',
        job: 'smith',
        traits: ['stubborn', 'honest'],
        ambition: 'Forge a bell for the whole lake'
      },
      {
        name: 'Ansa Morrow',
        age: 39,
        group: 'Morrow',
        job: 'cook',
        traits: ['sociable', 'jealous'],
        ambition: 'Run the best kitchen on the ice'
      },
      {
        name: 'Kit Morrow',
        age: 21,
        group: 'Morrow',
        job: 'woodcutter',
        traits: ['sly', 'brave'],
        ambition: 'Get away with it, once'
      },
      {
        name: 'Maren Morrow',
        age: 31,
        group: 'Morrow',
        job: 'healer',
        traits: ['kind', 'timid'],
        ambition: 'Mend one thing that matters'
      }
    ]
  };
  Object.assign(L, {
    ruleInvention,
    beingOf,
    ruleCharacter,
    eventOf,
    ruleEvent,
    ruleOrder,
    rideOf,
    petOf,
    checkPet,
    checkRide,
    ruleRide,
    ruleWorld,
    DEFAULT
  });
})(typeof window !== 'undefined' ? window : globalThis);
