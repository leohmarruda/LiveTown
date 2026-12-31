/* LiveTown, graphics: people, characters, their tools and portraits. */
(() => {
  'use strict';
  const T = window.THREE,
    L = window.LG,
    V = window.LGView,
    { PARTS, DAY } = L;

  const { Build, shade } = V;

  V.mixin(
    class {
      artist(c, g, m, act, doing, k) {
        // people making art, with what they need in front of them
        const art = doing ? this.sim.artOf(c, act) : null,
          inst = art === 'music' ? this.sim.plays(c, act) : null,
          total = { paint: 40, sculpt: 40 }[act?.act] || 40,
          step =
            art === 'paint'
              ? Math.min(5, Math.floor((1 - act.left / total) * 6))
              : art === 'sculpt'
                ? (c.carve?.n || 0) * 2 + (act.left < total / 2 ? 1 : 0)
                : 0,
          key = art ? [art, inst, step].join() : c.hands ? 'hands' + c.hands : '';
        if (g.artK !== key) {
          if (g.artP) for (const q of g.artP) V.drop(q);
          g.artP = null;
          g.artK = key;
          if (key) {
            const B = new Build(),
              L = new Build(),
              P = (g.artP = []),
              W = '#7a4d2f';
            if (c.hands && !art) {
              const s = c.hands === 'post' ? 0.62 : 0.72;
              this.deco(B, L, c.hands);
              const q = new T.Mesh(B.geo(), this.mat);
              q.scale.setScalar(s);
              if (c.hands === 'post') {
                q.rotation.x = 1.35;
                q.position.set(0.2, 0.62, -0.62);
              } else q.position.set(0, 0.34, 0.42);
              q.castShadow = true;
              g.add(q);
              P.push(q);
            } else {
              if (inst === 'piano') {
                B.add('box', [1.1, 0.62, 0.34], [0, 0.42, 0.66], '#2b2126')
                  .add('box', [1.14, 0.06, 0.4], [0, 0.76, 0.66], '#3b2d33')
                  .add('box', [1.06, 0.06, 0.2], [0, 0.4, 0.44], '#2b2126')
                  .add('box', [0.98, 0.02, 0.15], [0, 0.44, 0.44], '#fbf7ee')
                  .add('box', [0.09, 0.38, 0.09], [-0.48, 0.19, 0.4], '#2b2126')
                  .add('box', [0.09, 0.38, 0.09], [0.48, 0.19, 0.4], '#2b2126')
                  .add('box', [0.4, 0.24, 0.02], [0, 0.92, 0.6], '#fffdf5', [-0.2, 0, 0])
                  .add('box', [0.38, 0.2, 0.26], [0, 0.12, -0.06], W);
                for (let i = 0; i < 12; i++)
                  if (i % 6 !== 2 && i % 6 !== 5) B.add('box', [0.035, 0.025, 0.09], [-0.44 + i * 0.08, 0.455, 0.47], '#1d1719');
              }
              if (inst === 'lute')
                B.add('sph', [0.34, 0.36, 0.15], [0.02, 0.42, 0.22], '#b9772f')
                  .add('sph', [0.13, 0.13, 0.04], [0.02, 0.43, 0.29], '#3a2414')
                  .add('box', [0.06, 0.5, 0.045], [-0.27, 0.62, 0.2], '#6b4222', [0, 0, 0.95])
                  .add('box', [0.1, 0.14, 0.05], [-0.52, 0.79, 0.2], '#3a2414', [0, 0, 0.95]);
              if (art === 'paint') {
                for (const x of [-0.24, 0.24])
                  B.add('box', [0.035, 1.15, 0.035], [x, 0.55, 0.72], W, [0.1, 0, x > 0 ? 0.1 : -0.1]);
                B.add('box', [0.035, 1.05, 0.035], [0, 0.5, 0.95], W, [-0.28, 0, 0])
                  .add('box', [0.62, 0.05, 0.1], [0, 0.46, 0.68], W)
                  .add('box', [0.66, 0.54, 0.035], [0, 0.77, 0.72], '#fffdf6', [0.1, 0, 0]);
                const pal = this.pal,
                  C = [pal.sky, pal.ground, pal.water, pal.plant, pal.roof, '#ffc93c'],
                  S = [
                    [0, 0.9, 0.6, 0.22],
                    [0, 0.66, 0.6, 0.24],
                    [0.08, 0.63, 0.4, 0.08],
                    [-0.19, 0.78, 0.13, 0.26],
                    [0.15, 0.76, 0.2, 0.16],
                    [0.2, 0.94, 0.09, 0.09]
                  ];
                for (let i = 0; i <= step; i++)
                  for (const z of [-0.022, 0.022])
                    B.add(
                      'box',
                      [S[i][2], S[i][3], 0.008],
                      [S[i][0], S[i][1], 0.72 + z + (S[i][1] - 0.77) * 0.1 + (z < 0 ? -1 : 1) * i * 0.002],
                      C[i],
                      [0.1, 0, 0]
                    );
              }
              if (art === 'sculpt') {
                const st = '#d8d2c8';
                B.add('box', [0.56, 0.3, 0.56], [0, 0.15, 0.72], '#8d857c');
                if (step < 2) B.add('box', [0.46, 0.8 - step * 0.02, 0.42], [0, 0.7, 0.72], st);
                else if (step < 4)
                  B.add('box', [0.42, 0.36, 0.38], [0, 0.48, 0.72], st)
                    .add('box', [0.32, 0.34, 0.3], [0.02, 0.8, 0.72], st, [0, 0.3, 0])
                    .add('box', [0.24, 0.24, 0.24], [0, 1.06, 0.72], st, [0, 0.5, 0.1]);
                else
                  B.add('taper', [0.38, 0.44, 0.34], [0, 0.52, 0.72], st)
                    .add('cyl', [0.28, 0.3, 0.24], [0, 0.84, 0.72], st)
                    .add('sph', [0.23, 0.25, 0.23], [0, 1.08, 0.72], st);
                for (let i = 0; i < 5; i++)
                  B.add('box', [0.07, 0.05, 0.06], [Math.sin(i * 2.1) * 0.42, 0.03, 0.72 + Math.cos(i * 2.1) * 0.36], st, [
                    0,
                    i,
                    0
                  ]);
              }
              if (B.p.length) {
                const q = new T.Mesh(B.geo(), this.mat);
                q.castShadow = true;
                g.add(q);
                P.push(q);
              }
              if ((art === 'paint' || art === 'sculpt') && g.arms[1].isMesh) {
                const H = new Build();
                if (art === 'paint')
                  H.add('cyl', [0.025, 0.26, 0.025], [0, -0.28, 0.1], '#a9713c', [1.2, 0, 0]).add(
                    'sph',
                    [0.05, 0.05, 0.07],
                    [0, -0.24, 0.23],
                    this.pal.accent
                  );
                else
                  H.add('cyl', [0.03, 0.28, 0.03], [0, -0.28, 0.1], '#8a5a36', [1.571, 0, 0]).add(
                    'box',
                    [0.12, 0.1, 0.1],
                    [0, -0.28, 0.25],
                    '#6f7987'
                  );
                const q = new T.Mesh(H.geo(), this.mat);
                g.arms[1].add(q);
                P.push(q);
                if (art === 'paint' && g.arms[0].isMesh) {
                  const e = new T.Mesh(
                    new Build()
                      .add('cyl', [0.24, 0.025, 0.2], [0, -0.28, 0.1], '#c99a63')
                      .add('sph', [0.05, 0.03, 0.05], [0.05, -0.262, 0.12], '#d9483b')
                      .add('sph', [0.05, 0.03, 0.05], [-0.05, -0.262, 0.14], '#3f6fb5')
                      .add('sph', [0.05, 0.03, 0.05], [0, -0.262, 0.05], '#ffc93c')
                      .geo(),
                    this.mat
                  );
                  g.arms[0].add(e);
                  P.push(e);
                }
              }
            }
          }
        }
        if (c.hands && !art) {
          g.arms[0].rotation.x = g.arms[1].rotation.x = c.hands === 'post' ? -0.9 : -1.15;
          return;
        }
        if (!art) return;
        const t = this.time,
          turn = a => {
            let d = this.yaw + a - m.r;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            m.r += d * 0.15;
            g.rotation.y = m.r;
          };
        g.legs[0].rotation.x = g.legs[1].rotation.x = 0;
        g.body.position.y = 0;
        if (art === 'music') {
          const b = t * 5 + c.id;
          if (inst === 'piano') {
            turn(1.95);
            g.legs[0].rotation.x = g.legs[1].rotation.x = -1.35;
            g.arms[0].rotation.x = -1.35 + Math.max(0, Math.sin(b)) * 0.2 * k;
            g.arms[1].rotation.x = -1.35 + Math.max(0, Math.sin(b * 1.31 + 1)) * 0.2 * k;
          } else {
            turn(0.25);
            g.arms[0].rotation.x = -1.15;
            g.arms[1].rotation.x = -0.95 + Math.sin(b * 2) * 0.16 * k;
          }
          g.rotation.z = Math.sin(t * 1.6 + c.id) * 0.035 * k;
          g.position.y += inst === 'piano' ? 0.03 : Math.abs(Math.sin(b * 0.5)) * 0.02 * k;
        }
        if (art === 'paint') {
          turn(2.15);
          g.arms[0].rotation.x = -0.95;
          g.arms[1].rotation.x = -1.5 + Math.sin(t * 2.3 + c.id) * 0.22 * k + Math.sin(t * 0.7) * 0.12 * k;
        }
        if (art === 'sculpt') {
          turn(1.15);
          const hit = Math.pow(Math.max(0, Math.sin(t * 5.2 + c.id)), 3);
          g.arms[0].rotation.x = -1.35;
          g.arms[1].rotation.x = -1.9 + hit * 0.75 * k;
        }
        if (art === 'dance') {
          const b = t * 4.4 + c.id * 1.3,
            bar = Math.floor(b / 12.566) % 3;
          m.r += (bar === 1 ? 2.6 : Math.sin(b * 0.5) * 0.9) * (this.dt || 0.016) * k;
          g.rotation.y = m.r;
          g.position.y += Math.abs(Math.sin(b)) * 0.09 * k;
          g.legs[0].rotation.x = Math.sin(b) * 0.55 * k;
          g.legs[1].rotation.x = -Math.sin(b) * 0.55 * k;
          g.arms[0].rotation.x = bar === 2 ? -1.6 + Math.sin(b) * 0.8 * k : -2.7 + Math.sin(b * 0.5) * 0.35 * k;
          g.arms[1].rotation.x = bar === 2 ? -1.6 - Math.sin(b) * 0.8 * k : -2.7 - Math.sin(b * 0.5) * 0.35 * k;
          g.rotation.z = Math.sin(b * 0.5) * 0.1 * k;
        }
        m.arty = 1;
      }
      portrait(kind, q) {
        // a small picture of one person or animal, for the panel
        const key =
          kind === 'pet'
            ? 'p' + q.id + this.sim.grownPet(q)
            : kind === 'wild'
              ? 'w' + q.kind + Math.floor(q.look * 9)
              : 'c' + q.id + this.look(q);
        this.pics = this.pics || new Map();
        if (this.picS !== this.sim) {
          this.pics.clear();
          this.picS = this.sim;
        }
        if (this.pics.has(key)) return this.pics.get(key);
        let url = '';
        try {
          if (!this.pr) {
            const cv = document.createElement('canvas');
            cv.width = cv.height = 160;
            const R = (this.pr = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }));
            R.setSize(160, 160, false);
            R.outputEncoding = T.sRGBEncoding;
            const S = (this.ps = new T.Scene()),
              l = new T.DirectionalLight('#fff4dd', 0.85);
            l.position.set(2, 3, 4);
            S.add(l, new T.HemisphereLight('#ffffff', '#a59a90', 0.7));
            this.pc = new T.PerspectiveCamera(24, 1, 0.1, 30);
          }
          const g = kind === 'pet' ? this.animal(q) : kind === 'wild' ? this.wildMesh(q) : this.person(q);
          g.position.set(0, 0, 0);
          g.rotation.y = kind === 'person' ? 0.32 : 0.75;
          this.ps.add(g);
          const b = new T.Box3().setFromObject(g),
            h = b.max.y - b.min.y,
            face = kind === 'person' && !q.baby && (!q.body || q.body === 'person'),
            y = face ? b.max.y - h * 0.3 : (b.max.y + b.min.y) / 2,
            z = face ? h * 0.78 : Math.max(h, b.max.x - b.min.x, b.max.z - b.min.z) * 1.08;
          this.pc.position.set(0, y + z * 0.5, z * 2.35 + 0.2);
          this.pc.lookAt(0, y, 0);
          this.pr.render(this.ps, this.pc);
          url = this.pr.domElement.toDataURL();
          V.drop(g);
        } catch (e) {
          console.warn(e);
        }
        if (this.pics.size > 80) this.pics.clear();
        if (url) this.pics.set(key, url); // a failed picture is tried again
        return url;
      }
      // Animals, birds, spirits and robots share the same limbs as people, so they walk, work and dance with the same animations
      being(c) {
        const g = new T.Group(),
          k = c.body,
          q = c.look2 || {},
          C = q.body || this.pal.accent,
          A = q.accent || '#f3ede2',
          S = q.skin || shade(C, 0.35),
          F = q.features || [],
          B = new Build(),
          D = shade(C, -0.25),
          eye = (x, y, z, r = 0.05) => B.add('sph', [r, r * 1.2, r * 0.6], [x, y, z], '#221c24'),
          limb = (w, h, x, y, z, col) => {
            const m = new T.Mesh(new Build().add('box', [w, h, w * 1.05], [0, -h / 2, 0], col).geo(), this.mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            g.add(m);
            return m;
          };
        let head = [0, 0.73, 0],
          hr = 0.15,
          back = [0, 0.5, -0.16];
        if (k === 'beast') {
          B.add('sph', [0.44, 0.4, 0.74], [0, 0.42, -0.04], C)
            .add('sph', [0.32, 0.24, 0.5], [0, 0.33, 0], S)
            .add('sph', [0.34, 0.33, 0.33], [0, 0.7, 0.32], C)
            .add('box', [0.2, 0.15, 0.2], [0, 0.64, 0.47], S);
          eye(-0.09, 0.75, 0.46);
          eye(0.09, 0.75, 0.46);
          eye(0, 0.67, 0.575, 0.06);
          g.legs = [limb(0.12, 0.26, -0.13, 0.26, -0.24, D), limb(0.12, 0.26, 0.13, 0.26, -0.24, D)];
          g.arms = [limb(0.12, 0.26, -0.13, 0.26, 0.2, D), limb(0.12, 0.26, 0.13, 0.26, 0.2, D)];
          head = [0, 0.7, 0.32];
          hr = 0.17;
          back = [0, 0.56, -0.08];
        } else if (k === 'bird') {
          B.add('sph', [0.38, 0.46, 0.42], [0, 0.42, 0], C)
            .add('sph', [0.28, 0.32, 0.22], [0, 0.38, 0.13], S)
            .add('sph', [0.28, 0.28, 0.28], [0, 0.74, 0.06], C)
            .add('cone', [0.12, 0.2, 0.12], [0, 0.72, 0.26], '#f0a030', [1.571, 0, 0]);
          eye(-0.08, 0.78, 0.18);
          eye(0.08, 0.78, 0.18);
          g.legs = [limb(0.04, 0.22, -0.08, 0.22, 0, '#f0a030'), limb(0.04, 0.22, 0.08, 0.22, 0, '#f0a030')];
          g.arms = [new T.Group(), new T.Group()];
          head = [0, 0.74, 0.06];
          back = [0, 0.48, -0.05];
          if (!F.includes('wings')) F.push('wings');
        } else if (k === 'spirit') {
          B.add('dome', [0.44, 0.4, 0.4], [0, 0.78, 0], C).add('cyl', [0.44, 0.3, 0.4], [0, 0.45, 0], C);
          for (let i = 0; i < 5; i++)
            B.add('cone', [0.17, 0.24, 0.17], [Math.cos(i * 1.257) * 0.13, 0.22, Math.sin(i * 1.257) * 0.12], S, [3.1416, 0, 0]);
          eye(-0.08, 0.74, 0.18, 0.08);
          eye(0.08, 0.74, 0.18, 0.08);
          g.legs = [new T.Group(), new T.Group()];
          g.arms = [limb(0.09, 0.22, -0.24, 0.6, 0, S), limb(0.09, 0.22, 0.24, 0.6, 0, S)];
          g.hover = 0.16;
          head = [0, 0.82, 0];
          hr = 0.2;
        } else {
          B.add('box', [0.4, 0.36, 0.3], [0, 0.4, 0], C)
            .add('box', [0.24, 0.14, 0.02], [0, 0.42, 0.155], A)
            .add('cyl', [0.1, 0.08, 0.1], [0, 0.61, 0], '#5d6572')
            .add('box', [0.32, 0.25, 0.28], [0, 0.75, 0], S)
            .add('box', [0.26, 0.1, 0.02], [0, 0.77, 0.145], '#2a2f3a')
            .add('box', [0.05, 0.05, 0.02], [-0.06, 0.77, 0.157], '#7ff0ff')
            .add('box', [0.05, 0.05, 0.02], [0.06, 0.77, 0.157], '#7ff0ff');
          g.legs = [limb(0.12, 0.22, -0.1, 0.22, 0, '#5d6572'), limb(0.12, 0.22, 0.1, 0.22, 0, '#5d6572')];
          g.arms = [limb(0.1, 0.3, -0.26, 0.55, 0, D), limb(0.1, 0.3, 0.26, 0.55, 0, D)];
          head = [0, 0.75, 0];
          hr = 0.17;
        }
        this.features(g, B, F, head, hr, back, C, A, k);
        const body = new T.Mesh(B.geo(), k === 'spirit' ? this.ghostM : this.mat);
        body.castShadow = true;
        g.add(body);
        g.body = body;
        return g;
      }
      features(g, B, F, h, r, b, C, A, k) {
        const [x, y, z] = h,
          D = shade(C, -0.25);
        for (const f of F) {
          if (f === 'horns')
            for (const i of [-1, 1])
              B.add('cone', [0.08, 0.22, 0.08], [x + i * r * 0.7, y + r + 0.08, z - 0.02], A, [0, 0, -i * 0.35]);
          if (f === 'ears')
            for (const i of [-1, 1])
              B.add('cone', [0.11, 0.18, 0.06], [x + i * r * 0.7, y + r + 0.04, z - 0.02], D, [0, 0, -i * 0.2]);
          if (f === 'antenna')
            B.add('cyl', [0.02, 0.2, 0.02], [x, y + r + 0.07, z], '#5d6572').add(
              'sph',
              [0.08, 0.08, 0.08],
              [x, y + r + 0.18, z],
              A
            );
          if (f === 'crown') {
            B.add('cyl', [r * 1.7, 0.08, r * 1.7], [x, y + r + 0.02, z], '#f0bb35');
            for (let i = 0; i < 5; i++)
              B.add(
                'cone',
                [0.07, 0.1, 0.07],
                [x + Math.cos(i * 1.257) * r * 0.72, y + r + 0.1, z + Math.sin(i * 1.257) * r * 0.72],
                '#f0bb35'
              );
          }
          if (f === 'beard') B.add('cone', [0.2, 0.24, 0.12], [x, y - r - 0.02, z + r * 0.75], A, [3.1416, 0, 0]);
          if (f === 'mane')
            for (let i = 0; i < 7; i++)
              B.add('sph', [0.15, 0.15, 0.13], [x + Math.cos(i * 0.9) * r * 1.15, y + Math.sin(i * 0.9) * r * 1.15, z - 0.09], A);
          if (f === 'cape') B.add('taper', [0.46, 0.46, 0.1], [0, b[1] - 0.14, b[2] - 0.06], A, [0.12, 0, 0]);
          if (f === 'pack')
            B.add('box', [0.28, 0.3, 0.16], [0, b[1], b[2] - 0.08], '#8a5c3b').add(
              'cyl',
              [0.12, 0.32, 0.12],
              [0, b[1] + 0.2, b[2] - 0.08],
              A,
              [0, 0, 1.571]
            );
          if (f === 'spikes')
            for (let i = 0; i < 4; i++)
              B.add(
                'cone',
                [0.09, 0.16, 0.12],
                [
                  0,
                  b[1] + (k === 'beast' ? 0.1 : 0.16) - i * (k === 'beast' ? 0.015 : 0.11),
                  k === 'beast' ? 0.14 - i * 0.14 : b[2] - 0.03
                ],
                A,
                k === 'beast' ? [0, 0, 0] : [-1.3, 0, 0]
              );
          if (f === 'tail')
            B.add(
              'cone',
              [0.13, 0.42, 0.13],
              [0, k === 'beast' ? 0.46 : 0.3, k === 'beast' ? -0.52 : -0.26],
              C,
              [-1.95, 0, 0]
            ).add('sph', [0.11, 0.11, 0.11], [0, k === 'beast' ? 0.56 : 0.37, k === 'beast' ? -0.7 : -0.44], A);
          if (f === 'staff')
            B.add('cyl', [0.04, 0.95, 0.04], [0.32, 0.48, 0.08], '#8a5c3b').add('sph', [0.13, 0.13, 0.13], [0.32, 1, 0.08], A);
          if (f === 'wings') {
            g.wings = [-1, 1].map(i => {
              const w = new T.Mesh(
                new Build()
                  .add('prism', [0.5, 0.05, 0.34], [i * 0.27, 0, 0], shade(C, 0.18))
                  .add('box', [0.5, 0.04, 0.06], [i * 0.27, 0.02, 0.14], D)
                  .geo(),
                this.mat
              );
              w.position.set(i * 0.12, b[1] + 0.06, b[2] + 0.08);
              w.rotation.z = i * 0.45;
              w.castShadow = true;
              g.add(w);
              return w;
            });
          }
        }
      }
      look(c) {
        {
          const a = this.sim.age(c);
          return [
            a > 70 ? 3 : a > 60 ? 2 : a > 48 ? 1 : 0,
            !!c.black,
            c.wear || 'plain',
            !!c.undressed || !!c.act?.wet,
            !!c.baby,
            c.expecting ? Math.min(3, 1 + Math.floor((this.sim.s.t - c.expecting.since) / DAY)) : 0,
            c.size || 1,
            !!c.married,
            c.gender,
            c.baby ? '' : this.sim.feeling(c) || '',
            !!c.spells?.crown
          ].join();
        }
      } // rebuild the figure when this changes
      person(c) {
        if (c.baby) {
          const g = new T.Group(),
            B = new Build(),
            skin = ['#f2c9a5', '#d99e73', '#a86c47', '#7b4a31', '#edb98f'][Math.floor(c.look * 5)];
          B.add('sph', [0.2, 0.2, 0.34], [0, 0, 0], shade(this.groupC[c.group % 3], 0.55))
            .add('sph', [0.17, 0.17, 0.17], [0, 0.03, 0.18], skin)
            .add('box', [0.02, 0.03, 0.02], [-0.035, 0.1, 0.22], '#2a2228')
            .add('box', [0.02, 0.03, 0.02], [0.035, 0.1, 0.22], '#2a2228');
          g.body = new T.Mesh(B.geo(), this.mat);
          g.add(g.body);
          g.legs = [new T.Group(), new T.Group()];
          g.arms = [new T.Group(), new T.Group()];
          return g;
        }
        if (c.body && c.body !== 'person') {
          const g = this.being(c);
          g.scale.setScalar(1.12 * (c.size || 1));
          return g;
        }
        const u = !!c.undressed || !!c.act?.wet,
          Q = u
            ? {
                skin: c.look2?.skin,
                body: '#f1e6cf',
                accent: '#c9574a',
                features: (c.look2?.features || []).filter(f => !['cape', 'pack', 'crown', 'staff'].includes(f))
              }
            : c.spells?.crown
              ? { ...c.look2, features: [...(c.look2?.features || []).filter(f => f !== 'crown'), 'crown'] }
              : c.look2 || {},
          g = new T.Group(),
          B = new Build(),
          skin = Q.skin || ['#f2c9a5', '#d99e73', '#a86c47', '#7b4a31', '#edb98f'][Math.floor(c.look * 5)],
          age = this.sim.age(c),
          col = !u && c.black ? '#2c2833' : Q.body || shade(this.groupC[c.group % 3], (c.look - 0.5) * 0.22),
          hat =
            {
              fisher: '#e9bd3f',
              farmer: '#e3c27a',
              cook: '#ffffff',
              guard: '#59606e',
              priest: '#f3ede2',
              smith: '#4a4250',
              healer: '#ffffff',
              miner: '#e9bd3f',
              musician: '#8e4a86',
              teacher: '#3f5b7f',
              trader: '#4e8a6a'
            }[c.job] ||
            Q.accent ||
            shade(this.pal.trim, 0.1),
          hair =
            age > 66
              ? '#eeebe6'
              : age > 56
                ? '#bdb8b2'
                : age > 48
                  ? '#8d8781'
                  : ['#3a2a25', '#7a4b2c', '#c98f45', '#a5532f', '#1f1c22'][Math.floor(c.look * 97) % 5];
        const kidShape = c.child || (c.size || 1) < 0.85,
          G = kidShape || !c.gender ? 'nonbinary' : c.gender,
          hem = shade(col, -0.25),
          wr = u ? 'plain' : c.wear || 'plain',
          warm = wr === 'winter' || wr === 'coat',
          slick = wr === 'rain',
          scarf = ['#d9483b', '#f0b93a', '#3f8f7d', '#7d5bb5', '#e8e2d5'][Math.floor(c.look * 53) % 5],
          coatC = slick
            ? ['#f2c230', '#3f8fc4', '#e2574a', '#4fa36c'][Math.floor(c.look * 29) % 4]
            : wr === 'winter'
              ? shade(col, -0.14)
              : shade(col, -0.22),
          boot = wr === 'winter' ? '#5a3d2b' : slick ? shade(coatC, -0.3) : null;
        if (G === 'man')
          B.add('taper', [0.47, 0.3, 0.3], [0, 0.46, 0], col, [3.1416, 0, 0])
            .add('box', [0.29, 0.16, 0.24], [0, 0.27, 0], hem)
            .add('box', [0.31, 0.045, 0.26], [0, 0.34, 0], shade(col, -0.45)); // broad shoulders, straight hips
        else if (G === 'woman')
          B.add('taper', [0.35, 0.2, 0.26], [0, 0.5, 0], col, [3.1416, 0, 0])
            .add('cyl', [0.24, 0.05, 0.2], [0, 0.4, 0], shade(col, -0.45))
            .add('taper', [0.33, 0.13, 0.28], [0, 0.34, 0], col)
            .add('sph', [0.14, 0.13, 0.1], [-0.062, 0.5, 0.088], shade(col, 0.03))
            .add('sph', [0.14, 0.13, 0.1], [0.062, 0.5, 0.088], shade(col, 0.03))
            .add('taper', [0.5, 0.16, 0.42], [0, 0.23, 0], col)
            .add('cyl', [0.5, 0.03, 0.42], [0, 0.155, 0], hem); // narrow shoulders, waist, flared skirt
        else {
          B.add('taper', [0.36, 0.42, 0.3], [0, 0.38, 0], col);
          B.add('cyl', [0.34, 0.05, 0.29], [0, 0.24, 0], hem);
        }
        B.add('cyl', [0.2, 0.06, 0.2], [0, 0.59, 0], shade(col, 0.35));
        B.add('sph', [0.29, 0.29, 0.28], [0, 0.73, 0], skin);
        const mood = this.sim.feeling(c),
          big = mood === 'fearful' ? 1.5 : 1;
        for (const i of [-1, 1]) {
          if (mood === 'fearful') B.add('box', [0.062, 0.075, 0.012], [i * 0.052, 0.745, 0.132], '#ffffff');
          if (mood === 'joyful') B.add('box', [0.05, 0.016, 0.02], [i * 0.05, 0.745, 0.138], '#2a2228', [0, 0, -i * 0.35]);
          else B.add('box', [0.03, 0.045 * (mood === 'sad' ? 0.8 : 1), 0.02], [i * 0.05, 0.74, 0.138], '#2a2228');
          if (mood)
            B.add('box', [0.07, 0.018, 0.02], [i * 0.055, mood === 'fearful' ? 0.81 : 0.79, 0.136], '#2a2228', [
              0,
              0,
              i * { angry: 0.5, sad: -0.45, joyful: -0.15, fearful: -0.3 }[mood]
            ]);
        }
        if (mood === 'joyful')
          B.add('box', [0.07, 0.02, 0.02], [0, 0.672, 0.137], '#8c2f39')
            .add('box', [0.02, 0.025, 0.02], [-0.04, 0.682, 0.134], '#8c2f39')
            .add('box', [0.02, 0.025, 0.02], [0.04, 0.682, 0.134], '#8c2f39');
        if (mood === 'angry') B.add('box', [0.08, 0.02, 0.02], [0, 0.675, 0.137], '#5a1f28');
        if (mood === 'sad')
          B.add('box', [0.05, 0.016, 0.02], [0, 0.672, 0.137], '#5a2a30')
            .add('box', [0.02, 0.024, 0.02], [-0.032, 0.664, 0.134], '#5a2a30')
            .add('box', [0.02, 0.024, 0.02], [0.032, 0.664, 0.134], '#5a2a30')
            .add('sph', [0.03, 0.045, 0.02], [0.062, 0.7, 0.142], '#5bb4ee');
        if (mood === 'fearful') B.add('sph', [0.045, 0.055, 0.02], [0, 0.665, 0.137], '#4a1c26');
        B.add('sph', [0.31, 0.22, 0.29], [0, 0.8, -0.03], hair);
        {
          const h = Math.floor(c.look * 31) % 3,
            girl = c.gender === 'woman';
          if (girl) {
            if (h === 0)
              B.add('sph', [0.3, 0.46, 0.17], [0, 0.65, -0.11], hair).add('sph', [0.33, 0.24, 0.24], [0, 0.73, -0.06], hair);
            else if (h === 1)
              B.add('sph', [0.14, 0.14, 0.14], [0, 0.76, -0.2], hair).add(
                'cone',
                [0.12, 0.34, 0.12],
                [0, 0.56, -0.21],
                hair,
                [3.1416, 0, 0]
              );
            else for (const i of [-1, 1]) B.add('cone', [0.1, 0.32, 0.1], [i * 0.15, 0.58, -0.03], hair, [3.1416, 0, 0]);
          } else if (c.gender === 'man' && !kidShape && h)
            B.add('box', [0.2, h === 1 ? 0.07 : 0.12, 0.05], [0, h === 1 ? 0.655 : 0.635, 0.125], hair);
        }
        if (wr === 'winter') {
          const m = G === 'man' ? 1.1 : 1;
          B.add('taper', [0.5 * m, 0.4, 0.43], [0, 0.37, 0], coatC)
            .add('taper', [0.38 * m, 0.17, 0.34], [0, 0.53, 0], coatC)
            .add('cyl', [0.52 * m, 0.07, 0.45], [0, 0.18, 0], '#f3ede2')
            .add('box', [0.05, 0.3, 0.03], [0, 0.38, 0.2], '#f3ede2')
            .add('cyl', [0.31, 0.1, 0.3], [0, 0.6, 0.01], scarf)
            .add('box', [0.08, 0.22, 0.05], [0.08, 0.48, 0.19], scarf, [-0.12, 0, 0.1]);
        }
        if (wr === 'coat') {
          const m = G === 'man' ? 1.12 : 1;
          B.add('taper', [0.4 * m, 0.3, 0.33], [0, 0.41, 0], coatC)
            .add('taper', [0.36 * m, 0.16, 0.31], [0, 0.52, 0], coatC)
            .add('box', [0.03, 0.3, 0.02], [0, 0.42, 0.165], shade(coatC, -0.4))
            .add('cyl', [0.27, 0.06, 0.27], [0, 0.6, 0], shade(coatC, 0.25));
          for (let i = 0; i < 2; i++) B.add('sph', [0.035, 0.035, 0.02], [0.05, 0.38 + i * 0.1, 0.168], '#f3ede2');
          if ((c.look * 17) % 1 > 0.5) B.add('cyl', [0.29, 0.07, 0.28], [0, 0.61, 0.01], scarf);
        }
        if (slick) {
          const m = G === 'man' ? 1.1 : 1;
          B.add('taper', [0.52 * m, 0.42, 0.44], [0, 0.39, 0], coatC)
            .add('box', [0.025, 0.34, 0.02], [0, 0.42, 0.19], shade(coatC, -0.25))
            .add('sph', [0.4, 0.4, 0.32], [0, 0.76, -0.07], coatC);
        }
        if (u) for (let i = 0; i < 3; i++) B.add('sph', [0.04, 0.04, 0.03], [0, 0.32 + i * 0.09, 0.165 - i * 0.012], '#c9574a');
        if (c.expecting) {
          const q = 0.2 + 0.05 * Math.min(3, 1 + Math.floor((this.sim.s.t - c.expecting.since) / DAY));
          B.add('sph', [q * 1.1, q, q], [0, 0.36, 0.12], shade(col, 0.08));
        }
        const k = u ? 'none' : c.job;
        if (Q.features)
          this.features(g, B, Q.features, [0, 0.74, 0], 0.16, [0, 0.5, -0.15], col, Q.accent || '#f3ede2', 'person');
        if (
          Q.features?.some(f => ['crown', 'horns', 'ears', 'antenna', 'mane'].includes(f)) ||
          (k === 'wanderer' && wr === 'plain') ||
          u ||
          slick
        ) {
        } else if (wr === 'winter') {
          B.add('dome', [0.35, 0.2, 0.34], [0, 0.87, -0.01], hat)
            .add('cyl', [0.35, 0.07, 0.34], [0, 0.86, -0.01], shade(hat, 0.3))
            .add('sph', [0.11, 0.11, 0.11], [0, 1.08, -0.01], '#ffffff');
        } else if (wr === 'light' && !['cook', 'healer', 'guard'].includes(k)) {
          if ((c.look * 41) % 1 > 0.35)
            B.add('cyl', [0.52, 0.03, 0.52], [0, 0.84, 0], '#ecd08c')
              .add('dome', [0.29, 0.13, 0.29], [0, 0.92, 0], '#ecd08c')
              .add('cyl', [0.3, 0.035, 0.3], [0, 0.87, 0], hat);
          if ((c.look * 23) % 1 > 0.6)
            for (const i of [-1, 1]) B.add('box', [0.085, 0.055, 0.02], [i * 0.055, 0.745, 0.15], '#1d1d26');
        } else if (['fisher', 'farmer', 'miner', 'trader'].includes(k)) {
          B.add('cyl', [0.46, 0.03, 0.46], [0, 0.83, 0], hat);
          B.add('taper', [0.27, 0.14, 0.27], [0, 0.9, 0], hat);
        } else if (['cook', 'healer'].includes(k)) {
          B.add('cyl', [0.25, 0.16, 0.25], [0, 0.92, 0], hat);
          B.add('sph', [0.3, 0.14, 0.3], [0, 1, 0], hat);
        } else if (['priest', 'weaver', 'inventor', 'woodcutter', 'carpenter'].includes(k))
          B.add('cone', [0.31, 0.3, 0.31], [0, 0.98, 0], hat);
        else B.add('dome', [0.32, 0.14, 0.31], [0, 0.9, 0], hat);
        const body = new T.Mesh(B.geo(), this.mat);
        body.castShadow = true;
        g.add(body);
        g.body = body;
        g.legs = [];
        g.arms = [];
        if (age > 70 && !u) {
          const m = new T.Mesh(
            new Build()
              .add('box', [0.035, 0.52, 0.035], [0, 0, 0], '#6b4630')
              .add('box', [0.035, 0.035, 0.13], [0, 0.26, -0.03], '#6b4630')
              .geo(),
            this.mat
          );
          m.position.set(-0.27, 0.27, 0.16);
          g.add(m);
        }
        for (const i of [-1, 1]) {
          const l = new T.Mesh(
            (boot
              ? new Build()
                  .add('box', [0.1, 0.12, 0.11], [0, -0.05, 0], '#4a3f45')
                  .add('box', [0.13, 0.12, 0.15], [0, -0.14, 0.01], boot)
              : wr === 'light'
                ? new Build()
                    .add('box', [0.11, 0.07, 0.12], [0, -0.02, 0], shade(col, -0.35))
                    .add('box', [0.09, 0.14, 0.1], [0, -0.11, 0], skin)
                    .add('box', [0.1, 0.03, 0.14], [0, -0.185, 0.01], '#7a5238')
                : new Build().add('box', [0.1, 0.2, 0.11], [0, -0.1, 0], u ? '#e6d8bb' : '#4a3f45')
            ).geo(),
            this.mat
          );
          l.position.set(i * 0.08, 0.2, 0);
          g.add(l);
          g.legs.push(l);
          const a = new T.Mesh(
            (wr === 'light'
              ? new Build()
                  .add('box', [0.095, 0.1, 0.1], [0, -0.03, 0], shade(col, 0.06))
                  .add('box', [0.07, 0.2, 0.08], [0, -0.15, 0], skin)
                  .add('sph', [0.09, 0.09, 0.09], [0, -0.26, 0], skin)
              : warm || slick
                ? new Build()
                    .add('box', [0.11, 0.25, 0.12], [0, -0.11, 0], shade(coatC, -0.06))
                    .add('sph', [0.115, 0.115, 0.115], [0, -0.26, 0], wr === 'winter' ? scarf : skin)
                : new Build()
                    .add('box', [0.08, 0.26, 0.09], [0, -0.12, 0], shade(col, -0.1))
                    .add('sph', [0.09, 0.09, 0.09], [0, -0.26, 0], skin)
            ).geo(),
            this.mat
          );
          a.position.set(i * (G === 'man' ? 0.25 : G === 'woman' ? 0.185 : 0.2), 0.55, 0);
          if (G === 'man') a.scale.set(1.15, 1, 1.15);
          else if (G === 'woman') a.scale.set(0.85, 0.95, 0.85);
          g.add(a);
          g.arms.push(a);
        }
        if (warm || slick) for (const [i, a] of g.arms.entries()) a.position.x += (i ? 1 : -1) * (wr === 'coat' ? 0.02 : 0.05);
        g.scale.setScalar((G === 'man' ? 1.17 : G === 'woman' ? 1.09 : 1.12) * (c.size || 1));
        return g;
      }
    }
  );
})();
