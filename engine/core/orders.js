/* LiveTown, carrying out what the player asks. */
(root => {
  'use strict';
  const L = root.LG;

  const { AFF, JOBS, RIDES, ARMS, ORDERS, FEELS, str, num, pick, kin, isChild, romance, spared, NOTHERE, cap, OFFER } = L;
  let N = L.N,
    M = L.mid();
  L.sizers.push(n => {
    N = n;
    M = n / 2 - 1;
  });

  L.mixin(
    class {
      /* Orders: a list of steps the citizen works through. Any verb with any target; what has no rule becomes an improvised act. */
      find(name, c) {
        const n = String(name || '')
          .toLowerCase()
          .replace(/^(the|a|an|o|os|as)\s+/, '')
          .trim();
        if (!n) return null;
        const s = this.s,
          ppl = s.cits.filter(k => k !== c),
          th = s.objs.filter(o => o.status !== 'ruin' && !o.gone),
          low = x => x.toLowerCase(),
          first = x => low(x).split(' ')[0];
        const p = ppl.find(k => low(k.name) === n) || ppl.find(k => first(k.name) === n),
          o = th.find(o => low(o.card.name) === n);
        if (p) return { person: p };
        if (o) return { object: o };
        const p2 = ppl.find(k => n.split(/\s+/).includes(first(k.name)));
        if (p2) return { person: p2 };
        const words = n.split(/\s+/).filter(w => w.length > 3),
          o2 =
            th.find(o => low(o.card.name).includes(n)) || th.find(o => words.some(w => low(o.card.name).split(' ').includes(w)));
        return o2 ? { object: o2 } : null;
      }
      resolve(c, st) {
        if (c.baby) return { error: `${c.name} is a baby.` };
        const s = this.s,
          act = st.act,
          T = this.find(st.target, c),
          p = T?.person,
          o = T?.object,
          at = x => ({ x: x.x, y: x.y }),
          why = 'You asked for it',
          me = { x: c.x, y: c.y },
          coins = n => `It costs ${n} coin${n > 1 ? 's' : ''} and ${c.name.split(' ')[0]} has ${c.money}.`;
        const gone =
          st.target &&
          !p &&
          !(o && (AFF[act] || act === 'go' || act === 'do')) &&
          (s.dead || []).find(q => q.name.toLowerCase().split(' ')[0] === st.target.toLowerCase().split(' ')[0]);
        if (gone) return { error: `${gone.name} is dead.` };
        if (
          st.target &&
          !T &&
          !['do', 'go', 'work', 'swim', 'skate', 'ride', 'hijack', 'pet', 'milk', 'eggs', 'feel'].includes(act) &&
          !AFF[act]
        )
          return { error: `There is no “${str(st.target, 40)}” here.` };
        if (AFF[act] && act !== 'work') {
          if (act === 'sleep' && !o) {
            const h = this.o(c.home);
            return h
              ? { act, obj: h.id, ...at(h), price: 0, label: `Sleep at ${h.card.name}`, why }
              : { error: 'They have no home to sleep in.' };
          }
          if (p)
            return p.offers?.includes(act)
              ? p.price > this.purse(c)
                ? { error: coins(p.price) }
                : { act, to: p.id, ...at(p), price: p.price || 0, label: `${OFFER[act]} ${p.name}`, why }
              : {
                  act: 'do',
                  to: p.id,
                  ...at(p),
                  what: `${act}s with ${p.name}`,
                  feel: 8,
                  label: `${cap(act)} with ${p.name}`,
                  why
                };
          const d = q => Math.abs(q.x - c.x) + Math.abs(q.y - c.y),
            free = q => (q.owner === c.id || isChild(c) || (c.body && c.body !== 'person') ? 0 : q.card.price),
            list = (o?.card.aff.includes(act) ? [o] : s.objs.filter(q => q.card.aff.includes(act)))
              .filter(q => q.status === 'open')
              .sort((a, b) => d(a) - d(b)),
            q = list.find(q => !q.fire && free(q) <= c.money);
          if (!q)
            return list.length
              ? { error: list[0].fire ? `${list[0].card.name} is on fire.` : coins(free(list[0])) }
              : {
                  act: 'do',
                  ...(o ? { obj: o.id, ...at(o) } : me),
                  what: st.what || `tries to ${act}`,
                  label: `Try to ${act}`,
                  why
                };
          if (act === 'eat' && s.res.food < 1 && !q.card.props.includes('edible'))
            return { error: 'There is no food left in town.' };
          return { act, obj: q.id, ...at(q), price: free(q), label: `${cap(act)} at ${q.card.name}`, why };
        }
        if (act === 'work') {
          const r = JOBS[c.job],
            sp = r && s.spots[r],
            w = s.objs.find(q => q.card.aff.includes('work') && q.status === 'open');
          return sp
            ? { act, job: 1, res: r, x: sp[0], y: sp[1], label: `Work as a ${c.job}`, why }
            : w
              ? { act, job: 1, res: null, obj: w.id, ...at(w), label: `Work as a ${c.job}`, why }
              : { error: 'There is nowhere to work.' };
        }
        if (NOTHERE.test(`${st.what || ''} ${st.words || ''}`)) return { error: 'This town does not do that.' };
        if (act === 'recline')
          return { act, ...(o ? { obj: o.id, ...at(o) } : me), label: o ? `Lie down by ${o.card.name}` : 'Lie down', why };
        if (act === 'undress' || act === 'dress') {
          if (p) return { error: 'People only change their own clothes here.' };
          if (isChild(c) || (c.body && c.body !== 'person')) return { error: `${c.name} keeps things as they are.` };
          if (act === 'dress' && !c.undressed) return { error: 'They are already dressed.' };
          if (act === 'undress' && c.undressed) return { error: 'They are already in their underwear.' };
          return {
            act,
            ...(o ? { obj: o.id, ...at(o) } : me),
            label: act === 'dress' ? 'Get dressed' : 'Undress to their long underwear',
            why
          };
        }
        if (act === 'hijack') {
          if (isChild(c)) return { error: 'Children are never part of this.' };
          const k = Object.keys(RIDES).find(k => String(st.target).toLowerCase().includes(k)) || st.by,
            all = (s.rides || []).filter(r => this.canRide(c, r.kind) && !this.may(c, r)),
            r =
              (p && all.find(r => r.owner === p.id && (!k || r.kind === k))) ||
              all.find(r => r.name.toLowerCase() === String(st.target).toLowerCase()) ||
              (!p && (k ? all.find(r => r.kind === k) : all[0]));
          st.by = '';
          return r
            ? { act, tour: 1, steal: 1, take: 1, by: r.id, x: M, y: M, label: `Steal ${this.c(r.owner).name}’s ${r.kind}`, why }
            : {
                error: p
                  ? `${p.name} has no ${k || 'vehicle'} to steal.`
                  : `There is no ${k || 'vehicle'} here that belongs to someone else.`
              };
        }
        if (act === 'runover') {
          if (!p) return { error: 'Tell them who.' };
          if (spared(p) || isChild(c))
            return {
              error: isChild(p) || isChild(c) ? 'Children are never part of this.' : 'Nobody here hurts someone who is expecting.'
            };
          if (this.sheltered(p) || p.ride || p.act?.wet) return { wait: `Waiting for ${p.name} to be out on foot` };
          st.by = st.by || (this.s.rides?.some(r => r.kind === 'car') ? 'car' : 'horse');
          return { act, to: p.id, ...at(p), label: `Run over ${p.name}`, why };
        }
        if (act === 'skate') {
          if (!s.tiles.includes(2) || !s.sky.iced) return { error: `There is no ice to skate on right now.` };
          const i = this.shore(c);
          return i == null
            ? { error: 'They cannot reach the ice.' }
            : { act, x: i % N, y: (i / N) | 0, label: `Skate on the ${this.waterName}`, why };
        }
        if (act === 'swim') {
          if (s.card.climate === 'volcanic' && s.tiles.includes(2)) return { error: 'That is lava, not water.' };
          const i = this.shore(c);
          return i == null
            ? { error: 'There is no water to swim in here.' }
            : {
                act,
                x: i % N,
                y: (i / N) | 0,
                label: s.sky.iced
                  ? 'Take a dip through a hole in the ice'
                  : s.card.water === 'river'
                    ? 'Swim in the river'
                    : s.card.water === 'coast'
                      ? 'Swim in the sea'
                      : 'Swim in the lake',
                why
              };
        }
        if (act === 'ride') {
          const k =
            Object.keys(RIDES).find(k => String(st.target).toLowerCase().includes(k)) ||
            st.by ||
            (s.rides || []).find(r => !r.rider && this.canRide(c, r.kind))?.kind;
          st.by = k || 'horse';
          return {
            act,
            tour: 1,
            x: M,
            y: M,
            label: k === 'car' ? 'Drive around town' : `Ride a ${k || 'horse'} around town`,
            why
          };
        }
        if (act === 'arm' || act === 'disarm') {
          if (isChild(c)) return { error: 'Children are never part of this.' };
          if (['beast', 'bird', 'spirit'].includes(c.body)) return { error: `${c.name} has no hands for that.` };
          const w = st.with === 'gun' ? 'gun' : 'knife',
            W = ARMS[w];
          if (act === 'disarm')
            return c.weapon
              ? { act, ...me, label: `Put the ${c.weapon} away for good`, why }
              : { error: 'They carry no weapon.' };
          if (c.weapon === w) return { act: 'go', ...me, label: `Draw the ${w}`, why };
          if (s.res.metal < W.metal) return { error: `The town has no metal left for a ${w}.` };
          if (c.money < W.coins) return { error: coins(W.coins) };
          const q = s.objs
            .filter(q => q.status === 'open' && !q.fire && q.card.aff.some(a => ['craft', 'work', 'trade'].includes(a)))
            .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
          return {
            act,
            with: w,
            ...(q ? { obj: q.id, ...at(q) } : me),
            label: `Get a ${w}${q ? ` at ${q.card.name}` : ''}`,
            why
          };
        }
        if (act === 'fight') {
          if (!p) return { error: o ? 'That does not fight back.' : 'Tell them who.' };
          if (spared(p) || spared(c))
            return {
              error:
                isChild(p) || isChild(c) ? 'Children are never part of this.' : 'Nobody here fights someone who is expecting.'
            };
          const w = st.with && st.with !== 'fists' && c.weapon === st.with ? st.with : 'fists';
          if (st.with && w !== st.with) return { error: `They have no ${st.with}.` };
          return { act, to: p.id, ...at(p), with: w, label: `Fight ${p.name}${w === 'fists' ? '' : ` with a ${w}`}`, why };
        }
        if (['marry', 'breakup', 'night'].includes(act)) {
          if (act === 'breakup') {
            const q = p && c.lovers?.includes(p.id) ? p : this.c(c.partner);
            return q ? { act, to: q.id, ...at(q), label: `Leave ${q.name}`, why } : { error: 'They are not with anyone.' };
          }
          const q = p || this.c(c.partner);
          if (!q) return { error: 'Tell them who.' };
          if (!romance(c, q)) return { error: kin(c, q) ? 'They are family.' : 'That is not a match this town allows.' };
          if (act === 'marry')
            return c.married && c.partner === q.id
              ? { error: 'They are already married.' }
              : c.partner && c.partner !== q.id
                ? { error: `${c.name} is with ${this.c(c.partner)?.name}. They would have to leave them first.` }
                : { act, to: q.id, ...at(q), label: `Propose to ${q.name}`, why };
          const no = this.willing(c, q);
          return no
            ? { error: `${no} Both have to want this, even in Control.` }
            : { act, to: q.id, ...at(q), label: `Sleep together with ${q.name}`, why };
        }
        if (act === 'milk') {
          const L = (s.pets || []).filter(p => p.kind === 'cow' && p.sex === 'f' && p.milk > 20).sort((a, b) => b.milk - a.milk),
            q =
              L.find(p =>
                String(st.target || '')
                  .toLowerCase()
                  .includes(p.name.toLowerCase())
              ) || L[0];
          return q
            ? { act, pet: q.id, x: Math.round(q.x), y: Math.round(q.y), label: `Milk ${q.name}`, why }
            : { error: 'No cow has milk right now.' };
        }
        if (act === 'eggs') {
          const E = (s.eggs || []).slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
          return E
            ? { act, x: E.x, y: E.y, label: 'Collect the eggs', why }
            : { error: 'There are no eggs to collect right now.' };
        }
        if (act === 'pet') {
          const t = String(st.target || '').toLowerCase(),
            L = (s.pets || []).slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)),
            q =
              L.find(p => t && t.split(/[^\p{L}]+/u).includes(p.name.toLowerCase())) ||
              L.find(p => t.includes(p.kind)) ||
              (!t && L[0]);
          return q
            ? { act, pet: q.id, x: Math.round(q.x), y: Math.round(q.y), label: `Pet ${q.name} the ${q.kind}`, why }
            : { error: 'There is no such animal here.' };
        }
        if (act === 'feel') {
          const k = FEELS.find(k => k === st.what) || 'joyful';
          return {
            act,
            ...me,
            what: k,
            label: { angry: 'Lose their temper', sad: 'Cry', joyful: 'Jump for joy', fearful: 'Tremble with fear' }[k],
            why
          };
        }
        if (act === 'adopt') {
          if (isChild(c) || ['beast', 'bird'].includes(c.body)) return { error: 'They cannot adopt.' };
          if (!this.roomFor()) return { error: 'The town is full.' };
          const h = this.o(c.home);
          return { act, ...(h ? { obj: h.id, ...at(h) } : me), label: 'Adopt a baby', why };
        }
        if (act === 'kill') {
          if (!p) return { error: o ? 'That is not alive.' : 'Tell them who.' };
          if (spared(p) || spared(c))
            return {
              error:
                isChild(p) || isChild(c) ? 'Children are never part of this.' : 'Nobody here fights someone who is expecting.'
            };
          if (s.cits.length < 4) return { error: 'The town would be left empty.' };
          return {
            act,
            to: p.id,
            ...at(p),
            with: st.with && c.weapon !== st.with ? 'fists' : c.weapon || 'fists',
            label: `Kill ${p.name}`,
            why
          };
        }
        if (act === 'kiss' && p && !romance(c, p)) return { act: 'hug', to: p.id, ...at(p), label: `Hug ${p.name}`, why };
        if (['kiss', 'hug'].includes(act) && p?.act?.aff === 'sleep' && p.act.phase === 'do')
          return { error: `${p.name} is asleep.` };
        if (
          ['chat', 'argue', 'gift', 'steal', 'apologise', 'court', 'follow', 'say', 'kiss', 'hug', 'joke', 'games'].includes(act)
        ) {
          if (!p) return { error: 'Tell them who.' };
          if (act === 'gift' && c.money < 1) return { error: 'They have no coins to give.' };
          if (act === 'steal' && p.money < 1) return { error: `${p.name} has nothing to steal.` };
          if (act === 'court' && c.partner === p.id)
            return { act: 'chat', to: p.id, ...at(p), label: `Spend time with ${p.name}`, why };
          if (act === 'court' && !romance(c, p))
            return { error: kin(c, p) ? 'They are family.' : 'That is not a match this town allows.' };
          const L = {
            chat: 'Talk with',
            argue: 'Argue with',
            gift: 'Give a gift to',
            steal: 'Steal from',
            apologise: 'Apologise to',
            court: 'Court',
            fight: 'Fight',
            follow: 'Follow',
            say: 'Speak to',
            kiss: 'Kiss',
            hug: 'Hug',
            joke: 'Joke with',
            games: 'Play a game with'
          }[act];
          return {
            act,
            to: p.id,
            ...at(p),
            words: str(st.words, 140),
            feel: num(st.feel, -25, 25, 0),
            label: `${L} ${p.name}`,
            why
          };
        }
        if (['burn', 'douse', 'repair'].includes(act)) {
          if (!o) return { error: 'Tell them which building.' };
          if (act === 'burn' && (!o.card.props.includes('flammable') || o.card.props.includes('wet')))
            return { error: `${o.card.name} does not burn.` };
          if (act === 'douse' && !o.fire) return { error: `${o.card.name} is not on fire.` };
          return {
            act,
            obj: o.id,
            ...at(o),
            label: { burn: 'Set fire to ', douse: 'Fight the fire at ', repair: 'Repair ' }[act] + o.card.name,
            why
          };
        }
        if (act === 'go') {
          if (!T) {
            const w = String(st.target || '').toLowerCase(),
              i = /water|lake|river|sea|shore|pond|lago|rio|mar/.test(w)
                ? s.tiles.includes(2)
                  ? s.spots.food
                  : null
                : /forest|tree|wood|floresta/.test(w)
                  ? s.spots.wood
                  : /rock|mountain|hill|montanha/.test(w)
                    ? s.spots.stone
                    : /edge|away|road|out|north|fora/.test(w)
                      ? [M, 2]
                      : [M, M];
            if (!i) return { error: 'There is no water here.' };
            return { act, x: i[0], y: i[1], label: `Go to ${st.target ? str(st.target, 40) : 'the square'}`, why };
          }
          return p
            ? { act, to: p.id, ...at(p), label: `Go to ${p.name}`, why }
            : { act, obj: o.id, ...at(o), label: `Go to ${o.card.name}`, why };
        }
        const what = str(st.what, 110, 'does something nobody expected');
        return {
          act: 'do',
          ...(p ? { to: p.id, ...at(p) } : o ? { obj: o.id, ...at(o) } : me),
          what,
          feel: num(st.feel, -25, 25, 0),
          label: cap(what),
          why
        };
      }
      order(c, text, steps, forced) {
        c.order = {
          text: str(text, 200),
          forced: !!forced,
          steps: steps
            .slice(0, 5)
            .map(x => ({
              act:
                x?.act === 'lie' ? 'recline' : ORDERS.includes(String(x?.act).toLowerCase()) ? String(x.act).toLowerCase() : 'do',
              target: str(x?.target, 50),
              by: pick(x?.by, Object.keys(RIDES), ''),
              words: str(x?.words, 140),
              what: str(x?.what, 110),
              feel: x?.feel,
              with: pick(x?.with, Object.keys(ARMS), ''),
              state: 'waiting',
              tries: 0
            }))
            .flatMap(x =>
              ['fight', 'kill'].includes(x.act) && ['knife', 'gun'].includes(x.with) && c.weapon !== x.with
                ? [{ act: 'arm', target: '', with: x.with, words: '', what: '', state: 'waiting', tries: 0 }, x]
                : [x]
            )
        };
        c.act = null;
        c.path = null;
        c.hold = 0;
        if (!c.carry) this.decide(c);
        return c.order;
      }
      nextStep(c) {
        const O = c.order;
        for (let i = 0; i < (O?.steps.length || 0); i++) {
          const st = O.steps[i];
          if (st.state === 'done' || st.state === 'failed') continue;
          if (++st.tries > 6) {
            st.state = 'failed';
            st.error = 'They could not get there.';
            continue;
          }
          const r = this.resolve(c, st);
          if (r.wait) {
            st.tries--;
            st.waits = (st.waits || 0) + 1;
            if (st.waits > 60) {
              st.state = 'failed';
              st.error = 'The chance never came.';
              continue;
            }
            st.state = 'doing';
            st.label = r.wait;
            c.act = { act: 'idle', phase: 'do', left: 8, label: r.wait, why: 'You asked for it' };
            return true;
          }
          if (st.by && !r.error) {
            const free = (s => s.filter(q => q.kind === st.by && this.canRide(c, st.by)))(this.s.rides || []);
            const okd = free.filter(q => this.may(c, q));
            if (!free.length)
              r.error = this.s.rides?.some(q => q.kind === st.by)
                ? `${c.name} cannot use a ${st.by}.`
                : `There is no ${st.by} in town.`;
            else if (c.ride || O.forced || free.some(q => !q.rider)) {
              r.by = st.by;
              r.take = !free.some(q => !q.rider);
              if (!O.forced && !c.ride && !okd.some(q => !q.rider))
                r.error = `The ${st.by} belongs to ${this.c(free[0].owner)?.name || 'someone else'}.`;
              if (!['ride', 'runover'].includes(r.act)) r.label += ` by ${st.by}`;
            } else r.error = `Every ${st.by} is in use.`;
          }
          if (r.error) {
            st.state = 'failed';
            st.error = r.error;
            st.label =
              st.label ||
              (st.act === 'night'
                ? `Sleep together${st.target ? ' with ' + st.target : ''}`
                : st.act === 'do'
                  ? 'Do that'
                  : st.act === 'runover'
                    ? `Run over ${st.target}`
                    : st.act === 'hijack'
                      ? 'Steal a vehicle'
                      : cap(`${st.act} ${st.target}`.trim()));
            continue;
          }
          st.label = r.label;
          st.state = 'doing';
          if (this.start(c, r, O.forced)) c.act.step = i;
          return true;
        }
        return false;
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
