/* LiveTown, graphics: rain, snow, wind and events. */
(() => {
  'use strict';
  const T = window.THREE,
    L = window.LG,
    V = window.LGView,
    { PARTS, DAY } = L;

  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  V.mixin(
    class {
      /* Weather: everything eases from one kind to the next */
      weather(dt) {
        const m = this.sim,
          s = m.s,
          k = m.sky,
          cold = m.temp < 1,
          ev = (s.events || []).some(e => ['storm', 'blizzard', 'flood', 'tornado'].includes(e.card.look)),
          W = {
            rain: k === 'rain' ? 0.75 : k === 'storm' && !cold ? 1 : 0,
            snow: k === 'snow' ? 0.7 : k === 'storm' && cold ? 1 : 0,
            leaf: k === 'wind' && !(s.card.climate === 'temperate' && m.season > 1) ? 0.8 : 0, // pollen or dust; none in autumn and winter
            petal: ((m.season === 0 && s.card.climate === 'temperate') || s.card.weather === 'petals') && k === 'sunny' ? 0.8 : 0
          },
          blow = { wind: 5.5, storm: 6, rain: 1.2, snow: 0.8 }[k] || 0.5;
        if (ev) W.rain = W.snow = 0;
        this.blow = (this.blow ?? blow) + (blow - (this.blow ?? blow)) * Math.min(1, dt);
        const still = this.reduced ? 0 : 1,
          wrap = (v, r) => (v > r ? v - 2 * r : v < -r ? v + 2 * r : v);
        for (const n in this.fall) {
          const g = this.fall[n],
            M = g.material;
          M.opacity += (W[n] * (n === 'rain' ? 0.55 : 0.9) - M.opacity) * Math.min(1, dt * 1.6);
          g.visible = M.opacity > 0.03;
          if (!g.visible) continue;
          const P = g.geometry.attributes.position,
            a = P.array,
            v = { rain: 15, snow: 1.5, leaf: 0.7, petal: 0.8 }[n],
            sx = this.blow * (n === 'rain' ? 0.7 : n === 'snow' ? 0.9 : 1) + (n === 'petal' ? 0.4 : 0);
          if (n === 'rain') {
            const p = this.drops,
              tx = (sx / v) * 0.6;
            for (let i = 0; i < 520; i++) {
              p[i * 3 + 1] -= v * dt * still * (1 + (i % 5) * 0.06);
              p[i * 3] = wrap(p[i * 3] + sx * dt * still, 13);
              if (p[i * 3 + 1] < 0) p[i * 3 + 1] += 12;
              a[i * 6] = p[i * 3];
              a[i * 6 + 1] = p[i * 3 + 1];
              a[i * 6 + 2] = p[i * 3 + 2];
              a[i * 6 + 3] = p[i * 3] - tx;
              a[i * 6 + 4] = p[i * 3 + 1] + 0.6;
              a[i * 6 + 5] = p[i * 3 + 2];
            }
          } else
            for (let i = 0; i < P.count; i++) {
              let y = a[i * 3 + 1] - v * dt * still * (1 + (i % 5) * 0.12);
              if (y < 0) y += n === 'leaf' ? 5 : 12;
              a[i * 3 + 1] = y;
              a[i * 3] = wrap(a[i * 3] + (sx + Math.sin(this.time * 2 + i) * 0.5) * dt * still, 13);
              a[i * 3 + 2] = wrap(a[i * 3 + 2] + Math.cos(this.time * 1.6 + i) * 0.5 * dt * still, 13);
            }
          P.needsUpdate = true;
        }
        this.blowLeaves(dt, still, wrap);
        const U = this.U,
          e = Math.min(1, dt * 1.5);
        U.uTime.value = this.time;
        for (const k of ['uIce', 'uWind', 'uSnow', 'uWet']) if (!Number.isFinite(U[k].value)) U[k].value = 0; // one bad number would stay for good
        U.uIce.value += ((s.sky.iced ? 0.7 + (s.sky.ice || 0) * 0.3 : Math.max(0, (s.sky.ice || 0) - 0.3) * 0.5) - U.uIce.value) * e;
        U.uWind.value += (still * ({ wind: 1.5, storm: 2, rain: 0.5 }[k] || 0.25) - U.uWind.value) * e;
        U.uSnow.value += ((s.sky.cover || 0) * 0.84 - U.uSnow.value) * e;
        U.uWet.value += ((s.sky.wet || 0) - U.uWet.value) * e;
        const temperate = s.card.climate === 'temperate',
          S = [
            ['#9ed45a', 0.25],
            ['#6fae3c', 0],
            ['#e0862c', 0.85],
            ['#a08a62', 0.75]
          ][m.season];
        U.uTint.value.lerp((this.tc || (this.tc = new T.Color())).set(S[0]).convertSRGBToLinear(), e);
        U.uTurn.value += ((temperate ? S[1] : 0) - U.uTurn.value) * e;
        const cl = this.air ? this.air.cloud : 0;
        for (const q of this.shades) {
          q.position.x += (this.blow * 0.22 + 0.12) * dt * still;
          if (q.position.x > q.r0) q.position.x = -q.r0;
          q.material.opacity =
            Math.min(1, (q.r0 - Math.abs(q.position.x)) / 2.5) *
            Math.min(0.3, 0.1 + cl * 0.22) *
            (this.dayK || 0) *
            (k === 'heat' ? 0.3 : 1);
          q.visible = q.material.opacity > 0.01;
        }
      }
      /* Leaves torn off by the wind, tumbling among the pollen; in autumn they also fall on calm days */
      makeLeaves(rnd) {
        const n = 170,
          g = new T.BufferGeometry(), // a pointed leaf, folded a little along the middle
          v = [0, 0, -0.5, 0.24, 0.06, -0.08, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, -0.24, 0.06, -0.08];
        g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
        g.computeVertexNormals();
        const m = (this.leafM = new T.InstancedMesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide }), n));
        m.frustumCulled = false;
        m.visible = false;
        m.L = Array.from({ length: n }, () => ({
          x: (rnd() - 0.5) * 26,
          y: rnd() * 5,
          z: (rnd() - 0.5) * 26,
          s: 0.22 + rnd() * 0.16,
          spin: 2 + rnd() * 4,
          a: rnd() * 6.283,
          c: rnd()
        }));
        m.amount = 0;
        m.look = '';
        this.world.add(m);
      }
      blowLeaves(dt, still, wrap) {
        const m = this.leafM,
          s = this.sim.s,
          k = this.sim.sky,
          { climate } = s.card,
          { season } = this.sim,
          windy = k === 'wind' || k === 'storm',
          temperate = climate === 'temperate',
          want = !s.decor.some(d => d.k === 'tree')
            ? 0
            : temperate
              ? [windy ? 0.55 : 0, windy ? 0.6 : 0, k === 'snow' ? 0 : windy ? 1 : 0.3, windy && s.sky.cover < 0.3 ? 0.2 : 0][
                  season
                ]
              : windy
                ? { tropical: 0.6, desert: 0.2, frozen: 0.2 }[climate] || 0.35
                : 0;
        m.amount += (want - m.amount) * Math.min(1, dt * 1.2);
        m.visible = m.amount > 0.02;
        if (!m.visible) return;
        const look = climate + season;
        if (m.look !== look) {
          m.look = look;
          const C = temperate
              ? [
                  ['#8fcf4e', '#b7dc6a', '#6fae3c'],
                  ['#5f9e36', '#7db648', '#a3bd55'],
                  ['#e0862c', '#c9502e', '#e8b23a', '#a8642c'],
                  ['#8a6b42', '#a08a62']
                ][season]
              : { tropical: ['#4f9e46', '#8fbf5a', '#c6d265'], desert: ['#b59a5c', '#8f9a5a'], frozen: ['#6d8a6a', '#8c7a5c'] }[
                  climate
                ] || ['#9a8a62', '#7f9a5a'],
            q = new T.Color();
          m.L.forEach((l, i) => m.setColorAt(i, q.set(C[Math.floor(l.c * C.length)]).convertSRGBToLinear()));
          m.instanceColor.needsUpdate = true;
        }
        const O = (this.leafO = this.leafO || new T.Object3D()),
          t = this.time;
        m.count = Math.ceil(m.L.length * Math.min(1, m.amount * 1.05));
        for (let i = 0; i < m.count; i++) {
          const l = m.L[i],
            gust = 0.75 + Math.sin(t * 0.9 + l.a + l.z * 0.3) * 0.35; // they come in gusts, rise, and sink again
          l.x = wrap(l.x + (this.blow * gust + Math.sin(t * 2 + l.a) * 0.5) * dt * still, 13);
          l.z = wrap(l.z + Math.cos(t * 1.3 + l.a) * 0.7 * dt * still, 13);
          l.y -= (0.55 - (windy ? Math.max(0, Math.sin(t * 1.1 + l.a * 3)) * 1.1 : 0)) * dt * still;
          if (l.y < 0.06) l.y = 3 + l.c * 2.5;
          else if (l.y > 6) l.y = 6;
          O.position.set(l.x, l.y, l.z);
          O.rotation.set(l.a + t * l.spin * still, l.a * 2 + t * 1.3 * still, Math.sin(t * l.spin * 0.5 + l.a) * 1.2);
          O.scale.setScalar(l.s * Math.min(1, m.amount * 4));
          O.updateMatrix();
          m.setMatrixAt(i, O.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
      }
      /* Events: each look is a small animated group, plus a tint for the whole scene */
      eventMesh(look) {
        const g = new T.Group(),
          M = (c, o = 1) =>
            new T.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o, side: T.DoubleSide, depthWrite: o === 1 }),
          add = (geo, m, x = 0, y = 0, z = 0) => {
            const q = new T.Mesh(geo, m);
            q.position.set(x, y, z);
            g.add(q);
            return q;
          };
        g.parts = [];
        if (look === 'tornado') {
          const c = ['#8f98a6', '#a7afba', '#7c8594'];
          for (let i = 0; i < 13; i++) {
            const r = 0.28 + Math.pow(i / 12, 1.5) * 2.1,
              q = add(new T.CylinderGeometry(r * 1.12, r * 0.92, 0.42, 11, 1, true), M(c[i % 3], 0.78), 0, 0.2 + i * 0.42, 0);
            q.k = i;
            q.castShadow = true;
            g.parts.push(q);
          }
          g.bits = [];
          for (let i = 0; i < 26; i++) {
            const q = add(new T.BoxGeometry(0.16, 0.1, 0.22), M(['#8a5c3b', this.pal.roof, this.pal.wall, '#6a7180'][i % 4]));
            q.k = i;
            g.bits.push(q);
          }
          const d = add(new T.CylinderGeometry(1.5, 1.9, 0.22, 12), M('#c9c4ba', 0.5), 0, 0.12, 0);
          g.parts.push(d);
          d.k = 0;
        }
        if (look === 'swarm') {
          g.bits = [];
          for (let i = 0; i < 90; i++) {
            const q = add(new T.TetrahedronGeometry(0.09), M(i % 3 ? '#4a4030' : '#8a7a2e'));
            q.k = i;
            g.bits.push(q);
          }
        }
        if (look === 'parade') {
          g.bits = [];
          const c = ['#e6397a', '#ffc53d', '#3fa7c9', '#58b368', '#ffffff', '#e8743b'];
          for (let i = 0; i < 26; i++) {
            const q = add(i % 3 ? new T.IcosahedronGeometry(0.2, 1) : new T.ConeGeometry(0.2, 0.5, 4), M(c[i % 6]));
            q.k = i;
            q.castShadow = true;
            g.bits.push(q);
          }
        }
        if (look === 'flood') g.sea = add(new T.BoxGeometry(N, 0.5, N), M(this.pal.water, 0.72), 0, -0.4, 0);
        if (look === 'fog')
          for (let i = 0; i < 22; i++) {
            const q = add(
              new T.IcosahedronGeometry(2.1, 1),
              M('#e9eef0', 0.3),
              Math.sin(i * 2.4) * (2 + i * 0.5),
              1,
              Math.cos(i * 2.4) * (2 + i * 0.5)
            );
            q.scale.y = 0.42;
            q.k = i;
            g.parts.push(q);
          }
        if (look === 'lights')
          for (let i = 0; i < 4; i++) {
            const geo = new T.PlaneGeometry(30, 4.4, 36, 1),
              q = add(
                geo,
                new T.MeshBasicMaterial({
                  color: ['#5dffb0', '#7fd6ff', '#c58bff', '#fff08a'][i],
                  transparent: true,
                  opacity: 0.34,
                  side: T.DoubleSide,
                  depthWrite: false
                }),
                -5 + i * 1.8,
                8 + i * 0.5,
                -5 + i * 1.8
              );
            q.rotation.y = 0.785;
            q.k = i;
            g.parts.push(q);
          }
        if (look === 'meteors' || look === 'storm') {
          g.falls = [];
          for (let i = 0; i < 6; i++) {
            const q = new T.Group();
            if (look === 'meteors') {
              q.add(
                new T.Mesh(new T.IcosahedronGeometry(0.42, 0), M('#4a3b3b')),
                new T.Mesh(new T.ConeGeometry(0.42, 2.4, 7).translate(0, 1.3, 0), new T.MeshBasicMaterial({ color: '#ff8a35' })),
                new T.Mesh(
                  new T.ConeGeometry(0.24, 1.5, 7).translate(0, 0.95, 0.12),
                  new T.MeshBasicMaterial({ color: '#ffe08a' })
                )
              );
              q.rotation.set(-0.35, 0, -0.35);
            } else
              for (let k = 0; k < 6; k++) {
                const b = new T.Mesh(new T.BoxGeometry(0.14, 1.7, 0.14), new T.MeshBasicMaterial({ color: '#fff7b8' }));
                b.position.set(k % 2 ? 0.28 : -0.28, 0.8 + k * 1.5, 0);
                b.rotation.z = k % 2 ? 0.4 : -0.4;
                q.add(b);
              }
            q.visible = false;
            g.add(q);
            g.falls.push(q);
          }
        }
        const wx = {
          storm: ['#cfe4ff', 15, 1.5, 2.4],
          tornado: ['#d9d2c4', 3, 14, 3],
          blizzard: ['#ffffff', 6, 17, 4],
          flood: ['#d5ecff', 14, 1, 2.4],
          heat: ['#ffd27a', -1.2, 0.6, 3]
        }[look];
        if (wx) {
          const p = new Float32Array(1500);
          for (let i = 0; i < 500; i++) {
            p[i * 3] = Math.random() * 34 - 17;
            p[i * 3 + 1] = Math.random() * 15;
            p[i * 3 + 2] = Math.random() * 34 - 17;
          }
          const q = new T.BufferGeometry();
          q.setAttribute('position', new T.BufferAttribute(p, 3));
          g.pts = new T.Points(
            q,
            new T.PointsMaterial({ color: wx[0], size: wx[3], sizeAttenuation: false, transparent: true, opacity: 0.8 })
          );
          g.pts.w = wx;
          g.pts.frustumCulled = false;
          g.add(g.pts);
        }
        return g;
      }
      events(dt, alpha) {
        const s = this.sim.s,
          M = this.evM || (this.evM = new Map()),
          live = new Set(),
          t = this.time,
          slow = this.reduced ? 0.15 : 1;
        this.shake = 0;
        let tint = null;
        for (const e of s.events || []) {
          live.add(e.id);
          const L = e.card.look;
          let g = M.get(e.id);
          if (!g) {
            g = this.eventMesh(L);
            M.set(e.id, g);
            this.scene.add(g);
            g.ox = e.x;
            g.oy = e.y;
          }
          const f = (s.t + alpha - e.t0) / (e.until - e.t0),
            k = Math.max(0, Math.min(1, f * 9, (1 - f) * 9));
          if (e.card.reach === 'path') {
            const q = Math.min(1, dt * 7);
            g.ox += (e.x - g.ox) * q;
            g.oy += (e.y - g.oy) * q;
            g.position.set(g.ox - N / 2 + 0.5, 0, g.oy - N / 2 + 0.5);
            if (g.pts) g.pts.position.set(-g.position.x, 0, -g.position.z);
          }
          const R = e.card.radius / 2.4;
          if (L === 'tornado') {
            for (const p of g.parts) {
              p.rotation.y -= dt * (9 - p.k * 0.3) * slow;
              p.position.x = Math.sin(t * 2.2 * slow + p.k * 0.45) * p.k * 0.055;
              p.position.z = Math.cos(t * 1.8 * slow + p.k * 0.4) * p.k * 0.045;
              p.scale.set(R, 1, R);
            }
            for (const b of g.bits) {
              const a = t * (5 + (b.k % 3)) * slow + b.k * 1.7,
                h = (b.k * 0.37 + t * 0.7 * slow) % 4.6,
                r = (0.6 + h * 0.42) * R;
              b.position.set(Math.cos(a) * r, 0.2 + h, Math.sin(a) * r);
              b.rotation.set(a, a * 1.3, 0);
            }
          }
          if (L === 'swarm')
            for (const b of g.bits)
              b.position.set(
                Math.sin(t * 1.9 * slow + b.k * 2.1) * (1 + (b.k % 7) * 0.3) * R,
                0.5 + (b.k % 9) * 0.22 + Math.sin(t * 5 * slow + b.k) * 0.2,
                Math.cos(t * 1.6 * slow + b.k * 1.3) * (1 + (b.k % 5) * 0.4) * R
              );
          if (L === 'parade')
            for (const b of g.bits) {
              const a = (b.k / 26) * 6.283 + t * 0.5 * slow;
              b.position.set(
                Math.cos(a) * (1.5 + (b.k % 3) * 0.7) * R,
                1.6 + Math.abs(Math.sin(t * 3 * slow + b.k)) * 0.9,
                Math.sin(a) * (1.5 + (b.k % 3) * 0.7) * R
              );
              b.rotation.y = t + b.k;
            }
          if (g.sea) {
            g.sea.position.y = -0.4 + k * 0.4 + Math.sin(t * 1.6) * 0.025;
          }
          if (L === 'fog')
            for (const p of g.parts) {
              p.material.opacity = k * 0.3;
              p.position.y = 0.9 + Math.sin(t * 0.5 * slow + p.k) * 0.25;
            }
          if (L === 'lights')
            for (const p of g.parts) {
              const v = p.geometry.attributes.position;
              for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin(v.getX(i) * 0.45 + t * 0.8 * slow + p.k) * 1.3);
              v.needsUpdate = true;
              p.material.opacity = k * (0.26 + Math.sin(t + p.k) * 0.08);
            }
          if (g.falls)
            g.falls.forEach((q, i) => {
              const h = e.strikes[i],
                age = h ? s.t + alpha - h[2] : 99;
              q.visible = age < (L === 'storm' ? 1.6 : 5);
              if (q.visible) {
                const u = L === 'storm' ? 0 : Math.max(0, 1 - age / 2.2) * 13;
                q.position.set(h[0] - N / 2 + 0.5 + u * 0.36, u, h[1] - N / 2 + 0.5 - u * 0.36);
                q.scale.y = L === 'meteors' && !u ? 0.4 : 1;
                if (L === 'meteors' && age > 2.2 && age < 4) this.shake = 0.07;
              }
            });
          if (g.pts) {
            const v = g.pts.geometry.attributes.position,
              w = g.pts.w;
            g.pts.material.opacity = k * 0.8;
            if (!this.reduced) {
              for (let i = 0; i < v.count; i++) {
                let y = v.getY(i) - w[1] * dt * (1 + (i % 5) * 0.12),
                  x = v.getX(i) + w[2] * dt;
                if (y < 0) y += 15;
                if (y > 15) y -= 15;
                if (x > 17) x -= 34;
                v.setY(i, y);
                v.setX(i, x);
              }
              v.needsUpdate = true;
            }
          }
          if (L === 'quake') this.shake = k * 0.13;
          const c = {
            tornado: ['#6f7a78', 0.6, 0.8],
            storm: ['#3d4660', 0.72, 0.62],
            meteors: ['#4a2a48', 0.6, 0.72],
            blizzard: ['#dfe8ee', 0.6, 0.9],
            flood: ['#5b7486', 0.6, 0.8],
            fog: ['#cfd6d8', 0.7, 0.85],
            heat: ['#ffb46a', 0.6, 1.12],
            eclipse: ['#12102a', 0.92, 0.3],
            lights: ['#141c48', 0.8, 0.55],
            swarm: ['#a89a5a', 0.4, 0.9]
          }[L];
          if (c) tint = [c[0], c[1] * k, 1 + (c[2] - 1) * k];
        }
        for (const [id, g] of M)
          if (!live.has(id)) {
            V.drop(g);
            M.delete(id);
          }
        if (tint) {
          this.bg.lerp(new T.Color(tint[0]), tint[1]);
          this.sun.intensity *= tint[2];
          this.hemi.intensity *= (1 + tint[2]) / 2;
        }
      }
    }
  );
})();
