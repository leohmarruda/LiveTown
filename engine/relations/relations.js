/* LiveTown, affection, trust, attraction and what follows from them. */
(root => {
  'use strict';
  const L = root.LG;
  const { AFF, OFFER, cap } = L;

  const { clamp, YEAR, kin, isChild, romance } = L;

  L.mixin(
    class {
      /* How two people stand with each other: affection (c.rel), trust and attraction (c.bond[id] = {t, a}).
     Each drifts back to its own baseline unless something renews it: r(t) = b + (r0 - b) * e^(-lambda * t).
     What lies below the baseline (hurt, betrayal) returns more slowly than what lies above it (kindness). */
      bond(c, k) {
        const B = c.bond || (c.bond = {});
        return (
          B[k.id] ||
          (B[k.id] = { t: Math.round(this.trustBase(c, k) + (c.rel[k.id] || 0) * 0.3), a: Math.round(this.pull(c, k)) })
        );
      }
      compat(c, k) {
        return ((((c.look + k.look) * 389) % 1) - 0.5) * 24;
      }
      affBase(c, k) {
        const s = this.s,
          tie = this.tie(c, k),
          v =
            {
              child: 72,
              parent: 60,
              partner:
                44 -
                (((c.look + k.look) * 887) % 1 < 0.38
                  ? Math.min(46, ((s.t - (c.since ?? s.t)) / YEAR) * 7)
                  : 0) /* some loves wear out */,
              lover: 34,
              sibling: 42
            }[tie] ?? (c.group === k.group ? 28 : 30 - s.card.hostility * 0.8 * (1 - (s.thaw || 0)));
        return Math.max(
          -60,
          Math.min(
            85,
            v +
              this.compat(c, k) * (tie && tie !== 'friend' ? 0.5 : 1) +
              (k.traits.includes('kind') ? 4 : 0) +
              (kin(c, k) ? 6 : 0)
          )
        );
      }
      trustBase(c, k) {
        const s = this.s,
          tie = this.tie(c, k),
          T = x => k.traits.includes(x);
        return Math.max(
          -50,
          Math.min(
            80,
            ({ child: 45, parent: 55, partner: 38, lover: 22, sibling: 34 }[tie] ??
              (c.group === k.group ? 18 : 12 - s.card.hostility * 0.45 * (1 - (s.thaw || 0)))) +
              (T('honest') || T('loyal') ? 14 : 0) -
              (T('sly') ? 16 : 0) -
              (c.traits.includes('jealous') ? 5 : 0) +
              this.compat(c, k) * 0.3
          )
        );
      }
      fancies(c, k) {
        const o = (c.look * 773) % 1,
          g = c.gender,
          h = k.gender;
        if (g === 'nonbinary' || h === 'nonbinary') return o > 0.35;
        return o < 0.86 ? g !== h : o < 0.93 ? g === h : true;
      } // most people are drawn to another gender, some to their own, some to any
      pull(c, k) {
        // the attraction that is simply there, between unrelated adults only
        if (!romance(c, k)) return 0;
        const gap = c.b0 != null && k.b0 != null ? Math.abs(c.b0 - k.b0) / YEAR : 0,
          chem = (c.look * 431.7 + k.look * 977.3) % 1;
        return Math.max(
          0,
          ((this.fancies(c, k) ? 8 + chem * 62 : 0) - Math.max(0, gap - 10) * 2.2) * (c.partner === k.id ? 1.1 : 1) +
            (c.partner === k.id ? 14 : 0)
        );
      }
      trust(c, k) {
        return this.bond(c, k).t;
      }
      drawn(c, k) {
        return romance(c, k) ? this.bond(c, k).a : 0;
      }
      trusting(a, b, d) {
        if (!a || !b || a === b || a.baby) return;
        const q = this.bond(a, b);
        q.t = clamp(q.t + d, -100, 100);
      }
      attract(a, b, d) {
        if (!romance(a, b)) return;
        const q = this.bond(a, b);
        q.a = clamp(q.a + d, 0, 100);
      }
      drift(c) {
        // once an hour for each person
        const R = this.P.relations,
          H = (days, r, b) => b + (r - b) * Math.pow(2, -1 / (24 * days));
        for (const k of this.s.cits) {
          if (k === c) continue;
          const q = this.bond(c, k),
            ab = this.affBase(c, k),
            tb = this.trustBase(c, k),
            pb = this.pull(c, k),
            r = c.rel[k.id] ?? ab;
          c.rel[k.id] = Math.round(H(r > ab ? R.warmth : R.grudges, r, ab) * 100) / 100;
          q.t = Math.round(H(q.t > tb ? 14 : 40, q.t, tb) * 100) / 100;
          q.a = romance(c, k) ? Math.round(H(10, q.a, pb) * 100) / 100 : 0;
        }
        for (const i in c.bond || {}) if (!this.c(+i)) delete c.bond[i];
        const E = c.emo;
        if (E)
          for (const k in E) {
            E[k].v *= Math.pow(2, -1 / (24 * { jealousy: 4, envy: 3, compassion: 1, compersion: 3 }[k]));
            if (E[k].v < 4 || !this.c(E[k].id)) delete E[k];
          }
        if (c.lovers) {
          c.lovers = c.lovers.filter(i => this.c(i));
          if (!c.lovers.length) delete c.lovers;
        }
        if (!isChild(c) && (c.body || 'person') === 'person') {
          const a = this.age(c) ?? 30,
            g = a < 32 ? 1.25 : a < 50 ? 1 : a < 66 ? 0.55 : 0.25;
          c.desire = Math.max(
            0,
            Math.min(100, (c.desire ?? 30) + (0.8 * g * (c.sorrow > 0.3 ? 0 : 1) - (c.needs.rest < 20 ? 1 : 0)))
          );
        }
        if (
          this.rnd() <
            (c.traits.includes('jealous') ? 0.03 : c.traits.includes('proud') || c.traits.includes('greedy') ? 0.015 : 0.005) &&
          !isChild(c) &&
          !c.emo?.envy
        ) {
          const k = this.s.cits
            .filter(
              k =>
                k !== c &&
                !isChild(k) &&
                this.tie(c, k) !== 'partner' &&
                (this.purse(k) > this.purse(c) * 1.8 + 12 || (k.regard || 0) > (c.regard || 0) + 25)
            )
            .sort((a, b) => this.purse(b) - this.purse(a))[0];
          if (k) {
            this.emote(c, 'envy', k, 45);
            this.remember(
              c,
              this.purse(k) > this.purse(c) * 1.8 + 12
                ? `${k.name} has so much, and I have so little.`
                : `Everybody likes ${k.name}. I wish they looked at me like that.`,
              3
            );
          }
        }
      }
      emote(c, kind, k, v) {
        if (!c || c.baby) return;
        const E = c.emo || (c.emo = {});
        if (E[kind] && E[kind].id !== k.id && E[kind].v > v) return;
        E[kind] = { id: k.id, v: Math.min(100, (E[kind]?.id === k.id ? E[kind].v * 0.6 : 0) + v), t: this.s.t };
        if (kind === 'jealousy') {
          this.feel(c, 'angry', v * 0.4);
          this.feel(c, 'sad', v * 0.25);
          c.madAt = k.id;
        }
        if (kind === 'compersion') this.feel(c, 'joyful', v * 0.5);
      }
      sentiments(c) {
        // everything someone feels about particular people, strongest first
        const L = [],
          E = c.emo || {};
        for (const k in E) {
          const q = this.c(E[k].id);
          if (q) L.push([k, q, E[k].v]);
        }
        if ((c.desire || 0) > 72 && !isChild(c)) {
          const q = this.s.cits
            .filter(k => k !== c && this.drawn(c, k) > 30)
            .sort((a, b) => this.drawn(c, b) - this.drawn(c, a))[0];
          L.push(['desire', q || null, c.desire]);
        }
        for (const k of this.s.cits) {
          if (k === c) continue;
          const r = c.rel[k.id] || 0,
            tie = this.tie(c, k);
          if (r < -55) L.push(['hatred', k, -r]);
          else if (!isChild(c) && this.drawn(c, k) > 40 && r > 40) L.push(['love', k, (r + this.drawn(c, k)) / 2]);
          else if (['child', 'parent', 'sibling'].includes(tie) && r > 60) L.push(['family love', k, r - 10]);
        }
        return L.sort((a, b) => b[2] - a[2]);
      }
      /* One partner or more. Most people want one; some couples agree on more; some cheat */
      style(c) {
        if (c.style) return c.style;
        const T = x => c.traits.includes(x),
          h = (c.look * 1553) % 1;
        return (c.style =
          h <
          0.17 +
            (T('curious') ? 0.06 : 0) +
            (T('sociable') ? 0.05 : 0) -
            (T('jealous') ? 0.15 : 0) -
            (T('loyal') || T('pious') ? 0.07 : 0)
            ? 'open'
            : 'one');
      }
      agreed(c) {
        const p = this.c(c.partner);
        return !!p && this.style(c) === 'open' && this.style(p) === 'open';
      } // an open couple: both want it, and both know
      lovers(c) {
        return (c.lovers || []).map(i => this.c(i)).filter(Boolean);
      }
      secret(c, k) {
        return !!c.partner && c.partner !== k.id && !this.agreed(c) && !(c.known || []).includes(k.id);
      }
      tempted(c, k) {
        // would this person, by themselves, start something behind their partner's back?
        const p = this.c(c.partner);
        if (!p || this.agreed(c) || !romance(c, k) || k === p) return false;
        const T = x => c.traits.includes(x),
          hold =
            24 +
            (c.rel[p.id] || 0) * 0.35 +
            this.trust(c, p) * 0.15 +
            (T('loyal') ? 45 : 0) +
            (T('honest') ? 25 : 0) +
            (T('pious') ? 15 : 0) -
            (T('sly') ? 18 : 0) -
            (T('brave') || T('curious') ? 5 : 0);
        return this.drawn(c, k) * 0.75 + (c.desire || 0) * 0.4 + (c.rel[k.id] || 0) * 0.15 > hold + 6;
      }
      pairUp(c, k) {
        for (const [a, b] of [
          [c, k],
          [k, c]
        ]) {
          a.lovers = [...new Set([...(a.lovers || []), b.id])];
          this.attract(a, b, 25);
          this.relate(a, b, 12);
          this.trusting(a, b, 8);
        }
      }
      part(c, k) {
        for (const [a, b] of [
          [c, k],
          [k, c]
        ]) {
          a.lovers = (a.lovers || []).filter(i => i !== b.id);
          if (!a.lovers.length) delete a.lovers;
          if (a.known) a.known = a.known.filter(i => i !== b.id);
        }
      }

      found(p, a, b, w) {
        // a betrayal comes out
        a.known = [...(a.known || []), b.id];
        const s = this.s,
          T = x => p.traits.includes(x);
        this.relate(p, a, -28 - (T('jealous') ? 14 : 0));
        this.trusting(p, a, -75);
        this.relate(p, b, -45);
        this.trusting(p, b, -50);
        this.emote(p, 'jealousy', b, T('jealous') ? 90 : 65);
        this.mark(p, 'cheated', a.id);
        p.needs.belonging = clamp(p.needs.belonging - 45);
        p.needs.status = clamp(p.needs.status - 20);
        this.feel(p, 'sad', 50);
        s.stats.affairs = (s.stats.affairs || 0) + 1;
        this.remember(p, w ? `${w.name} told me that ${a.name} is seeing ${b.name}.` : `I saw ${a.name} with ${b.name}.`, 8);
        this.remember(a, `${p.name} knows about ${b.name} and me.`, 7);
        this.log('feud', `${p.name} finds out that ${a.name} has been seeing ${b.name}${w ? `. ${w.name} told them` : ''}.`, [
          p.id,
          a.id,
          b.id
        ]);
        if (T('kind') || (p.rel[a.id] || 0) > 45) {
          if (this.rnd() < 0.5) {
            this.part(a, b);
            this.remember(a, `I ended it with ${b.name}.`, 5);
            this.remember(b, `${a.name} went back to ${p.name}.`, 5);
            this.relate(b, a, -15);
          }
          this.log('love', `${p.name} still loves ${a.name}, and stays. The trust is gone.`, [p.id, a.id]);
        } else p.leaving = s.t;
      }
      jealousOf(j, c, k, v) {
        // j sees their partner c close to k
        if (!j || j === k || j.baby || !this.solid(j) || Math.hypot(j.x - c.x, j.y - c.y) > 7 || j.act?.aff === 'sleep') return;
        if (this.agreed(j)) {
          if (this.trust(j, c) > 25 && !j.traits.includes('jealous')) {
            this.emote(j, 'compersion', c, 45);
            this.remember(j, `It makes me happy to see ${c.name.split(' ')[0]} happy with ${k.name.split(' ')[0]}.`, 3);
            this.relate(j, c, 3);
          } else this.emote(j, 'jealousy', k, v * 0.5);
          return;
        }
        const f = (j.traits.includes('jealous') ? 1.7 : 1) * (this.trust(j, c) < 0 ? 1.5 : this.trust(j, c) > 50 ? 0.5 : 1);
        this.emote(j, 'jealousy', k, v * f);
        this.relate(j, k, -v * 0.2 * f);
        this.trusting(j, c, -v * 0.12 * f);
        if (v * f > 30) this.remember(j, `I did not like how close ${c.name} and ${k.name} were.`, 3);
      }
      breakUp(c, k, why) {
        const s = this.s,
          was = c.married;
        c.partner = k.partner = null;
        c.married = k.married = false;
        if (was) {
          const T = c.money + k.money;
          c.money = T >> 1;
          k.money = T - c.money;
        }
        this.relate(k, c, -30);
        this.relate(c, k, -12);
        this.trusting(k, c, -25);
        this.attract(k, c, -10);
        k.needs.belonging = clamp(k.needs.belonging - 40);
        k.needs.meaning = clamp(k.needs.meaning - 20);
        c.needs.belonging = clamp(c.needs.belonging - 15);
        this.feel(k, 'sad', 45);
        this.remember(k, `${c.name} left me${why ? '. ' + why : ''}.`, 7);
        this.remember(c, `I left ${k.name}.`, 5);
        s.stats[was ? 'divorces' : 'splits'] = (s.stats[was ? 'divorces' : 'splits'] || 0) + 1;
        this.log('love', `${c.name} ${was ? 'divorces' : 'breaks up with'} ${k.name}${why ? `. ${why}` : ''}.`, [c.id, k.id]);
        c.leaving = k.leaving = 0;
        if (c.home === k.home) {
          const H = s.objs.filter(o => o.card.home && o.status === 'open' && o.id !== c.home),
            n = o => s.cits.filter(q => q.home === o.id).length,
            h = H.sort((a, b) => n(a) - n(b))[0];
          if (h) c.home = h.id;
        }
      }

      relate(a, b, d) {
        if (d <= -8) {
          this.feel(a, 'angry', 14 - d * 1.5);
          a.madAt = b.id;
        } else if (d >= 8) this.feel(a, 'joyful', d * 1.2);
        a.rel[b.id] = clamp((a.rel[b.id] || 0) + d, -100, 100);
        if (d > 0) this.trusting(a, b, d * 0.3);
      }
    }
  );
  L.mixin(
    class {
      /* Couples, courtship, jokes, jealousy and envy */
      loveChoices(c, k, push, X) {
        const s = this.s;
        const { rel, at, d, W, all, trait, ph } = X;
        if (
          c.partner === k.id &&
          !c.married &&
          rel > 62 &&
          (k.rel[c.id] || 0) > 55 &&
          this.trust(c, k) > 25 &&
          this.trust(k, c) > 15 &&
          this.rnd() < 0.06
        )
          push({
            ...at,
            act: 'marry',
            score: 20 - d * 0.3,
            label: `Propose to ${k.name}`,
            why: 'They want to spend their life together'
          });
        if (
          c.partner === k.id &&
          (this.hour > 19 || this.hour < 1) &&
          !c.did.night &&
          !k.did?.night &&
          (c.desire ?? 40) > 25 &&
          !this.willing(c, k) &&
          this.rnd() < 0.7
        )
          push({
            ...at,
            act: 'night',
            score: 20 + (c.desire ?? 40) * 0.2 - d * 0.4,
            label: `Sleep together with ${k.name}`,
            why: 'They want to be alone together'
          });
        if (!isChild(c) && !k.baby) {
          const E = c.emo || {},
            dr = this.drawn(c, k),
            who = `${k.name}`;
          if ((rel > -25 && !(c.did['fun' + k.id] > 1) && !k.child) || (rel > 0 && !k.baby && !(c.did['fun' + k.id] > 1)))
            push({
              ...at,
              act: 'joke',
              score:
                9 +
                W.belonging * 15 +
                rel * 0.05 +
                (trait('sociable') ? 4 : 0) -
                (c.sorrow || 0) * 14 -
                d * 0.5 -
                (c.did['with' + k.id] || 0) * 5 +
                this.rnd() * 4,
              label: `Joke with ${who}`,
              why: 'It would lift the mood'
            });
          if (rel > 18 && ph === 'evening')
            push({
              ...at,
              act: 'games',
              what: ['cards', 'chess', 'dice'][(c.id + k.id) % 3],
              score:
                13 +
                W.belonging * 17 +
                W.meaning * 8 +
                rel * 0.04 -
                (c.sorrow || 0) * 12 -
                d * 0.45 -
                (c.did['with' + k.id] || 0) * 5 +
                this.rnd() * 3,
              label: `Play ${['cards', 'chess', 'dice'][(c.id + k.id) % 3]} with ${who}`,
              why: 'They enjoy each other’s company'
            });
          if (E.jealousy?.id === k.id || (c.partner === k.id && E.jealousy))
            push({
              ...at,
              act: 'argue',
              score: 6 + E.jealousy.v * 0.16 - d * 0.3 - (c.did['row' + k.id] || 0) * 12,
              label: `Argue with ${who}`,
              why: E.jealousy.id === k.id ? `They are jealous of ${k.name.split(' ')[0]}` : 'They are jealous'
            });
          if (E.envy?.id === k.id && (trait('jealous') || trait('hot-tempered') || trait('proud')))
            push({
              ...at,
              act: 'argue',
              score: 2 + E.envy.v * 0.1 - d * 0.3 - (c.did['row' + k.id] || 0) * 12,
              label: `Argue with ${who}`,
              why: `They envy ${k.name.split(' ')[0]}`
            });
          const hurt = (k.health ?? 100) < 50 || (k.feel?.sad || 0) > 50 || this.starving(k);
          if (hurt && !k.child && (trait('kind') || rel > 25) && !(c.did['with' + k.id] > 1)) {
            push({
              ...at,
              act: 'hug',
              score: 9 + (trait('kind') ? 8 : 0) + rel * 0.06 - d * 0.4,
              label: `Comfort ${who}`,
              why: `They feel for ${k.name.split(' ')[0]}`
            });
          }
          if (c.partner === k.id) {
            const tr = this.trust(c, k);
            if (!c.did.split && ((c.leaving && s.t - c.leaving > 20) || rel < 14 || (tr < -35 && rel < 28)))
              push({
                ...at,
                act: 'breakup',
                what: tr < -35 ? 'They could not trust each other any more' : 'The love was gone',
                score: 13 + (c.leaving ? 14 : 0) - rel * 0.2 - (trait('loyal') ? 8 : 0) - d * 0.2,
                label: c.married ? `Divorce ${who}` : `Break up with ${who}`,
                why: tr < -35 ? 'The trust is gone' : 'They no longer love each other'
              });
          }
          if (romance(c, k) && c.partner !== k.id && dr > 34 && !(c.sorrow > 0.35)) {
            const lov = c.lovers?.includes(k.id),
              sec = this.secret(c, k),
              pn = c.partner && this.c(c.partner);
            if (
              lov &&
              (this.hour > 18.5 || this.hour < 1) &&
              !c.did.night &&
              !k.did?.night &&
              (c.desire || 0) > 45 &&
              !this.willing(c, k) &&
              !(sec && pn && Math.hypot(pn.x - c.x, pn.y - c.y) < 4)
            )
              push({
                ...at,
                act: 'night',
                score: 24 + c.desire * 0.2 - d * 0.4,
                label: sec ? `Meet ${who} in secret` : `Sleep together with ${who}`,
                why: sec ? `${pn?.name.split(' ')[0] || 'Nobody'} does not know` : 'Everyone involved knows'
              });
            else if (
              !lov &&
              !c.did.court &&
              (c.lovers || []).length < 2 &&
              rel > 25 &&
              ((this.agreed(c) && (!k.partner || this.agreed(k))) ||
                (c.partner && this.tempted(c, k)) ||
                (!c.partner && this.style(c) === 'open' && k.partner && this.agreed(k)))
            )
              push({
                ...at,
                act: 'court',
                score: 13 + dr * 0.1 + (c.desire || 0) * 0.08 - d * 0.3,
                label: c.partner && !this.agreed(c) ? `Flirt with ${who}` : `Court ${who}`,
                why: c.partner && !this.agreed(c) ? 'They know they should not' : 'They are drawn to each other'
              });
          }
        }
        if (c.partner === k.id && romance(c, k))
          push({
            ...at,
            act: 'kiss',
            score: 5 + W.belonging * 14 - d * 0.4 - (c.did.kiss || 0) * 4,
            label: `Kiss ${k.name}`,
            why: 'They are together'
          });
        if (
          !c.partner &&
          !k.partner &&
          romance(c, k) &&
          ((this.drawn(c, k) > 20 && rel > (this.spark(c, k) ? 26 : 44)) || all) &&
          (((c.sorrow || 0) < 0.35 && (k.sorrow || 0) < 0.35) || all)
        )
          push({
            ...at,
            act: 'court',
            score:
              (rel - 50) * 0.2 +
              this.drawn(c, k) * 0.08 +
              (c.desire || 0) * 0.05 +
              (this.spark(c, k) ? 8 : 4) -
              d * 0.3 -
              (c.b0 != null && k.b0 != null ? Math.max(0, Math.abs(c.b0 - k.b0) / YEAR - 8) * 0.5 : 0),
            label: `Court ${k.name}`,
            why: rel > 52 ? 'They are fond of each other' : 'They barely know each other'
          });
      }
      /* Talking, comforting, arguing and giving */
      talkChoices(c, k, push, X) {
        const { at, W, rel, d, trait, all, wronged, owed } = X;
        push({
          ...at,
          act: 'chat',
          score:
            6 +
            (this.spark(c, k) ? 9 : 0) +
            W.belonging * 22 +
            rel * 0.05 -
            d * 0.5 +
            (trait('sociable') ? 3 : 0) -
            (c.lastTo === k.id ? 6 : 0) -
            (c.did['with' + k.id] || 0) * 5 +
            this.rnd() * 3,
          label: `Talk with ${k.name}`,
          why: `Belonging is at ${Math.round(c.needs.belonging)}`
        });
        if ((k.feel?.sad > 45 || k.feel?.fearful > 55) && !k.baby && (rel > 25 || trait('kind')) && rel > -30)
          push({
            ...at,
            act: 'hug',
            score: 9 + (trait('kind') ? 7 : 0) + rel * 0.06 - d * 0.4 - (c.lastTo === k.id ? 8 : 0),
            label: `Comfort ${k.name}`,
            why: `${k.name} is ${k.feel.sad > 45 ? 'sad' : 'afraid'}`
          });
        if (rel < -20 || all || wronged.has(k.id))
          push({
            ...at,
            act: 'argue',
            score:
              4 +
              (-rel - 20) * 0.16 +
              (trait('hot-tempered') ? 11 : trait('proud') ? 4 : 0) -
              (trait('kind') ? 12 : 0) -
              d * 0.4 -
              (c.did['row' + k.id] || 0) * 9,
            label: `Argue with ${k.name}`,
            why: rel < -20 ? 'They do not get along' : 'Nothing has provoked this'
          });
        if (c.money > 8 && (rel > 25 || all || owed.has(k.id)))
          push({
            ...at,
            act: 'gift',
            score:
              (trait('kind') ? 7 : -2) +
              rel * 0.04 -
              d * 0.4 +
              (c.partner === k.id ? 5 : 0) +
              W.belonging * 6 -
              (c.did.gift || 0) * 8,
            label: `Give ${k.name} a gift`,
            why: rel > 25 ? 'They are close' : 'They are not close'
          });
      }
      /* Comforting somebody, and what a character offers */
      nearChoices(c, k, push, X) {
        const { rel, at, trait, d, gain, W } = X;
        if ((k.sorrow || 0) > 0.25 && rel > 15 && !k.baby)
          push({
            ...at,
            act: 'hug',
            score:
              11 +
              k.sorrow * 15 +
              rel * 0.06 +
              (trait('kind') ? 5 : 0) -
              d * 0.4 -
              (c.did['with' + k.id] || 0) * 9 -
              (this.night ? 20 : 0),
            label: `Comfort ${k.name}`,
            why: `${k.name.split(' ')[0]} is grieving`
          });
        for (const a of k.offers || []) {
          const pr = k.price || 0;
          if (pr > this.purse(c)) continue;
          const n = k.met?.[c.id] || 0,
            need = Object.keys(AFF[a].g).reduce((x, y) => (W[x] * AFF[a].g[x] > W[y] * AFF[a].g[y] ? x : y));
          push({
            ...at,
            act: a,
            price: pr,
            score:
              gain(AFF[a].g) +
              (n ? 0 : trait('curious') ? 16 : 10) +
              rel * 0.05 -
              d * (k.props?.includes('fragrant') ? 0.2 : 0.36) -
              pr -
              (c.lastUse === k.id + a ? 9 : 0) -
              (this.night ? 6 : 0),
            label: `${OFFER[a]} ${k.name}` + (pr ? ` for ${pr}` : ''),
            why: `${cap(need)} is at ${Math.round(c.needs[need])}`
          });
        }
      }
      apologised(c, a, k, X) {
        const { add } = X;

        this.relate(k, c, 18);
        this.relate(c, k, 8);
        add('meaning', 16);
        if (c.sorry) delete c.sorry[k.id];
        this.remember(k, `${c.name} apologised to me.`, 3);
        this.log('love', `${c.name} apologises to ${k.name}.`, [c.id, k.id]);
      }
      courted(c, a, k, X) {
        const s = this.s;
        const { add, G } = X;

        const free = !k.partner && !c.partner,
          want = this.drawn(k, c) * 0.5 + (k.rel[c.id] || 0) * 0.55 + this.trust(k, c) * 0.12 + this.rnd() * 30,
          openK = !k.partner || this.agreed(k) || this.tempted(k, c),
          extra = !free && !c.lovers?.includes(k.id);
        for (const [a, b] of [
          [c, k],
          [k, c]
        ]) {
          const j = this.c(a.partner);
          if (j && j !== b) this.jealousOf(j, a, b, 45);
        }
        if (extra) {
          const ok = want > 58 && this.drawn(k, c) > 25 && openK;
          if (ok) {
            this.pairUp(c, k);
            const hid = this.secret(c, k) || this.secret(k, c);
            for (const [a, b] of [
              [c, k],
              [k, c]
            ]) {
              a.needs.belonging = clamp(a.needs.belonging + 25);
              this.remember(
                a,
                this.secret(a, b)
                  ? `${b.name} and I are seeing each other. ${this.c(a.partner)?.name} must not know.`
                  : `${b.name} and I are seeing each other.`,
                6
              );
            }
            s.stats.lovers = (s.stats.lovers || 0) + 1;
            this.log(
              'love',
              hid
                ? `${c.name} and ${k.name} start seeing each other in secret.`
                : `${c.name} and ${k.name} start seeing each other. Everyone involved knows.`,
              [c.id, k.id]
            );
            this.seen(c, k);
          } else {
            this.relate(k, c, -5);
            add('status', -10);
            this.remember(c, `${k.name} said no.`, 4);
            this.mark(c, 'rejected', k.id);
          }
          return;
        }
        const yes = free && want > 42 && (this.drawn(k, c) > 18 || (a.forced && (k.rel[c.id] || 0) > 80));
        if (yes) {
          c.partner = k.id;
          k.partner = c.id;
          c.since = k.since = s.t;
          for (const [a, b] of [
            [c, k],
            [k, c]
          ]) {
            this.attract(a, b, 22);
            this.trusting(a, b, 12);
          }
          this.relate(c, k, 25);
          this.relate(k, c, 25);
          for (const q of [c, k]) {
            q.needs.belonging = q.needs.meaning = 100;
          }
          this.remember(c, `${k.name} loves me back.`, 5);
          this.remember(k, `${c.name} and I are together.`, 5);
          this.log(
            'love',
            `${c.name} and ${k.name} fall in love${c.group !== k.group ? `, a ${G[c.group]} and a ${G[k.group]}` : ''}.`,
            [c.id, k.id]
          );
          if (c.group !== k.group)
            for (const q of s.cits)
              if (q !== c && q !== k) {
                const kin = q.group === c.group ? c : q.group === k.group ? k : null;
                if (kin && s.card.hostility > 40) this.relate(q, kin, -6);
                if (q.traits.includes('kind')) {
                  this.relate(q, c, 10);
                  this.relate(q, k, 10);
                }
              }
        } else {
          this.relate(c, k, -4);
          add('status', -12);
          this.remember(c, `${k.name} turned me down.`, 4);
          this.mark(c, 'rejected', k.id);
        }
        this.tryLaw(c, 'court', `courted ${k.name}`);
      }
      gave(c, a, k, X) {
        const { add } = X;

        const v = Math.min(5, c.money);
        c.money -= v;
        k.money += v;
        for (const m of c.marks || [])
          if (m.k === 'helped' && m.who === k.id) m.paid = 1;
          else if (0) break;
        this.mark(k, 'helped', c.id);
        this.relate(k, c, 14);
        this.relate(c, k, 5);
        add('meaning', 14);
        add('belonging', 10);
        this.remember(k, `${c.name} gave me ${v} coins and asked for nothing.`, 3);
        if (c.group !== k.group) this.log('love', `${c.name} gives ${k.name} a gift across family lines.`, [c.id, k.id]);
        this.tryLaw(c, 'gift', `gave ${k.name} a gift`);
      }
      argued(c, a, k, X) {
        const { add, rel } = X;

        if (c.partner === k.id && (c.rel[k.id] || 0) > 30 && this.rnd() < 0.45) {
          this.relate(c, k, 2);
          this.relate(k, c, 2);
          this.trusting(c, k, 5);
          this.trusting(k, c, 5);
          if (c.emo?.jealousy) c.emo.jealousy.v *= 0.5;
          this.remember(c, `${k.name} and I argued, and then we made up.`, 3);
          this.log('feud', `${c.name} and ${k.name} argue, and make up.`, [c.id, k.id]);
          return;
        }
        this.trusting(c, k, -2);
        this.trusting(k, c, -4);
        this.relate(c, k, -8);
        this.relate(k, c, -10);
        add('status', 6);
        add('safety', -4);
        k.needs.safety = clamp(k.needs.safety - 10);
        k.grief.argue = (k.grief.argue || 0) + 0.5;
        this.remember(k, `${c.name} shouted at me.`, 2);
        this.remember(c, `I had it out with ${k.name}.`, 2);
        if (this.rnd() < 0.5 || c.mode !== 'watch')
          this.log('feud', `${c.name} and ${k.name} argue in the street.`, [c.id, k.id]);
        if (a.forced && rel > 20) this.guilt(c, k, 'argued with');
        this.tryLaw(c, 'argue', `argued with ${k.name}`);
      }
      chatted(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        if (this.spark(c, k)) {
          for (const [a, b] of [
            [c, k],
            [k, c]
          ]) {
            this.relate(a, b, 5);
            this.attract(a, b, 4);
          }
        }
        if (c.partner === k.id || c.lovers?.includes(k.id))
          for (const [a, b] of [
            [c, k],
            [k, c]
          ])
            this.attract(a, b, 2);
        this.gossip(c, k);
        add('belonging', 15);
        k.needs.belonging = clamp(k.needs.belonging + 11);
        add('status', Math.max(-3, (k.rel[c.id] || 0) * 0.05));
        k.needs.status = clamp(k.needs.status + 3);
        const w = c.group === k.group ? 3 : 2 - s.card.hostility / 60 + (c.traits.includes('kind') ? 1 : 0);
        this.relate(c, k, w);
        this.relate(k, c, w);
        const news = s.objs.find(
          o =>
            o.status === 'open' &&
            o.source !== 'founding' &&
            o.known.includes(c.id) &&
            !o.known.includes(k.id) &&
            !o.known.includes('*')
        ); // discoveries spread by word of mouth
        if (news) {
          news.known.push(k.id);
          this.remember(k, `${c.name} told me about ${news.card.name}.`, 1);
        }
        const g = c.mem.filter(m => m.w >= 3).slice(-1)[0];
        c.say = news ? `Have you seen ${news.card.name}?` : null;
        if (!c.traits.includes('honest') && this.rnd() < (c.traits.includes('sly') ? 0.3 : 0.09)) {
          add('status', 8);
          if (this.rnd() < 0.4) {
            this.relate(k, c, -14);
            this.remember(k, `${c.name} lied to me.`, 3);
            this.mark(k, 'deceived', c.id);
            k.grief.lie = (k.grief.lie || 0) + 1;
            this.tryLaw(c, 'lie', `lied to ${k.name}`, k);
          } else this.remember(c, `I told ${k.name} a lie, and they believed it.`, 2);
        }
      }
      spoke(c, a, k, X) {
        const { add, rel } = X;

        const f = a.feel || 0;
        this.relate(k, c, f);
        add('belonging', 10);
        if (f >= 0) k.needs.belonging = clamp(k.needs.belonging + 6 + f / 2);
        else k.needs.safety = clamp(k.needs.safety + f / 2);
        this.remember(k, `${c.name} told me: “${a.words || 'something I will keep to myself'}”`, 4);
        this.remember(c, `I told ${k.name}: “${a.words || '…'}”`, 3);
        this.log('talk2', `${c.name} to ${k.name}: “${a.words || '…'}”`, [c.id, k.id]);
        if (a.forced && f < -8 && rel > 20) this.guilt(c, k, 'hurt');
      }
      kissed(c, a, k, X) {
        const { add } = X;

        const yes = k.partner === c.id || k.lovers?.includes(c.id) || (!k.partner && (k.rel[c.id] || 0) + this.rnd() * 25 > 45); // the other person decides
        if (yes) {
          for (const [q, w] of [
            [c, k],
            [k, c]
          ]) {
            q.needs.belonging = clamp(q.needs.belonging + 25);
            q.needs.meaning = clamp(q.needs.meaning + 10);
            this.relate(q, w, 9);
            this.remember(q, `${w.name} and I kissed.`, 4);
          }
          if (c.partner !== k.id || c.mode !== 'watch') this.log('love', `${c.name} and ${k.name} kiss.`, [c.id, k.id]);
          for (const [q, w] of [
            [c, k],
            [k, c]
          ])
            this.attract(q, w, 5);
          if (c.lovers?.includes(k.id)) this.seen(c, k);
          else {
            const j = c.partner && c.partner !== k.id && this.c(c.partner);
            if (j && this.agreed(c)) this.jealousOf(j, c, k, 30);
            else if (j && this.rnd() < 0.7) {
              this.relate(j, c, -40);
              this.trusting(j, c, -45);
              this.emote(j, 'jealousy', k, 60);
              this.mark(j, 'cheated', c.id);
              this.remember(j, `${c.name} kissed ${k.name}.`, 6);
              this.log('feud', `${j.name} hears that ${c.name} kissed ${k.name}.`, [j.id, c.id]);
            }
          }
        } else {
          this.relate(k, c, -12);
          add('status', -10);
          this.remember(c, `${k.name} turned away when I leaned in.`, 4);
          this.mark(c, 'rejected', k.id);
          this.remember(k, `${c.name} tried to kiss me. I turned away.`, 4);
          this.log('love', `${c.name} leans in to kiss ${k.name}, who turns away.`, [c.id, k.id]);
        }
        this.tryLaw(c, 'kiss', `kissed ${k.name}`);
      }
      joked(c, a, k, X) {
        const { add } = X;

        const joke = a.act === 'joke',
          bad =
            joke && this.rnd() < ((c.rel[k.id] || 0) < -10 ? 0.5 : k.traits.includes('proud') || k.sorrow > 0.3 ? 0.22 : 0.07);
        if (bad) {
          this.relate(k, c, -5);
          this.feel(k, 'angry', 14);
          add('status', -6);
          this.remember(k, `${c.name} made a joke at my expense.`, 2);
          return;
        }
        for (const [q, w] of [
          [c, k],
          [k, c]
        ]) {
          q.needs.belonging = clamp(q.needs.belonging + (joke ? 9 : 15));
          q.needs.meaning = clamp(q.needs.meaning + (joke ? 5 : 9));
          this.relate(q, w, joke ? 3 : 4);
          this.feel(q, 'joyful', joke ? 16 : 20);
          if (this.spark(q, w)) this.attract(q, w, 4);
        }
        if (!joke) this.remember(c, `${k.name} and I played ${a.what || 'cards'}.`, 2);
        const j = this.c(k.partner);
        if (j && j !== c && this.drawn(k, c) > 40) this.jealousOf(j, k, c, 16);
        return;
      }
      hugged(c, a, k, X) {
        const { add } = X;

        if (k.sorrow > 0.1 || k.feel?.sad > 30 || (k.health ?? 100) < 50) this.emote(c, 'compassion', k, 60);
        if (k.sorrow > 0.1) {
          this.solace(k, 0.986);
          this.remember(k, `${c.name} was there for me.`, 4);
        }
        add('belonging', 14);
        if ((k.rel[c.id] || 0) > -25) {
          k.needs.belonging = clamp(k.needs.belonging + 14);
          this.relate(k, c, 6);
          this.relate(c, k, 4);
          this.remember(k, `${c.name} hugged me.`, 2);
          if (k.feel?.sad > 30 || k.feel?.fearful > 40) this.mark(k, 'helped', c.id);
          if (k.feel) {
            k.feel.sad *= 0.45;
            k.feel.fearful *= 0.5;
          }
          this.feel(k, 'joyful', 14);
        } else {
          this.relate(k, c, -4);
          this.remember(c, `${k.name} stepped back from my hug.`, 3);
        }
      }
      ended(c, a, k) {
        if (c.partner === k.id) this.breakUp(c, k, a.what || '');
        else if (c.lovers?.includes(k.id)) {
          this.part(c, k);
          this.relate(k, c, -20);
          this.remember(k, `${c.name} ended it with me.`, 5);
        }
        return;
      }
      /* Asking somebody to marry */
      proposed(c, a, k, X) {
        const { add } = X;

        const other = k.partner && k.partner !== c.id,
          yes = !other && (k.rel[c.id] || 0) + this.rnd() * 20 > (k.partner === c.id ? 50 : 75);
        if (yes) this.wed(c, k);
        else {
          this.relate(k, c, -6);
          add('status', -20);
          add('belonging', -15);
          this.remember(c, `I asked ${k.name} to marry me. They said no.`, 6);
          this.mark(c, 'rejected', k.id);
          this.remember(k, `${c.name} asked me to marry them. I said no.`, 5);
          this.log(
            'love',
            `${c.name} asks ${k.name} to marry them. ${other ? `${k.name} is with someone else.` : 'The answer is no.'}`,
            [c.id, k.id]
          );
        }
        this.tryLaw(c, 'marry', `proposed to ${k.name}`);
        return;
      }
      hosted(c, a, k) {
        const s = this.s;

        const A = s.cits.filter(q => q !== c && !q.baby && this.awake(q)).slice(0, 12);
        for (const q of A) {
          q.needs.belonging = clamp(q.needs.belonging + 15);
          q.needs.food = clamp(q.needs.food + 12);
          this.relate(q, c, 6);
          for (const w of A) if (w !== q && w.group !== q.group) this.relate(q, w, q.traits.includes('stubborn') ? 3 : 8);
          this.remember(q, `${c.name} got both sides to eat at one table.`, 4);
        }
        s.res.food = Math.max(0, s.res.food - A.length * 0.5);
        this.log('love', `${c.name} brings both families to one table, and they stay until the food is gone.`, [c.id]);
      }
      /* What a character does for somebody */
      metCharacter(c, a, k, X) {
        const { add } = X;

        if (!k) return;
        if (a.price) this.draw(c, a.price);
        if (a.price && c.money >= a.price) {
          c.money -= a.price;
          k.money += a.price;
        }
        const g = AFF[a.aff].g;
        for (const n in g) add(n, g[n] * 0.85);
        k.needs.status = clamp(k.needs.status + 5);
        k.needs.belonging = clamp(k.needs.belonging + 6);
        this.relate(c, k, 3);
        this.relate(k, c, 2);
        k.met = k.met || {};
        if (!k.met[c.id])
          this.remember(
            c,
            `I met ${k.name}: ${(OFFER[a.aff] || a.aff).toLowerCase()} them was new to me.`.replace(
              /: .* them was new to me/,
              a.aff === 'admire' ? ' and could not stop looking' : ' for the first time'
            ),
            2
          );
        k.met[c.id] = (k.met[c.id] || 0) + 1;
        c.lastUse = k.id + a.aff;
        this.tryLaw(c, a.aff, `chose to ${a.aff} with ${k.name}`);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
