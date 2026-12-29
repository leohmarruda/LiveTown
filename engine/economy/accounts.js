/* LiveTown, the town's accounts, and fines as part of the economy. */
(root => {
  'use strict';
  const L = root.LG,
    { clamp, isChild } = L;
  const HARMS = ['steal', 'fight', 'kill', 'runover', 'lie', 'argue']; // deeds with somebody on the other side
  L.mixin(
    class {
      /* Every coin that reaches or leaves the treasury is noted by kind: more than nothing came in, less than nothing went out */
      book(kind, v) {
        if (!v) return;
        const B = this.s.books || (this.s.books = { now: {}, last: {} });
        B.now[kind] = (B.now[kind] || 0) + v;
      }
      closeBooks() {
        const B = this.s.books || (this.s.books = { now: {}, last: {} });
        B.last = B.now;
        B.now = {};
      }
      harmed(c, act) {
        return HARMS.includes(act) && c.act?.to != null && this.c(c.act.to) !== c ? c.act.to : null;
      }
      /* What an expected fine is worth to this person: heavy for the poor, light for the rich, and lighter still if nobody keeps order */
      fineRisk(c, l) {
        if (l.pen !== 'pay a fine') return 4;
        return Math.min(12, (l.fine / (this.purse(c) + 4)) * 9) * (this.guards().length ? 1 : 0.5);
      }
      /* The household pays what it can. The person who was harmed gets a share, the town the rest, and what is missing becomes debt. */
      payFine(c, l, why, harmed) {
        const s = this.s,
          w = harmed != null ? this.c(harmed) : null;
        this.draw(c, l.fine);
        const paid = Math.min(c.money, l.fine),
          share = w && w !== c && w.home !== c.home ? Math.floor(paid * this.P.law.restitution) : 0,
          owed = l.fine - paid;
        c.money -= paid;
        if (share) {
          w.money += share;
          this.remember(w, `I got ${share} coins, because ${c.name} ${why}.`, 4);
          this.relate(w, c, 4);
        }
        s.treasury += paid - share;
        this.book('fines', paid - share);
        s.stats.fines += paid;
        l.raised = (l.raised || 0) + paid;
        if (owed > 0) c.debt = (c.debt || 0) + owed;
        this.log(
          'law',
          `${c.name} ${why} and ${paid ? `paid a fine of ${paid}` : `cannot pay the fine of ${l.fine}`}${share ? `; ${share} of it goes to ${w.name}` : ''}${owed ? (paid ? `. ${owed} more must be paid from what they earn` : ', and must pay it from what they earn') : ''}.`,
          w ? [c.id, w.id] : [c.id]
        );
        this.remember(
          c,
          owed ? `I was fined ${l.fine} because I ${why}, and I still owe ${owed}.` : `I was fined ${l.fine} because I ${why}.`,
          owed ? 5 : 3
        );
        if (c.load != null) c.stress = clamp((c.stress || 0) + (paid > 6 ? 4 : 2) + (owed ? 6 : 0));
      }
      /* Somebody has earned v coins: part of it goes to an unpaid fine */
      workOff(c, v) {
        if (!(c.debt > 0) || v <= 0) return;
        const n = Math.min(c.debt, c.money, Math.max(1, Math.round(v * this.P.law.garnish)));
        if (!this.P.law.garnish || n <= 0) return;
        c.money -= n;
        c.debt -= n;
        this.s.treasury += n;
        this.s.stats.fines += n;
        this.book('fines', n);
        if (!c.debt) {
          delete c.debt;
          this.remember(c, 'My fine is paid at last.', 4);
        }
      }
    }
  );
  L.checkAccounts = s => {
    const ok = o =>
      o && typeof o === 'object' && Object.entries(o).every(([k, v]) => /^[a-z ]{1,24}$/.test(k) && Number.isFinite(v));
    if (s.books && !(ok(s.books.now) && ok(s.books.last))) delete s.books;
    for (const c of s.cits) if (c.debt != null && !(Number.isInteger(c.debt) && c.debt > 0 && c.debt < 1000)) delete c.debt;
  };
})(typeof window !== 'undefined' ? window : globalThis);
