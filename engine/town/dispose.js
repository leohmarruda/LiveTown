/* LiveTown, getting rid of things: the player can remove anything that was built or parked, and people clear away what nobody needs.
   Adds methods to the engine in sim.js. No graphics and no AI here. */
(root => {
  const L = root.LG,
    { DAY, MATS, Sim, isChild, clamp } = L,
    person = c => !['beast', 'bird', 'spirit', 'robot'].includes(c.body);
  Object.assign(Sim.prototype, {
    uselessness(o) {
      // why somebody would want this gone, or nothing
      if (
        o.source === 'founding' ||
        o.status !== 'open' ||
        o.fire ||
        o.card.grave ||
        o.card.art ||
        this.ruled(o) ||
        (o.card.home && this.s.cits.some(c => c.home === o.id))
      )
        return null;
      const idle = this.s.t - (o.last ?? o.born ?? 0);
      if (o.hp < 30) return { why: 'It is beyond repair', s: 14, all: o.hp < 15 || idle > this.P.town.idle * DAY };
      if (idle > this.P.town.idle * DAY)
        return {
          why: `Nobody has used it for ${Math.floor(idle / DAY)} days`,
          s: 11 + Math.min(12, ((idle - this.P.town.idle * DAY) / DAY) * 6),
          all: idle > (this.P.town.idle + 1) * DAY
        };
      return null;
    },
    scrap(o, by = null) {
      // the thing is gone, and half of what is still good in it goes back to the town store
      const s = this.s,
        C = o.card,
        got = {},
        owner = this.c(o.owner),
        lived = s.cits.filter(c => c.home === o.id);
      if (o.gone) return got;
      for (const m of MATS) {
        const v = Math.floor((C.cost?.[m] || 0) * 0.5 * (o.status === 'site' ? (o.paid ? 1 : 0) : clamp(o.hp ?? 100) / 100));
        if (v > 0) {
          s.res[m] += v;
          got[m] = v;
        }
      }
      if (o.pan) {
        for (const g of ['food', 'wood']) if (o.pan[g] > 0) s.res[g] = Math.round((s.res[g] + o.pan[g]) * 100) / 100;
        delete o.pan;
      }
      o.gone = 1;
      s.objs = s.objs.filter(q => q !== o);
      if (C.grave) {
        const sh = s.objs.find(q => q.status === 'open' && q.card.aff.includes('worship') && q.card.aff.includes('mourn'));
        if (sh) sh.names = [...(sh.names || []), C.name.replace(/^Grave of /, '')].slice(-60);
      }
      for (const c of lived) {
        const h =
          s.objs.find(q => q.card.home && q.status === 'open' && !s.cits.some(k => k.home === q.id)) ||
          s.objs.find(q => q.card.home && q.status === 'open');
        c.home = h ? h.id : null;
        c.needs.safety = clamp(c.needs.safety - 25);
        this.remember(
          c,
          by === c ? 'I took down my own home.' : by ? `${by.name} took down my home.` : 'My home is gone. Nobody can say how.',
          7
        );
        if (by && by !== c) this.relate(c, by, -45);
        this.feel(c, by && by !== c ? 'angry' : 'sad', 30);
      }
      for (const c of s.cits) if (c !== by && c.act?.obj === o.id) c.act = null;
      if (owner && owner !== by && !lived.includes(owner)) {
        const idle = s.t - (o.last ?? s.t) > this.P.town.idle * DAY;
        this.remember(
          owner,
          by ? `${by.name} threw away ${C.name}, which I made.` : `${C.name}, which I made, is gone.`,
          idle ? 3 : 6
        );
        if (by) this.relate(owner, by, idle ? -5 : -30);
        this.feel(owner, by && !idle ? 'angry' : 'sad', idle ? 8 : 26);
        if (by && !idle) this.mark(owner, 'robbed', by.id);
      }
      if (C.props.includes('sacred')) for (const c of s.cits) c.needs.meaning = clamp(c.needs.meaning - 12);
      const back = Object.entries(got)
        .map(([m, v]) => `${v} ${m}`)
        .join(', ');
      this.log(
        by ? 'event' : 'invent',
        `${by ? `${by.name} takes ${C.name} apart` : `${C.name} is removed`}${back ? `. The town gets back ${back}` : ''}.`,
        by ? [by.id] : []
      );
      s.stats.scrapped = (s.stats.scrapped || 0) + 1;
      this.reindex();
      this.findSpots();
      return got;
    },
    scrapRide(r, by = null) {
      const s = this.s,
        w = this.c(r.owner),
        c = this.c(r.rider);
      if (c) {
        c.ride = null;
        c.act = null;
      }
      for (const q of s.cits) if (q.act?.ride === r.id) q.act = null;
      s.rides = s.rides.filter(q => q !== r);
      const metal = r.kind === 'car' ? 4 : 0;
      s.res.metal += metal;
      if (r.kind === 'wagon') s.res.wood += 3;
      if (w && w !== by) {
        this.remember(w, by ? `${by.name} got rid of my ${r.kind}.` : `My ${r.kind} is gone.`, 6);
        this.feel(w, by ? 'angry' : 'sad', 24);
        if (by) {
          this.relate(w, by, -30);
          this.mark(w, 'robbed', by.id);
        }
      }
      this.log(
        'event',
        r.kind === 'horse'
          ? `${by ? by.name + ' sends' : 'Someone leads'} ${r.name} away to a farm outside town.`
          : `${by ? `${by.name} takes ${r.name} apart` : `${r.name} is removed`}${metal ? `. The town gets back ${metal} metal` : r.kind === 'wagon' ? '. The town gets back 3 wood' : ''}.`,
        by ? [by.id] : []
      );
      s.stats.scrapped = (s.stats.scrapped || 0) + 1;
    },
    disposeOptions(c, push, ph) {
      if (isChild(c) || c.baby || !person(c) || this.night || ph === 'night' || this.sky === 'storm' || c.did.discard) return;
      const s = this.s;
      for (const o of s.objs) {
        const u = this.uselessness(o);
        if (!u) continue;
        const mine = o.owner === c.id,
          alone = !this.c(o.owner);
        if (!(mine || alone || u.all) || s.cits.some(q => q !== c && q.act?.act === 'discard' && q.act.obj === o.id)) continue;
        const n = this.pers(c).disc,
          score =
            u.s +
            (mine ? 8 : 0) +
            (n - 50) * 0.12 +
            (c.traits.includes('lazy') ? -6 : 0) +
            (['carpenter', 'mason', 'smith'].includes(c.job) ? 4 : 0) -
            (Math.abs(o.x - c.x) + Math.abs(o.y - c.y)) * 0.25;
        if (score > 6) push({ act: 'discard', obj: o.id, x: o.x, y: o.y, score, label: `Take ${o.card.name} apart`, why: u.why });
      }
    },
    disposeFinish(c, a) {
      if (a.act !== 'discard') return false;
      c.did.discard = 1;
      const s = this.s;
      if (a.veh != null) {
        const r = (s.rides || []).find(r => r.id === a.veh);
        if (r && !r.rider) this.scrapRide(r, c);
        return true;
      }
      const o = this.o(a.obj);
      if (o && !o.fire) {
        this.scrap(o, c);
        c.needs.meaning = clamp(c.needs.meaning + 6);
        if (o.owner === c.id && (o.n || 0) > 3) this.remember(c, `I took ${o.card.name} apart. It had its time.`, 4);
      }
      return true;
    }
  });
  const ASK =
      /\b(throw away|throw out|get rid of|dispose of|take down|take apart|dismantle|demolish|tear down|knock down|scrap|remove|discard|jogue fora|jogar fora|joga fora|livre-se d\w+|desmonte|desmontar|demola|demolir|remova|remover|derrube|derrubar)\b/i,
    TREE = /\b(trees?|árvores?|bush|arbusto)\b/i;
  L.ORDERS.push('discard');
  const rule = L.ruleOrder;
  L.ruleOrder = (sim, c, text) => {
    const P = String(text)
        .split(/\s*(?:,|;|\.)?\s+(?:and then|then|and|depois|e então|e)\s+|\s*[;.]\s+/i)
        .filter(x => x.trim())
        .slice(0, 4),
      hit = t => ASK.test(t) && !TREE.test(t) && !/\b(clothes|shirt|roupas?)\b/i.test(t);
    if (!P.some(hit)) return rule(sim, c, text);
    return P.flatMap(t => {
      if (!hit(t)) return rule(sim, c, t);
      const r = veh(sim, t, c),
        o = sim.find(t, c)?.object;
      return [{ act: 'discard', target: o ? o.card.name : r ? r.name : '' }];
    });
  };
  const KIND = {
    horse: /\b(horse|cavalo)\b/i,
    wagon: /\b(wagon|cart|carroça)\b/i,
    car: /\b(car|carro)\b/i,
    bike: /\b(bike|bicycle|bicicleta)\b/i
  };
  const veh = (sim, t, c) => {
    const R = sim.s.rides || [],
      low = String(t || '').toLowerCase();
    return (
      R.find(r => low.includes(r.name.toLowerCase()) && !KIND[r.name.toLowerCase()]) ||
      R.filter(r => KIND[r.kind].test(low)).sort(
        (a, b) => (b.owner === c.id) - (a.owner === c.id) || Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)
      )[0]
    );
  };
  const resolve = Sim.prototype.resolve;
  Sim.prototype.resolve = function (c, st) {
    if (st.act !== 'discard') return resolve.call(this, c, st);
    const why = 'You asked for it';
    if (c.baby || isChild(c)) return { error: `${c.name} is too young for that.` };
    const o = this.find(st.target, c)?.object,
      r = o ? null : veh(this, st.target, c);
    if (r)
      return r.rider
        ? { error: `Someone is using ${r.name}.` }
        : { act: 'discard', veh: r.id, x: Math.round(r.x), y: Math.round(r.y), label: `Get rid of ${r.name}`, why };
    if (!o) return { error: 'Tell them what to get rid of.' };
    if (o.fire) return { error: `${o.card.name} is on fire.` };
    return { act: 'discard', obj: o.id, x: o.x, y: o.y, label: `Take ${o.card.name} apart`, why };
  };
})(typeof window !== 'undefined' ? window : globalThis);
