/* LiveTown, theft, running over, fights and guilt. */
(root => {
  'use strict';
  const L = root.LG;
  const { isChild, spared } = L;

  const { clamp, ARMS } = L;

  L.mixin(
    class {
      theft(c, r) {
        const s = this.s,
          o = this.c(r.owner),
          w = this.witness(c) || this.bark(c);
        r.holder = c.id;
        s.stats.crimes++;
        o.needs.safety = clamp(o.needs.safety - 25);
        o.grief.steal = (o.grief.steal || 0) + 1.5;
        this.remember(c, `I stole ${o.name}’s ${r.kind}.`, 5);
        this.remember(o, w ? `${c.name} stole my ${r.kind}.` : `Someone stole my ${r.kind}.`, 6);
        if (w) this.relate(o, c, -45);
        this.mark(o, 'robbed', w ? c.id : null);
        this.log(
          'crime',
          w
            ? `${c.name} steals ${o.name}’s ${r.kind}. ${w === o ? 'They see it happen' : w.name + ' sees it'}.`
            : `${o.name}’s ${r.kind} is gone. Nobody saw who took it.`,
          w ? [c.id, o.id] : [o.id]
        );
        this.tryLaw(c, 'steal', `stole ${o.name}’s ${r.kind}`, w);
      }
      /* Running someone over: on purpose (hard) or by accident (a glancing blow that never kills) */
      ram(c, k, r, accident) {
        const s = this.s,
          [lo, hi] = accident ? [12, 28] : { car: [60, 130], wagon: [28, 70], horse: [18, 42], bike: [6, 18] }[r.kind],
          w = this.witness(c),
          rel = c.rel[k.id] || 0;
        if (!accident && this.rnd() < 0.2 + (k.traits.includes('brave') ? 0.1 : 0)) {
          k.needs.safety = clamp(k.needs.safety - 35);
          this.relate(k, c, -50);
          k.grief.runover = (k.grief.runover || 0) + 1.5;
          this.remember(k, `${c.name} tried to run me over.`, 6);
          this.log('crime', `${k.name} jumps clear as ${c.name} drives straight at them.`, [c.id, k.id]);
          this.tryLaw(c, 'runover', `tried to run over ${k.name}`);
          return;
        }
        k.hurt = k.toss = s.t;
        k.health = Math.max(accident ? 12 : 0, (k.health ?? 100) - lo - this.rnd() * (hi - lo));
        k.needs.safety = clamp(k.needs.safety - 40);
        this.relate(k, c, accident ? -20 : -70);
        k.grief.runover = (k.grief.runover || 0) + (accident ? 1 : 2);
        if (!accident && k.health <= 0 && s.cits.length > 3 && this.rnd() < 0.7) {
          const keep = c.act;
          this.die(k, c, !!w);
          c.act = keep;
          this.remember(c, `I ran over ${k.name}. They are dead.`, 8);
          c.needs.meaning = clamp(c.needs.meaning - (rel < -60 ? 15 : 50));
          this.log(
            'crime',
            w
              ? `${c.name} runs over ${k.name}, who dies. ${w.name} sees it.`
              : `${k.name} is found dead on the road. Nobody saw the driver.`,
            w ? [c.id, w.id] : []
          );
          this.tryLaw(c, 'kill', `killed ${k.name}`, w);
          return;
        }
        k.health = Math.max(8, k.health);
        if (k.ride) this.park(k);
        k.path = null;
        k.hold = 0;
        k.act = { act: 'recline', phase: 'do', left: accident ? 22 : 46, label: 'Knocked down', why: `${c.name} ran into them` };
        this.remember(k, `${c.name} ran me over${accident ? ' by accident' : ''}.`, accident ? 3 : 7);
        if (!accident) this.mark(k, 'attacked', c.id);
        this.log('crime', accident ? `${c.name} knocks ${k.name} down by accident.` : `${c.name} runs over ${k.name}.`, [
          c.id,
          k.id
        ]);
        if (accident) (c.sorry = c.sorry || {})[k.id] = 1;
        else {
          if (c.act?.forced && rel > 20) this.guilt(c, k, 'ran over');
          this.tryLaw(c, 'runover', `ran over ${k.name}`, w);
        }
      }
      /* Fights: blow by blow. Fists end in a knock-out; knives and guns can kill either side. */
      round(c, a) {
        const s = this.s,
          k = this.c(a.to);
        if (!k) {
          a.left = 1;
          return;
        }
        if (a.r == null) {
          a.r = 0;
          a.hits = [0, 0];
          k.hold = 0;
          k.path = null;
          k.carry = null;
          k.act = {
            act: 'fight',
            to: c.id,
            foe: 1,
            phase: 'do',
            left: a.left + 4,
            with: k.weapon && (a.with !== 'fists' || (k.rel[c.id] || 0) < -60) ? k.weapon : 'fists',
            label: `Fighting ${c.name}`,
            why: 'They were attacked'
          };
          if (c.mode !== 'watch' || a.with !== 'fists')
            this.log('feud', `${c.name} attacks ${k.name}${a.with === 'fists' ? '' : ` with a ${a.with}`}.`, [c.id, k.id]);
        }
        if (a.left % 5) return;
        const far = Math.hypot(k.x - c.x, k.y - c.y) > 2.7;
        for (const [i, x, y] of [
          [0, c, k],
          [1, k, c]
        ]) {
          if (x.act?.act !== 'fight') continue;
          const w = x.act.with || 'fists',
            W = ARMS[w];
          if (far && w !== 'gun') continue;
          if (w === 'gun') {
            x.act.shot = s.t;
            if (!a.bang) {
              a.bang = 1;
              this.panic(x, y);
            }
          } else x.act.swing = s.t;
          if (
            this.rnd() >
            W.p +
              (x.traits.includes('brave') ? 0.08 : 0) +
              ((x.size || 1) - (y.size || 1)) * 0.15 -
              ((x.health ?? 100) < 40 ? 0.12 : 0)
          )
            continue;
          a.hits[i]++;
          y.hurt = s.t;
          y.health = Math.max(0, (y.health ?? 100) - W.d[0] - this.rnd() * (W.d[1] - W.d[0]));
          if (y.health <= 0) {
            if (w !== 'fists' && this.rnd() < W.dies && s.cits.length > 3) {
              const seen = s.cits.find(
                q => q !== c && q !== k && Math.abs(q.x - y.x) + Math.abs(q.y - y.y) < 7 && q.act?.aff !== 'sleep'
              );
              this.die(y, x, !!seen);
              this.remember(x, i ? `${y.name} attacked me, and I killed them.` : `I killed ${y.name} in a fight.`, 7);
              x.needs.meaning = clamp(x.needs.meaning - 40);
              this.log(
                'crime',
                i ? `${y.name} attacked ${x.name} and died in the fight.` : `${x.name} kills ${y.name} in the fight.`,
                [x.id]
              );
              if (!i) this.tryLaw(x, 'kill', `killed ${y.name}`, seen);
              if (i) x.act = null;
              else {
                c.act = a;
                a.left = 1;
              }
              return;
            }
            y.health = 8;
            a.down = i ? 'c' : 'k';
            a.left = 1;
            return;
          }
          if (y.health < 22 && this.rnd() < 0.5) {
            a.down = null;
            a.yield = i ? 'c' : 'k';
            a.left = 1;
            return;
          }
        }
      }
      panic(c, k) {
        // a gunshot is heard across town
        const s = this.s;
        this.log('crime', 'A gunshot rings out.', [c.id, k.id]);
        for (const q of s.cits) {
          if (q === c || q === k || q.carry) continue;
          const d = Math.hypot(q.x - c.x, q.y - c.y);
          if (d > 10) continue;
          q.needs.safety = clamp(q.needs.safety - 18);
          this.mark(q, 'scared');
          q.grief.arm = (q.grief.arm || 0) + 0.8;
          if (d < 7 && q.mode !== 'control' && !q.order && !this.sheltered(q) && q.act?.act !== 'fight') {
            const h = this.o(q.home);
            q.act = null;
            q.hold = 0;
            if (h && !q.traits.includes('brave'))
              this.start(q, {
                act: 'shelter',
                obj: h.id,
                x: h.x,
                y: h.y,
                label: 'Run from the gunshots',
                why: 'Someone is shooting'
              });
          }
        }
      }
      settle(c, k, a) {
        const s = this.s,
          rel = c.rel[k.id] || 0,
          [x, y] = a.hits || [0, 0],
          out = a.down || a.yield,
          win = out ? out === 'k' : x === y ? null : x > y,
          W = win === null ? null : win ? c : k,
          L = W === c ? k : c,
          how = a.with === 'fists' ? '' : ` with a ${a.with}`;
        for (const q of [c, k]) {
          q.needs.rest = clamp(q.needs.rest - 15);
          q.needs.safety = clamp(q.needs.safety - 20);
        }
        this.relate(k, c, a.with === 'fists' ? -30 : -60);
        this.relate(c, k, -12);
        k.grief.fight = (k.grief.fight || 0) + 1.5;
        if (a.with !== 'fists') k.grief.arm = (k.grief.arm || 0) + 1.5;
        if (k.act?.foe) k.act = null;
        if (W) {
          W.needs.status = clamp(W.needs.status + 15);
          L.needs.status = clamp(L.needs.status - 15);
        }
        this.remember(k, `${c.name} attacked me${how}.`, 6);
        this.mark(k, 'attacked', c.id);
        this.remember(c, `I fought ${k.name} and ${win === null ? 'nobody won' : win ? 'won' : 'lost'}.`, 4);
        this.log(
          'feud',
          !W
            ? `${c.name} and ${k.name} fight until neither can go on.`
            : a.down
              ? `${W.name} knocks ${L.name} out.`
              : a.yield
                ? `${L.name} is badly hurt and gives up against ${W.name}.`
                : `${W.name} gets the better of ${L.name}.`,
          [c.id, k.id]
        );
        if (a.forced && rel > 20) this.guilt(c, k, 'attacked');
        this.tryLaw(c, 'fight', `fought ${k.name}`);
        if (a.down) {
          c.act = null;
          L.act = { act: 'recline', phase: 'do', left: 44, label: 'Knocked out', why: `${W.name} hit them hard` };
          L.path = null;
          if (L === c) return 'down';
        }
      }
      guilt(c, k, v) {
        c.needs.meaning = clamp(c.needs.meaning - 35);
        c.needs.belonging = clamp(c.needs.belonging - 15);
        this.relate(c, k, 5);
        this.relate(k, c, -25);
        (c.sorry = c.sorry || {})[k.id] = 1;
        this.remember(c, `I ${v} ${k.name}, my friend. It did not feel like my own choice.`, 6);
        this.log('feud', `${c.name} ${v} a friend and cannot shake the guilt.`, [c.id, k.id]);
      }
    }
  );
  L.mixin(
    class {
      /* Carrying a weapon out of fear */
      weaponChoices(c, push, X) {
        const s = this.s;
        const { trait } = X;
        if (
          !c.weapon &&
          (c.grief.kill || 0) + (c.grief.fight || 0) > 2 &&
          !isChild(c) &&
          !['beast', 'bird', 'spirit'].includes(c.body) &&
          !trait('kind') &&
          !trait('pious') &&
          s.res.metal > 5 &&
          this.rnd() < 0.015
        ) {
          const r = this.resolve(c, {
            act: 'arm',
            target: '',
            with: c.money > 20 && trait('greedy') + trait('proud') + trait('timid') ? 'gun' : 'knife'
          });
          if (!r.error) push({ ...r, score: 13, why: 'They no longer feel safe' });
        }
      }
      /* Stealing from somebody */
      theftChoices(c, k, push, X) {
        const { trait, all, at, rel } = X;
        if (
          (c.money < 8 || trait('sly') || trait('greedy') || all) &&
          k.money > 6 &&
          (all || !['partner', 'child', 'parent', 'sibling'].includes(this.tie(c, k)))
        )
          push({
            ...at,
            act: 'steal',
            score:
              Math.max(0, 8 - c.money) * 0.9 +
              (trait('sly') ? 6 : 0) -
              (trait('honest') ? 30 : 0) -
              rel * 0.15 -
              7 -
              (trait('timid') ? 6 : 0) +
              (this.P.conflict.theft - 1) * 10,
            label: `Steal from ${k.name}`,
            why: c.money < 8 ? `Only ${c.money} coins left` : 'Temptation'
          });
      }
      /* When hatred turns to violence */
      violenceChoices(c, k, push, X) {
        const s = this.s;
        const { rel, trait, at, d } = X;
        if (
          rel < -45 &&
          !spared(c) &&
          !spared(k) &&
          (trait('hot-tempered') || trait('brave') || trait('proud')) &&
          !trait('kind') &&
          (c.health ?? 100) > 60 &&
          this.rnd() < (0.03 + (c.feel?.angry || 0) * 0.0005) * this.P.conflict.fights
        ) {
          const w = c.weapon && rel < -70 ? c.weapon : 'fists';
          push({
            ...at,
            act: 'fight',
            with: w,
            score: 8 + (-rel - 45) * 0.12 + (trait('hot-tempered') ? 5 : 0) - d * 0.4,
            label: `Fight ${k.name}${w === 'fists' ? '' : ` with a ${w}`}`,
            why: 'It has come to blows'
          });
        }
        if (
          rel < -78 &&
          s.cits.length > 9 &&
          !spared(c) &&
          !spared(k) &&
          !['kind', 'honest', 'timid', 'pious'].some(trait) &&
          (trait('hot-tempered') || trait('sly') || c.needs.meaning < 25) &&
          this.rnd() < 0.012 * this.P.conflict.killings
        )
          push({
            ...at,
            act: 'kill',
            with: c.weapon || 'fists',
            score: 14 + (-rel - 78) * 0.5 - d * 0.5,
            label: `Kill ${k.name}`,
            why: 'The hatred has gone too far'
          });
      }
      stole(c, a, k, X) {
        const s = this.s;
        const { rel } = X;

        const v = Math.min(k.money, 5 + this.ri(6));
        k.money -= v;
        c.money += v;
        const seen = this.witness(c) || this.bark(c);
        s.stats.crimes++;
        k.grief.steal = (k.grief.steal || 0) + 1;
        this.remember(
          k,
          seen || this.rnd() < 0.4 ? `${c.name} stole ${v} coins from me.` : `Someone stole ${v} coins from me.`,
          4
        );
        this.remember(c, `I took ${v} coins from ${k.name}.`, 3);
        k.needs.safety = clamp(k.needs.safety - 25);
        if (seen) {
          this.relate(k, c, -35);
          this.log('crime', `${c.name} steals ${v} coins from ${k.name}, and ${seen === k ? k.name : seen.name} sees it.`, [
            c.id,
            k.id
          ]);
        } else this.log('crime', `${v} coins go missing from ${k.name}. Nobody saw who took them.`, [k.id]);
        a.seen = !!seen;
        this.mark(k, 'robbed', seen ? c.id : null);
        (c.sorry = c.sorry || {})[k.id] = 1;
        if (a.forced && rel > 10) this.guilt(c, k, 'stole from');
        this.tryLaw(c, 'steal', `stole from ${k.name}`, seen);
      }
      armed(c, a, k, X) {
        const s = this.s;
        const { add } = X;

        const W = ARMS[a.with];
        if (s.res.metal >= W.metal && c.money >= W.coins) {
          s.res.metal -= W.metal;
          c.money -= W.coins;
          s.treasury += W.coins;
          this.book('sales', W.coins);
          c.weapon = a.with;
          add('safety', 12);
          this.remember(c, `I got myself a ${a.with}.`, 4);
          const w = this.witness(c);
          if (w) {
            this.remember(w, `${c.name} carries a ${a.with} now.`, 3);
            w.grief.arm = (w.grief.arm || 0) + 0.6;
          }
          this.log('crime', `${c.name} gets hold of a ${a.with}.`, [c.id]);
          this.tryLaw(c, 'arm', `carried a ${a.with}`, w);
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
