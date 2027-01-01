/* LiveTown, the truth well and the love potion. Rules reach them through `does` in this theme's module.js.
   The potion makes somebody moon after another. While it lasts, `romance` is false between the two, so it can
   never make them a couple or anything more (decisions.md, ADR-010). */
import { DAY, romance, isChild, clamp, firstName as first } from '../core/tables.js';
import { mixin } from '../core/sim.js';

mixin(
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
    /* The crown of thoughts: one mind every few hours, anybody's in town. What is learnt changes what the wearer
       feels, and each change is noted, so that taking the crown off can take it back. Too much bad news, or too
       many days, and they take it off themselves. */
    readMind(a, item) {
      const s = this.s;
      if (s.t < item.next || a.act?.aff === 'sleep') return;
      item.next = s.t + 36;
      if (item.bad >= 3 || s.t - item.since >= 5 * DAY) return void this.takeOff(item);
      const others = s.cits.filter(c => c !== a && this.partaker(c) && !isChild(c));
      if (!others.length) return;
      const fresh = others.filter(c => !item.learned[c.id]),
        b = this.one(fresh.length ? fresh : others),
        hidden = this.lovers(b).find(k => this.secret(b, k)),
        mine = b.rel[a.id] || 0,
        worst = others.filter(c => c !== b && (b.rel[c.id] || 0) <= -30).sort((p, q) => b.rel[p.id] - b.rel[q.id])[0];
      let thought,
        gasp, // the surprise
        after, // and what they make of it
        feel = 0,
        weight = 5;
      if (hidden) {
        const betrayed = b.partner === a.id;
        thought = `${first(b)} is secretly seeing ${betrayed || hidden !== a ? first(hidden) : 'me'}`;
        feel = betrayed ? -40 : -6;
        gasp = 'No!';
        after = betrayed ? 'All this time, and I had no idea.' : hidden === a ? 'So it is not only in my head.' : 'I was not supposed to know that.';
        weight = 8;
      } else if (b.spells?.smitten?.on === a.id) {
        thought = `${first(b)} is only mad about me because of a potion`;
        gasp = 'A potion?!';
        after = 'So none of it was real.';
      } else if (mine >= 40) {
        thought = `${first(b)} is very fond of me`;
        feel = 12;
        gasp = 'Oh!';
        after = 'I never guessed. That warms me.';
      } else if (mine <= -20) {
        thought = `${first(b)} cannot stand me`;
        feel = -15;
        gasp = 'What?!';
        after = 'What did I ever do to deserve that?';
      } else if (worst) {
        thought = `${first(b)} secretly loathes ${first(worst)}`;
        feel = -4;
        gasp = 'Really?!';
        after = 'And they smile at each other every day.';
      } else {
        const need = Object.keys(b.needs).sort((p, q) => b.needs[p] - b.needs[q])[0];
        thought = `${first(b)} is longing for ${need}`;
        feel = 4;
        gasp = 'Huh!';
        after = 'You would never know it to look at them.';
      }
      const note = item.learned[b.id] || (item.learned[b.id] = { rel: 0, trust: 0 }),
        rel = a.rel[b.id] || 0,
        trust = this.trust(a, b);
      if (feel) this.relate(a, b, feel);
      note.rel += (a.rel[b.id] || 0) - rel;
      note.trust += this.trust(a, b) - trust;
      this.remember(a, `${thought}.`, weight);
      a.mem[a.mem.length - 1].item = item.id;
      this.bubble(a, `${gasp} ${thought}! ${after}`, 40);
      this.muse(a, 'thought', `${thought}. ${after}`);
      a.muse[a.muse.length - 1].item = item.id;
      this.log('rule', `Under the ${item.name}, ${first(a)} learns that ${thought}.`, [a.id, b.id]);
      if (feel <= -15) {
        item.bad++;
        this.bubble(b, 'How do you know that?!');
        this.relate(b, a, -6); // being read is not forgiven, crown or no crown
      }
    }
    forgetMinds(a, item) {
      a.mem = a.mem.filter(m => m.item !== item.id);
      if (a.muse) a.muse = a.muse.filter(m => m.item !== item.id);
      for (const [id, note] of Object.entries(item.learned)) {
        if (note.rel) a.rel[id] = clamp((a.rel[id] || 0) - note.rel, -100, 100);
        if (note.trust) this.trusting(a, this.c(+id) || { id: +id }, -note.trust);
      }
      if (item.learned[a.madAt]?.rel < 0) delete a.madAt;
      this.bubble(a, 'What was I just thinking about?', 60);
      this.remember(a, `I wore the ${item.name} and cannot remember what it showed me.`, 6);
      this.log('rule', `${first(a)} takes off the ${item.name}, and everything it showed them is gone.`, [a.id]);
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
