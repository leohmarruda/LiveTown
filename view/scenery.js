/* LiveTown, graphics: trees, plants, buildings, fire, market goods, festival and power lines. */
(() => {
  'use strict';
  const T = window.THREE,
    L = window.LG,
    V = window.LGView,
    { PARTS, DAY } = L;

  const { MATCOL, Build, s_, P0, shade, drawPart, signTexture } = V;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  V.mixin(
    class {
      woods(s) {
        // trees and rocks; drawn again when a tree burns or grows back
        if (this.woodsM) {
          V.drop(this.woodsM);
          this.woodsM.geometry.dispose();
          this.woodsM = null;
        }
        const w = s.card,
          pal = this.pal;
        const D = new Build();
        for (const d of s.decor) this.decorPart(D, d, s);
        if (D.p.length) {
          const m = new T.Mesh(D.geo(), this.matW);
          m.castShadow = m.receiveShadow = true;
          this.world.add(m);
          this.woodsM = m;
        }
        this.woodsV = s.woods || 0;
        this.woodsS = s;
        this.woodsT = s.t;
      }
      decorPart(D, d, s) {
        // one tree, rock or stump
        const w = s.card,
          pal = this.pal;
        const X = d.x - N / 2 + 0.5,
          Z = d.y - N / 2 + 0.5;
        D.frame(X, 0, Z, d.r * 360);
        const h = d.h * (d.b ? Math.min(1, 0.3 + (s.t - d.b) / (DAY * 6)) : 1);
        if (d.ash) {
          D.add('cyl', [0.2, 0.22 + d.r * 0.3, 0.2], [0, 0.12 + d.r * 0.15, 0], '#2f2826')
            .add('box', [0.05, 0.22, 0.05], [0.04, 0.34 + d.r * 0.3, 0], '#241f1e', [0, 0, 0.3])
            .add('cyl', [0.8, 0.02, 0.8], [0, 0.015, 0], '#4a4341');
          return;
        }
        if (d.k === 'stump') {
          const { h: H, w: W } = window.LG.stumpSize(d),
            bark = shade('#6b4a35', d.r * 0.14 - 0.04),
            old = d.t != null && s.t - d.t > DAY * 3;
          D.add('taper', [W * 1.72, H * 0.6, W * 1.72], [0, H * 0.3, 0], bark) // the trunk widens toward the ground
            .add('cyl', [W * 1.1, H * 0.94, W * 1.1], [0, H * 0.47, 0], shade(bark, 0.05), [0, 0.35, 0]);
          for (let i = 0; i < 4; i++) {
            // roots, each a little different
            const a = i * 1.571 + Math.sin(d.r * 40 + i * 5) * 0.5,
              l = W * (0.85 + ((d.r * 7 + i * 0.37) % 1) * 0.5);
            D.add('box', [l, H * 0.3, W * 0.3], [Math.cos(a) * W * 0.72, H * 0.13, Math.sin(a) * W * 0.72], shade(bark, -0.12), [
              0,
              -a,
              -0.24
            ]);
          }
          if (this.snow) {
            D.add('cyl', [W * 1.12, 0.045, W * 1.12], [0, H + 0.01, 0], '#f7fcff');
            return;
          }
          const cut = old ? '#b39a78' : '#dcb887';
          D.add('cyl', [W * 1.02, 0.02, W * 1.02], [0, H - 0.008, 0], cut)
            .add('cyl', [W * 0.72, 0.02, W * 0.72], [0.004, H - 0.005, 0], shade(cut, -0.13))
            .add('cyl', [W * 0.56, 0.02, W * 0.56], [0.006, H - 0.002, 0], cut)
            .add('cyl', [W * 0.2, 0.02, W * 0.2], [0.01, H + 0.001, 0.004], shade(cut, -0.2));
          if (old) D.add('sph', [W * 0.6, H * 0.5, W * 0.36], [W * 0.42, H * 0.42, W * 0.3], shade(pal.plant, -0.12)); // moss, after a few days
          return;
        }
        if (d.k === 'rock') {
          const c = w.climate === 'desert' ? '#c98f5c' : w.climate === 'volcanic' ? '#3b3036' : MATCOL.stone,
            z = window.LG.rockSize(d),
            R = (x, y, k, q) => {
              D.add('sph', [0.9 * k, h * 1.2 * k, 0.8 * k], [x, h * 0.35 * k, y], shade(c, q));
              if (this.snow && k > 0.4) D.add('sph', [0.6 * k, h * 0.4 * k, 0.55 * k], [x, h * 0.82 * k, y], '#f7fcff');
            };
          R(0, 0, z, d.r * 0.12);
          R(0.3 * z + 0.08, 0.25 * z, z * 0.52, -0.12);
          if (d.r < 0.5) {
            R(-0.28, 0.2, z * 0.62, 0.05);
            R(-0.1, -0.3, z * 0.42, -0.05);
            R(0.32, -0.16, z * 0.34, 0.1);
          }
        } else if (w.climate === 'tropical') {
          for (let i = 0; i < 4; i++)
            D.add('cyl', [0.12, h * 0.34, 0.12], [i * 0.05, h * (0.17 + i * 0.3), 0], '#94694a', [0, 0, -0.12]);
          for (let i = 0; i < 6; i++)
            D.add(
              'box',
              [0.8, 0.05, 0.2],
              [0.2 + Math.cos(i * 1.05) * 0.35, h * 1.25, Math.sin(i * 1.05) * 0.35],
              shade(pal.plant, (i % 2) * 0.15),
              [0, -i * 1.05, -0.35]
            );
        } else if (w.climate === 'desert') {
          D.add('cyl', [0.24, h, 0.24], [0, h / 2, 0], pal.plant);
          D.add('sph', [0.24, 0.24, 0.24], [0, h, 0], pal.plant);
          D.add('cyl', [0.14, h * 0.4, 0.14], [0.25, h * 0.6, 0], pal.plant);
          D.add('box', [0.22, 0.12, 0.12], [0.14, h * 0.45, 0], pal.plant);
        } else if (w.climate === 'space') {
          D.add('cyl', [0.1, h * 0.5, 0.1], [0, h * 0.25, 0], '#8a87a3');
          D.add('sph', [0.6, 0.6, 0.6], [0, h * 0.7, 0], pal.plant);
          D.add('sph', [0.3, 0.3, 0.3], [0.2, h * 0.95, 0.1], shade(pal.plant, 0.25));
        } else if (w.climate === 'temperate' && d.r < 0.2) {
          D.add('cyl', [0.11, h * 0.8, 0.11], [0, h * 0.4, 0], '#efe9df');
          for (let i = 0; i < 3; i++) D.add('box', [0.115, 0.04, 0.06], [0, h * (0.18 + i * 0.2), 0.03], '#3d3833');
          D.add('sph', [0.5, h * 0.85, 0.5], [0, h * 0.98, 0], shade(pal.plant, 0.24)).add(
            'sph',
            [0.36, h * 0.5, 0.36],
            [0.14, h * 1.2, 0.06],
            shade(pal.plant, 0.36)
          );
        } else if (w.climate === 'frozen' && d.r < 0.17) {
          D.add('cyl', [0.11, h * 0.95, 0.11], [0, h * 0.47, 0], '#6a5546');
          for (let i = 0; i < 6; i++)
            D.add(
              'box',
              [0.045, h * 0.5, 0.045],
              [Math.sin(i * 1.05) * 0.17, h * (0.68 + (i % 3) * 0.14), Math.cos(i * 1.05) * 0.17],
              '#6a5546',
              [Math.cos(i * 1.05) * 0.75, 0, -Math.sin(i * 1.05) * 0.75]
            );
        } else if (w.climate === 'temperate' && d.r > 0.45) {
          D.add('cyl', [0.14, h * 0.5, 0.14], [0, h * 0.25, 0], '#7b5336');
          D.add('sph', [0.85, h * 0.75, 0.85], [0, h * 0.75, 0], shade(pal.plant, d.r * 0.1));
          D.add('sph', [0.45, h * 0.4, 0.45], [0.15, h * 1.02, 0.1], shade(pal.plant, 0.2));
        } else {
          D.add('cyl', [0.14, h * 0.3, 0.14], [0, h * 0.15, 0], '#6f4c39');
          for (let i = 0; i < 3; i++)
            D.add(
              'cone',
              [0.95 - i * 0.24, h * 0.5, 0.95 - i * 0.24],
              [0, h * (0.45 + i * 0.27), 0],
              this.snow && i > 0 ? (i === 2 ? '#f7fcff' : shade(pal.plant, 0.35)) : shade(pal.plant, i * 0.08 + d.r * 0.06)
            );
        }
      }
      plants(s) {
        // small plants: one shape per kind, repeated wherever it grows
        const PL = window.LG.PLANT;
        if (this.flS !== s) {
          for (const m of Object.values(this.flM || {})) V.drop(m);
          this.flM = {};
          this.flS = s;
          this.flV = null;
        }
        if (!s.flora || (this.flV === s.floraV && s.t - this.flT < 60 && this.flC === Math.round((s.sky.cover || 0) * 4))) return;
        this.flV = s.floraV;
        this.flT = s.t;
        this.flC = Math.round((s.sky.cover || 0) * 4);
        const p = this.pal,
          G = p.plant,
          M = new T.Matrix4(),
          Q = new T.Quaternion(),
          E = new T.Euler(),
          P = new T.Vector3(),
          S = new T.Vector3(),
          by = {};
        for (const f of s.flora) (by[f.k] = by[f.k] || []).push(f);
        const make = {
          grass: B => {
            for (let i = 0; i < 7; i++)
              B.add(
                'cone',
                [0.045, 0.2 + (i % 3) * 0.06, 0.045],
                [Math.sin(i * 2.4) * 0.11, 0.1, Math.cos(i * 2.4) * 0.11],
                shade(G, (i % 3) * 0.1),
                [Math.cos(i * 2.4) * 0.3, 0, -Math.sin(i * 2.4) * 0.3]
              );
          },
          daisy: B => {
            for (let i = 0; i < 4; i++) {
              const x = Math.sin(i * 1.9) * 0.13,
                z = Math.cos(i * 1.9) * 0.13;
              B.add('cyl', [0.02, 0.17, 0.02], [x, 0.085, z], shade(G, 0.1))
                .add('cyl', [0.12, 0.02, 0.12], [x, 0.175, z], '#ffffff')
                .add('sph', [0.05, 0.035, 0.05], [x, 0.19, z], '#ffc93c');
            }
          },
          poppy: B => {
            for (let i = 0; i < 3; i++) {
              const x = Math.sin(i * 2.2) * 0.12,
                z = Math.cos(i * 2.2) * 0.12;
              B.add('cyl', [0.018, 0.22, 0.018], [x, 0.11, z], shade(G, 0.05))
                .add('sph', [0.12, 0.09, 0.12], [x, 0.23, z], '#e2432f')
                .add('sph', [0.04, 0.04, 0.04], [x, 0.27, z], '#2b2126');
            }
          },
          fern: B => {
            for (let i = 0; i < 6; i++)
              B.add(
                'box',
                [0.055, 0.02, 0.24],
                [Math.sin(i * 1.05) * 0.1, 0.1, Math.cos(i * 1.05) * 0.1],
                shade(G, -0.12 + (i % 2) * 0.1),
                [-0.55, i * 1.05, 0]
              );
          },
          mushroom: B => {
            for (const [x, z, k] of [
              [0, 0, 1],
              [0.12, 0.06, 0.7],
              [-0.08, 0.1, 0.55]
            ])
              B.add('cyl', [0.05 * k, 0.12 * k, 0.05 * k], [x, 0.06 * k, z], '#f3e9d8').add(
                'dome',
                [0.16 * k, 0.1 * k, 0.16 * k],
                [x, 0.15 * k, z],
                '#c9573c'
              );
          },
          reed: B => {
            for (let i = 0; i < 6; i++) {
              const x = Math.sin(i * 2.4) * 0.1,
                z = Math.cos(i * 2.4) * 0.1,
                h = 0.42 + (i % 3) * 0.1;
              B.add('cyl', [0.022, h, 0.022], [x, h / 2, z], shade(G, 0.18));
              if (i % 2) B.add('cyl', [0.05, 0.13, 0.05], [x, h, z], '#7a4d2f');
            }
          },
          bush: B => {
            B.add('sph', [0.46, 0.38, 0.42], [0, 0.18, 0], shade(G, -0.06)).add(
              'sph',
              [0.3, 0.28, 0.3],
              [0.16, 0.24, 0.08],
              shade(G, 0.1)
            );
            for (let i = 0; i < 5; i++)
              B.add(
                'sph',
                [0.05, 0.05, 0.05],
                [Math.sin(i * 2.4) * 0.2, 0.22 + (i % 2) * 0.1, Math.cos(i * 2.4) * 0.19],
                '#c8324a'
              );
          },
          heather: B => {
            for (let i = 0; i < 8; i++)
              B.add(
                'cone',
                [0.06, 0.2, 0.06],
                [Math.sin(i * 2.4) * 0.14, 0.1, Math.cos(i * 2.4) * 0.14],
                i % 3 ? '#a36bb0' : '#7f9466'
              );
          },
          agave: B => {
            for (let i = 0; i < 8; i++)
              B.add(
                'cone',
                [0.08, 0.34, 0.05],
                [Math.sin(i * 0.785) * 0.11, 0.14, Math.cos(i * 0.785) * 0.11],
                shade('#6fa08a', (i % 2) * 0.12),
                [Math.cos(i * 0.785) * 0.8, 0, -Math.sin(i * 0.785) * 0.8]
              );
          }
        };
        for (const k in make) {
          const L = by[k] || [];
          let m = this.flM[k];
          if (!m && !L.length) continue;
          if (!m || m.instanceMatrix.count < L.length) {
            if (m) V.drop(m);
            const B = new Build();
            make[k](B);
            m = this.flM[k] = new T.InstancedMesh(B.geo(), this.mat, Math.max(24, L.length + 30));
            m.castShadow = k === 'bush';
            m.receiveShadow = true;
            m.frustumCulled = false;
            this.scene.add(m);
          }
          m.count = L.length;
          L.forEach((f, i) => {
            const a = (s.t - f.b) / DAY,
              g =
                Math.min(1, 0.25 + (a / PL[k].grow) * 0.75) *
                (0.75 + f.r * 0.5) *
                (a > PL[k].life * 0.7 ? 0.85 : 1) *
                (1 - (s.sky.cover || 0) * (k === 'bush' || k === 'reed' ? 0.25 : 0.5)) *
                1.25;
            P.set(f.x - N / 2 + 0.5, 0, f.y - N / 2 + 0.5);
            S.set(g, g, g);
            m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0, f.r * 6.28, 0)), S));
          });
          m.instanceMatrix.needsUpdate = true;
        }
      }
      falling(s, alpha) {
        // a tree that has just been cut tips over
        const f = s.fell,
          a = f ? (s.t + alpha - f.t) / 3.2 : 9;
        if (a > 2.6) {
          if (this.fallG) {
            V.drop(this.fallG);
            this.fallG = null;
          }
          return;
        }
        if (this.fallT !== f.t || !this.fallG) {
          if (this.fallG) V.drop(this.fallG);
          this.fallT = f.t;
          const B = new Build();
          this.decorPart(B, { k: 'tree', x: N / 2 - 0.5, y: N / 2 - 0.5, h: f.h, r: f.r }, s);
          const m = new T.Mesh(B.geo(), this.mat);
          m.castShadow = true;
          const G = (this.fallG = new T.Group());
          G.add(m);
          G.position.set(f.x - N / 2 + 0.5, 0, f.y - N / 2 + 0.5);
          this.scene.add(G);
        }
        const u = Math.min(1, a / 1.3),
          k = u * u * 1.5;
        this.fallG.rotation.set(Math.sin(f.a) * k, 0, -Math.cos(f.a) * k);
        this.fallG.scale.setScalar(a > 1.9 ? Math.max(0.01, 1 - (a - 1.9) / 0.7) : 1);
      }
      vendor(s, alpha, dt) {
        // a pedlar with a handcart
        const P = s.vendor;
        if (!P || this.vnK !== P.name + P.t) {
          if (this.vnG) {
            V.drop(this.vnG);
            this.vnG = null;
          }
          this.vnK = P ? P.name + P.t : null;
          if (P) {
            const G = (this.vnG = new T.Group()),
              g = (this.vnP = this.person({
                id: 999,
                name: P.name,
                look: P.look,
                group: 0,
                gender: P.look < 0.5 ? 'woman' : 'man',
                wear: 'jacket',
                traits: [],
                needs: {},
                rel: {},
                size: 1,
                body: 'person'
              })),
              B = new Build(),
              c = { wood: '#8a5a36', stone: '#b9b3ab', metal: '#6f7987', cloth: '#c9574a', food: '#d98a3d' }[P.res];
            B.add('box', [0.72, 0.08, 0.95], [0, 0.36, 0.95], '#8a5a36')
              .add('box', [0.05, 0.2, 0.95], [-0.36, 0.46, 0.95], '#6b4222')
              .add('box', [0.05, 0.2, 0.95], [0.36, 0.46, 0.95], '#6b4222');
            for (const i of [-1, 1])
              B.add('cyl', [0.5, 0.06, 0.5], [i * 0.42, 0.25, 1.05], '#4a3323', [0, 0, 1.571])
                .add('box', [0.04, 0.04, 0.6], [i * 0.26, 0.42, 0.3], '#6b4222')
                .add('box', [0.04, 1.05, 0.04], [i * 0.34, 0.85, 1.38], '#6b4222');
            for (let i = 0; i < 5; i++)
              B.add('box', [0.16, 0.04, 0.8], [-0.32 + i * 0.16, 1.38, 1.1], i % 2 ? '#fff6e2' : this.pal.accent, [0.12, 0, 0]);
            for (let i = 0; i < 6; i++)
              P.res === 'wood'
                ? B.add(
                    'cyl',
                    [0.13, 0.8, 0.13],
                    [-0.22 + (i % 3) * 0.22, 0.47 + Math.floor(i / 3) * 0.13, 0.95],
                    c,
                    [1.571, 0, 0]
                  )
                : B.add(
                    P.res === 'food' ? 'sph' : 'box',
                    [0.2, 0.17, 0.2],
                    [-0.2 + (i % 3) * 0.2, 0.49 + Math.floor(i / 3) * 0.16, 0.8 + (i % 2) * 0.24],
                    shade(c, (i % 3) * 0.1)
                  );
            const m = new T.Mesh(B.geo(), this.mat);
            m.castShadow = true;
            G.add(g, m);
            this.scene.add(G);
            this.vnR = 0;
          }
        }
        if (!P || !this.vnG) return;
        const dx = P.x - P.px,
          dy = P.y - P.py,
          mv = Math.abs(dx) + Math.abs(dy) > 0.01,
          g = this.vnP,
          w = this.time * 9;
        this.vnG.position.set(P.px + dx * alpha - N / 2 + 0.5, 0, P.py + dy * alpha - N / 2 + 0.5);
        let d = (mv ? Math.atan2(dx, dy) : this.yaw - 0.9) - this.vnR;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        this.vnR += d * Math.min(1, dt * 5);
        this.vnG.rotation.y = this.vnR;
        g.legs[0].rotation.x = mv ? Math.sin(w) * 0.6 : 0;
        g.legs[1].rotation.x = -g.legs[0].rotation.x;
        g.arms[0].rotation.x = mv ? -0.8 : -0.2;
        g.arms[1].rotation.x = mv ? -0.8 : -2.3 + Math.sin(this.time * 4) * 0.3;
      }
      wildfire(s, day) {
        // flames on burning trees
        const F = this.wf,
          L = s.decor.filter(d => d.fire).slice(0, 48);
        if (!L.length) {
          if (F) F.visible = false;
          return;
        }
        const per = 11,
          k = this.reduced ? 0.25 : 1;
        let m = F;
        if (!m) {
          this.tongue = this.tongue || new T.ConeGeometry(0.5, 1, 5).translate(0, 0.32, 0);
          this.flameM = this.flameM || new T.MeshBasicMaterial({ transparent: true, opacity: 0.93, depthWrite: false });
          m = this.wf = new T.InstancedMesh(this.tongue, this.flameM, 48 * per);
          m.frustumCulled = false;
          this.scene.add(m);
        }
        m.visible = true;
        m.count = L.length * per;
        const M = new T.Matrix4(),
          Q = new T.Quaternion(),
          E = new T.Euler(),
          P = new T.Vector3(),
          S = new T.Vector3(),
          C = new T.Color(),
          ramp =
            this.ramp ||
            (this.ramp = ['#ffe680', '#ffb52e', '#ff7a1a', '#e33d12', '#7d1c12'].map(c => new T.Color(c).convertSRGBToLinear()));
        let n = 0;
        for (const d of L) {
          const f = Math.min(1, d.fire / 30, 1.15) * 0.9,
            h = d.h;
          for (let i = 0; i < per; i++) {
            const q = (i * 0.618 + d.r * 7.3) % 1,
              v = 0.7 + q * 0.7,
              u = (this.time * v * k + q * 9) % 1,
              a = i * 2.4 + d.r * 6,
              lvl = (i % 4) / 4,
              r = 0.4 * (1 - lvl * 0.75),
              g = Math.sin(Math.min(1, u * 1.25 + 0.12) * 3.1416) * (0.5 + q * 0.5) * f;
            P.set(d.x - N / 2 + 0.5 + Math.cos(a) * r, h * (0.2 + lvl * 0.95) + u * 0.75, d.y - N / 2 + 0.5 + Math.sin(a) * r);
            S.set(g * 0.5, g * 1.25, g * 0.5);
            E.set(Math.sin(this.time * 6 + i) * 0.14, a, Math.sin(this.time * 5 + i * 2) * 0.14);
            const c = Math.min(3.99, u * 5),
              j = Math.floor(c);
            C.copy(ramp[j]).lerp(ramp[j + 1], c - j);
            m.setMatrixAt(n, M.compose(P, Q.setFromEuler(E), S));
            m.setColorAt(n++, C);
          }
          if (!this.reduced && Math.random() < 0.035) {
            const p = this.smoke.find(p => p.life <= 0);
            if (p) {
              p.life = 1;
              p.big = 1.2;
              p.material.color.set('#403b3e');
              p.position.set(d.x - N / 2 + 0.5, h * 1.5, d.y - N / 2 + 0.5);
            }
          }
        }
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
        if (0.75 > (this.hot || 0)) {
          const d = L[0];
          this.hot = 0.75;
          this.hotAt = [d.x - N / 2 + 0.5, 1.6, d.y - N / 2 + 0.5, 0.85 + Math.sin(this.time * 11) * 0.1];
        }
      }
      mesh(card, parts, ghost) {
        const B = new Build(),
          L = new Build(),
          W = new Build(),
          g = new T.Group();
        let sign = null,
          smoke = [],
          lit = false;
        for (const a of parts) {
          drawPart(B, a.p === 'window' ? W : L, a, this.pal, this.snow);
          if (a.p === 'sign' && !sign) sign = a;
          if (a.p === 'chimney') smoke.push([a.x, a.y + a.s[1] + 0.05, a.z]);
          if (['lantern', 'brazier', 'oven', 'window'].includes(a.p)) lit = true;
        }
        if (B.p.length) {
          const m = new T.Mesh(B.geo(), ghost ? this.ghostM : this.matO);
          m.castShadow = m.receiveShadow = true;
          g.add(m);
        }
        if (L.p.length) g.add(new T.Mesh(L.geo(), this.glow));
        if (W.p.length) {
          g.lamp = new T.Mesh(W.geo(), this.glow);
          g.add(g.lamp);
          g.fire = L.p.length > 0;
        }
        if (sign && card) {
          const m = new T.Mesh(
              new T.PlaneGeometry(sign.s[0] * 0.94, sign.s[1] * 0.92),
              new T.MeshLambertMaterial({ map: signTexture(card, this.pal) })
            ),
            r = (sign.r * Math.PI) / 180;
          m.position.set(
            sign.x + Math.sin(r) * (sign.s[2] / 2 + 0.012),
            sign.y + sign.s[1] / 2,
            sign.z + Math.cos(r) * (sign.s[2] / 2 + 0.012)
          );
          m.rotation.y = r;
          g.add(m);
        }
        if (lit) {
          const h = new T.Mesh(
            new T.PlaneGeometry(4.6, 4.6).rotateX(-1.5708),
            new T.MeshBasicMaterial({ map: this.haloT, transparent: true, depthWrite: false, opacity: 0 })
          );
          h.position.y = 0.05;
          g.add(h);
          g.halo = h;
        }
        g.smoke = smoke;
        return g;
      }
      generators(o, gen) {
        // solar panels lie on the roof, a turbine stands in the back corner, and a battery box by the wall
        const g = new T.Group(),
          B = new Build(),
          P = o.card.parts,
          box = P.find(p => p.p === 'box') || { s: [1.4, 0.8, 1.25], y: 0 },
          rf = P.find(p => ['gable', 'cone', 'dome', 'flat'].includes(p.p)) || { p: 'flat', y: box.s[1], s: [1.5, 0.1, 1.4] },
          half = rf.s[0] / 2,
          up = rf.p === 'flat' ? 0.3 : Math.atan2(rf.s[1], half),
          n = o.card.size / 2;
        if (gen & 1) {
          const len = Math.min((half * 0.74) / Math.cos(up), 0.78),
            x = rf.p === 'flat' ? 0 : half * 0.5,
            y = rf.p === 'flat' ? rf.y + rf.s[1] + 0.16 : rf.y + rf.s[1] * 0.5 + 0.06;
          B.frame(x, y, 0, 0);
          for (let i = 0; i < 3; i++) {
            const z = (i - 1) * 0.36;
            B.add('box', [len, 0.035, 0.33], [0, 0, z], '#c9d3df', [0, 0, -up]);
            B.add('box', [len * 0.94, 0.02, 0.3], [Math.sin(up) * 0.024, Math.cos(up) * 0.024, z], '#1f3f7a', [0, 0, -up]);
            for (const k of [-0.24, 0, 0.24])
              B.add(
                'box',
                [0.012, 0.024, 0.3],
                [Math.cos(up) * len * k + Math.sin(up) * 0.027, -Math.sin(up) * len * k + Math.cos(up) * 0.027, z],
                '#8fb2e6',
                [0, 0, -up]
              );
          }
          B.frame(0, 0, 0, 0);
          if (rf.p === 'flat') B.add('box', [0.05, 0.16, 1], [0, rf.y + rf.s[1] + 0.08, 0], '#8b95a3');
        }
        if (gen & 2) {
          const x = -n + 0.16,
            z = -n + 0.16,
            h = 2.5;
          B.add('taper', [0.12, h, 0.12], [x, h / 2, z], '#dfe5ec');
          B.add('box', [0.15, 0.15, 0.34], [x, h + 0.03, z + 0.04], '#c3ccd6');
          const R = new Build();
          for (let i = 0; i < 3; i++) {
            const a = i * 2.094;
            R.add('box', [0.1, 0.74, 0.03], [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0], '#ffffff', [0, 0, -a]);
          }
          R.add('sph', [0.13, 0.13, 0.13], [0, 0, 0.03], '#e0553d');
          g.blades = new T.Mesh(R.geo(), this.mat);
          g.blades.position.set(x, h + 0.03, z + 0.25);
          g.blades.castShadow = true;
          g.add(g.blades);
        }
        B.add('box', [0.24, 0.34, 0.16], [box.s[0] / 2 + 0.1, 0.17, -0.35], '#e8edf2');
        B.add('box', [0.1, 0.05, 0.02], [box.s[0] / 2 + 0.1, 0.26, -0.26], '#46c46a');
        const m = new T.Mesh(B.geo(), this.mat);
        m.castShadow = true;
        g.add(m);
        return g;
      }
      /* A fire: tongues of flame that rise and thin out, embers, dark smoke, a flickering glow, and water thrown on it */
      blaze(o, m, dt, alpha, day) {
        const char = !!o.burnt && o.hp < 75,
          body = m.g.children[0];
        if (m.char !== char && body?.isMesh) {
          m.char = char;
          body.material = char
            ? this.charM || (this.charM = new T.MeshLambertMaterial({ vertexColors: true, color: '#8a7c76' }))
            : this.matO;
        }
        if (!o.fire) {
          if (m.fire) {
            m.fire.out = (m.fire.out || 0) + dt;
            if (m.fire.out > 1.4) {
              V.drop(m.fire);
              m.fire.tongues.dispose();
              m.fire.drops.dispose();
              m.fire = null;
            }
          }
          if (!m.fire) return;
        }
        const n = 92,
          k = this.reduced ? 0.25 : 1,
          size = o.card.size,
          rnd = Math.random;
        if (!m.fire) {
          const F = (m.fire = new T.Group()),
            solid = o.card.parts.filter(p => p.s[1] > 0.2 && p.y + p.s[1] > 0.3);
          m.top = Math.min(1.9, Math.max(0.5, ...o.card.parts.map(p => p.y + p.s[1])));
          F.solid = solid.length ? solid : o.card.parts;
          this.tongue = this.tongue || new T.ConeGeometry(0.5, 1, 5).translate(0, 0.32, 0);
          F.tongues = new T.InstancedMesh(
            this.tongue,
            this.flameM || (this.flameM = new T.MeshBasicMaterial({ transparent: true, opacity: 0.93, depthWrite: false })),
            n
          );
          F.tongues.frustumCulled = false;
          F.p = Array.from({ length: n }, () => ({ u: rnd() }));
          F.drops = new T.InstancedMesh(
            this.dropG || (this.dropG = new T.IcosahedronGeometry(0.07, 0)),
            this.dropM || (this.dropM = new T.MeshLambertMaterial({ color: '#7cc4ee', transparent: true, opacity: 0.9 })),
            16
          );
          F.drops.frustumCulled = false;
          F.drops.count = 0;
          F.glow = new T.Mesh(
            new T.PlaneGeometry(size + 4.6, size + 4.6).rotateX(-1.5708),
            new T.MeshBasicMaterial({
              map: this.haloT,
              color: '#ff8a3a',
              transparent: true,
              depthWrite: false,
              opacity: 0,
              blending: T.AdditiveBlending
            })
          );
          F.glow.position.y = 0.06;
          F.add(F.tongues, F.drops, F.glow);
          m.g.add(F);
          for (const p of F.p) this.spark(F, p, o, m);
          F.now = 0;
          F.puff = 0;
        }
        const F = m.fire,
          want = o.fire ? 0.45 + (o.fire / 100) * 0.7 : 0;
        F.now += (want - F.now) * Math.min(1, dt * 2.2);
        const M = this.fm || (this.fm = new T.Matrix4()),
          Q = this.fq || (this.fq = new T.Quaternion()),
          E = this.fe || (this.fe = new T.Euler()),
          P = this.fp || (this.fp = new T.Vector3()),
          S = this.fs || (this.fs = new T.Vector3()),
          C = this.fc2 || (this.fc2 = new T.Color()),
          ramp =
            this.ramp ||
            (this.ramp = ['#ffe680', '#ffb52e', '#ff7a1a', '#e33d12', '#7d1c12'].map(c => new T.Color(c).convertSRGBToLinear())),
          wind = { storm: 0.5, wind: 0.55, rain: 0.2 }[this.sim.sky] || 0.1;
        F.p.forEach((p, i) => {
          p.u += dt * p.v * (k < 1 ? 0.4 : 1);
          if (p.u >= 1) this.spark(F, p, o, m);
          const u = p.u,
            ember = i > n - 13,
            w = Math.sin(this.time * (5 + p.q * 4) + p.q * 40);
          if (ember) {
            const s = 0.055 * (1 - u) * (F.now > 0.3 ? 1 : 0);
            P.set(p.x + w * 0.12 + wind * u * 1.6, p.y + u * 2.6, p.z + Math.cos(this.time * 3 + p.q * 20) * 0.12);
            S.set(s, s, s);
            E.set(p.q * 6, u * 9, 0);
            C.copy(ramp[2]);
          } else {
            const grow = Math.sin(Math.min(1, u * 1.25 + 0.12) * 3.1416) * p.s * F.now;
            P.set(p.x + w * 0.05 * u + wind * u * u * 0.5, p.y + u * p.h * F.now, p.z);
            S.set(grow * 0.5, grow * (1.15 + w * 0.18), grow * 0.5);
            E.set(w * 0.13, p.q * 6.28, -wind * u * 0.7 + w * 0.1);
            const f = Math.min(3.99, u * 5.4 * (0.75 + p.q * 0.4)),
              a = Math.floor(f);
            C.copy(ramp[a]).lerp(ramp[a + 1], f - a);
          }
          M.compose(P, Q.setFromEuler(E), S);
          F.tongues.setMatrixAt(i, M);
          F.tongues.setColorAt(i, C);
        });
        F.tongues.instanceMatrix.needsUpdate = true;
        F.tongues.instanceColor.needsUpdate = true;
        const flick = 0.82 + Math.sin(this.time * 13 + o.id) * 0.08 + Math.sin(this.time * 7.3) * 0.1;
        F.glow.material.opacity = F.now * flick * (1 - day * 0.72);
        if (F.now > (this.hot || 0)) {
          this.hot = F.now;
          this.hotAt = [m.g.position.x, m.top + 0.7, m.g.position.z, flick];
        }
        if (!this.reduced && (F.puff -= dt * (o.fire ? 5 : 3)) < 0) {
          F.puff = 1;
          const p = this.smoke.find(p => p.life <= 0),
            q = F.p[Math.floor(rnd() * (n - 13))];
          if (p) {
            p.life = 1;
            p.position.set(m.g.position.x + q.x, m.top + 0.5 + F.now * 0.5, m.g.position.z + q.z);
            p.material.color.set(o.fire ? '#39353a' : '#c9ced4');
            p.big = o.fire ? 1.25 : 1.1;
          }
        }
        const W = o.line,
          by = W && s_(this).cits.find(c => c.id === W.by),
          age = W ? (s_(this).t + alpha - W.thrown) / 3.2 : 9;
        if (by && age < 0.75) {
          if (F.seen !== W.thrown) {
            F.seen = W.thrown;
            F.from = [by.x - N / 2 + 0.5 - m.g.position.x, 0.75, by.y - N / 2 + 0.5 - m.g.position.z];
            F.steam = 3;
          }
          F.drops.count = 16;
          const u = age / 0.75;
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4,
              r = 0.1 + (i % 4) * 0.12,
              uu = Math.min(1, Math.max(0, u * 1.25 - (i % 5) * 0.05)),
              tx = Math.cos(a) * r,
              tz = Math.sin(a) * r;
            P.set(
              F.from[0] * (1 - uu) + tx * uu * 2,
              F.from[1] + (m.top * 0.75 - F.from[1]) * uu + Math.sin(uu * 3.14) * (0.75 + (i % 3) * 0.1),
              F.from[2] * (1 - uu) + tz * uu * 2
            );
            const z = uu >= 1 ? 0.001 : 1 + (i % 3) * 0.5;
            S.set(z, z, z);
            M.compose(P, Q.identity(), S);
            F.drops.setMatrixAt(i, M);
          }
          F.drops.instanceMatrix.needsUpdate = true;
          if (u > 0.7 && F.steam > 0) {
            F.steam--;
            const p = this.smoke.find(p => p.life <= 0);
            if (p) {
              p.life = 1;
              p.position.set(m.g.position.x + (rnd() - 0.5) * 0.8, m.top * 0.8, m.g.position.z + (rnd() - 0.5) * 0.8);
              p.material.color.set('#eef3f6');
              p.big = 1.2;
            }
          }
        } else F.drops.count = 0;
      }
      spark(F, p, o, m) {
        const q = F.solid[Math.floor(Math.random() * F.solid.length)],
          r = () => (Math.random() - 0.5) * 0.95;
        p.u = 0;
        p.v = 0.75 + Math.random() * 0.8;
        p.q = Math.random();
        p.x = q.x + r() * Math.min(1.9, q.s[0]);
        p.z = q.z + r() * Math.min(1.9, q.s[2]);
        p.y = Math.min(m.top, q.y + q.s[1] * (0.25 + Math.random() * 0.75));
        p.s = 0.55 + Math.random() * 0.75;
        p.h = 0.7 + Math.random() * 0.8;
      }
      deco(B, L, k, S) {
        // festival decorations, on the ground or in someone's hands
        const a = this.pal.accent,
          r = this.pal.roof;
        switch (k) {
          case 'post':
            B.add('cyl', [0.07, 2.1, 0.07], [0, 1.05, 0], '#f4ecdc')
              .add('sph', [0.17, 0.17, 0.17], [0, 2.15, 0], a)
              .add('cyl', [0.3, 0.08, 0.3], [0, 0.04, 0], '#8a6a4a');
            for (let i = 0; i < 5; i++) B.add('cyl', [0.075, 0.16, 0.075], [0, 0.3 + i * 0.38, 0], i % 2 ? a : r);
            break;
          case 'table':
          case 'cake':
            B.add('box', [0.92, 0.06, 0.62], [0, 0.46, 0], '#fffaf0').add(
              'box',
              [0.94, 0.2, 0.64],
              [0, 0.36, 0],
              k === 'cake' ? a : r
            );
            for (const i of [-1, 1])
              for (const j of [-1, 1]) B.add('box', [0.05, 0.28, 0.05], [i * 0.38, 0.14, j * 0.24], '#7b5a3c');
            if (k === 'cake') {
              B.add('cyl', [0.42, 0.16, 0.42], [0, 0.57, 0], '#fff1f3')
                .add('cyl', [0.3, 0.14, 0.3], [0, 0.72, 0], '#ff9fb2')
                .add('cyl', [0.18, 0.12, 0.18], [0, 0.85, 0], '#fff1f3');
              L.add('cone', [0.05, 0.1, 0.05], [0, 0.97, 0], '#ffc93c');
            } else {
              B.add('cyl', [0.24, 0.05, 0.24], [-0.26, 0.515, 0.08], '#e9d5b0')
                .add('sph', [0.17, 0.13, 0.17], [-0.26, 0.57, 0.08], '#d98a3d')
                .add('cyl', [0.2, 0.05, 0.2], [0.08, 0.515, -0.1], '#e9d5b0');
              for (let i = 0; i < 4; i++)
                B.add(
                  'sph',
                  [0.09, 0.09, 0.09],
                  [0.08 + Math.cos(i * 1.6) * 0.06, 0.56, -0.1 + Math.sin(i * 1.6) * 0.06],
                  ['#d9483b', '#7fb04a'][i % 2]
                );
              B.add('taper', [0.09, 0.2, 0.09], [0.33, 0.59, 0.1], '#5b86b8');
            }
            break;
          case 'flowers':
            B.add('taper', [0.34, 0.3, 0.34], [0, 0.15, 0], '#b5623c', [3.1416, 0, 0]).add(
              'sph',
              [0.42, 0.3, 0.42],
              [0, 0.4, 0],
              this.pal.plant
            );
            for (let i = 0; i < 9; i++)
              B.add(
                'sph',
                [0.11, 0.11, 0.11],
                [Math.sin(i * 2.4) * 0.17, 0.48 + (i % 3) * 0.05, Math.cos(i * 2.4) * 0.17],
                [a, '#fff3c9', '#f7a8c4'][i % 3]
              );
            break;
          case 'lamp':
            B.add('cyl', [0.06, 0.95, 0.06], [0, 0.47, 0], '#3a3540')
              .add('cyl', [0.26, 0.05, 0.26], [0, 0.03, 0], '#3a3540')
              .add('pyr', [0.28, 0.14, 0.28], [0, 1.27, 0], a);
            L.add('box', [0.2, 0.24, 0.2], [0, 1.07, 0], '#ffdc85');
            break;
          case 'basket':
            B.add('taper', [0.36, 0.24, 0.3], [0, 0.14, 0], '#b98548', [3.1416, 0, 0])
              .add('box', [0.03, 0.2, 0.03], [-0.16, 0.32, 0], '#8a5f2e')
              .add('box', [0.03, 0.2, 0.03], [0.16, 0.32, 0], '#8a5f2e')
              .add('box', [0.35, 0.03, 0.03], [0, 0.42, 0], '#8a5f2e');
            for (let i = 0; i < 5; i++)
              B.add(
                'sph',
                [0.13, 0.12, 0.13],
                [Math.sin(i * 1.3) * 0.1, 0.28, Math.cos(i * 1.3) * 0.08],
                ['#d98a3d', '#d9483b', '#7fb04a', '#e9d5b0', '#8fb6cf'][i]
              );
            break;
          case 'logs':
            for (let i = 0; i < 5; i++)
              B.add(
                'cyl',
                [0.12, 0.62, 0.12],
                [-0.13 + (i % 3) * 0.13, 0.16 + Math.floor(i / 3) * 0.11, 0],
                i % 2 ? '#8a5a36' : '#9c6a42',
                [0, 0, 1.571]
              );
            break;
          case 'drums':
            for (const [x, z, s, c] of [
              [-0.18, 0, 0.38, a],
              [0.2, 0.06, 0.3, r]
            ])
              B.add('cyl', [s, s * 0.8, s], [x, s * 0.4, z], c).add(
                'cyl',
                [s * 1.03, 0.04, s * 1.03],
                [x, s * 0.8, z],
                '#fff6e2'
              );
            break;
        }
      }
      goods(o, m) {
        // what is for sale at the market, and the woodpile beside each home
        const E = this.sim.s.mk,
          home = o.card.home && o.pan,
          shop = !home && E && o === this.stallO;
        if (!home && !shop && !m.gdK) return;
        const key =
          o.status !== 'open'
            ? ''
            : home
              ? 'h' + Math.min(9, Math.ceil(o.pan.wood))
              : shop
                ? 'm' + Math.min(8, Math.ceil(E.food.stock / 4)) + '/' + Math.min(9, Math.ceil(E.wood.stock / 3))
                : '';
        if (m.gdK === key) return;
        m.gdK = key;
        if (m.gd) {
          V.drop(m.gd);
          m.gd.geometry.dispose();
          m.gd = null;
        }
        if (!key) return;
        const B = new Build(),
          n = o.card.size / 2,
          logs = (x, z, k, r) => {
            for (let i = 0; i < k; i++) {
              const row = i < 4 ? 0 : i < 7 ? 1 : 2,
                q = i - [0, 4, 7][row];
              B.frame(x, 0, z, r);
              B.add(
                'cyl',
                [0.15, 0.55, 0.15],
                [(q - [1.5, 1, 0.5][row]) * 0.155, 0.08 + row * 0.13, 0],
                i % 2 ? '#8a5a36' : '#a06f45',
                [1.571, 0, 0]
              ).add(
                'cyl',
                [0.11, 0.56, 0.11],
                [(q - [1.5, 1, 0.5][row]) * 0.155, 0.08 + row * 0.13, 0],
                '#d9b483',
                [1.571, 0, 0]
              );
            }
            B.frame(0, 0, 0, 0);
          };
        if (home) logs(-n + 0.3, 0.55, Math.min(9, Math.ceil(o.pan.wood)), 90);
        else {
          const f = Math.min(8, Math.ceil(E.food.stock / 4));
          for (let i = 0; i < f; i++) {
            const x = -0.35 + (i % 4) * 0.3,
              z = -0.05 + Math.floor(i / 4) * 0.32,
              c = ['#d98a3d', '#d9483b', '#7fb04a', '#8fb6cf'][i % 4];
            B.add('box', [0.26, 0.14, 0.24], [x, 0.08, z], '#a9794a');
            for (let j = 0; j < 4; j++)
              B.add('sph', [0.11, 0.1, 0.11], [x - 0.06 + (j % 2) * 0.12, 0.17, z - 0.05 + (j >> 1) * 0.1], c);
          }
          logs(-0.95, 0.85, Math.min(9, Math.ceil(E.wood.stock / 3)), 0);
        }
        if (!B.p.length) return;
        m.gd = new T.Mesh(B.geo(), this.mat);
        m.gd.castShadow = m.gd.receiveShadow = true;
        m.g.add(m.gd);
      }
      festive(s, day) {
        // the decorated square, with lights and flags hanging between the poles
        const F = s.fest,
          key = F ? F.items.map(i => i.up).join('') + F.st : '';
        if (this.fsK !== key || this.fsS !== s) {
          this.fsK = key;
          this.fsS = s;
          if (this.fsG) {
            V.drop(this.fsG);
            this.fsG.traverse(q => q.geometry && q.geometry.dispose());
            this.fsG = null;
          }
          if (F && F.items.some(i => i.up)) {
            const G = (this.fsG = new T.Group()),
              B = new Build(),
              L = new Build(),
              V = [],
              P = F.items.filter(i => i.k === 'post'),
              at = i => [i.x - N / 2 + 0.5, i.y - N / 2 + 0.5],
              C = [this.pal.accent, '#fff3c9', this.pal.roof, '#6cc0a8'];
            for (const i of F.items)
              if (i.up) {
                const [x, z] = at(i);
                B.frame(x, 0, z, 0);
                L.frame(x, 0, z, 0);
                this.deco(B, L, i.k);
              }
            B.frame(0, 0, 0, 0);
            L.frame(0, 0, 0, 0);
            const rope = (p, q) => {
              if (!p.up || !q.up) return;
              const [x0, z0] = at(p),
                [x1, z1] = at(q),
                d = Math.hypot(x1 - x0, z1 - z0),
                n = Math.round(d / 0.42),
                r = Math.atan2(x1 - x0, z1 - z0) + 1.5708;
              let o = [x0, 2.08, z0];
              for (let i = 1; i <= n; i++) {
                const u = i / n,
                  e = [x0 + (x1 - x0) * u, 2.08 - (0.5 * 4 * u * (1 - u) * d) / 7, z0 + (z1 - z0) * u];
                V.push(...o, ...e);
                o = e;
                if (i < n) {
                  if (i % 2) L.add('sph', [0.1, 0.12, 0.1], [e[0], e[1] - 0.07, e[2]], ['#ffe08a', '#ffb0a0', '#a8e6ff'][i % 3]);
                  else B.add('cone', [0.2, 0.24, 0.02], [e[0], e[1] - 0.13, e[2]], C[((i / 2) % 4) | 0], [3.1416, r, 0]);
                }
              }
            };
            for (let i = 0; i < 4; i++) rope(P[i], P[(i + 1) % 4]);
            rope(P[0], P[2]);
            rope(P[1], P[3]);
            const m = new T.Mesh(B.geo(), this.mat);
            m.castShadow = true;
            G.add(m);
            if (L.p.length) G.add(new T.Mesh(L.geo(), this.glow));
            if (V.length) {
              const g = new T.BufferGeometry();
              g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
              G.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#2a2330' })));
            }
            const h = (this.fsH = new T.Mesh(
              new T.PlaneGeometry(11, 11).rotateX(-1.5708),
              new T.MeshBasicMaterial({ map: this.haloT, transparent: true, depthWrite: false, opacity: 0 })
            ));
            h.position.set(0, 0.05, 0);
            G.add(h);
            this.scene.add(G);
          }
        }
        if (this.fsG) {
          this.fsH.visible = day < 0.98 && P0(s);
          this.fsH.material.opacity = (1 - day) * 0.75;
        }
      }
      lines(s, day) {
        // power poles, wires and the lamps on them
        const P = s.power,
          k = P ? P.v + ':' + s.objs.filter(o => o.pw && o.card.home && o.pw.cut).map(o => o.id) : '';
        if (this.gridK !== k || this.gridP !== P) {
          this.gridK = k;
          this.gridP = P;
          if (this.gridG) {
            V.drop(this.gridG);
            this.gridG.traverse(q => q.geometry && q.geometry.dispose());
          }
          const G = (this.gridG = new T.Group());
          this.scene.add(G);
          if (P) {
            const B = new Build(),
              L = new Build(),
              V = [],
              far = [],
              at = new Map(P.poles.map(p => [p.id, p])),
              live = this.sim.live(),
              o2 = N / 2,
              H = 1.95,
              wire = (a, b, sag) => {
                let q = a;
                for (let i = 1; i <= 8; i++) {
                  const t = i / 8,
                    r = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
                  V.push(...q, ...r);
                  q = r;
                }
              };
            this.halos = [];
            for (const p of P.poles) {
              if (p.plan) continue;
              const x = p.x - o2,
                z = p.y - o2,
                q = at.get(p.a),
                kid = P.poles.find(c => c.a === p.id),
                n = q || kid,
                r = n ? Math.atan2(n.x - p.x, n.y - p.y) : 0;
              p.up
                ? B.frame(x, 0, z, r * 57.296)
                : B.f.compose(
                    new T.Vector3(x, 0.06, z),
                    new T.Quaternion().setFromEuler(new T.Euler(1.5, p.id, 0, 'YXZ')),
                    new T.Vector3(1, 1, 1)
                  );
              B.add('box', [0.065, H + 0.12, 0.065], [0, (H + 0.12) / 2, 0], '#54392a');
              B.add('box', [0.6, 0.045, 0.045], [0, H - 0.08, 0], '#5f4130');
              for (const i of [-1, 1]) B.add('cyl', [0.045, 0.09, 0.045], [i * 0.26, H, 0], '#dfe9ee');
              if ([0, 1].some(a => [0, 1].some(b => s.tiles[(p.y - a) * N + p.x - b] === 1))) {
                B.add('box', [0.05, 0.05, 0.3], [0, H - 0.4, 0.16], '#4a4f59');
                const on = live.has(p.id);
                (on ? L : B).add('sph', [0.15, 0.13, 0.15], [0, H - 0.47, 0.3], on ? '#ffe6a0' : '#7c838d');
                if (on) this.halos.push([x + Math.sin(r) * 0.3, z + Math.cos(r) * 0.3]);
              }
              if (q && p.up && q.up) {
                const off = Math.atan2(q.x - p.x, q.y - p.y),
                  a = Math.cos(off) * 0.26,
                  b = -Math.sin(off) * 0.26;
                for (const i of [-1, 1])
                  wire([x + a * i, H + 0.05, z + b * i], [q.x - o2 + a * i, H + 0.05, q.y - o2 + b * i], 0.16);
              }
              if (p.a == null && p.up) {
                for (const i of [-1, 1]) {
                  const n0 = V.length;
                  wire([x + i * 0.26, H + 0.05, z], [x + i * 0.26, H + 1.1, -o2 - 7], 0.5);
                  far.push([n0, V.length]);
                }
                B.add('box', [0.3, 0.42, 0.26], [0, H - 0.55, -0.2], '#59616b')
                  .add('cyl', [0.07, 0.12, 0.07], [-0.08, H - 0.28, -0.2], '#c9d3dc')
                  .add('cyl', [0.07, 0.12, 0.07], [0.08, H - 0.28, -0.2], '#c9d3dc');
              }
            }
            for (const o of s.objs)
              if (o.pw && o.pw.at != null && !o.pw.cut) {
                const p = at.get(o.pw.at);
                if (p?.up) {
                  const bx = o.card.parts.find(q => q.p === 'box' || q.p === 'pillar' || q.p === 'wall'),
                    c = [o.x + o.card.size / 2 - o2, bx ? bx.y + bx.s[1] * 0.95 : 0.8, o.y + o.card.size / 2 - o2],
                    px = p.x - o2,
                    pz = p.y - o2,
                    dx = px - c[0],
                    dz = pz - c[2],
                    d = Math.hypot(dx, dz) || 1,
                    r = Math.min(d * 0.7, 0.62);
                  wire([px, H, pz], [c[0] + (dx / d) * r, c[1], c[2] + (dz / d) * r], 0.06);
                }
              }
            if (B.p.length) {
              const m = new T.Mesh(B.geo(), this.mat);
              m.castShadow = true;
              G.add(m);
            }
            if (L.p.length) G.add(new T.Mesh(L.geo(), this.glow));
            if (V.length) {
              const g = new T.BufferGeometry();
              const A = new Float32Array((V.length / 3) * 4).fill(0.13);
              for (let i = 0; i < V.length / 3; i++) {
                const f = far.some(q => i * 3 >= q[0] && i * 3 < q[1]);
                A[i * 4 + 3] = f ? Math.max(0, 1 - Math.max(0, -N / 2 - V[i * 3 + 2]) / 4.5) * 0.6 : 0.6;
              }
              g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
              g.setAttribute('color', new T.BufferAttribute(A, 4));
              G.add(
                new T.LineSegments(
                  g,
                  this.wireM || (this.wireM = new T.LineBasicMaterial({ vertexColors: true, transparent: true }))
                )
              );
            }
            this.haloM =
              this.haloM || new T.MeshBasicMaterial({ map: this.haloT, transparent: true, depthWrite: false, opacity: 0 });
            const HG = (this.haloG = new T.Group());
            for (const [x, z] of this.halos) {
              const h = new T.Mesh(new T.PlaneGeometry(3.4, 3.4).rotateX(-1.5708), this.haloM);
              h.position.set(x, 0.04, z);
              HG.add(h);
            }
            G.add(HG);
          }
        }
        if (this.haloG) {
          this.haloG.visible = day < 0.98;
          this.haloM.opacity = (1 - day) * 0.6;
        }
      }
      scaffold(g, n) {
        const B = new Build(),
          h = n / 2 - 0.06,
          c = '#d9a24a';
        B.add('box', [n, 0.04, n], [0, 0.02, 0], '#c7a878');
        for (const i of [-1, 1]) for (const j of [-1, 1]) B.add('box', [0.06, 1.3, 0.06], [i * h, 0.65, j * h], c);
        for (const y of [0.65, 1.25])
          for (const i of [-1, 1]) {
            B.add('box', [n, 0.05, 0.05], [0, y, i * h], c);
            B.add('box', [0.05, 0.05, n], [i * h, y, 0], c);
          }
        const m = new T.Mesh(B.geo(), this.mat);
        m.castShadow = true;
        g.add(m);
      }
    }
  );
})();
