/* LiveTown, what an action changes when it is finished. */
(root => {
  'use strict';
  const L = root.LG;

  const { clamp, FEELS, cap, GOALS } = L;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  L.mixin(
    class {
      near(k, c) {
        const x = Math.round(k.x),
          y = Math.round(k.y);
        let b = null,
          bd = 1e9;
        for (const [a, d] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          const X = x + a,
            Y = y + d;
          if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
          const i = Y * N + X;
          if (this.open(i) || (this.iced(i) && this.iced(y * N + x))) {
            const e = Math.abs(X - c.x) + Math.abs(Y - c.y);
            if (e < bd) {
              bd = e;
              b = i;
            }
          }
        }
        return b;
      }

      finish(c) {
        const act0 = c.act;
        if (act0?.wake) c.did['wake' + act0.wake] = 1;
        this.finishAct(c);
        if (!c.dead && !c.gone && act0) {
          if (act0.to)
            c.did[(act0.act === 'argue' ? 'row' : 'with') + act0.to] =
              (c.did[(act0.act === 'argue' ? 'row' : 'with') + act0.to] || 0) + 1;
          this.goalDid(c, act0);
        }
      }
      finishAct(c) {
        if (c.act.aff === 'heal') c.health = Math.min(100, (c.health ?? 100) + 40);
        if (c.act.step != null && c.order?.steps[c.act.step]) c.order.steps[c.act.step].state = 'done';
        const s = this.s,
          a = c.act,
          k = a.to ? this.c(a.to) : null,
          G = s.card.groups;
        c.did[a.act] = (c.did[a.act] || 0) + 1;
        c.tally[a.act] = (c.tally[a.act] || 0) + 1;
        const add = (n, v) => (c.needs[n] = clamp(c.needs[n] + v));
        for (const f of L.RESULTS) if (this[f](c, a, k)) return; // a theme that knows this action settles it
        this.aura(c);
        if (a.aff && a.to) {
          this.metCharacter(c, a, k, { add });
        } else if (a.aff) {
          this.usedThing(c, a, k, { add });
        } else if (a.act === 'work') {
          this.worked(c, a, k, { add });
        } else if (a.act === 'do' && a.duty) {
          c.did[a.duty] = 1;
          c.tally[a.duty] = (c.tally[a.duty] || 0) + 1;
          add('meaning', 5);
          this.ownDone(c, a.duty);
        } else if (a.act === 'do') {
          add('meaning', 5);
          if (k) {
            this.relate(k, c, a.feel || 0);
            this.relate(c, k, (a.feel || 0) / 2);
            k.needs[a.feel < 0 ? 'safety' : 'belonging'] = clamp(k.needs[a.feel < 0 ? 'safety' : 'belonging'] + (a.feel || 0));
            this.remember(k, `${c.name} ${a.what}.`, 3);
          }
          for (const q of s.cits)
            if (q !== c && q !== k && Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 4)
              this.remember(q, `I saw it: ${c.name} ${a.what}.`, 2);
          this.remember(c, `“${cap(a.what)}”: that was me.`, 2);
          this.log('event', `${c.name} ${a.what}.`, k ? [c.id, k.id] : [c.id]);
        } else if (a.act === 'build') {
          c.did.build = 1;
          const o = this.buildByRules(GOALS[c.goal?.type]?.steps[c.goal.step]?.build || '', c);
          if (o && c.goal) c.goal.built = 1;
          else add('meaning', -6);
        } else if (a.act === 'patrol') {
          add('safety', 6);
          add('meaning', 4);
        } else if (a.act === 'petition') {
          this.petitioned(c, a, k, { add });
        } else if (a.act === 'host') {
          this.hosted(c, a, k);
        } else if (a.act === 'burn') {
          this.burned(c, a, k);
        } else if (a.act === 'go') {
          add('meaning', 1);
        } else if (a.act === 'adopt') {
          if (this.roomFor()) this.addBaby(c, this.c(c.partner), false);
        } else if (a.act === 'skate') {
          this.skated(c, a, k, { add });
        } else if (a.act === 'swim') {
          this.swam(c, a, k, { add });
        } else if (a.act === 'milk') {
          this.milked(c, a, k, { add });
        } else if (a.act === 'eggs') {
          this.tookEggs(c, a, k, { add });
        } else if (a.act === 'pet') {
          this.petted(c, a, k, { add });
        } else if (a.act === 'feel') {
          this.feel(c, a.what, 95);
          if (c.feel) for (const k of FEELS) if (k !== a.what) c.feel[k] *= 0.3;
        } else if (a.act === 'hijack') {
          add('status', 8);
          add('meaning', 4);
        } else if (a.act === 'ride') {
          add('meaning', 8);
          add('status', 6);
        } else if (a.act === 'arm') {
          this.armed(c, a, k, { add });
        } else if (a.act === 'disarm') {
          this.log('event', `${c.name} gives up their ${c.weapon}.`, [c.id]);
          s.res.metal++;
          c.weapon = null;
          add('meaning', 8);
        } else if (a.act === 'lunch') {
          this.lunched(c, a, k, { add });
        } else if (a.act === 'recline') {
          add('rest', 18);
          add('meaning', 4);
        } else if (a.act === 'undress') {
          c.undressed = s.t + 72;
          const w = this.witness(c);
          if (this.temp < 8) {
            add('rest', -6);
            add('safety', -10);
          }
          if (w) {
            add('status', c.traits.includes('proud') ? -14 : -5);
            this.remember(w, `${c.name} was walking around in long underwear.`, 2);
          }
          this.remember(c, 'I took off my clothes, down to the long underwear.', 2);
          this.log('event', `${c.name} strips down to long underwear${s.card.climate === 'frozen' ? ' and shivers' : ''}.`, [
            c.id
          ]);
          this.tryLaw(c, 'undress', 'undressed');
        } else if (a.act === 'dress') {
          c.undressed = 0;
          add('safety', 6);
        } else if (k) {
          const rel = c.rel[k.id] || 0;
          c.lastTo = k.id;
          if (a.act === 'marry') {
            this.proposed(c, a, k, { add });
            return;
          }
          if (a.act === 'breakup') {
            this.ended(c, a, k);
            return;
          }
          if (a.act === 'night') {
            this.spentNight(c, a, k);
            return;
          }
          if (a.act === 'kill') return this.kill(c, k, a.forced);
          if (a.act === 'care') {
            this.care(c, k, a.what);
            return;
          }
          if (a.act === 'learn') {
            this.taught(c, a, k, { add });
            return;
          }
          if (a.act === 'hug') {
            this.hugged(c, a, k, { add });
          }
          if (a.act === 'joke' || a.act === 'games') {
            this.joked(c, a, k, { add });
            return;
          }
          if (a.act === 'kiss') {
            this.kissed(c, a, k, { add });
          }
          if (a.act === 'say') {
            this.spoke(c, a, k, { add, rel });
          }
          if (a.act === 'follow') {
            this.relate(k, c, rel < 0 ? -5 : 3);
            this.remember(k, `${c.name} has been following me.`, 2);
          }
          if (a.act === 'fight') return this.settle(c, k, a);
          if (a.act === 'chat') {
            this.chatted(c, a, k, { add });
          } else if (a.act === 'argue') {
            this.argued(c, a, k, { add, rel });
          } else if (a.act === 'gift') {
            this.gave(c, a, k, { add });
          } else if (a.act === 'court') {
            this.courted(c, a, k, { add, G });
          } else if (a.act === 'steal') {
            this.stole(c, a, k, { rel });
          } else if (a.act === 'apologise') {
            this.apologised(c, a, k, { add });
          }
        } else if (a.act === 'douse') {
          this.doused(c, a, k, { add });
        } else if (a.act === 'repair') {
          this.repaired(c, a, k, { add });
        } else if (a.act === 'shelter') add('safety', 10);
        else if (a.act === 'stroll') {
          add('meaning', 3);
          add('rest', 2);
        } else if (a.act === 'stay') add('rest', 8);
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
