/* LiveTown, graphics: animals and vehicles. */
(() => {
  'use strict';
  const T = window.THREE,
    L = window.LG,
    V = window.LGView,
    { PARTS, DAY } = L;

  const { Build, shade } = V;
  let N = L.N;
  L.sizers.push(n => {
    N = n;
  });

  V.mixin(
    class {
      vehicle(r) {
        const g = new T.Group(),
          B = new Build(),
          L = new Build(),
          pal = this.pal,
          k = r.kind,
          C = r.body || { horse: '#8a5a36', wagon: shade(pal.trim, 0.2), car: pal.accent, bike: '#2f8f83' }[k],
          A = r.accent || { horse: '#2f2420', wagon: '#f3ede2', car: '#f3ede2', bike: '#2b2d34' }[k],
          D = shade(C, -0.25);
        g.legs = [];
        g.wheels = [];
        const horse = (z, C, A) => {
          const D = shade(C, -0.2);
          B.add('sph', [0.42, 0.46, 1], [0, 0.66, z], C)
            .add('box', [0.2, 0.46, 0.26], [0, 0.95, z + 0.42], C, [0.5, 0, 0])
            .add('box', [0.2, 0.22, 0.42], [0, 1.16, z + 0.62], C, [0.35, 0, 0])
            .add('box', [0.16, 0.15, 0.14], [0, 1.07, z + 0.82], shade(C, 0.25), [0.35, 0, 0])
            .add('box', [0.07, 0.4, 0.3], [0, 1.07, z + 0.33], A, [0.5, 0, 0])
            .add('cone', [0.09, 0.28, 0.5], [0, 0.6, z - 0.58], A, [0.35, 0, 0]);
          for (const i of [-1, 1])
            B.add('cone', [0.06, 0.13, 0.06], [i * 0.07, 1.33, z + 0.5], C).add(
              'sph',
              [0.045, 0.05, 0.045],
              [i * 0.105, 1.18, z + 0.68],
              '#221c24'
            );
          for (const [x, q] of [
            [-0.13, 0.3],
            [0.13, 0.3],
            [-0.13, -0.32],
            [0.13, -0.32]
          ]) {
            const m = new T.Mesh(
              new Build()
                .add('box', [0.11, 0.42, 0.12], [0, -0.21, 0], D)
                .add('box', [0.12, 0.08, 0.14], [0, -0.42, 0.01], '#2f2624')
                .geo(),
              this.mat
            );
            m.position.set(x, 0.46, z + q);
            m.castShadow = true;
            g.add(m);
            g.legs.push(m);
          }
        };
        const wheel = (x, y, z, q, w = 0.08, c = '#5a3f2c') => {
          const m = new T.Mesh(
            new Build()
              .add('cyl', [q, w, q], [0, 0, 0], c, [0, 0, 1.571])
              .add('box', [w * 1.25, q * 0.8, 0.06], [0, 0, 0], shade(c, 0.5))
              .add('box', [w * 1.25, 0.06, q * 0.8], [0, 0, 0], shade(c, 0.5))
              .geo(),
            this.mat
          );
          m.position.set(x, y, z);
          m.castShadow = true;
          g.add(m);
          g.wheels.push(m);
        };
        if (k === 'horse') {
          horse(0, C, A);
          B.add('box', [0.46, 0.07, 0.4], [0, 0.9, -0.02], pal.accent);
          g.seat = [0, 0.66, -0.02];
        }
        if (k === 'wagon') {
          horse(0.75, '#7d5233', '#2f2420');
          B.add('box', [0.8, 0.1, 1.15], [0, 0.42, -0.6], C)
            .add('box', [0.06, 0.28, 1.15], [-0.4, 0.58, -0.6], D)
            .add('box', [0.06, 0.28, 1.15], [0.4, 0.58, -0.6], D)
            .add('box', [0.8, 0.28, 0.06], [0, 0.58, -1.15], D)
            .add('box', [0.66, 0.08, 0.26], [0, 0.66, -0.1], shade(C, 0.2));
          for (const i of [-1, 1]) B.add('box', [0.05, 0.05, 1.1], [i * 0.25, 0.5, 0.35], D);
          B.add('box', [0.3, 0.28, 0.3], [-0.18, 0.6, -0.8], '#c99b5e').add('sph', [0.34, 0.3, 0.34], [0.18, 0.6, -0.85], A);
          for (const i of [-1, 1]) {
            wheel(i * 0.47, 0.3, -0.95, 0.6);
            wheel(i * 0.47, 0.25, -0.2, 0.5);
          }
          g.seat = [0, 0.5, -0.12];
        }
        if (k === 'car') {
          B.add('box', [0.86, 0.3, 1.75], [0, 0.4, 0], C)
            .add('box', [0.8, 0.16, 0.62], [0, 0.62, 0.52], C)
            .add('box', [0.82, 0.2, 0.3], [0, 0.64, -0.68], C)
            .add('box', [0.88, 0.08, 1.79], [0, 0.28, 0], '#3a3540')
            .add('box', [0.7, 0.3, 0.1], [0, 0.7, -0.42], '#5a3a28')
            .add('box', [0.5, 0.06, 0.06], [0, 0.72, 0.14], '#2b2d34')
            .add('box', [0.9, 0.09, 0.08], [0, 0.3, 0.9], A)
            .add('box', [0.9, 0.09, 0.08], [0, 0.3, -0.9], A);
          L.add('box', [0.74, 0.26, 0.03], [0, 0.83, 0.24], '#cfeef7', [-0.3, 0, 0]);
          for (const i of [-1, 1]) {
            L.add('cyl', [0.16, 0.05, 0.16], [i * 0.28, 0.5, 0.88], '#fff0b8', [1.571, 0, 0]).add(
              'box',
              [0.14, 0.08, 0.03],
              [i * 0.3, 0.5, -0.885],
              '#ff5a4d'
            );
            for (const z of [0.55, -0.55]) wheel(i * 0.42, 0.2, z, 0.42, 0.14, '#26272c');
          }
          g.seat = [0, 0.24, -0.16];
        }
        if (k === 'bike') {
          wheel(0, 0.24, 0.36, 0.48, 0.05, '#26272c');
          wheel(0, 0.24, -0.36, 0.48, 0.05, '#26272c');
          B.add('box', [0.05, 0.05, 0.5], [0, 0.36, 0.02], C, [0.5, 0, 0])
            .add('box', [0.05, 0.34, 0.05], [0, 0.4, -0.12], C)
            .add('box', [0.05, 0.46, 0.05], [0, 0.46, 0.3], C, [-0.2, 0, 0])
            .add('box', [0.36, 0.04, 0.04], [0, 0.68, 0.26], A)
            .add('box', [0.14, 0.05, 0.24], [0, 0.58, -0.14], A);
          g.seat = [0, 0.4, -0.14];
        }
        const m = new T.Mesh(B.geo(), this.mat);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
        if (L.p.length) g.add(new T.Mesh(L.geo(), this.glow));
        g.scale.setScalar(1.1);
        return g;
      }
      animal(p) {
        const g = new T.Group(),
          B = new Build(),
          k = p.kind,
          pickC = a => a[Math.floor(p.look * a.length)],
          C =
            p.body ||
            {
              dog: pickC(['#b9803f', '#3a3230', '#e8d9bd', '#8a5a36']),
              cat: pickC(['#e0893c', '#3b3a40', '#b7b2ab', '#f3ede2']),
              chicken: pickC(['#fbf5e9', '#b5653a', '#e8c078']),
              cow: pickC(['#f7f2ea', '#8a5236', '#f7f2ea'])
            }[k],
          A = p.accent || { dog: '#5a3a28', cat: '#fbf5e9', chicken: '#e0402f', cow: C === '#8a5236' ? '#f3e6d2' : '#33292b' }[k],
          D = shade(C, -0.2);
        g.legs = [];
        const leg = (w, h, x, z, c) => {
            const m = new T.Mesh(new Build().add('box', [w, h, w], [0, -h / 2, 0], c || D).geo(), this.mat);
            m.position.set(x, h, z);
            m.castShadow = true;
            g.add(m);
            g.legs.push(m);
          },
          four = (w, h, x, z, c) => {
            for (const [a, b] of [
              [-1, 1],
              [1, 1],
              [-1, -1],
              [1, -1]
            ])
              leg(w, h, a * x, b * z, c);
          },
          eyes = (x, y, z, r) => {
            for (const i of [-1, 1]) B.add('sph', [r, r * 1.2, r], [i * x, y, z], '#1f1b20');
          };
        if (k === 'dog') {
          four(0.06, 0.17, 0.075, 0.14);
          B.add('sph', [0.22, 0.22, 0.46], [0, 0.26, 0], C)
            .add('sph', [0.21, 0.2, 0.2], [0, 0.4, 0.22], C)
            .add('box', [0.09, 0.08, 0.13], [0, 0.37, 0.34], shade(C, 0.25))
            .add('sph', [0.04, 0.035, 0.03], [0, 0.4, 0.405], '#1f1b20')
            .add('cyl', [0.17, 0.03, 0.17], [0, 0.33, 0.15], '#d5402f', [0.5, 0, 0]);
          for (const i of [-1, 1]) B.add('box', [0.05, 0.13, 0.08], [i * 0.1, 0.41, 0.2], A, [0, 0, i * 0.3]);
          eyes(0.055, 0.43, 0.31, 0.03);
          g.tail = [0, 0.33, -0.2, 0.05, 0.2, C];
        }
        if (k === 'cat') {
          four(0.045, 0.13, 0.05, 0.1);
          B.add('sph', [0.16, 0.17, 0.36], [0, 0.2, 0], C)
            .add('sph', [0.17, 0.16, 0.16], [0, 0.32, 0.17], C)
            .add('box', [0.06, 0.04, 0.04], [0, 0.29, 0.245], A)
            .add('sph', [0.1, 0.1, 0.08], [0, 0.17, 0.13], A);
          for (const i of [-1, 1]) B.add('cone', [0.065, 0.09, 0.04], [i * 0.05, 0.415, 0.17], C);
          eyes(0.04, 0.335, 0.24, 0.028);
          g.tail = [0, 0.24, -0.15, 0.035, 0.3, C];
        }
        if (k === 'chicken') {
          leg(0.025, 0.1, -0.04, 0, '#eba02f');
          leg(0.025, 0.1, 0.04, 0, '#eba02f');
          B.add('sph', [0.19, 0.19, 0.26], [0, 0.19, 0], C)
            .add('cone', [0.13, 0.18, 0.1], [0, 0.27, -0.13], C, [-0.9, 0, 0])
            .add('sph', [0.1, 0.16, 0.1], [0, 0.31, 0.1], C)
            .add('cone', [0.04, 0.07, 0.04], [0, 0.33, 0.18], '#eba02f', [1.571, 0, 0])
            .add('box', [0.02, p.sex === 'm' && p.b0 != null && this.sim.grownPet(p) ? 0.11 : 0.05, 0.09], [0, 0.415, 0.1], A)
            .add('sph', [0.03, 0.05, 0.03], [0, 0.28, 0.155], A);
          for (const i of [-1, 1]) B.add('sph', [0.04, 0.12, 0.17], [i * 0.095, 0.2, -0.01], shade(C, -0.1));
          eyes(0.04, 0.35, 0.135, 0.02);
        }
        if (k === 'chicken' && p.sex === 'm' && this.sim.grownPet(p))
          for (let i = 0; i < 3; i++)
            B.add('box', [0.03, 0.2 - i * 0.03, 0.06], [(i - 1) * 0.04, 0.36, -0.2], ['#2f5d50', '#c0502f', '#2b3a55'][i], [
              -0.6,
              0,
              (i - 1) * 0.3
            ]);
        if (k === 'cow' && p.sex === 'm' && this.sim.grownPet(p))
          for (const i of [-1, 1]) B.add('cone', [0.07, 0.24, 0.07], [i * 0.2, 0.86, 0.5], '#efe6d2', [0, 0, -i * 1.1]);
        if (k === 'cow') {
          four(0.1, 0.3, 0.15, 0.3, C);
          B.add('box', [0.42, 0.4, 0.86], [0, 0.48, 0], C)
            .add('box', [0.43, 0.22, 0.26], [0.003, 0.55, -0.16], A)
            .add('box', [0.2, 0.02, 0.3], [-0.05, 0.685, 0.18], A)
            .add('box', [0.26, 0.26, 0.3], [0, 0.66, 0.54], C)
            .add('box', [0.22, 0.14, 0.1], [0, 0.59, 0.71], '#f0b9a8')
            .add('sph', [0.16, 0.1, 0.16], [0, 0.27, -0.2], '#f0b9a8');
          for (const i of [-1, 1])
            B.add('cone', [0.05, 0.13, 0.05], [i * 0.11, 0.84, 0.5], '#efe6d2', [0, 0, -i * 0.5])
              .add('box', [0.12, 0.06, 0.04], [i * 0.19, 0.74, 0.47], D)
              .add('box', [0.02, 0.03, 0.02], [i * 0.05, 0.61, 0.762], '#6b3a36');
          eyes(0.085, 0.71, 0.69, 0.04);
          g.tail = [0, 0.62, -0.43, 0.04, 0.34, D];
        }
        const m = new T.Mesh(B.geo(), this.mat);
        m.castShadow = true;
        g.add(m);
        g.main = m;
        if (g.tail) {
          const [x, y, z, w, h, c] = g.tail;
          g.tail = new T.Mesh(new Build().add('box', [w, h, w], [0, k === 'cow' ? -h / 2 : h / 2, 0], c).geo(), this.mat);
          g.tail.position.set(x, y, z);
          g.add(g.tail);
        }
        g.scale.setScalar({ dog: 1.15, cat: 1.1, chicken: 1.1, cow: 1.15 }[k]);
        return g;
      }
      wildMesh(w) {
        const g = new T.Group(),
          B = new Build(),
          k = w.kind,
          clim = this.sim.s.card.climate,
          pick = a => a[Math.floor(w.look * a.length)],
          add = (B, x, y, z) => {
            const m = new T.Mesh(B.geo(), this.mat);
            m.position.set(x, y, z);
            m.castShadow = k !== 'fish';
            g.add(m);
            return m;
          },
          eyes = (x, y, z, r) => {
            for (const i of [-1, 1]) B.add('sph', [r, r, r], [i * x, y, z], '#1f1b20');
          };
        g.legs = [];
        g.wings = [];
        const four = (w, h, x, z, c) => {
          for (const [a, b] of [
            [-1, 1],
            [1, 1],
            [-1, -1],
            [1, -1]
          ])
            g.legs.push(add(new Build().add('box', [w, h, w], [0, -h / 2, 0], c), a * x, h, b * z));
        };
        if (k === 'bird') {
          const C = pick(
            clim === 'tropical'
              ? ['#e6397a', '#2f9fd0', '#3fae5a', '#f2b632']
              : clim === 'desert'
                ? ['#8a6a4a', '#c98f5c', '#4a4250']
                : ['#4a5568', '#c2543c', '#6b5a48', '#3f6fa8']
          );
          B.add('sph', [0.13, 0.12, 0.22], [0, 0.1, 0], C)
            .add('sph', [0.1, 0.1, 0.1], [0, 0.17, 0.1], C)
            .add('sph', [0.09, 0.07, 0.13], [0, 0.07, 0.04], '#f3ede2')
            .add('cone', [0.035, 0.07, 0.035], [0, 0.165, 0.17], '#eba02f', [1.571, 0, 0])
            .add('box', [0.07, 0.015, 0.13], [0, 0.11, -0.15], shade(C, -0.25));
          eyes(0.035, 0.185, 0.135, 0.018);
          for (const i of [-1, 1])
            B.add('box', [0.014, 0.06, 0.014], [i * 0.03, 0.03, 0.01], '#c98a3f').add(
              'box',
              [0.026, 0.01, 0.05],
              [i * 0.03, 0.005, 0.025],
              '#c98a3f'
            );
          for (const i of [-1, 1])
            g.wings.push(
              add(new Build().add('box', [0.2, 0.015, 0.13], [i * 0.1, 0, 0], shade(C, -0.15)), i * 0.04, 0.14, -0.01)
            );
        }
        if (k === 'squirrel') {
          const C = clim === 'frozen' ? pick(['#8b8f98', '#a9603a']) : pick(['#a9603a', '#8a4f2f', '#777b84']);
          B.add('sph', [0.12, 0.14, 0.2], [0, 0.11, 0], C)
            .add('sph', [0.1, 0.1, 0.11], [0, 0.2, 0.1], C)
            .add('sph', [0.07, 0.09, 0.06], [0, 0.1, 0.08], '#f3ede2');
          for (const i of [-1, 1]) B.add('cone', [0.03, 0.06, 0.025], [i * 0.03, 0.265, 0.09], C);
          eyes(0.04, 0.215, 0.14, 0.018);
          B.add('sph', [0.1, 0.24, 0.12], [0, 0.23, -0.15], shade(C, 0.12), [-0.25, 0, 0]).add(
            'sph',
            [0.09, 0.1, 0.1],
            [0, 0.34, -0.11],
            shade(C, 0.2)
          );
          four(0.03, 0.05, 0.05, 0.06, shade(C, -0.2));
        }
        if (k === 'lizard') {
          const C = pick(
            clim === 'desert'
              ? ['#b98a4a', '#8a9a4a', '#c0653a']
              : clim === 'volcanic'
                ? ['#4a4250', '#c0502f']
                : ['#4f8f4a', '#7a9a3a', '#3f8f7d']
          );
          B.add('sph', [0.09, 0.05, 0.24], [0, 0.045, 0], C)
            .add('sph', [0.08, 0.05, 0.1], [0, 0.055, 0.15], C)
            .add('cone', [0.055, 0.24, 0.04], [0, 0.035, -0.21], shade(C, -0.15), [-1.571, 0, 0])
            .add('box', [0.02, 0.012, 0.22], [0, 0.072, 0], shade(C, 0.35));
          eyes(0.035, 0.075, 0.17, 0.018);
          for (const [a, b] of [
            [-1, 1],
            [1, 1],
            [-1, -1],
            [1, -1]
          ])
            g.legs.push(
              add(new Build().add('box', [0.08, 0.02, 0.025], [a * 0.04, 0, 0], shade(C, -0.15)), a * 0.035, 0.02, b * 0.07)
            );
        }
        if (k === 'fish') {
          const C = pick(clim === 'tropical' ? ['#f2a03d', '#e6397a', '#f7e04b'] : ['#cfdbe4', '#e08a4a', '#9fb4c4']);
          B.add('sph', [0.1, 0.13, 0.3], [0, 0, 0], C)
            .add('cone', [0.03, 0.13, 0.15], [0, 0, -0.19], shade(C, -0.15), [1.571, 0, 0])
            .add('box', [0.015, 0.08, 0.1], [0, 0.08, 0], shade(C, -0.2));
          eyes(0.045, 0.02, 0.1, 0.02);
        }
        if (k === 'fox' || k === 'wolf') {
          const f = k === 'fox',
            C = f ? '#cf6a2c' : '#767c88',
            D = f ? '#3a2a28' : '#565c68',
            z = f ? 1 : 1.35;
          B.add('sph', [0.2 * z, 0.2 * z, 0.48 * z], [0, 0.27 * z, 0], C)
            .add('sph', [0.19 * z, 0.18 * z, 0.19 * z], [0, 0.41 * z, 0.24 * z], C)
            .add('cone', [0.09 * z, 0.19 * z, 0.08 * z], [0, 0.375 * z, 0.37 * z], f ? '#f7efe4' : '#b8bdc6', [1.571, 0, 0])
            .add('sph', [0.035, 0.03, 0.03], [0, 0.385 * z, 0.47 * z], '#1f1b20')
            .add('sph', [0.13 * z, 0.13 * z, 0.14 * z], [0, 0.25 * z, 0.17 * z], f ? '#f7efe4' : '#a5abb5');
          for (const i of [-1, 1]) B.add('cone', [0.08 * z, 0.13 * z, 0.05 * z], [i * 0.065 * z, 0.53 * z, 0.22 * z], i && D);
          eyes(0.055 * z, 0.435 * z, 0.325 * z, 0.026);
          B.add('sph', [0.12 * z, 0.12 * z, 0.36 * z], [0, 0.27 * z, -0.38 * z], C, [0.35, 0, 0]).add(
            'sph',
            [0.09 * z, 0.09 * z, 0.13 * z],
            [0, 0.21 * z, -0.54 * z],
            f ? '#f7efe4' : D
          );
          four(0.055 * z, 0.19 * z, 0.07 * z, 0.15 * z, D);
        }
        if (k === 'bear') {
          const C = clim === 'frozen' ? '#efeae0' : '#5b3d2a',
            D = shade(C, -0.18);
          B.add('sph', [0.62, 0.6, 1.02], [0, 0.56, 0], C)
            .add('sph', [0.42, 0.4, 0.4], [0, 0.76, 0.5], C)
            .add('box', [0.2, 0.16, 0.2], [0, 0.68, 0.7], shade(C, 0.22))
            .add('sph', [0.08, 0.06, 0.05], [0, 0.73, 0.81], '#1f1b20')
            .add('sph', [0.14, 0.13, 0.1], [0, 0.6, -0.5], C);
          for (const i of [-1, 1]) B.add('sph', [0.13, 0.13, 0.08], [i * 0.16, 0.94, 0.46], D);
          eyes(0.1, 0.81, 0.67, 0.045);
          four(0.18, 0.32, 0.2, 0.3, D);
        }
        g.main = add(B, 0, 0, 0);
        g.main.castShadow = k !== 'fish';
        g.scale.setScalar(1.15);
        return g;
      }
      drawWild(dt, alpha) {
        const s = this.sim.s,
          M = this.wildM || (this.wildM = new Map()),
          live = new Set(),
          k = this.reduced ? 0 : 1,
          t = this.time;
        for (const w of s.wild || []) {
          live.add(w.id);
          let m = M.get(w.id);
          if (!m) {
            m = { g: this.wildMesh(w), r: w.look * 6 };
            this.scene.add(m.g);
            M.set(w.id, m);
          }
          const g = m.g,
            dx = w.x - w.px,
            dy = w.y - w.py,
            mv = Math.abs(dx) + Math.abs(dy) > 0.004,
            Z = w.pz + (w.z - w.pz) * alpha;
          let X = w.px + dx * alpha,
            Y = w.py + dy * alpha;
          const tx = Math.round(X),
            ty = Math.round(Y);
          if (mv) {
            let d = Math.atan2(dx, dy) - m.r;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            m.r += d * Math.min(1, dt * 8);
          }
          g.rotation.y = m.r;
          let y = Z;
          if (w.kind !== 'fish' && Z < 0.25) {
            if (!this.deck || this.deck.s !== s || this.deck.v !== s.woods) {
              this.deck = { s, v: s.woods, m: new Map(s.decor.map(d => [d.y * N + d.x, d])) };
            }
            const d = this.deck.m.get(ty * N + tx),
              top = d?.k === 'stump' && !d.ash ? window.LG.stumpSize(d) : null;
            // birds, and anything that rests on a stump, stand on the middle of it and not beside it in the air
            const perch = d && !mv && (w.kind === 'bird' || top) ? 1 : 0;
            m.perch = (m.perch || 0) + (perch - (m.perch || 0)) * Math.min(1, dt * 9);
            if (d && m.perch > 0.01) {
              X += (d.x - X) * m.perch;
              Y += (d.y - Y) * m.perch;
            }
            if (top)
              y +=
                Math.max(m.perch, Math.min(1, Math.max(0, (top.w * 0.55 + 0.12 - Math.hypot(X - d.x, Y - d.y)) / 0.12))) *
                (top.h + (this.snow ? 0.03 : 0));
            else if (d) {
              const r = Math.max(0, 1 - Math.hypot(X - d.x, Y - d.y) * 1.6);
              y +=
                (d.ash ? 0 : d.k === 'rock' ? d.h * 0.95 * window.LG.rockSize(d) : w.kind === 'bird' ? d.h * 1.45 : d.h * 0.75) *
                Math.min(1, r * 1.8);
            }
            y += this.level(X - N / 2 + 0.5, Y - N / 2 + 0.5);
          }
          if (w.kind === 'fish') {
            const j = s.t + alpha - (w.jump ?? -99),
              up = j >= 0 && j < 5 ? Math.sin((j / 5) * 3.14) : 0;
            g.visible = !s.sky.iced;
            y = -0.205 + up * 0.55;
            g.rotation.x = up ? (j < 2.5 ? -0.7 : 0.7) * k : 0;
            g.main.rotation.y = Math.sin(t * (mv ? 9 : 3) + w.id) * 0.22 * k;
          }
          g.position.set(
            X - N / 2 + 0.5,
            y +
              (w.kind === 'squirrel' && mv
                ? Math.abs(Math.sin(t * 15)) * 0.08 * k
                : w.kind === 'bird' && !mv && !this.sim.night
                  ? Math.max(0, Math.sin(t * 5 + w.id * 3) - 0.86) * 0.3 * k
                  : 0),
            Y - N / 2 + 0.5
          );
          if (w.kind === 'bird') {
            const fly = Z > 0.12 || mv;
            g.wings.forEach((q, i) => {
              q.rotation.z = fly ? Math.sin(t * 22 + w.id) * 0.9 * (i ? 1 : -1) * (k || 0.3) : (i ? -1 : 1) * 1.25;
            });
            g.main.rotation.x = fly ? 0 : Math.max(0, Math.sin(t * 3 + w.id * 2) - 0.4) * 0.9 * k;
          } else if (w.kind !== 'fish') {
            g.legs.forEach((l, i) => {
              l.rotation.x = mv ? Math.sin(t * (w.kind === 'bear' ? 6 : 14) + (i % 3 ? 3.14 : 0)) * 0.55 * k : 0;
            });
            if (w.kind === 'wolf') g.main.rotation.x = s.t - (w.howl || -99) < 14 ? -0.45 : 0;
            if (w.kind === 'fox') g.main.position.y = w.st === 'home' ? 0 : -0.03;
            if (w.st === 'eat') g.main.rotation.x = 0.2 + Math.sin(t * 5) * 0.06 * k;
          }
          if (w.id === this.selPet) {
            this.ring.visible = true;
            this.ring.position.set(g.position.x, 0.03 + this.level(g.position.x, g.position.z), g.position.z);
            this.ring.scale.setScalar({ bear: 1.5, wolf: 1.1, fox: 0.9 }[w.kind] || 0.6);
          }
        }
        for (const [id, m] of M)
          if (!live.has(id)) {
            V.drop(m.g);
            M.delete(id);
          }
      }
      drawPets(dt, alpha) {
        {
          const E = this.sim.s.eggs || [],
            Q = this.eggM || (this.eggM = new Map()),
            on = new Set();
          for (const e of E) {
            on.add(e.id);
            if (!Q.has(e.id)) {
              const m = new T.Mesh(
                this.eggG || (this.eggG = new Build().add('sph', [0.1, 0.125, 0.1], [0, 0.06, 0], '#fff6e6').geo()),
                this.mat
              );
              m.castShadow = true;
              m.position.set(
                e.x - N / 2 + 0.5 + (((e.id * 37) % 10) - 5) * 0.05,
                0,
                e.y - N / 2 + 0.5 + (((e.id * 53) % 10) - 5) * 0.05
              );
              this.scene.add(m);
              Q.set(e.id, m);
            }
          }
          for (const [id, m] of Q)
            if (!on.has(id)) {
              V.drop(m);
              Q.delete(id);
            }
        }
        const s = this.sim.s,
          M = this.petM || (this.petM = new Map()),
          live = new Set(),
          k = this.reduced ? 0 : 1,
          t = this.time;
        for (const p of s.pets || []) {
          live.add(p.id);
          let m = M.get(p.id);
          const old = Math.floor(this.sim.petAge(p) * 8),
            grown = this.sim.grownPet(p);
          if (m && m.grown !== grown) {
            V.drop(m.g);
            m = null;
          }
          if (!m) {
            m = { g: this.animal(p), r: p.look * 6, grown };
            m.s0 = m.g.scale.x;
            this.scene.add(m.g);
            M.set(p.id, m);
          }
          {
            const B = window.LG.BREED[p.kind],
              q = Math.min(1, this.sim.petAge(p) / B.adult);
            m.g.scale.setScalar(m.s0 * (0.45 + 0.55 * q) * (p.sex === 'm' ? 1.07 : 1));
          }
          const g = m.g,
            dx = p.x - p.px,
            dy = p.y - p.py,
            mv = Math.abs(dx) + Math.abs(dy) > 0.005;
          g.position.set(
            p.px + dx * alpha - N / 2 + 0.5,
            mv && p.kind === 'chicken' ? Math.abs(Math.sin(t * 16)) * 0.03 * k : 0,
            p.py + dy * alpha - N / 2 + 0.5
          );
          g.position.y += this.level(g.position.x, g.position.z);
          if (mv) {
            let d = Math.atan2(dx, dy) - m.r;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            m.r += d * Math.min(1, dt * 9);
          }
          g.rotation.y = m.r;
          g.legs.forEach((l, i) => {
            l.rotation.x = mv ? Math.sin(t * (p.kind === 'cow' ? 6 : 14) + (i % 3 ? 3.14 : 0)) * 0.6 * k : 0;
          });
          if (g.tail) {
            if (p.kind === 'dog') g.tail.rotation.set(-0.7, 0, Math.sin(t * (s.t - (p.love || -99) < 30 ? 18 : 7)) * 0.5 * k);
            else if (p.kind === 'cat')
              g.tail.rotation.set(-0.35 + Math.sin(t * 1.6 + p.id) * 0.2 * k, 0, Math.sin(t * 1.3 + p.id) * 0.25 * k);
            else g.tail.rotation.z = Math.sin(t * 1.7 + p.id) * 0.3 * k;
          }
          const zz = p.st === 'sleep',
            H = { dog: 0.17, cat: 0.13, chicken: 0.1, cow: 0.3 }[p.kind] * g.scale.x;
          if (zz) {
            g.position.y -= H * 0.82;
            g.legs.forEach((l, i) => {
              l.rotation.x = i < 2 ? -1.4 : 1.4;
            });
            g.scale.y *= 1 + Math.sin(t * 1.4 + p.id) * 0.025 * k;
            if (g.tail) g.tail.rotation.set(-1.2, 0, 0.9);
          }
          const quarrel = p.st === 'fight',
            hop = p.st === 'play' && !zz;
          if (quarrel || hop) {
            const o = s.pets.find(q => q.id === p.with) || s.cits.find(q => q.id === p.with);
            if (o && !mv) m.r = Math.atan2(o.x - p.x, o.y - p.y);
            g.rotation.y = m.r;
            g.position.y += Math.abs(Math.sin(t * (quarrel ? 15 : 8) + p.id)) * (quarrel ? 0.12 : 0.08) * k;
            if (quarrel) {
              g.position.x += Math.sin(m.r) * Math.sin(t * 13 + p.id * 2) * 0.13 * k;
              g.position.z += Math.cos(m.r) * Math.sin(t * 13 + p.id * 2) * 0.13 * k;
            }
          }
          if (p.id === this.selPet) {
            this.ring.visible = true;
            this.ring.position.set(g.position.x, 0.03 + this.level(g.position.x, g.position.z), g.position.z);
            this.ring.scale.setScalar({ dog: 0.9, cat: 0.75, chicken: 0.65, cow: 1.5 }[p.kind] + Math.sin(t * 4) * 0.05 * k);
          }
          const eat =
            !mv &&
            !zz &&
            (p.st === 'eat' || ((p.kind === 'chicken' || p.kind === 'cow') && !p.st && Math.sin(t * 0.5 + p.id * 2) > 0.2));
          g.main.rotation.x = zz
            ? 0
            : eat
              ? p.kind === 'cow'
                ? 0.16
                : p.kind !== 'chicken'
                  ? 0.3 + Math.sin(t * 8 + p.id) * 0.06 * k
                  : 0.5 + Math.sin(t * 9 + p.id) * 0.3 * k
              : s.t - (p.bark || -99) < 12
                ? -0.2 + Math.sin(t * 16) * 0.15 * k
                : 0;
        }
        for (const [id, m] of M)
          if (!live.has(id)) {
            V.drop(m.g);
            M.delete(id);
          }
      }
      drawRides(dt, alpha) {
        const s = this.sim.s,
          M = this.rideM || (this.rideM = new Map()),
          live = new Set(),
          k = this.reduced ? 0 : 1;
        for (const r of s.rides || []) {
          live.add(r.id);
          let m = M.get(r.id);
          if (!m) {
            m = { g: this.vehicle(r), r: 0.8 + (r.id % 5) * 0.5, roll: 0 };
            this.scene.add(m.g);
            M.set(r.id, m);
          }
          const g = m.g,
            c = r.rider && this.sim.c(r.rider),
            q = c && this.citM.get(c.id);
          if (q) {
            const x = c.px + (c.x - c.px) * alpha,
              y = c.py + (c.y - c.py) * alpha,
              v = Math.hypot(c.x - c.px, c.y - c.py);
            m.r = q.r;
            g.position.set(x - N / 2 + 0.5, this.level(x - N / 2 + 0.5, y - N / 2 + 0.5), y - N / 2 + 0.5);
            m.roll += v * dt * 22;
            const S = g.seat;
            q.g.position.set(
              g.position.x + Math.sin(m.r) * S[2] * 1.1,
              S[1] * 1.1 - 0.12 + (r.kind === 'car' ? 0 : Math.abs(Math.sin(m.roll)) * 0.05 * k),
              g.position.z + Math.cos(m.r) * S[2] * 1.1
            );
            for (const l of q.g.legs) l.rotation.x = r.kind === 'horse' ? -0.5 : -1.4;
            for (const a of q.g.arms) a.rotation.x = -1;
            q.g.body.position.y = 0;
            g.legs.forEach((l, i) => {
              l.rotation.x = v > 0.01 ? Math.sin(m.roll * 1.4 + (i === 0 || i === 3 ? 0 : 3.14)) * 0.75 * k : 0;
            });
          } else {
            if (r.face != null) {
              let d = r.face - m.r;
              d = Math.atan2(Math.sin(d), Math.cos(d));
              m.r += d * Math.min(1, dt * 5);
            }
            let X = r.x - N / 2 + 0.5,
              Z = r.y - N / 2 + 0.5;
            const u = m.seen ? Math.min(1, dt * 3) : 1;
            m.seen = 1;
            X += Math.cos(r.face || 0) * (r.face == null ? 0 : 0.32);
            Z -= Math.sin(r.face || 0) * 0.32;
            g.position.set(g.position.x + (X - g.position.x) * u, 0, g.position.z + (Z - g.position.z) * u);
            for (const l of g.legs) l.rotation.x = 0;
          }
          {
            const h = s.t + alpha - (r.honk ?? -99);
            g.position.y = (h < 3 ? Math.abs(Math.sin(h * 9)) * 0.05 * k : 0) + (q ? this.level(g.position.x, g.position.z) : 0);
          }
          g.rotation.y = m.r;
          for (const w of g.wheels) w.rotation.x = m.roll * 1.6 * k;
        }
        for (const [id, m] of M)
          if (!live.has(id)) {
            V.drop(m.g);
            M.delete(id);
          }
      }
    }
  );
})();
