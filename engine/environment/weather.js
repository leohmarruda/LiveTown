/* LiveTown, seasons, sky, temperature, ice and clothes. */
(root => {
  'use strict';
  const L = root.LG;
  const { SKYDO, isChild } = L;

  const { clamp, DAY, SEASONS, SEASON, SKYNAME, AIR, cap } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  L.mixin(
    class {
      /* the sky */
      get season() {
        return Math.floor((this.s.t + this.s.sky.off) / (DAY * SEASON)) % 4;
      }
      get sky() {
        for (const e of this.s.events || []) {
          const k = { storm: 'storm', blizzard: 'storm', heat: 'heat', fog: 'fog', flood: 'rain', tornado: 'wind' }[e.card.look];
          if (k) return k;
        }
        return this.s.sky.k;
      }
      get temp() {
        return this.s.sky.temp;
      }
      get skyName() {
        const k = this.sky;
        return k === 'storm' && this.temp < 1
          ? 'Snowstorm'
          : k === 'wind' && this.s.card.climate === 'desert'
            ? 'Dusty wind'
            : k === 'sunny' && this.night
              ? 'Clear'
              : SKYNAME[k];
      }
      measure() {
        const k = this.sky,
          a = AIR[this.s.card.climate] || AIR.temperate;
        let v =
          a.temp[this.season] +
          this.P.environment.warmer +
          { heat: 9, sunny: 2, cloudy: -1, rain: -3, storm: -4, snow: -3, wind: -3, fog: -2 }[k] +
          4 * Math.cos(((this.hour - 14) / 24) * 6.283);
        if (k === 'snow') v = Math.min(v, -1);
        if (k === 'rain') v = Math.max(v, 3);
        if (k === 'heat') v = Math.max(v, this.night ? 24 : 32);
        if ((this.s.events || []).some(e => e.card.look === 'blizzard')) v = Math.min(v, -8);
        return Math.round(v * 10) / 10;
      }
      setSky(k, long) {
        const s = this.s,
          was = s.sky.k;
        s.sky.k = k;
        s.sky.until = s.t + (long || Math.round((72 + this.ri(130)) * this.P.environment.spell));
        s.sky.temp = this.measure();
        if (was === k || !s.cits.length) return;
        const m = {
          rain: 'It starts to rain.',
          storm: this.temp < 1 ? 'A snowstorm rolls in.' : 'A storm rolls in.',
          snow: 'It starts to snow.',
          heat: 'A heatwave begins.',
          fog: 'Fog settles over the town.',
          wind: 'A strong wind picks up.',
          sunny: ['rain', 'storm', 'snow', 'fog'].includes(was) ? 'The sky clears.' : ''
        }[k];
        if (m) this.log('event', m);
      }
      nextSeason() {
        const L = DAY * SEASON;
        this.s.sky.off += L - ((this.s.t + this.s.sky.off) % L);
        this.turnSeason();
      }
      turnSeason() {
        this.log('event', `${cap(SEASONS[this.season])} begins.`);
        this.s.sky.said = this.season;
        this.pickSky();
      }
      pickSky() {
        const c = this.s.card,
          a = AIR[c.climate] || AIR.temperate,
          w = { ...a.odds[this.season] },
          fav = { snow: 'snow', rain: 'rain', dust: 'wind', petals: 'sunny' }[c.weather];
        if (fav && w[fav]) w[fav] *= 2.2;
        if (w[this.s.sky.k]) w[this.s.sky.k] *= 0.4;
        let r = this.rnd() * Object.values(w).reduce((x, y) => x + y, 0);
        for (const k in w) if ((r -= w[k]) <= 0) return this.setSky(k);
      }
      stepSky() {
        const s = this.s,
          q = s.sky;
        if (s.t % 6 === 0) q.temp = this.measure();
        if (this.season !== q.said) this.turnSeason();
        else if (s.t >= q.until) this.pickSky();
        const k = this.sky,
          falling = k === 'snow' || (k === 'storm' && q.temp < 1);
        q.cover = clamp((q.cover + (falling ? 0.012 : q.temp > 1 ? -0.0012 * q.temp : 0)) * 100) / 100;
        q.wet = clamp((q.wet + (k === 'rain' || (k === 'storm' && q.temp >= 1) ? 0.04 : -0.008)) * 100) / 100;
      }
      get waterName() {
        return { river: 'river', coast: 'sea' }[this.s.card.water] || 'lake';
      }
      stepIce() {
        // two or three hours of hard frost freeze the water, mild days melt it
        const s = this.s,
          q = s.sky;
        if (q.ice == null) {
          q.ice = s.card.climate === 'frozen' && q.temp < -4 ? 1 : 0;
          q.iced = q.ice ? 1 : 0;
        }
        const can = !['volcanic', 'space'].includes(s.card.climate) && s.tiles.includes(2);
        q.ice = can ? Math.max(0, Math.min(1, q.ice + (q.temp < -1 ? -0.0012 * q.temp : q.temp > 1 ? -0.0012 * q.temp : 0))) : 0;
        if (!q.iced && q.ice > 0.75) {
          q.iced = 1;
          this.log('event', `The ${this.waterName} freezes over. People can walk and skate on it.`);
          for (const c of s.cits)
            if (c.act?.wet) {
              this.ashore(c);
            }
        } else if (q.iced && q.ice < 0.4) {
          q.iced = 0;
          this.log('event', `The ice on the ${this.waterName} breaks up.`);
          for (const c of s.cits) if (!c.carry && !this.dry(Math.round(c.y) * N + Math.round(c.x))) this.ashore(c);
          for (const r of s.rides || [])
            if (!r.rider && s.tiles[Math.round(r.y) * N + Math.round(r.x)] === 2) {
              const k = this.freeSpot(r.x, r.y, r);
              if (k) {
                r.x = k.x;
                r.y = k.y;
                r.face = k.f;
              }
            }
        }
      }
      ashore(c) {
        const f = this.freeNear(Math.round(c.y) * N + Math.round(c.x));
        c.x = c.px = f % N;
        c.y = c.py = (f / N) | 0;
        c.act = null;
        c.path = null;
      }
      indoors(c) {
        const a = c.act;
        return this.sheltered(c) || (a?.phase === 'do' && !!a.obj && !!this.o(a.obj)?.card.home);
      }
      dress(c) {
        // what people put on follows the temperature, the rain and how easily they feel the cold
        if (c.baby || (c.body && c.body !== 'person')) return;
        const k = this.sky,
          f = this.temp + (c.look - 0.5) * 5 - (k === 'wind' ? 3 : 0);
        c.wear =
          ['rain', 'storm'].includes(k) && this.temp >= 1
            ? 'rain'
            : f < 1
              ? 'winter'
              : f < 12
                ? 'coat'
                : f < 23
                  ? 'plain'
                  : 'light';
      }
      skyBias(c, o) {
        // bad weather keeps people close to home and under a roof; good weather brings them out
        const a = o.act,
          k = this.sky,
          T = this.temp;
        if (['shelter', 'sleep', 'stay', 'douse', 'heal', 'fight', 'kill', 'night', 'care'].includes(a) || o.wake) return 0;
        const noon = this.hour > 10.5 && this.hour < 17;
        let bad = { rain: 5, storm: 13, snow: T < -6 ? 4 : 2, heat: noon ? 6 : 1, wind: 2, fog: 1 }[k] || 0;
        if (T < -10) bad += 2;
        if (c.traits.includes('brave')) bad *= 0.6;
        const b = o.obj && this.o(o.obj),
          roof = b && (b.card.home || b.card.props.includes('shelter'));
        let v = roof ? bad * 0.4 : -bad * (a === 'work' ? 0.4 : a === 'eat' || a === 'lunch' ? 0.2 : 1);
        v -= (Math.abs(o.x - c.x) + Math.abs(o.y - c.y)) * bad * 0.03;
        if (a === 'warm') v += T < 8 ? 8 - Math.min(0, T) * 0.4 : T > 25 ? -14 : 0;
        if (a === 'drink' && T > 27) v += 7;
        if (a === 'swim') v += T > 24 ? 8 : 0;
        if (
          k === 'sunny' &&
          T > 11 &&
          T < 29 &&
          !roof &&
          ['play', 'gather', 'chat', 'admire', 'grow', 'pet', 'recline'].includes(a)
        )
          v += 3;
        if (a === 'recline' && (this.s.sky.wet > 0.3 || T < 5)) v -= 9;
        if (a === 'grow' && this.s.sky.cover > 0.4) v -= 8;
        return v;
      }
    }
  );
  L.mixin(
    class {
      /* The weather itself gives people ideas */
      weatherChoices(c, push, X) {
        const { ph, trait, W } = X;
        if (ph !== 'night') {
          // the weather itself gives people ideas
          const h = this.o(c.home),
            k = this.sky,
            noon = this.hour > 11 && this.hour < 16.5,
            w =
              k === 'storm'
                ? [36, this.temp < 1 ? 'Wait out the snowstorm at home' : 'Wait out the storm at home', 'It is not safe outside']
                : k === 'rain' && ph !== 'work'
                  ? [18, 'Stay in, out of the rain', 'It is raining']
                  : k === 'heat' && noon
                    ? [24, 'Escape the heat indoors', 'It is far too hot']
                    : this.temp < -10 && ph !== 'work'
                      ? [16, 'Warm up at home', 'It is freezing']
                      : null;
          if (w && h && h.status === 'open' && !h.fire && !this.sheltered(c))
            push({
              act: 'shelter',
              obj: h.id,
              x: h.x,
              y: h.y,
              sky: 1,
              score:
                w[0] -
                (trait('brave') ? 6 : 0) +
                (trait('timid') ? 5 : 0) -
                (c.did.shelter || 0) * 4 -
                (Math.abs(h.x - c.x) + Math.abs(h.y - c.y)) * 0.2,
              label: w[1],
              why: w[2]
            });
          if (!c.body || c.body === 'person')
            for (const q in SKYDO) {
              const D = SKYDO[q];
              if (!c.did['sky' + q] && D.on(this) && !(ph === 'work' && !isChild(c)))
                push({
                  act: 'do',
                  duty: 'sky' + q,
                  what: D.what,
                  x: Math.round(c.x),
                  y: Math.round(c.y),
                  score: 19 + (D.base || 0) + W.meaning * 14 + (isChild(c) ? D.kid : 0) + (trait('curious') ? 2 : 0),
                  label: D.t,
                  why: D.why
                });
            }
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
