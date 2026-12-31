/* LiveTown, the truth well and the love potion. Rules reach them through `does` in this theme's module.js.
   The potion makes somebody moon after another. While it lasts, `romance` is false between the two, so it can
   never make them a couple or anything more (decisions.md, ADR-010). */
(root => {
  'use strict';
  const L = root.LG,
    { DAY, romance, isChild } = L;
  const first = c => c.name.split(' ')[0];
  L.mixin(
    class {
      /* What the one person with the strongest view of you thinks */
      lookInTheWell(a) {
        const b = this.s.cits
          .filter(c => c !== a && this.partaker(c))
          .sort((p, q) => Math.abs(q.rel[a.id] || 0) - Math.abs(p.rel[a.id] || 0))[0];
        if (!b) return false;
        const v = b.rel[a.id] || 0,
          potion = b.spells?.smitten?.on === a.id,
          says = potion
            ? 'is only mad about me because of a potion'
            : v >= 60
              ? 'adores me'
              : v >= 25
                ? 'likes me'
                : v > -10
                  ? 'does not care about me'
                  : v > -40
                    ? 'dislikes me'
                    : 'cannot stand me';
        this.spell(a, 'truth', { on: b.id, v: potion ? -30 : v });
        this.bubble(a, `${first(b)} ${says}!`, 60);
        this.remember(a, `The well showed me that ${first(b)} ${says}.`, 7);
        this.log('rule', `${first(a)} looks into the truth well and sees that ${first(b)} ${says}.`, [a.id, b.id]);
        return true;
      }
      stepTruth() {
        for (const a of this.s.cits) {
          const t = a.spells?.truth;
          if (!t) continue;
          delete a.spells.truth;
          const b = this.c(t.on);
          if (!b) continue;
          const go = label => this.start(a, { act: 'follow', to: b.id, x: Math.round(b.x), y: Math.round(b.y), label, why: 'What the well showed' }, true);
          if (t.v >= 25) {
            go(`Running to ${first(b)}`);
            this.relate(a, b, 10);
          } else if (t.v <= -10) {
            go(`Confronting ${first(b)}`);
            this.relate(a, b, -14);
            this.bubble(b, 'Who told you that?');
          }
        }
      }
      slipPotion(a) {
        if (!this.partaker(a) || isChild(a)) return false;
        const b = this.s.cits
          .filter(c => c !== a && this.partaker(c) && romance(a, c) && a.partner !== c.id && !c.spells?.smitten)
          .sort((p, q) => this.bond(a, q).a - this.bond(a, p).a || (a.rel[q.id] || 0) - (a.rel[p.id] || 0))[0];
        if (!b) return false;
        this.spell(b, 'smitten', { on: a.id, until: this.s.t + DAY, next: this.s.t + 1 });
        this.bubble(b, `${first(a)}… ♥`, 50);
        this.log('rule', `${first(a)} slips a love potion to ${first(b)}.`, [a.id, b.id]);
        return true;
      }
      stepSmitten() {
        const s = this.s;
        for (const b of s.cits) {
          const m = b.spells?.smitten;
          if (!m) continue;
          const a = this.c(m.on);
          if (!a || s.t >= m.until) {
            delete b.spells.smitten;
            if (b.act?.act === 'follow' && b.act.to === m.on) b.act = null;
            if (!a) continue;
            this.bubble(b, 'What came over me?!', 60);
            this.remember(b, `${first(a)} did something to me. I made a fool of myself.`, 8);
            this.relate(b, a, -18);
            this.log('rule', `The potion wears off, and ${first(b)} is mortified.`, [b.id, a.id]);
            continue;
          }
          if (s.t < m.next || b.act?.aff === 'sleep') continue;
          m.next = s.t + 14;
          if (Math.hypot(a.x - b.x, a.y - b.y) > 2.5) {
            this.start(b, { act: 'follow', to: a.id, x: Math.round(a.x), y: Math.round(a.y), label: `Trailing after ${first(a)}`, why: 'They cannot think of anything else' }, true);
            this.bubble(b, `Wait for me, ${first(a)}!`);
            continue;
          }
          if (b.money >= 1 && this.rnd() < 0.2) {
            b.money -= 1;
            a.money += 1;
            this.bubble(b, 'I brought you this! ♥');
            this.log('rule', `${first(b)} gives ${first(a)} a present, unable to stop smiling.`, [b.id, a.id]);
          } else this.bubble(b, this.one(['You are wonderful ♥', 'Did you miss me? ♥', 'I wrote you a song! ♥']));
          const p = this.c(b.partner);
          if (p && p !== a && Math.hypot(p.x - b.x, p.y - b.y) <= 8) {
            this.emote(p, 'jealousy', a, 30);
            this.relate(p, a, -8);
            this.bubble(p, 'What are you doing?!');
          }
        }
      }
    }
  );
})(typeof window !== 'undefined' ? window : globalThis);
