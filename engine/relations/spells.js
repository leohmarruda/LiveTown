/* LiveTown, the truth well and the love potion. Rules reach them through `does` in this theme's module.js.
   The potion makes somebody moon after another. While it lasts, `romance` is false between the two, so it can
   never make them a couple or anything more (decisions.md, ADR-010). */
import { DAY, romance, isChild, clamp, firstName as first } from '../core/tables.js';
import { mixin } from '../core/sim.js';

const PET_THOUGHTS = [
  'That hat looked tasty.',
  'I know where the cook keeps the good scraps.',
  'I only pretend not to know my name.',
  'I was here before this town, in a way.',
  'Somebody buried something by the well.'
];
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
    /* What somebody is keeping to themselves, as the crown hears it. `w` is how much of a surprise it is: the higher,
       the likelier it is to be the one heard. Plain liking and disliking are common in any town, so they weigh little. */
    secretsOf(a, b) {
      const s = this.s,
        B = first(b),
        L = [],
        add = (kind, w, thought, gasp, after, feel = 0) => L.push({ kind, w, thought, gasp, after, feel }),
        who = id => {
          const k = id === a.id ? null : this.c(id);
          return id === a.id ? 'me' : k ? first(k) : null;
        };
      const hidden = this.lovers(b).find(k => this.secret(b, k));
      if (hidden) {
        const betrayed = b.partner === a.id;
        add('affair', 20, `${B} is secretly seeing ${betrayed || hidden !== a ? first(hidden) : 'me'}`, 'No!',
          betrayed ? 'All this time, and I had no idea.' : hidden === a ? 'So it is not only in my head.' : 'I was not supposed to know that.',
          betrayed ? -40 : -6);
      }
      if (b.spells?.smitten?.on === a.id) add('potion', 15, `${B} is only mad about me because of a potion`, 'A potion?!', 'So none of it was real.');
      const crush = b.crush && who(b.crush.id);
      if (crush) add('crush', 12, `${B} has been quietly in love with ${crush}`, 'Oh my!', crush === 'me' ? 'Me! What do I do with that?' : 'Does anybody else know?', crush === 'me' ? 8 : 0);
      if (b.expecting) add('baby', 12, `${B} is expecting a child and keeps counting the days`, 'A baby!', 'I must not be the one to tell.', 4);
      /* what they did, or saw, and have not forgotten */
      const done = [...b.mem].reverse().find(m => !m.item && /^I (stole|took \d+ coins|took food|set fire|ran over|saw .* does not know|told .*(lie|not true))/.test(m.text));
      if (done) add('deed', 11, `${B} is going over it again: “${done.text}”`, 'What!', 'And they walk around as if nothing happened.', -6);
      const fright = b.trauma?.find(t => t.who != null && who(t.who));
      if (fright) add('fear', 9, `${B} is still frightened of ${who(fright.who)}`, 'Frightened?', who(fright.who) === 'me' ? 'Of me. I never saw it.' : 'They hide it so well.');
      if (b.debt > 0) add('debt', 7, `${B} owes ${b.debt} coins and lies awake over it`, 'Oh dear.', 'They never said a word.', 3);
      if (b.money <= 2) add('broke', 6, `${B} has hardly a coin left and is hiding it`, 'Nothing at all?', 'And still they smile at the market.', 5);
      else if (b.money >= 60) add('rich', 7, `${B} is sitting on ${b.money} coins and counts them at night`, 'So much!', 'They always say times are hard.', -6);
      if (b.sorrow > 0.3) add('grief', 7, `${B} cries when nobody is looking`, 'Oh.', 'I should sit with them.', 8);
      if (b.sick?.v > 5 && b.sick.v <= 28) add('ill', 9, `${B} is feeling ill and has told nobody`, 'Wait!', 'Someone should make them rest.', 3);
      if (b.belief) add('belief', 8, `${B} has quietly made up their mind: “${b.belief}”`, 'Is that so?', 'I would never have said they thought that.');
      const muse = [...(b.muse || [])].reverse().find(m => !m.item && m.kind === 'idea');
      if (muse) add('muse', 8, `${B} keeps turning over an idea: “${muse.text}”`, 'Well!', 'There is more going on in that head than I knew.', 4);
      if (b.ambition) add('dream', 2, `${B} dreams of one thing only: to ${b.ambition.toLowerCase()}`, 'Really?', 'I took them for someone content with things.', 3);
      for (const p of s.pets.slice(0, 40)) {
        const name = p.name;
        add('pet', 2 / s.pets.length, `${name} the ${p.kind} is thinking: “${this.one(PET_THOUGHTS)}”`, 'Even the animals!', 'I will never look at them the same way.');
      }
      const mine = b.rel[a.id] || 0,
        worst = s.cits.filter(c => c !== a && c !== b && (b.rel[c.id] || 0) <= -30).sort((p, q) => b.rel[p.id] - b.rel[q.id])[0];
      if (mine >= 40) add('fond', 1, `${B} is very fond of me`, 'Oh!', 'I never guessed. That warms me.', 12);
      else if (mine <= -20) add('dislike', 0.3, `${B} cannot stand me`, 'What?!', 'What did I ever do to deserve that?', -15);
      if (worst) add('loathes', 0.2, `${B} secretly loathes ${first(worst)}`, 'Really?!', 'And they smile at each other every day.', -4);
      const need = Object.keys(b.needs).sort((p, q) => b.needs[p] - b.needs[q])[0];
      add('longing', 0.3, `${B} is longing for ${need}`, 'Huh!', 'You would never know it to look at them.', 4);
      return L;
    }
    /* The crown of thoughts: one mind every few hours, anybody's in town. What is learnt changes what the wearer
       feels, and each change is noted, so that taking the crown off can take it back. A shock may be enough to make
       them give it up, and too much bad news, or too many days, always is. */
    readMind(a, item) {
      const s = this.s;
      if (s.t < item.next || a.act?.aff === 'sleep') return;
      item.next = s.t + 36;
      if (item.bad >= 3 || s.t - item.since >= 5 * DAY) return void this.giveUp(a, item);
      const others = s.cits.filter(c => c !== a && this.partaker(c) && !isChild(c));
      if (!others.length) return;
      const fresh = others.filter(c => !item.learned[c.id]),
        // five minds are tried, no kind of news comes again within three, and the more surprising is the likelier
        told = item.told || (item.told = []),
        all = [0, 1, 2, 3, 4].flatMap(() => {
          const b = this.one(fresh.length ? fresh : others);
          return this.secretsOf(a, b).map(x => ({ ...x, b }));
        }),
        unheard = all.filter(x => !told.slice(-3).includes(x.kind) && !a.mem.some(m => m.text === `${x.thought}.`)),
        pool = unheard.length ? unheard : all;
      let pick = this.rnd() * pool.reduce((sum, x) => sum + x.w, 0);
      const news = pool.find(x => (pick -= x.w) <= 0) || pool[pool.length - 1],
        { b, thought, gasp, after, feel, kind } = news;
      told.push(kind);
      if (told.length > 20) told.shift();
      const note = item.learned[b.id] || (item.learned[b.id] = { rel: 0, trust: 0 }),
        rel = a.rel[b.id] || 0,
        trust = this.trust(a, b);
      if (feel) this.relate(a, b, feel);
      note.rel += (a.rel[b.id] || 0) - rel;
      note.trust += this.trust(a, b) - trust;
      this.remember(a, `${thought}.`, Math.abs(feel) >= 15 ? 8 : 5);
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
      if (feel <= -6 && this.rnd() < 0.4) this.giveUp(a, item);
    }
    /* Enough: the wearer puts it down where they stand, for somebody else to find */
    giveUp(a, item) {
      this.takeOff(item);
      this.bubble(a, 'I don’t want this. Let somebody else have it.', 60);
      this.log('rule', `${first(a)} leaves the ${item.name} lying there.`, [a.id]);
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
