/* LiveTown, interface: compass, sound button and speech bubbles. */
(() => {
  'use strict';
  const App = window.LGAPP;

  const { L, $, esc, S, live, tabsUI, panel } = App;

  function sp() {
    document.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sp === App.speed));
  }
  function meet(id, z) {
    const p = S()
      .s.pets.concat(S().s.wild || [])
      .find(p => p.id === +id);
    if (!p) return;
    App.selPet = p.id;
    App.sel = null;
    App.selObj = null;
    App.tab = 'person';
    tabsUI();
    panel(true);
    $('panel').scrollTop = 0;
    App.view && App.view.focus(p.x, p.y, z || Math.min(App.view.zoom, 12));
  }
  function follow(id, z) {
    const c = S().c(+id);
    if (!c) return;
    App.sel = c.id;
    App.selPet = null;
    App.selObj = null;
    App.tab = 'person';
    tabsUI();
    panel(true);
    App.view && App.view.focus(c.x, c.y, z || Math.min(App.view.zoom, 14));
  }

  /* ---------- loop ---------- */
  function sndUI() {
    const m = LGSound.muted,
      b = $('snd');
    b.setAttribute('aria-pressed', m);
    b.setAttribute('aria-label', m ? 'Sound is off. Turn it on' : 'Sound is on. Mute it');
    b.title = m ? 'Turn sound on' : 'Mute';
    $('snd-w').style.display = m ? 'none' : '';
    $('snd-x').style.display = m ? '' : 'none';
  }
  sndUI();
  function roseUI() {
    const f = ['north-west', 'south-west', 'south-east', 'north-east'],
      i = ((Math.round((App.view.azTo / Math.PI) * 2 - 0.5) % 4) + 4) % 4;
    $('rose').setAttribute(
      'aria-label',
      `Compass: looking ${['north-west', 'north-east', 'south-east', 'south-west'][i]}. Turn the view 90 degrees`
    );
  }
  // The compass lies on the ground plane: a brass-rimmed dial seen at an angle, with a raised, faceted star
  function drawRose(deg) {
    const cv = $('rosec'),
      S0 = 116,
      k = Math.min(3, devicePixelRatio || 1);
    if (cv.width !== Math.round(S0 * k)) cv.width = cv.height = Math.round(S0 * k);
    const g = cv.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, S0, S0);
    const a = (deg * Math.PI) / 180,
      C = Math.cos(a),
      Z = Math.sin(a),
      T = 0.9,
      ct = Math.cos(T),
      st = Math.sin(T),
      R = 47,
      raw = (x, y, z) => {
        const w = 1 / (1 - y * st * 0.2 - z * ct * 0.2);
        return [S0 / 2 + x * R * w, 60 + (y * ct - z * st) * R * w];
      },
      P = (x, y, z = 0) => raw(x * C - y * Z, x * Z + y * C, z);
    const ring = (r, z) => {
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const t = (i / 30) * Math.PI,
            p = raw(Math.cos(t) * r, Math.sin(t) * r, z);
          i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
        }
        g.closePath();
      },
      lin = (...c) => {
        const q = g.createLinearGradient(8, 20, S0 - 8, 96);
        c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x));
        return q;
      };
    g.save();
    g.shadowColor = 'rgba(12,8,24,.45)';
    g.shadowBlur = 9 * k;
    g.shadowOffsetY = 5 * k;
    ring(1, -0.2);
    g.fillStyle = '#5d3f17';
    g.fill();
    g.restore();
    for (let z = -0.2; z < 0; z += 0.02) {
      ring(1, z);
      g.fillStyle = z > -0.05 ? lin('#e8c67c', '#8a6128') : lin('#b98a41', '#6d4a1c', '#4f3412');
      g.fill();
    }
    ring(1, 0);
    g.fillStyle = lin('#fff0c4', '#d9ad5d', '#f3d38c', '#9a6d2d');
    g.fill();
    ring(0.87, 0);
    g.fillStyle = '#6d4a1c';
    g.fill();
    ring(0.85, -0.03);
    g.fillStyle = lin('#1d2a48', '#2f4470', '#1a2440');
    g.fill();
    for (let i = 0; i < 32; i++) {
      const t = (i / 16) * Math.PI,
        big = i % 4 === 0,
        p = P(Math.cos(t) * 0.82, Math.sin(t) * 0.82),
        q = P(Math.cos(t) * (big ? 0.75 : 0.78), Math.sin(t) * (big ? 0.75 : 0.78));
      g.beginPath();
      g.moveTo(...p);
      g.lineTo(...q);
      g.strokeStyle = big ? '#f3d9a0' : '#f3d9a077';
      g.lineWidth = big ? 1.5 : 0.8;
      g.stroke();
    }
    const F = [],
      star = (n0, len, w, top, col) => {
        for (let i = 0; i < 4; i++) {
          const t = ((i + n0) * Math.PI) / 2 - Math.PI / 2,
            tip = [Math.cos(t) * len, Math.sin(t) * len, 0];
          for (const s of [-1, 1]) {
            const u = t + (s * Math.PI) / 4,
              side = [Math.cos(u) * w, Math.sin(u) * w, 0],
              nx = Math.cos(t + s * 1.35),
              ny = Math.sin(t + s * 1.35),
              X = nx * C - ny * Z,
              Y = nx * Z + ny * C,
              li = Math.max(0, Math.min(1, 0.5 - X * 0.34 - Y * 0.36));
            F.push({ n0, y: tip[0] * Z + tip[1] * C, pts: [[0, 0, top], tip, side], c: col(i, li) });
          }
        }
      };
    const mix = (d, l) => t => `rgb(${d.map((v, i) => Math.round(v + (l[i] - v) * t)).join()})`,
      brass = mix([110, 74, 26], [240, 205, 130]),
      ivory = mix([168, 160, 152], [255, 251, 240]),
      red = mix([128, 22, 20], [255, 104, 82]);
    star(0.5, 0.4, 0.13, 0.1, (i, t) => brass(t));
    star(0, 0.56, 0.15, 0.22, (i, t) => (i ? ivory : red)(t));
    g.save();
    g.fillStyle = 'rgba(5,8,20,.35)';
    for (const f of F) {
      g.beginPath();
      f.pts.forEach((p, i) => {
        const q = P(p[0], p[1], 0);
        g[i ? 'lineTo' : 'moveTo'](q[0] + 1.5, q[1] + 3);
      });
      g.fill();
    }
    g.restore();
    F.sort((p, q) => q.n0 - p.n0 || p.y - q.y);
    for (const f of F) {
      g.beginPath();
      f.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p)));
      g.closePath();
      g.fillStyle = f.c;
      g.strokeStyle = f.c;
      g.lineWidth = 0.5;
      g.fill();
      g.stroke();
    }
    {
      const p = P(0, 0, 0.23),
        q = g.createRadialGradient(p[0] - 1.2, p[1] - 1.2, 0.3, p[0], p[1], 4);
      q.addColorStop(0, '#fff6d8');
      q.addColorStop(1, '#a87832');
      g.beginPath();
      g.arc(p[0], p[1], 3.4, 0, 7);
      g.fillStyle = q;
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [
      ['N', 0, -1],
      ['E', 1, 0],
      ['S', 0, 1],
      ['W', -1, 0]
    ].forEach(([t, x, y]) => {
      const p = P(x * 0.63, y * 0.6, -0.05),
        f = 1 + (x * Z + y * C) * 0.14;
      g.font = `800 ${(t === 'N' ? 16 : 14) * f}px Gabarito, sans-serif`;
      g.fillStyle = 'rgba(5,8,20,.6)';
      g.fillText(t, p[0], p[1] + 1.2);
      g.fillStyle = t === 'N' ? '#ff8a72' : '#fdf3dc';
      g.fillText(t, p[0], p[1]);
    });
    {
      ring(0.85, 0);
      g.save();
      g.clip();
      const q = g.createLinearGradient(20, 26, 66, 84);
      q.addColorStop(0, 'rgba(255,255,255,.2)');
      q.addColorStop(0.45, 'rgba(255,255,255,.03)');
      q.addColorStop(0.46, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, S0, S0);
      g.restore();
    } // a little glass
  }
  new ResizeObserver(() => $('stage').style.setProperty('--dh', $('dock').offsetHeight + 'px')).observe($('dock'));
  document.fonts?.ready.then(() => (App.roseA = null));
  App.roseA = null;
  App.last = 0;
  App.slow = 0;
  App.tickN = '';
  let pool = [];

  function bubs() {
    $('over').innerHTML = '';
    pool = Array.from({ length: 16 }, () => {
      const d = document.createElement('div');
      d.className = 'bub';
      d.hidden = true;
      $('over').append(d);
      return d;
    });
  }
  function overlay() {
    const sim = S(),
      s = sim.s,
      items = [],
      now = performance.now(),
      sc = sim.c(App.sel);
    // what somebody under a rule is saying, over every head, not only the chosen one
    for (const c of s.cits) {
      const b = c.bubble,
        crown = c.spells?.crown;
      if (c === sc || (!(b && b.until > s.t) && !crown)) continue;
      items.push([
        c.px + (c.x - c.px) * App.acc,
        c.py + (c.y - c.py) * App.acc,
        1.2 * (c.size || 1) + 0.15,
        crown ? '♛' : '',
        b && b.until > s.t ? b.text : '',
        1
      ]);
    }
    if (sc) {
      const y = App.says[sc.id],
        fresh = y && now - y.at < 14000 && (y.say || y.thought),
        mu =
          !fresh && sc.muse?.length && s.t - sc.muse[sc.muse.length - 1].t < 14
            ? '“' + sc.muse[sc.muse.length - 1].text + '”'
            : '';
      items.push([
        sc.px + (sc.x - sc.px) * App.acc,
        sc.py + (sc.y - sc.py) * App.acc,
        1.2 * (sc.size || 1) + 0.15,
        sc.name,
        sc.bubble?.until > s.t ? sc.bubble.text : fresh ? (y.say && c1(y.say)) || c1(y.thought) : mu ? c1(mu) : sc.act?.label || '',
        0
      ]);
    }
    for (const o of s.objs) {
      if (items.length > 4) break;
      if (o.fire || o.status === 'site' || o.id === App.selObj || (live(o) && s.t - o.last < 2 && 0))
        items.push([
          o.x + o.card.size / 2 - 0.5,
          o.y + o.card.size / 2 - 0.5,
          o.status === 'site' ? 1.7 : Math.max(...o.card.parts.map(p => p.y + p.s[1])) + 0.4,
          '',
          o.card.name +
            (o.fire
              ? ' is burning'
              : o.status === 'site'
                ? o.wait
                  ? `: needs ${o.wait.join(', ')}`
                  : `: ${Math.round(o.prog * 100)}%`
                : ''),
          1
        ]);
    }
    const sp = App.selPet && (s.pets.find(p => p.id === App.selPet) || (s.wild || []).find(p => p.id === App.selPet));
    if (sp)
      items.push([
        sp.px + (sp.x - sp.px) * App.acc,
        sp.py + (sp.y - sp.py) * App.acc,
        (sp.z || 0) + ({ cow: 1.15, bear: 1.2, wolf: 0.9, fox: 0.75 }[sp.kind] || 0.6),
        sp.name || L.cap(sp.kind),
        sp.name ? sim.petDoing(sp) : sim.wildDoing(sp),
        0
      ]);
    for (const p of s.pets || [])
      if (items.length < 5 && p !== sp && p.st !== 'sleep' && s.t - (p.bark ?? -99) < 5)
        items.push([
          p.px + (p.x - p.px) * App.acc,
          p.py + (p.y - p.py) * App.acc,
          0.6,
          '',
          p.st === 'fight' ? 'Grrr!' : 'Woof!',
          1
        ]);
    for (const e of s.events || [])
      if (e.card.reach === 'path' && items.length < 5)
        items.push([e.x, e.y, e.card.look === 'tornado' ? 6 : 3.4, '', e.card.name, 1]);
    if (App.job && S() === App.job.sim && App.job.site && items.length < 5)
      items.push([
        App.job.site[0] + 0.5,
        App.job.site[1] + 0.5,
        1.9,
        '',
        App.job.name || `${App.job.c.name.split(' ')[0]}’s idea`,
        1
      ]);
    pool.forEach((d, i) => {
      const m = items[i];
      d.hidden = !m;
      if (!m) return;
      const p = App.view.screen(m[0], m[1], m[2]),
        h = (m[3] ? `<b>${esc(m[3])}</b>` : '') + esc(m[4]);
      d.className = 'bub' + (m[5] ? ' tag' : '');
      if (d._h !== h) {
        d._h = h;
        d.innerHTML = h;
      }
      d.style.transform = `translate(${Math.round(p[0])}px,${Math.round(p[1])}px) translate(-50%,-100%)`;
    });
  }
  const c1 = t => (t && t.length > 110 ? t.slice(0, 108) + '…' : t);
  Object.assign(App, { sp, meet, follow, sndUI, roseUI, drawRose, bubs, overlay });
})();
