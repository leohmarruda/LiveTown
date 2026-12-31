/* LiveTown, graphics: camera, light and the frame loop. Reads the simulation, never changes it. */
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

  class View {
    constructor(canvas) {
      this.cv = canvas;
      const R = (this.R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false }));
      R.shadowMap.enabled = true;
      R.shadowMap.autoUpdate = false; // redrawn every second frame, see frame()
      R.shadowMap.type = T.PCFSoftShadowMap;
      R.outputEncoding = T.sRGBEncoding;
      this.scene = new T.Scene();
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 160);
      this.zoom = 19;
      this.az = this.azTo = Math.PI / 4;
      this.yaw = Math.PI / 4;
      this.at = new T.Vector3(0.6, 0, 0.6);
      this.sun = new T.DirectionalLight('#fff4dd', 1);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -20;
      sc.right = sc.top = 20;
      sc.near = 1;
      sc.far = 90;
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 0.03;
      this.hemi = new T.HemisphereLight('#ffffff', '#a59a90', 0.75);
      this.fireL = new T.PointLight('#ff8b3d', 0, 11, 1.6);
      this.scene.add(this.sun, this.sun.target, this.hemi, this.fireL);
      this.mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
      const U = (this.U = {
        uSnow: { value: 0 },
        uWet: { value: 0 },
        uTint: { value: new T.Color('#fff') },
        uTurn: { value: 0 },
        uWind: { value: 0 },
        uTime: { value: 0 }
      });
      const sky = leafy => {
        const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
        m.onBeforeCompile = s => {
          Object.assign(s.uniforms, U);
          s.vertexShader = s.vertexShader
            .replace(
              '#include <common>',
              '#include <common>\nvarying float vUp; varying float vHy; uniform float uTime; uniform float uWind;'
            )
            .replace(
              '#include <project_vertex>',
              'vec4 wp0 = modelMatrix * vec4(transformed, 1.); vUp = normalize(mat3(modelMatrix) * objectNormal).y; vHy = wp0.y;' +
                (leafy
                  ? ' if (wp0.y > .3) { float sw = sin(uTime * 2.6 + wp0.x * .7 + wp0.z * .5) * uWind * (wp0.y - .3) * .09; transformed.x += sw; transformed.z += sw * .6; }'
                  : '') +
                '\n#include <project_vertex>'
            );
          s.fragmentShader = s.fragmentShader
            .replace(
              '#include <common>',
              '#include <common>\nvarying float vUp; varying float vHy; uniform float uSnow; uniform float uWet; uniform float uTurn; uniform vec3 uTint;'
            )
            .replace(
              '#include <color_fragment>',
              '#include <color_fragment>\n' +
                (leafy
                  ? 'float gr = smoothstep(.015, .12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)); diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (.55 + diffuseColor.g), gr * uTurn * (vHy > .3 ? 1. : .45));'
                  : '') +
                ' diffuseColor.rgb *= 1. - uWet * .24; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, 1.), uSnow * smoothstep(.3, .75, vUp) * (vHy < -.1 ? 0. : 1.));'
            );
        };
        m.customProgramCacheKey = () => 'sky' + leafy;
        return m;
      };
      this.matI = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
      U.uIce = { value: 0 };
      this.matI.onBeforeCompile = s => {
        s.uniforms.uIce = U.uIce;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vXZ;')
          .replace('#include <project_vertex>', 'vXZ = (modelMatrix * vec4(transformed, 1.)).xz;\n#include <project_vertex>');
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>\nvarying vec2 vXZ; uniform float uIce;
vec2 hh(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 vec2 q = vXZ * .42, c0 = floor(q), f0 = fract(q); float d1 = 9., d2 = 9.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 r = g + hh(c0 + g) - f0; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
 float crack = 1. - smoothstep(.0, .035, sqrt(d2) - sqrt(d1)); vec3 ice = mix(vec3(.3, .53, .68), vec3(.44, .68, .8), smoothstep(.1, .9, sqrt(d1))); ice = mix(ice, vec3(.85, .94, 1.), crack * .5); diffuseColor.rgb = mix(diffuseColor.rgb, ice, uIce);`
          );
      };
      this.matI.customProgramCacheKey = () => 'ice';
      this.matW = sky(1);
      this.matO = sky(0);
      this.glow = new T.MeshBasicMaterial({ vertexColors: true });
      this.ghostM = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82 });
      this.world = new T.Group();
      this.scene.add(this.world);
      this.objM = new Map();
      this.citM = new Map();
      this.v = new T.Vector3();
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.time = 0;
      const g = document.createElement('canvas');
      g.width = g.height = 64;
      const x = g.getContext('2d'),
        gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,205,120,.9)');
      gr.addColorStop(1, 'rgba(255,190,90,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      this.haloT = new T.CanvasTexture(g);
      this.ring = new T.Mesh(new T.RingGeometry(0.36, 0.47, 28).rotateX(-1.5708), new T.MeshBasicMaterial({ color: '#fff' }));
      this.ring.position.y = 0.03;
      this.scene.add(this.ring);
    }
    setSim(sim) {
      this.sim = sim;
      if (N !== sim.s.size) window.LG.setSize(sim.s.size);
      {
        const c = this.sun.shadow.camera,
          k = (20 * N) / 26;
        c.left = c.bottom = -k;
        c.right = c.top = k;
        c.updateProjectionMatrix();
      }
      const s = sim.s,
        w = s.card,
        pal = (this.pal = w.palette);
      this.snow = w.climate === 'frozen';
      this.pal = pal;
      for (const m of [...this.objM.values(), ...this.citM.values()]) V.drop(m.g);
      for (const g of (this.evM || new Map()).values()) V.drop(g);
      this.evM = new Map();
      for (const m of (this.rideM || new Map()).values()) V.drop(m.g);
      this.rideM = new Map();
      for (const m of (this.petM || new Map()).values()) V.drop(m.g);
      this.petM = new Map();
      for (const m of (this.eggM || new Map()).values()) V.drop(m);
      this.eggM = new Map();
      for (const m of (this.wildM || new Map()).values()) V.drop(m.g);
      this.wildM = new Map();
      this.objM.clear();
      this.citM.clear();
      for (const g of [...this.world.children]) V.drop(g);
      this.setGhost(null);
      let q = 5;
      const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647,
        B = new Build(),
        W = new Build();
      // The ground is one surface: colours blend between tiles and the land slopes down to a curved shore
      const Q = 5,
        M = N * Q,
        tile = (x, y) => s.tiles[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))],
        smooth = (a, b, v) => {
          v = Math.max(0, Math.min(1, (v - a) / (b - a)));
          return v * v * (3 - 2 * v);
        };
      const field = (u, v, kind) => {
        u -= 0.5;
        v -= 0.5;
        const x = Math.floor(u),
          y = Math.floor(v),
          fx = smooth(0, 1, u - x),
          fy = smooth(0, 1, v - y),
          g = (a, b) => (tile(a, b) === kind ? 1 : 0);
        return (g(x, y) * (1 - fx) + g(x + 1, y) * fx) * (1 - fy) + (g(x, y + 1) * (1 - fx) + g(x + 1, y + 1) * fx) * fy;
      };
      const hash = (x, y) => {
          const h = Math.sin(x * 127.1 + y * 311.7 + (s.seed % 97)) * 43758.5453;
          return h - Math.floor(h);
        },
        noise = (u, v) => {
          const x = Math.floor(u),
            y = Math.floor(v),
            fx = smooth(0, 1, u - x),
            fy = smooth(0, 1, v - y);
          return (
            (hash(x, y) * (1 - fx) + hash(x + 1, y) * fx) * (1 - fy) + (hash(x, y + 1) * (1 - fx) + hash(x + 1, y + 1) * fx) * fy
          );
        };
      const lin = c => new T.Color(c).convertSRGBToLinear(),
        gA = lin(shade(pal.ground, 0.04)),
        gB = lin(pal.ground2),
        gR = lin(pal.road),
        gR2 = lin(shade(pal.road, 0.16)),
        bank = lin(shade(pal.ground2, -0.16)),
        bed = lin(shade(pal.water, -0.45)),
        earth = (a, b, k) => lin('#' + new T.Color(a).lerp(new T.Color(b), k).getHexString()),
        gS = [
          null,
          earth(pal.ground, pal.plant, 0.34),
          earth(pal.ground2, '#b58a55', 0.42),
          earth(pal.ground, '#ecd49a', 0.6),
          earth(pal.ground2, shade(pal.plant, -0.3), 0.42),
          earth(pal.ground2, '#8d8883', 0.42),
          earth(pal.ground2, '#6d4e36', 0.46)
        ],
        soilG = sim.soil(),
        wA = lin(shade(pal.water, 0.3)),
        wB = lin(shade(pal.water, -0.06)),
        col = new T.Color();
      const sheet = (H, paint, keep) => {
        const p = [],
          c = [],
          ix = [];
        for (let j = 0; j <= M; j++)
          for (let i = 0; i <= M; i++) {
            const u = i / Q,
              v = j / Q;
            p.push(u - N / 2, H(u, v), v - N / 2);
            paint(u, v);
            c.push(col.r, col.g, col.b);
          }
        for (let j = 0; j < M; j++)
          for (let i = 0; i < M; i++) {
            if (keep && !keep((i + 0.5) / Q, (j + 0.5) / Q)) continue;
            const a = j * (M + 1) + i,
              b = a + 1,
              d = a + M + 1,
              e = d + 1;
            ix.push(a, d, b, b, d, e);
          }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
        g.setIndex(ix);
        g.computeVertexNormals();
        return g;
      };
      const land = (u, v) => -0.46 * smooth(0.3, 0.72, field(u, v, 2));
      this.level = (x, z) => (sim.s.sky.iced ? Math.max(-0.155, land(x + N / 2, z + N / 2)) : 0);
      const land3 = new T.Mesh(
        sheet(land, (u, v) => {
          const w = field(u, v, 2),
            r = field(u, v, 1),
            n = noise(u / 3.1, v / 3.1) * 0.7 + noise(u / 1.2 + 9, v / 1.2) * 0.3;
          col.copy(gA).lerp(gB, smooth(0.25, 0.8, n));
          {
            const uu = u - 0.5 + (noise(u * 1.3 + 7, v * 1.3) - 0.5) * 1.1,
              vv = v - 0.5 + (noise(u * 1.3, v * 1.3 + 7) - 0.5) * 1.1,
              x = Math.floor(uu),
              y = Math.floor(vv),
              fx = smooth(0.15, 0.85, uu - x),
              fy = smooth(0.15, 0.85, vv - y),
              at = (a, b) => soilG[Math.max(0, Math.min(N - 1, b)) * N + Math.max(0, Math.min(N - 1, a))];
            for (const [a, b, q] of [
              [0, 0, (1 - fx) * (1 - fy)],
              [1, 0, fx * (1 - fy)],
              [0, 1, (1 - fx) * fy],
              [1, 1, fx * fy]
            ]) {
              const k = at(x + a, y + b);
              if (k && q > 0.02) col.lerp(gS[k], q * 0.82);
            }
          }
          col.lerp(
            col
              .clone()
              .copy(gR)
              .lerp(gR2, noise(u / 2 + 40, v / 2)),
            smooth(0.12, 0.88, r + (noise(u * 1.7, v * 1.7) - 0.5) * 0.18)
          );
          col.lerp(bank, smooth(0.08, 0.4, w) * 0.75).lerp(bed, smooth(0.42, 0.8, w));
        }),
        this.matW
      );
      land3.receiveShadow = true;
      this.world.add(land3);
      const rim = (a, b) => {
        const n = 26;
        for (let k = 0; k < M; k++) {
          const t0 = k / Q,
            u = a ? t0 + 0.5 / Q : b * N,
            v = a ? b * N : t0 + 0.5 / Q,
            y = land(u, v);
          B.add(
            'box',
            a ? [1 / Q + 0.002, 0.5 + y, 0.02] : [0.02, 0.5 + y, 1 / Q + 0.002],
            [u - N / 2, (y - 0.5) / 2 - 0.002, v - N / 2],
            shade(pal.ground2, -0.14)
          );
        }
      };
      rim(1, 0);
      rim(1, 1);
      rim(0, 0);
      rim(0, 1);
      if (s.tiles.includes(2)) {
        const g = sheet(
            () => -0.16,
            (u, v) => {
              const w =
                field(u, v, 2) * 0.5 + (field(u - 1, v, 2) + field(u + 1, v, 2) + field(u, v - 1, 2) + field(u, v + 1, 2)) / 8;
              col
                .copy(wA)
                .lerp(wB, smooth(0.3, 0.95, w))
                .lerp(wA, noise(u / 1.6, v / 1.6) * 0.14);
            },
            (u, v) => field(u, v, 2) > 0.22
          ),
          m = new T.Mesh(g, w.climate === 'volcanic' ? this.glow : this.matI);
        m.receiveShadow = true;
        this.world.add(m);
        W.add('box', [N - 0.06, 0.32, N - 0.06], [0, -0.335, 0], shade(pal.water, -0.1));
      }
      B.add('box', [N, 0.9, N], [0, -0.95, 0], shade(pal.ground2, -0.42));
      B.add('box', [N - 0.8, 0.7, N - 0.8], [0, -1.7, 0], shade(pal.ground2, -0.6));
      if (!W.p.length) W.add('box', [N - 0.1, 0.1, N - 0.1], [0, -0.52, 0], shade(pal.ground2, -0.42));
      const m1 = new T.Mesh(B.geo(), this.matO),
        m2 = new T.Mesh(W.geo(), new T.MeshLambertMaterial({ vertexColors: true }));
      m1.receiveShadow = m2.receiveShadow = true;
      this.world.add(m1, m2);
      this.ground = m1;
      this.water = m2;
      if (w.climate === 'volcanic') m2.material = this.glow;
      this.woodsM = null;
      this.woods(s);
      // weather
      if (!this.puff) {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const x = c.getContext('2d'),
          q = x.createRadialGradient(32, 32, 4, 32, 32, 31);
        q.addColorStop(0, 'rgba(255,255,255,.95)');
        q.addColorStop(0.55, 'rgba(255,255,255,.5)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = q;
        x.fillRect(0, 0, 64, 64);
        this.puff = new T.CanvasTexture(c);
      }
      const R0 = 13,
        field3 = n => {
          const p = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            p[i * 3] = (rnd() - 0.5) * 26;
            p[i * 3 + 1] = rnd() * 12;
            p[i * 3 + 2] = (rnd() - 0.5) * 26;
          }
          return p;
        },
        dots = (n, size, color) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.BufferAttribute(field3(n), 3));
          const m = new T.Points(
            g,
            new T.PointsMaterial({
              size,
              map: this.puff,
              color,
              sizeAttenuation: false,
              transparent: true,
              opacity: 0,
              depthWrite: false
            })
          );
          m.frustumCulled = false;
          m.visible = false;
          this.world.add(m);
          return m;
        };
      this.fall = {
        snow: dots(420, 6, '#ffffff'),
        leaf: dots(
          90,
          7,
          { temperate: '#f3e3a0', desert: '#e6c48c', frozen: '#ffffff', tropical: '#f0e6a8' }[w.climate] || '#c9b8a0'
        ),
        petal: dots(70, 6, '#ffc3d8')
      };
      {
        const p = field3(520),
          g = new T.BufferGeometry();
        this.drops = p;
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(520 * 6), 3));
        const m = (this.fall.rain = new T.LineSegments(
          g,
          new T.LineBasicMaterial({ color: '#d4e8fa', transparent: true, opacity: 0, depthWrite: false })
        ));
        m.frustumCulled = false;
        m.visible = false;
        this.world.add(m);
      }
      this.makeLeaves(rnd);
      this.shades = Array.from({ length: 7 }, (_, i) => {
        const s = 7 + rnd() * 4,
          m = new T.Mesh(
            new T.PlaneGeometry(s, s * 0.8).rotateX(-1.5708),
            new T.MeshBasicMaterial({ map: this.puff, color: '#1c2740', transparent: true, opacity: 0, depthWrite: false })
          );
        m.position.set((rnd() - 0.5) * 18, 0.075 + i * 0.002, (rnd() - 0.5) * 18);
        m.r0 = 8.4;
        this.world.add(m);
        return m;
      });
      this.air = null;
      this.smoke = Array.from({ length: 110 }, () => {
        const m = new T.Sprite(
          new T.SpriteMaterial({ map: this.puff, color: '#8f939c', transparent: true, opacity: 0, depthWrite: false })
        );
        m.life = 0;
        this.world.add(m);
        return m;
      });
      this.dayC = new T.Color(pal.sky);
      this.nightC = new T.Color(pal.sky).lerp(new T.Color('#070b20'), 0.93);
      this.groupC = [pal.accent, pal.roof, pal.plant];
      this.fires = [];
    }
    put(g, o) {
      g.position.set(o.x + o.card.size / 2 - N / 2, o.card.water ? -0.16 : 0, o.y + o.card.size / 2 - N / 2);
    }
    setGhost(gh) {
      if (this.gh) V.drop(this.gh);
      this.gh = null;
      if (!gh) return;
      const g = this.mesh(null, gh.parts, 1);
      this.scaffold(g, gh.size);
      this.put(g, { x: gh.x, y: gh.y, card: { size: gh.size } });
      this.scene.add(g);
      this.gh = g;
    }
    resize() {
      const w = this.cv.clientWidth,
        h = this.cv.clientHeight,
        d = Math.min(devicePixelRatio || 1, 2);
      if (!w || !h) return;
      if (this.w !== w || this.h !== h || this.d !== d) {
        this.w = w;
        this.h = h;
        this.d = d;
        this.R.setPixelRatio(d);
        this.R.setSize(w, h, false);
      }
      const a = w / h,
        z = (this.zoom / 2) * Math.max(1, 1.25 / a);
      Object.assign(this.cam, { left: -z * a, right: z * a, top: z, bottom: -z });
      this.cam.position.set(this.at.x + Math.cos(this.az) * 56.57, 40, this.at.z + Math.sin(this.az) * 56.57);
      this.cam.lookAt(this.at.x, 0, this.at.z);
      this.cam.updateProjectionMatrix();
      this.cam.updateMatrixWorld();
      this.unit = (z * 2) / h;
    }
    pan(dx, dy) {
      const u = this.unit,
        c = Math.cos(this.az),
        s = Math.sin(this.az),
        k = u * 1.732;
      this.at.x = Math.max(-N / 2, Math.min(N / 2, this.at.x - s * dx * u - c * dy * k));
      this.at.z = Math.max(-N / 2, Math.min(N / 2, this.at.z + c * dx * u - s * dy * k));
    }
    turn(n) {
      this.azTo += (n * Math.PI) / 2;
    } // quarter turns
    get north() {
      return (Math.atan2(Math.cos(this.az), Math.sin(this.az)) * 180) / Math.PI;
    } // where north is on screen, clockwise from up
    zoomBy(k) {
      this.zoom = Math.max(6, Math.min((34 * N) / 26, this.zoom * k));
    }
    focus(x, y, z) {
      this.goal = { x: x - N / 2 + 0.5, z: y - N / 2 + 0.5, zoom: z || this.zoom };
    }
    screen(x, y, h) {
      this.v.set(x - N / 2 + 0.5, h, y - N / 2 + 0.5).project(this.cam);
      return [((this.v.x + 1) / 2) * this.w, ((1 - this.v.y) / 2) * this.h];
    }
    pickAt(px, py, alpha) {
      let best = null,
        bd = 24;
      for (const c of this.sim.s.cits) {
        const m = this.citM.get(c.id);
        if (m && !m.g.visible) continue;
        const p = this.screen(c.px + (c.x - c.px) * alpha, c.py + (c.y - c.py) * alpha, 0.5),
          d = Math.hypot(p[0] - px, p[1] - py);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      for (const p of this.sim.s.pets || []) {
        const m = this.petM?.get(p.id);
        if (!m) continue;
        const q = this.screen(p.px + (p.x - p.px) * alpha, p.py + (p.y - p.py) * alpha, 0.25),
          d = Math.hypot(q[0] - px, q[1] - py) + 2;
        if (d < Math.min(bd, 26)) {
          bd = d;
          best = { pet: p.id };
        }
      }
      for (const p of this.sim.s.wild || []) {
        const m = this.wildM?.get(p.id);
        if (!m || !m.g.visible) continue;
        const q = this.screen(p.px + (p.x - p.px) * alpha, p.py + (p.y - p.py) * alpha, p.z + 0.15),
          d = Math.hypot(q[0] - px, q[1] - py) + 4;
        if (d < Math.min(bd, 24)) {
          bd = d;
          best = { pet: p.id };
        }
      }
      if (best) return best.pet ? best : { citizen: best.id };
      const r = new T.Raycaster();
      r.setFromCamera(new T.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.cam);
      let o = null,
        od = 1e9;
      for (const [id, m] of this.objM) {
        const h = r.intersectObjects(
          m.g.children.filter(k => k !== m.g.halo),
          false
        )[0];
        if (h && h.distance < od) {
          od = h.distance;
          o = id;
        }
      }
      return o ? { object: o } : null;
    }
    /* One picture. If something in town cannot be drawn, the rest still is: a mistake in one detail must not stop the view. */
    frame(dt, alpha, sel, selObj) {
      try {
        this.pose(dt, alpha, sel, selObj);
        this.bad = 0;
      } catch (e) {
        this.bad = (this.bad || 0) + 1;
        if (e?.message !== this.badWhy) console.error(e);
        this.badWhy = e?.message;
        if (this.bad % 60 === 30) this.setSim(this.sim); // it keeps failing: build the town's picture again
      }
      if (this.w) this.R.render(this.scene, this.cam);
    }
    part(name, ...a) {
      try {
        this[name](...a);
      } catch (e) {
        if (!(this.lame || (this.lame = new Set())).has(name)) console.error(name, e);
        this.lame.add(name);
      }
    }
    pose(dt, alpha, sel, selObj) {
      const s = this.sim.s;
      this.time += dt;
      this.dt = dt;
      if (this.goal) {
        const k = this.reduced ? 1 : Math.min(1, dt * 4);
        this.at.x += (this.goal.x - this.at.x) * k;
        this.at.z += (this.goal.z - this.at.z) * k;
        this.zoom += (this.goal.zoom - this.zoom) * k;
        if (Math.abs(this.goal.x - this.at.x) + Math.abs(this.goal.z - this.at.z) < 0.05) this.goal = null;
      }
      this.az += (this.azTo - this.az) * (this.reduced ? 1 : Math.min(1, dt * 7));
      if (Math.abs(this.azTo - this.az) < 0.002) this.az = this.azTo;
      this.yaw = Math.atan2(Math.cos(this.az), Math.sin(this.az));
      this.resize();
      if (!this.w) return;
      const h = ((s.t + alpha) % DAY) / 12,
        day = Math.max(0, Math.min(1, h < 12 ? (h - 5) / 2.5 : (21.5 - h) / 2.5)),
        dusk = 1 - Math.abs(day * 2 - 1);
      this.scene.background = (this.bg || (this.bg = new T.Color())).copy(this.nightC).lerp(this.dayC, day);
      if (dusk > 0) this.bg.lerp(new T.Color('#f2a07b'), dusk * 0.3);
      const a = Math.max(-1, Math.min(1, (h - 13) / 9));
      this.sun.position.set(-a * 26 + 6, 30 - Math.abs(a) * 9, 20);
      {
        const k = this.sim.sky,
          A = this.air || (this.air = { cloud: 0, fog: 0, warm: 0 }),
          e = Math.min(1, dt * 1.2),
          w = {
            cloudy: [0.6, 0, 0],
            rain: [0.8, 0.12, 0],
            storm: [1, 0.25, 0],
            snow: [0.55, 0.15, 0],
            fog: [0.6, 1, 0],
            wind: [0.25, 0, 0],
            heat: [0, 0, 1]
          }[k] || [0, 0, 0];
        if (this.air.sim !== this.sim) {
          [A.cloud, A.fog, A.warm] = w;
          A.sim = this.sim;
        }
        A.cloud += (w[0] - A.cloud) * e;
        A.fog += (w[1] - A.fog) * e;
        A.warm += (w[2] - A.warm) * e;
        this.dayK = day;
        if (A.cloud > 0.01)
          this.bg.lerp((this.gc || (this.gc = new T.Color())).set(day > 0.4 ? '#8b9aab' : '#0b1020'), A.cloud * 0.6);
        if (A.fog > 0.01)
          this.bg.lerp((this.fc || (this.fc = new T.Color())).set('#cfd8dc').multiplyScalar(0.12 + day * 0.88), A.fog * 0.6);
        if (A.warm > 0.01)
          this.bg.lerp((this.wc || (this.wc = new T.Color())).set('#ffd08a').multiplyScalar(0.1 + day * 0.9), A.warm * 0.4);
        const F = this.scene.fog || (this.scene.fog = new T.Fog('#ffffff', 1, 2));
        F.color.copy(this.bg);
        F.near = 40;
        F.far = A.fog < 0.02 ? 1e5 : 40 + 85 / A.fog;
      }
      this.sun.intensity = (0.065 + day * 0.895) * (1 - this.air.cloud * 0.72);
      this.sun.color.set(day < 0.05 ? '#8fa8ff' : dusk > 0.1 ? '#ffc48f' : this.air.warm > 0.4 ? '#ffe2a8' : '#fff4dd');
      this.hemi.intensity = 0.15 + day * 0.51 + this.air.cloud * day * (this.sim.sky === 'storm' ? -0.06 : 0.08);
      this.hemi.color.set(day < 0.3 ? '#7f92e6' : this.air.cloud > 0.5 ? '#dfe8f2' : '#ffffff');
      if (this.sim.sky === 'storm' && this.sim.temp >= 1 && !this.reduced) {
        this.bolt = (this.bolt ?? 4) - dt;
        if (this.bolt < 0) this.bolt = 7 + Math.random() * 9;
        if (this.bolt < 0.35) this.hemi.intensity += Math.sin((this.bolt / 0.35) * 3.14) * 0.5;
      } // a soft flash, never faster than one in seven seconds
      this.events(dt, alpha);
      if (this.shake && !this.reduced) {
        this.cam.position.x += Math.sin(this.time * 47) * this.shake;
        this.cam.position.y += Math.sin(this.time * 61) * this.shake;
        this.cam.updateMatrixWorld();
      }
      const seen = new Set();
      for (const o of s.objs) {
        seen.add(o.id);
        const key = o.status === 'site' ? 's' + Math.floor(o.prog * o.card.parts.length) : 'o';
        let m = this.objM.get(o.id);
        if (!m || m.key !== key) {
          if (m) V.drop(m.g);
          const n = o.status === 'site' ? Math.floor(o.prog * o.card.parts.length) : 99,
            g = this.mesh(o.card, o.card.parts.slice(0, n));
          if (o.status === 'site') this.scaffold(g, o.card.size);
          m = { g, key, pop: m && key === 'o' ? 1 : 0 };
          this.scene.add(g);
          this.objM.set(o.id, m);
        }
        this.put(m.g, o);
        m.g.rotation.z = o.hp < 70 && o.status === 'open' ? (70 - o.hp) * 0.0016 * (o.id % 2 ? 1 : -1) : 0;
        if (o.card.water && !this.reduced) {
          m.g.position.y += Math.sin(this.time * 1.3 + o.id) * 0.03;
          m.g.rotation.z = Math.sin(this.time * 0.9 + o.id) * 0.012;
        }
        if (m.pop > 0) {
          m.pop = Math.max(0, m.pop - dt * 2);
          m.g.scale.y = 1 + Math.sin(m.pop * 9) * 0.12 * m.pop;
        }
        if (m.g.halo) {
          m.g.halo.material.opacity = (1 - day) * 0.75;
          m.g.halo.visible = day < 0.98 && (m.lit !== false || m.g.fire);
        }
        {
          const lit = this.sim.lit(o);
          if (m.g.lamp && m.lit !== lit) {
            m.lit = lit;
            m.g.lamp.material = lit ? this.glow : this.darkM || (this.darkM = new T.MeshLambertMaterial({ color: '#46505f' }));
          }
          const gen = o.pw && o.status === 'open' ? (o.pw.solar ? 1 : 0) + (o.pw.turbine ? 2 : 0) : 0;
          if ((m.gen || 0) !== gen) {
            m.gen = gen;
            if (m.gg) V.drop(m.gg);
            m.gg = gen ? this.generators(o, gen) : null;
            if (m.gg) m.g.add(m.gg);
          }
          if (m.gg?.blades && !this.reduced) m.gg.blades.rotation.z -= dt * Math.min(9, this.sim.windPower() * 2.2);
        }
        this.part('goods', o, m);
        this.part('blaze', o, m, dt, alpha, day);
        if (
          m.g.smoke.length &&
          o.status === 'open' &&
          !(o.card.home && o.pan && o.pan.wood <= 0 && this.sim.temp < 9) &&
          !this.reduced &&
          (m.puff = (m.puff || Math.random()) - dt * 1.5) < 0
        ) {
          m.puff = 1;
          const p = this.smoke.find(p => p.life <= 0);
          if (p) {
            const q = m.g.smoke[0];
            p.life = 1;
            p.big = 1;
            p.material.color.set('#8f939c');
            p.position.set(m.g.position.x + q[0], q[1], m.g.position.z + q[2]);
          }
        }
      }
      if (
        this.woodsS === s &&
        (this.woodsV !== (s.woods || 0) || (s.t - this.woodsT > 48 && s.decor.some(d => d.b && s.t - d.b < DAY * 6)))
      )
        this.part('woods', s);
      this.part('wildfire', s, day);
      this.stallO = this.sim.stall?.();
      this.part('festive', s, day);
      this.part('plants', s);
      this.part('falling', s, alpha);
      this.part('vendor', s, alpha, dt);
      this.part('lines', s, day);
      {
        const H = this.hot || 0,
          L = this.fireL;
        if (H && this.hotAt) {
          L.position.set(this.hotAt[0], this.hotAt[1], this.hotAt[2]);
          L.intensity = H * this.hotAt[3] * (1.15 - day * 0.75);
        } else L.intensity = 0;
        this.hot = 0;
      }
      for (const [id, m] of this.objM)
        if (!seen.has(id)) {
          V.drop(m.g);
          this.objM.delete(id);
        }
      for (const p of this.smoke)
        if (p.life > 0) {
          p.life -= dt * 0.24;
          const u = 1 - p.life;
          p.position.y += dt * (0.62 - u * 0.25);
          p.position.x += dt * (0.06 + u * 0.3);
          p.scale.setScalar((0.26 + u * 0.85) * (p.big || 1));
          p.material.opacity = Math.max(0, Math.min(1, u * 8) * p.life * 0.62);
        } else p.material.opacity = 0;
      const live = new Set();
      this.ring.visible = false;
      for (const c of s.fallen?.length ? [...s.cits, ...s.fallen.map(f => f.c)] : s.cits) {
        live.add(c.id);
        let m = this.citM.get(c.id);
        let r0 = 0.8;
        if (m && m.u !== this.look(c)) {
          r0 = m.r;
          V.drop(m.g);
          m = null;
        }
        if (!m) {
          m = { g: this.person(c), r: r0, u: this.look(c) };
          m.g.rotation.order = 'YXZ';
          this.scene.add(m.g);
          this.citM.set(c.id, m);
        }
        const g = m.g,
          x = c.px + (c.x - c.px) * alpha,
          y = c.py + (c.y - c.py) * alpha,
          dx = c.x - c.px,
          dy = c.y - c.py,
          mv =
            Math.abs(dx) + Math.abs(dy) > 0.01 &&
            (c.act?.phase !== 'do' || !!c.act.wet || c.act.act === 'douse' || c.act.act === 'skate'),
          act = c.act,
          doing = act?.phase === 'do';
        g.visible = !(doing && ((act.aff === 'eat' && act.obj === c.home) || act.aff === 'sleep' || act.act === 'shelter'));
        g.position.set(x - N / 2 + 0.5, 0, y - N / 2 + 0.5);
        let look = null;
        if (mv && !(doing && act.act === 'douse' && Math.hypot(dx, dy) < 0.08)) look = Math.atan2(dx, dy);
        else if (doing && act.act === 'douse' && act.dir != null) {
          const a = (act.dir % N) - c.x,
            b = ((act.dir / N) | 0) - c.y;
          if (Math.hypot(a, b) > 0.05) look = Math.atan2(a, b);
        } else if (doing && act.obj) {
          const o = this.sim.o(act.obj);
          if (o) look = Math.atan2(o.x + o.card.size / 2 - 0.5 - c.x, o.y + o.card.size / 2 - 0.5 - c.y);
        } else if (doing && act.to) {
          const k = this.sim.c(act.to);
          if (k) look = Math.atan2(k.x - c.x, k.y - c.y);
        }
        if (look !== null) {
          let d = look - m.r;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          m.r += d * Math.min(1, dt * 10);
        }
        g.rotation.y = m.r;
        const w = this.time * (mv ? 11 : 5) + c.id,
          k = this.reduced ? 0 : 1,
          busy = doing && act.act !== 'idle' && act.act !== 'stay';
        g.legs[0].rotation.x = mv ? Math.sin(w) * 0.7 * k : 0;
        g.legs[1].rotation.x = mv ? -Math.sin(w) * 0.7 * k : 0;
        const fest = act?.label?.startsWith('Dancing') && doing,
          up = fest || (['celebrate', 'perform', 'worship'].includes(act?.aff) && doing);
        g.arms[0].rotation.x = up
          ? -2.6 + Math.sin(w) * 0.3 * k
          : mv
            ? -Math.sin(w) * 0.6 * k
            : busy
              ? -0.9 + Math.sin(w * 1.6) * 0.45 * k
              : 0;
        g.arms[1].rotation.x = up
          ? -2.6 - Math.sin(w) * 0.3 * k
          : mv
            ? Math.sin(w) * 0.6 * k
            : act?.act === 'work' && doing
              ? -0.9 + Math.sin(w * 1.6) * 0.45 * k
              : 0;
        g.body.position.y = (mv || fest ? Math.abs(Math.sin(w)) * 0.05 : 0) * k;
        const lying = doing && act.act === 'recline',
          four = ['beast', 'bird'].includes(c.body);
        if (lying) {
          g.position.y = 0.17 * (c.size || 1);
          if (four) g.rotation.z = 1.35;
          else g.rotation.x = -1.5;
          g.arms[0].rotation.x = g.arms[1].rotation.x = four ? 0 : -2.9;
          g.body.position.y = 0;
        } else if (g.rotation.z && !c.carry) g.rotation.z = 0;
        const dry =
          c.wear === 'rain' &&
          this.sim.sky === 'rain' &&
          !lying &&
          !c.ride &&
          !act?.wet &&
          act?.act !== 'work' &&
          !['fight', 'kill', 'hug', 'kiss'].includes(act?.act) &&
          Math.floor(c.look * 97) % 5 < 3 &&
          g.arms[1].isMesh &&
          !this.sim.sheltered(c);
        if (dry && !g.umb) {
          const B = new Build(),
            q = ['#d9483b', '#3f6fb5', '#f0b93a', '#7d5bb5', '#2f8f83'][Math.floor(c.look * 61) % 5];
          B.add('cone', [0.78, 0.2, 0.78], [0, 1.3, 0], q)
            .add('cyl', [0.025, 0.75, 0.025], [0, 0.95, 0], '#3a3230')
            .add('cyl', [0.03, 0.08, 0.03], [0, 1.42, 0], '#3a3230');
          g.umb = new T.Mesh(B.geo(), this.mat);
          g.umb.castShadow = true;
          g.umb.position.set(0.17, 0, 0.12);
          g.add(g.umb);
        }
        if (g.umb) g.umb.visible = dry;
        if (dry) g.arms[1].rotation.x = -2;
        const job =
          doing && act.act === 'chop' && !lying && !c.ride && g.arms[1].isMesh
            ? 'axe'
            : doing &&
                ['repair', 'discard', 'fixline', 'solar', 'turbine'].includes(act.act) &&
                !lying &&
                !c.ride &&
                g.arms[1].isMesh
              ? 'hammer'
              : doing && act.act === 'work' && !lying && !c.ride && g.arms[1].isMesh
                ? act.res === 'food'
                  ? [-2, -1, 0, 1, 2].some(a =>
                      [-2, -1, 0, 1, 2].some(b => s.tiles[(Math.round(c.y) + b) * N + Math.round(c.x) + a] === 2)
                    )
                    ? 'rod'
                    : 'pick'
                  : act.res === 'wood'
                    ? 'axe'
                    : act.res === 'stone' || act.res === 'metal'
                      ? 'pick'
                      : null
                : act?.act === 'douse' && !lying && !c.ride && g.arms[1].isMesh
                  ? act.full
                    ? 'full'
                    : 'pail'
                  : null;
        if (g.tool !== job) {
          if (g.tl) V.drop(g.tl);
          g.tl = null;
          g.tool = job;
          if (job) {
            const B = new Build();
            if (job === 'full' || job === 'pail') {
              B.add('taper', [0.24, 0.24, 0.24], [0, -0.5, 0.02], '#8d99a6', [3.1416, 0, 0])
                .add('cyl', [0.25, 0.03, 0.25], [0, -0.385, 0.02], '#69747f')
                .add('box', [0.02, 0.16, 0.02], [-0.1, -0.32, 0.02], '#5b636c')
                .add('box', [0.02, 0.16, 0.02], [0.1, -0.32, 0.02], '#5b636c')
                .add('box', [0.22, 0.02, 0.02], [0, -0.25, 0.02], '#5b636c');
              if (job === 'full') B.add('cyl', [0.21, 0.03, 0.21], [0, -0.37, 0.02], '#5fb4e6');
            } else if (job === 'rod')
              B.add('cyl', [0.025, 1.25, 0.025], [0, 0.02, 0.52], '#8a5a36', [1.05, 0, 0])
                .add('box', [0.008, 0.95, 0.008], [0, -0.15, 1.06], '#f4f8fb')
                .add('sph', [0.07, 0.07, 0.07], [0, -0.62, 1.06], '#e2432f');
            else
              B.add('cyl', [0.035, 0.55, 0.035], [0, -0.26, 0.2], '#8a5a36', [1.571, 0, 0]).add(
                'box',
                job === 'axe' ? [0.03, 0.17, 0.13] : job === 'hammer' ? [0.1, 0.09, 0.16] : [0.035, 0.36, 0.05],
                [0, -0.26 - (job === 'axe' ? 0.05 : 0), 0.44],
                '#aab4bd'
              );
            g.tl = new T.Mesh(B.geo(), this.mat);
            (job === 'rod' ? g : g.arms[1]).add(g.tl);
            if (job === 'rod') g.tl.position.set(0.12, 0.42, 0.12);
          }
        }
        if (job === 'full') g.arms[0].rotation.x = g.arms[1].rotation.x = -0.55 + (mv ? Math.sin(w) * 0.12 * k : 0);
        else if (job === 'pail') g.arms[1].rotation.x *= 0.5;
        if (g.tl && (job === 'full' || job === 'pail')) g.tl.rotation.x = -g.arms[1].rotation.x;
        if (job === 'rod') {
          let f = null,
            bd = 9;
          for (let a = -2; a <= 2; a++)
            for (let b = -2; b <= 2; b++) {
              const X = Math.round(c.x) + a,
                Y = Math.round(c.y) + b;
              if (X >= 0 && Y >= 0 && X < N && Y < N && s.tiles[Y * N + X] === 2 && Math.hypot(a, b) < bd) {
                bd = Math.hypot(a, b);
                f = [a, b];
              }
            }
          if (f) {
            m.r = Math.atan2(f[0], f[1]);
            g.rotation.y = m.r;
          }
          const pull = Math.max(0, Math.sin(this.time * 0.7 + c.id * 1.7) - 0.9) * 4;
          g.arms[0].rotation.x = -1.15 - pull * 0.5 * k;
          g.arms[1].rotation.x = -1.25 - pull * 0.5 * k;
          g.tl.rotation.x = -pull * 0.7 * k + Math.sin(this.time * 1.3 + c.id) * 0.015 * k;
        }
        // fights: punches, knives, gunfire, and a health bar over the fighters
        const war = act && ['fight', 'kill'].includes(act.act),
          arm = war || (act?.act === 'arm' && doing) ? act.with : null;
        if (g.held !== arm) {
          if (g.wp) V.drop(g.wp);
          g.wp = null;
          g.held = arm;
          if ((arm === 'knife' || arm === 'gun') && g.arms[1].isMesh) {
            const B = new Build();
            if (arm === 'knife')
              B.add('box', [0.045, 0.07, 0.05], [0, -0.3, 0.03], '#5a3a28').add(
                'box',
                [0.03, 0.05, 0.26],
                [0, -0.3, 0.18],
                '#eef3f6'
              );
            else
              B.add('box', [0.06, 0.3, 0.08], [0, -0.42, 0.02], '#2b2d34').add(
                'box',
                [0.055, 0.09, 0.13],
                [0, -0.29, -0.06],
                '#6b4630'
              );
            g.wp = new T.Mesh(B.geo(), this.mat);
            g.arms[1].add(g.wp);
          }
        }
        const ago = q => (q == null ? 99 : s.t + alpha - q);
        if (war && doing && !lying) {
          const sw = ago(act.swing),
            u = sw < 2.4 ? Math.sin((sw / 2.4) * 3.14) : 0;
          g.rotation.x = 0.08 * k + u * 0.2 * k;
          g.body.position.y = Math.abs(Math.sin(this.time * 7 + c.id)) * 0.04 * k;
          if (act.with === 'gun') {
            g.arms[1].rotation.x = -1.57 - (ago(act.shot) < 1 ? 0.35 : 0);
            g.arms[0].rotation.x = -1.2;
          } else {
            g.arms[0].rotation.x =
              -1.1 -
              (act.with === 'fists' && Math.floor((act.swing || 0) / 5) % 2 ? u * 0.9 : 0) +
              Math.sin(this.time * 7) * 0.12 * k;
            g.arms[1].rotation.x =
              -1.1 -
              (act.with !== 'fists' || !(Math.floor((act.swing || 0) / 5) % 2) ? u * 0.9 : 0) -
              Math.sin(this.time * 7) * 0.12 * k;
          }
        } else if (war && doing) {
        }
        const hit = ago(c.hurt),
          shot = war && doing && act.with === 'gun' ? ago(act.shot) : 99;
        if (hit < 2 && !lying) g.rotation.x = -0.35 * Math.sin((hit / 2) * 3.14) * k;
        if (hit < 1.6) {
          if (!g.pow) {
            const B = new Build();
            for (let i = 0; i < 4; i++)
              B.add('box', [0.34, 0.08, 0.05], [0, 0, 0], i % 2 ? '#fff3b0' : '#ffb52e', [0, 0, i * 0.785]);
            g.pow = new T.Mesh(B.geo(), this.glow);
            g.add(g.pow);
          }
          g.pow.visible = true;
          g.pow.position.set(0, 0.72, 0.3);
          g.pow.rotation.y = this.yaw - m.r;
          g.pow.scale.setScalar(0.6 + hit * 0.7);
        } else if (g.pow) g.pow.visible = false;
        if (shot < 0.9 && act.to) {
          const q = s.cits.find(q => q.id === act.to) || c,
            L = Math.max(0.1, Math.hypot(q.x - c.x, q.y - c.y) - 0.95) / g.scale.x;
          if (!g.trace) {
            g.trace = new T.Group();
            g.trace.add(
              new T.Mesh(new Build().add('box', [0.035, 0.035, 1], [0, 0, 0.5], '#ffe9a0').geo(), this.glow),
              new T.Mesh(new Build().add('sph', [0.26, 0.26, 0.2], [0, 0, 0.04], '#ffb52e').geo(), this.glow)
            );
            g.add(g.trace);
          }
          g.trace.visible = true;
          g.trace.position.set(0.2, 0.55, 0.55);
          g.trace.children[0].scale.z = L;
        } else if (g.trace) g.trace.visible = false;
        const bar = (war && doing) || hit < 30;
        if (bar && c.health < 100) {
          if (!g.hp) {
            g.hp = new T.Group();
            g.hp.add(
              new T.Mesh(new Build().add('box', [0.74, 0.12, 0.02], [0, 0, 0], '#201c26').geo(), this.glow),
              new T.Mesh(new Build().add('box', [0.68, 0.07, 0.03], [0.34, 0, 0.01], '#ff5a4d').geo(), this.glow)
            );
            g.add(g.hp);
          }
          g.hp.visible = !lying;
          g.hp.position.y = 1.3;
          g.hp.quaternion
            .copy(g.quaternion)
            .invert()
            .multiply((this.q45 || (this.q45 = new T.Quaternion())).setFromEuler(new T.Euler(0, this.yaw, 0)));
          g.hp.children[1].position.x = -0.34;
          g.hp.children[1].scale.x = Math.max(0.02, c.health / 100);
        } else if (g.hp) g.hp.visible = false;
        const swim = !!act?.wet;
        if (swim) {
          g.rotation.x = 1.32;
          g.position.y = -0.24 + Math.sin(this.time * 3 + c.id) * 0.03 * k;
          g.arms[0].rotation.x = -this.time * 5 * k - 2;
          g.arms[1].rotation.x = -this.time * 5 * k + 1.1;
          g.legs[0].rotation.x = Math.sin(this.time * 13) * 0.35 * k;
          g.legs[1].rotation.x = -g.legs[0].rotation.x;
          g.body.position.y = 0;
          if (!g.wave) {
            g.wave = new T.Mesh(
              new T.RingGeometry(0.42, 0.5, 20).rotateX(-1.5708),
              new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })
            );
            this.scene.add(g.wave);
            g.wave.owner = c.id;
            (this.waves || (this.waves = new Map())).set(c.id, g.wave);
          }
          const f = (this.time * 0.8) % 1;
          g.wave.visible = true;
          g.wave.position.set(g.position.x, -0.14, g.position.z);
          g.wave.scale.setScalar(0.7 + f * 1.3);
          g.wave.material.opacity = (1 - f) * 0.55;
        } else if (g.wave) g.wave.visible = false;
        const fe = !g.visible
          ? null
          : c.baby
            ? c.cry
              ? 'sad'
              : c.sick?.v > 30
                ? 'sick'
                : null
            : c.sick?.v > 30
              ? 'sick'
              : c.crush &&
                  this.sim.smitten(c) &&
                  (s.t - c.crush.t < 40 || Math.hypot(this.sim.smitten(c).x - c.x, this.sim.smitten(c).y - c.y) < 2.2)
                ? 'love'
                : this.sim.feeling(c, 45);
        if (g.fe !== fe) {
          if (g.icon) V.drop(g.icon);
          g.icon = null;
          g.fe = fe;
          if (fe) {
            const B = new Build();
            if (fe === 'angry')
              for (let i = 0; i < 4; i++)
                B.add(
                  'box',
                  [0.05, 0.13, 0.03],
                  [Math.cos(i * 1.571 + 0.785) * 0.075, Math.sin(i * 1.571 + 0.785) * 0.075, 0],
                  '#ff4433',
                  [0, 0, i * 1.571 - 0.785]
                );
            if (fe === 'sad')
              B.add('sph', [0.13, 0.13, 0.08], [0, -0.02, 0], '#4fa9ee').add('cone', [0.1, 0.14, 0.07], [0, 0.07, 0], '#4fa9ee');
            if (fe === 'joyful')
              for (let i = 0; i < 5; i++)
                B.add('cone', [0.08, 0.13, 0.04], [Math.sin(i * 1.257) * 0.065, Math.cos(i * 1.257) * 0.065, 0], '#ffc93c', [
                  0,
                  0,
                  -i * 1.257
                ]);
            if (fe === 'love')
              B.add('sph', [0.1, 0.1, 0.07], [-0.04, 0.03, 0], '#ff4f7b')
                .add('sph', [0.1, 0.1, 0.07], [0.04, 0.03, 0], '#ff4f7b')
                .add('cone', [0.16, 0.14, 0.07], [0, -0.05, 0], '#ff4f7b', [3.1416, 0, 0]);
            if (fe === 'sick')
              B.add('box', [0.055, 0.17, 0.04], [0, 0.02, 0], '#f7fafc')
                .add('sph', [0.095, 0.095, 0.07], [0, -0.08, 0], '#3fae5a')
                .add('box', [0.028, 0.12, 0.05], [0, -0.01, 0], '#3fae5a');
            if (fe === 'fearful')
              B.add('box', [0.05, 0.15, 0.03], [0, 0.05, 0], '#8a5bd6').add('box', [0.05, 0.045, 0.03], [0, -0.07, 0], '#8a5bd6');
            g.icon = new T.Mesh(B.geo(), this.glow);
            g.add(g.icon);
          }
        }
        if (g.icon) {
          g.icon.visible = !lying && !war;
          g.icon.position.set(0, (c.baby ? 0.45 : g.umb?.visible ? 1.72 : 1.32) + Math.sin(this.time * 3 + c.id) * 0.03 * k, 0);
          g.icon.quaternion
            .copy(g.quaternion)
            .invert()
            .multiply((this.q45b || (this.q45b = new T.Quaternion())).setFromEuler(new T.Euler(0, this.yaw, 0)));
          g.icon.scale.setScalar(1.15);
          if (!c.baby && !war && !lying && !swim && !c.ride) {
            if (fe === 'joyful') g.position.y += Math.abs(Math.sin(this.time * 5 + c.id)) * 0.08 * k;
            if (fe === 'fearful') g.body.position.x = Math.sin(this.time * 38) * 0.012 * k;
            else g.body.position.x = 0;
            if (fe === 'sad') g.rotation.x = 0.16;
            if (act?.act === 'feel' && doing) {
              const w = this.time * 12;
              if (act.what === 'angry') {
                g.legs[1].rotation.x = -Math.abs(Math.sin(w)) * k;
                g.arms[0].rotation.x = g.arms[1].rotation.x = -0.6 + Math.sin(w) * 0.6 * k;
              }
              if (act.what === 'sad' || act.what === 'fearful') g.arms[0].rotation.x = g.arms[1].rotation.x = -2.3;
              if (act.what === 'joyful') {
                g.position.y += Math.abs(Math.sin(w * 0.6)) * 0.3 * k;
                g.arms[0].rotation.x = g.arms[1].rotation.x = -2.8;
              }
            }
          }
        }
        const fly = ago(c.toss);
        if (fly < 3) {
          g.position.y = Math.sin((fly / 3) * 3.14) * 1.1;
          g.rotation.x = -1.5 - fly * 2.1 * k;
        }
        const skate = doing && act.act === 'skate';
        if (skate) {
          const u = this.time * 3.2 + c.id;
          g.rotation.x = 0.2;
          g.legs[0].rotation.x = Math.sin(u) * 0.55 * k;
          g.legs[1].rotation.x = -Math.sin(u) * 0.55 * k;
          g.arms[0].rotation.x = -Math.sin(u) * 0.7 * k + 0.3;
          g.arms[1].rotation.x = Math.sin(u) * 0.7 * k + 0.3;
          g.rotation.z = Math.sin(u) * 0.1 * k;
          g.body.position.y = 0;
        }
        if (swim && act.hole != null) {
          if (!g.hole) {
            g.hole = new T.Mesh(new T.CircleGeometry(0.62, 11).rotateX(-1.5708), new T.MeshBasicMaterial({ color: '#0f3a52' }));
            this.world.add(g.hole);
            (this.holes || (this.holes = new Map())).set(c.id, g.hole);
          }
          g.hole.visible = true;
          g.hole.position.set((act.hole % N) - N / 2 + 0.5, -0.152, ((act.hole / N) | 0) - N / 2 + 0.5);
        } else if (g.hole) g.hole.visible = false;
        this.artist(c, g, m, act, doing && !lying && !c.ride, k);
        if (doing && (job === 'hammer' || act.act === 'chop')) {
          const hit = Math.pow(Math.max(0, Math.sin(this.time * (job === 'hammer' ? 7 : 4.6) + c.id)), 2);
          g.arms[1].rotation.x = -2.1 + hit * 1.25 * k;
          g.arms[0].rotation.x = act.act === 'chop' ? -2 + hit * 1.2 * k : -0.9;
          if (act.act === 'chop') {
            const d = this.sim.treeNear(c.x, c.y, 1.7);
            if (d) {
              m.r = Math.atan2(d.x - c.x, d.y - c.y);
              g.rotation.y = m.r;
            }
          }
        }
        if (doing && act.act === 'exercise' && !lying) {
          const u = this.time * 5 + c.id,
            w2 = act.what;
          if (/push/.test(w2)) {
            g.rotation.x = 1.38;
            g.position.y = 0.13 + Math.max(0, Math.sin(u)) * 0.13 * k;
            g.arms[0].rotation.x = g.arms[1].rotation.x = -1.45;
            g.legs[0].rotation.x = g.legs[1].rotation.x = 0;
          } else {
            g.rotation.x = 0;
            if (/jump/.test(w2)) {
              const j = Math.abs(Math.sin(u));
              g.position.y += j * 0.22 * k;
              g.arms[0].rotation.x = g.arms[1].rotation.x = -0.2 - j * 2.7 * k;
              g.legs[0].rotation.x = j * 0.5 * k;
              g.legs[1].rotation.x = -j * 0.5 * k;
            } else if (/squat/.test(w2)) {
              const j = (Math.sin(u * 0.8) + 1) / 2;
              g.position.y -= j * 0.12 * k;
              g.legs[0].rotation.x = g.legs[1].rotation.x = -j * 0.9 * k;
              g.arms[0].rotation.x = g.arms[1].rotation.x = -1.5 * j - 0.1;
            } else {
              g.rotation.z = Math.sin(u * 0.4) * 0.32 * k;
              g.arms[0].rotation.x = -2.8;
              g.arms[1].rotation.x = -0.3;
            }
          }
          g.exer = 1;
        } else if (g.exer) {
          g.exer = 0;
          g.rotation.x = 0;
          g.rotation.z = 0;
        }
        if (doing && act.act === 'blame') {
          g.arms[1].rotation.x = -1.55 + Math.sin(this.time * 9) * 0.12 * k;
          g.arms[0].rotation.x = -0.6;
        }
        if (c.dread > 52 && !lying && !war && !job && act?.act !== 'shelter') {
          g.arms[0].rotation.x = g.arms[1].rotation.x = -2.5;
          g.rotation.x = 0.16;
          g.position.x += Math.sin(this.time * 31 + c.id) * 0.012 * k;
          g.cower = 1;
        } else if (g.cower) {
          g.cower = 0;
          g.rotation.x = 0;
        }
        const lean = doing && ['kiss', 'hug'].includes(act.act);
        if (lean && !lying) {
          g.rotation.x = 0.16 * k;
          if (act.act === 'hug') g.arms[0].rotation.x = g.arms[1].rotation.x = -1.4;
          else g.arms[0].rotation.x = g.arms[1].rotation.x = -0.5;
        }
        if ((doing && ['kiss', 'court', 'marry'].includes(act.act)) || c.spells?.smitten) {
          if (!g.heart) {
            const B = new Build();
            for (const i of [-1, 1]) B.add('sph', [0.17, 0.17, 0.12], [i * 0.065, 0.06, 0], '#ff4f7b');
            B.add('cone', [0.27, 0.22, 0.13], [0, -0.08, 0], '#ff4f7b', [3.1416, 0, 0]);
            g.heart = new T.Mesh(B.geo(), this.glow);
            g.add(g.heart);
          }
          g.heart.visible = true;
          g.heart.position.set(0, 1.25 + ((this.time * 0.5) % 0.5) * k, 0.1);
          g.heart.rotation.y = this.yaw - m.r;
        } else if (g.heart) g.heart.visible = false;
        if (c.carry) {
          g.position.y = 1.7 + Math.sin(this.time * 3 + c.id) * 0.7;
          g.rotation.set(this.time * 5 * k, this.time * 6 * k, 0);
        } else if (g.rotation.x && !lying && !lean && !(war && doing) && !(hit < 2) && !swim && !skate && g.fe !== 'sad')
          g.rotation.x = 0;
        if (!swim && !c.carry && s.sky.iced) g.position.y += this.level(g.position.x, g.position.z);
        if (g.hover) g.position.y = (g.hover + Math.sin(this.time * 2 + c.id) * 0.05 * k) * (c.size || 1);
        if (g.wings)
          g.wings.forEach((q, i) => {
            q.rotation.z = (i ? 1 : -1) * (0.4 + Math.sin(this.time * (mv ? 12 : 2.5)) * (mv ? 0.5 : 0.12) * k);
          });
        if (c.id === sel) {
          this.ring.visible = true;
          this.ring.position.x = g.position.x;
          this.ring.position.z = g.position.z;
          this.ring.scale.setScalar(1.25 + Math.sin(this.time * 4) * 0.06 * k);
        }
      }
      for (const [id, w] of this.holes || [])
        if (!live.has(id) || this.citM.get(id)?.g.hole !== w) {
          V.drop(w);
          this.holes.delete(id);
        }
      for (const [id, w] of this.waves || [])
        if (!live.has(id) || this.citM.get(id)?.g.wave !== w) {
          V.drop(w);
          this.waves.delete(id);
        }
      this.drawRides(dt, alpha);
      this.drawPets(dt, alpha);
      this.drawWild(dt, alpha);
      for (const c of s.cits)
        if (c.baby) {
          const m = this.citM.get(c.id),
            p = this.sim.guardian(c),
            q = p && this.citM.get(p.id);
          if (!m) continue;
          m.g.scale.setScalar(1.15);
          if (q) {
            m.r = q.r;
            m.g.visible = q.g.visible;
            const f = 0.24 * (p.size || 1);
            m.g.position.set(
              q.g.position.x + Math.sin(q.r) * f,
              q.g.position.y + 0.5 * (p.size || 1),
              q.g.position.z + Math.cos(q.r) * f
            );
            m.g.rotation.set(0, q.r + 1.571, 0);
            for (const a of q.g.arms) if (!p.ride) a.rotation.x = -1;
          } else m.g.position.y = 0.15;
        }
      for (const [id, m] of this.citM)
        if (!live.has(id)) {
          V.drop(m.g);
          this.citM.delete(id);
        }
      if (!this.ring.visible && selObj) {
        const o = this.sim.o(selObj);
        if (o) {
          this.ring.visible = true;
          this.ring.position.x = o.x + o.card.size / 2 - N / 2;
          this.ring.position.z = o.y + o.card.size / 2 - N / 2;
          this.ring.scale.setScalar(o.card.size * 1.75);
        }
      }
      this.part('weather', dt);
      if (this.gh && !this.reduced) this.gh.position.y = 0.02 + Math.abs(Math.sin(this.time * 3)) * 0.03;
      this.beat = !this.beat;
      if (this.beat) this.R.shadowMap.needsUpdate = true; // a shadow one frame late cannot be seen; saves about 4% of drawing time
    }
  }
  Object.assign(V, { View });
  V.mixin = C => {
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(C.prototype)))
      if (k !== 'constructor') {
        if (Object.hasOwn(View.prototype, k)) throw new Error(`two drawing files define ${k}`);
        Object.defineProperty(View.prototype, k, d);
      }
  };
})();
