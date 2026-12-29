/* LiveTown, graphics: simple solids merged into one mesh, building parts and signs. */
(() => {
  'use strict';
  const T = window.THREE,
    L = window.LG,
    V = (window.LGView = {}),
    { PARTS, DAY } = L;

  const MATCOL = { stone: '#b9b3ab', metal: '#6f7987', glass: '#c5e9f2', ice: '#cdeef8', clay: '#c98a63' };
  const GEO = {
    box: () => new T.BoxGeometry(1, 1, 1),
    cyl: () => new T.CylinderGeometry(0.5, 0.5, 1, 9),
    cone: () => new T.ConeGeometry(0.5, 1, 9),
    pyr: () => new T.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4),
    taper: () => new T.CylinderGeometry(0.34, 0.5, 1, 8),
    sph: () => new T.IcosahedronGeometry(0.5, 1),
    dome: () => new T.SphereGeometry(0.5, 10, 4, 0, 6.2832, 0, 1.5708).scale(1, 2, 1).translate(0, -0.5, 0),
    tor: () => new T.TorusGeometry(0.42, 0.08, 5, 12),
    prism: () => {
      const s = new T.Shape();
      s.moveTo(-0.5, -0.5);
      s.lineTo(0.5, -0.5);
      s.lineTo(0, 0.5);
      return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
    }
  };
  const cache = {},
    base = k => cache[k] || (cache[k] = (g => (g.index ? g.toNonIndexed() : g))(GEO[k]()));
  class Build {
    // collects coloured shapes into one mesh
    constructor() {
      this.p = [];
      this.c = [];
      this.m = new T.Matrix4();
      this.f = new T.Matrix4();
    }
    frame(x, y, z, r) {
      this.f.makeRotationY(((r || 0) * Math.PI) / 180).setPosition(x, y, z);
      return this;
    }
    add(k, s, at, col, rot) {
      const g = base(k).attributes.position,
        e = new T.Euler(...(rot || [0, 0, 0])),
        m = this.m.compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(e), new T.Vector3(...s)).premultiply(this.f),
        v = new T.Vector3(),
        c = new T.Color(col).convertSRGBToLinear();
      for (let i = 0; i < g.count; i++) {
        v.fromBufferAttribute(g, i).applyMatrix4(m);
        this.p.push(v.x, v.y, v.z);
        this.c.push(c.r, c.g, c.b);
      }
      return this;
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.computeVertexNormals();
      return g;
    }
  }
  const s_ = v => v.sim.s,
    P0 = s => s.fest?.st === 'party' || s.fest?.items.some(i => i.up && ['post', 'lamp', 'cake'].includes(i.k));
  const shade = (c, k) => '#' + new T.Color(c).lerp(new T.Color(k < 0 ? '#1d1a22' : '#ffffff'), Math.abs(k)).getHexString();

  function drawPart(B, L, a, pal, snow) {
    // B = solid shapes, L = shapes that glow at night
    const [w, h, d] = a.s,
      wood = pal.trim,
      key = { light: '#f3ede2', dark: '#3a3540', wood: shade(wood, 0.15) };
    const C = a.c
      ? key[a.c] || pal[a.c]
      : a.m === 'wood'
        ? key.wood
        : a.m === 'cloth'
          ? pal.accent
          : a.m === 'plant'
            ? pal.plant
            : MATCOL[a.m];
    const D = shade(C, -0.22),
      H = shade(C, 0.22);
    B.frame(a.x, a.y, a.z, a.r);
    L.frame(a.x, a.y, a.z, a.r);
    const b = (k, s, at, c, r) => B.add(k, s, at, c || C, r),
      l = (k, s, at, c, r) => L.add(k, s, at, c, r);
    switch (a.p) {
      case 'box':
      case 'wall':
        b('box', [w, h, d], [0, h / 2, 0]);
        if (h > 0.5 && a.p === 'box') {
          b('box', [w + 0.05, 0.09, d + 0.05], [0, 0.045, 0], D);
        }
        break;
      case 'tower':
        b('taper', [w * 1.15, h, d * 1.15], [0, h / 2, 0]);
        b('cyl', [w * 0.95, 0.1, d * 0.95], [0, h - 0.05, 0], D);
        l('box', [0.14, 0.2, 0.04], [0, h * 0.62, d * 0.47], '#ffd98a');
        break;
      case 'door':
        b('box', [w, h, d], [0, h / 2, 0]);
        b('sph', [0.05, 0.05, 0.05], [w * 0.3, h * 0.5, d / 2], '#e8d9a8');
        break;
      case 'window':
        b('box', [w + 0.08, h + 0.08, d * 0.8], [0, h / 2, 0], pal.trim);
        l('box', [w, h, d], [0, h / 2, 0.01], '#ffe2a0');
        b('box', [0.03, h, d + 0.03], [0, h / 2, 0.01], pal.trim);
        break;
      case 'gable':
        b('prism', [w, h, d], [0, h / 2, 0]);
        b('box', [w * 0.96, 0.05, d * 1.01], [0, 0.025, 0], D);
        if (snow) b('prism', [w * 0.72, h * 0.72, d + 0.04], [0, h * 0.67, 0], '#f7fcff');
        break;
      case 'flat':
        b('box', [w, h, d], [0, h / 2, 0]);
        b('box', [w * 0.92, 0.05, d * 0.92], [0, h + 0.01, 0], snow ? '#f7fcff' : H);
        break;
      case 'cone':
        b('cone', [w, h, d], [0, h / 2, 0]);
        b('cone', [w * 0.42, h * 0.44, d * 0.42], [0, h * 0.8, 0], snow ? '#f7fcff' : H);
        b('sph', [0.09, 0.09, 0.09], [0, h + 0.02, 0], pal.trim);
        break;
      case 'dome':
        b('dome', [w, h, d], [0, h / 2, 0]);
        b('cyl', [w * 1.02, 0.06, d * 1.02], [0, 0.03, 0], D);
        b('sph', [0.1, 0.1, 0.1], [0, h + 0.03, 0], pal.accent);
        break;
      case 'pillar':
        b(a.m === 'wood' ? 'box' : 'cyl', [w, h, d], [0, h / 2, 0]);
        if (a.m !== 'wood') {
          b('box', [w * 1.5, 0.06, d * 1.5], [0, 0.03, 0], D);
          b('box', [w * 1.5, 0.06, d * 1.5], [0, h - 0.03, 0], D);
        }
        break;
      case 'beam':
      case 'rope':
        b('box', [w, h, d], [0, h / 2, 0]);
        break;
      case 'platform':
        b('box', [w, h, d], [0, h / 2, 0]);
        b('box', [w * 0.94, 0.03, d * 0.94], [0, h + 0.005, 0], H);
        break;
      case 'wheel':
        b('cyl', [w, d, h], [0, h / 2, 0], C, [1.571, 0, 0]);
        b('cyl', [w * 0.75, d * 1.05, h * 0.75], [0, h / 2, 0], H, [1.571, 0, 0]);
        b('cyl', [w * 0.22, d * 1.4, h * 0.22], [0, h / 2, 0], D, [1.571, 0, 0]);
        break;
      case 'gear':
        for (let i = 0; i < 4; i++) b('box', [w * 1.1, h * 0.2, d], [0, h / 2, 0], C, [0, 0, i * 0.785]);
        b('cyl', [w * 0.8, d * 1.1, h * 0.8], [0, h / 2, 0], C, [1.571, 0, 0]);
        b('cyl', [w * 0.3, d * 1.3, h * 0.3], [0, h / 2, 0], H, [1.571, 0, 0]);
        break;
      case 'barrel':
        b('cyl', [w, h, d], [0, h / 2, 0]);
        b('cyl', [w * 1.07, h * 0.12, d * 1.07], [0, h * 0.28, 0], D);
        b('cyl', [w * 1.07, h * 0.12, d * 1.07], [0, h * 0.75, 0], D);
        break;
      case 'crate':
        b('box', [w, h, d], [0, h / 2, 0]);
        b('box', [w * 1.05, h * 0.14, d * 1.05], [0, h * 0.08, 0], D);
        b('box', [w * 1.05, h * 0.14, d * 1.05], [0, h * 0.93, 0], D);
        break;
      case 'table':
      case 'bench':
        b('box', [w, h * 0.2, d], [0, h * 0.9, 0]);
        for (const i of [-1, 1]) b('box', [w * 0.08, h * 0.8, d * 0.85], [i * w * 0.4, h * 0.4, 0], D);
        break;
      case 'counter':
        b('box', [w * 0.94, h * 0.85, d * 0.9], [0, h * 0.42, 0]);
        b('box', [w, h * 0.15, d], [0, h * 0.92, 0], H);
        break;
      case 'chair':
        b('box', [w, h * 0.14, d], [0, h * 0.45, 0]);
        b('box', [w, h * 0.55, d * 0.15], [0, h * 0.72, -d * 0.42]);
        b('box', [w * 0.8, h * 0.4, d * 0.8], [0, h * 0.2, 0], D);
        break;
      case 'bed':
        b('box', [w, h * 0.5, d], [0, h * 0.25, 0], key.wood);
        b('box', [w * 0.92, h * 0.5, d * 0.95], [0, h * 0.65, 0]);
        b('box', [w * 0.7, h * 0.3, d * 0.2], [0, h, -d * 0.34], '#ffffff');
        break;
      case 'cushion':
        b('sph', [w, h, d], [0, h / 2, 0]);
        break;
      case 'oven':
        b('box', [w, h * 0.25, d], [0, h * 0.125, 0], D);
        b('dome', [w, h * 0.75, d], [0, h * 0.62, 0]);
        l('cyl', [w * 0.44, 0.05, h * 0.44], [0, h * 0.42, d * 0.47], '#ff8a2b', [1.571, 0, 0]);
        b('cyl', [w * 0.18, h * 0.4, w * 0.18], [0, h * 1.08, -d * 0.1], D);
        break;
      case 'chimney':
        b('box', [w, h, d], [0, h / 2, 0]);
        b('box', [w * 1.25, 0.08, d * 1.25], [0, h, 0], D);
        break;
      case 'brazier':
        b('cyl', [w * 0.2, h * 0.6, d * 0.2], [0, h * 0.3, 0]);
        b('taper', [w, h * 0.35, d], [0, h * 0.65, 0], C, [3.1416, 0, 0]);
        l('cone', [w * 0.6, h * 0.7, d * 0.6], [0, h * 1.05, 0], '#ff9a35');
        l('cone', [w * 0.3, h * 0.45, d * 0.3], [0.03, h * 1.02, 0.05], '#ffe08a');
        break;
      case 'lantern':
        b('box', [w * 0.9, h * 0.12, d * 0.9], [0, h * 0.06, 0], '#3a3540');
        l('box', [w * 0.7, h * 0.6, d * 0.7], [0, h * 0.42, 0], '#ffdc85');
        b('pyr', [w, h * 0.3, d], [0, h * 0.85, 0], '#3a3540');
        break;
      case 'flag':
        b('box', [0.04, h, 0.04], [-w / 2, h / 2, 0], key.wood);
        b('box', [w, h * 0.38, d * 0.6], [0, h * 0.78, 0]);
        b('box', [w * 0.5, h * 0.12, d * 0.7], [-w * 0.2, h * 0.78, 0], H);
        break;
      case 'sail':
        b('box', [0.06, h, 0.06], [0, h / 2, 0], key.wood);
        b('prism', [w, h * 0.85, d], [0, h * 0.55, 0.04], a.c ? C : '#f7f1e4');
        b('box', [w * 0.55, h * 0.1, d * 1.2], [0, h * 0.3, 0.05], pal.accent);
        break;
      case 'sign':
        b('box', [w, h, d], [0, h / 2, 0], shade(wood, 0.1));
        break;
      case 'awning': {
        const n = 5;
        for (let i = 0; i < n; i++)
          b('box', [w / n, 0.05, d * 1.05], [(-0.5 + (i + 0.5) / n) * w, h / 2, 0], i % 2 ? '#fbf5e9' : C, [
            Math.atan2(h, d),
            0,
            0
          ]);
        break;
      }
      case 'curtain':
        for (let i = 0; i < 5; i++) b('box', [w / 5, h, d * (i % 2 ? 1 : 1.8)], [(-0.4 + i * 0.2) * w, h / 2, 0], i % 2 ? D : C);
        break;
      case 'fence': {
        const lw = w > d ? w : d,
          ax = w > d,
          n = Math.max(2, Math.round(lw / 0.22));
        for (let i = 0; i < n; i++) {
          const t = (-0.5 + (i + 0.5) / n) * lw;
          b('box', [0.07, h, 0.07], ax ? [t, h / 2, 0] : [0, h / 2, t]);
        }
        b('box', ax ? [w, 0.05, 0.04] : [0.04, 0.05, d], [0, h * 0.65, 0], D);
        break;
      }
      case 'tree':
        b('cyl', [w * 0.14, h * 0.4, d * 0.14], [0, h * 0.2, 0], key.wood);
        b('cone', [w, h * 0.5, d], [0, h * 0.5, 0], C);
        b('cone', [w * 0.75, h * 0.45, d * 0.75], [0, h * 0.78, 0], snow ? '#eef8fb' : H);
        break;
      case 'bush':
        b('sph', [w, h * 1.2, d], [0, h * 0.5, 0]);
        b('sph', [w * 0.5, h * 0.7, d * 0.5], [w * 0.25, h * 0.8, d * 0.1], H);
        break;
      case 'flowers':
        b('box', [w, h * 0.4, d], [0, h * 0.2, 0], pal.plant);
        for (let i = 0; i < 6; i++)
          b(
            'sph',
            [0.1, 0.1, 0.1],
            [Math.sin(i * 2.4) * w * 0.36, h * (0.55 + (i % 3) * 0.16), Math.cos(i * 2.4) * d * 0.36],
            [pal.accent, '#fff3c9', '#f7a8c4'][i % 3]
          );
        break;
      case 'pot':
        b('taper', [w, h * 0.8, d], [0, h * 0.4, 0], C, [3.1416, 0, 0]);
        b('cyl', [w * 1.02, h * 0.16, d * 1.02], [0, h * 0.84, 0], D);
        break;
      case 'basin':
        b('cyl', [w, h, d], [0, h / 2, 0]);
        b('cyl', [w * 0.8, 0.03, d * 0.8], [0, h + 0.005, 0], pal.water);
        break;
      case 'pipe':
        b('cyl', [w, h, d], [0, h / 2, 0]);
        b('cyl', [w * 1.5, w * 0.8, d * 1.5], [0, h, 0], D);
        break;
      case 'raft': {
        const n = Math.max(3, Math.round(d / 0.26));
        for (let i = 0; i < n; i++) b('cyl', [h, w, d / n], [0, h / 2, (-0.5 + (i + 0.5) / n) * d], i % 2 ? C : H, [0, 0, 1.571]);
        break;
      }
      case 'ladder':
        for (const i of [-1, 1]) b('box', [0.05, h, d * 0.6], [i * w * 0.42, h / 2, 0]);
        for (let y = 0.12; y < h; y += 0.2) b('box', [w * 0.85, 0.04, d * 0.5], [0, y, 0], D);
        break;
      case 'bell':
        b('taper', [w, h * 0.8, d], [0, h * 0.4, 0], a.c ? C : '#d8a63f');
        b('sph', [w * 0.3, h * 0.2, d * 0.3], [0, h * 0.02, 0], D);
        b('box', [w * 0.25, h * 0.25, d * 0.25], [0, h * 0.9, 0], '#3a3540');
        break;
      case 'drum':
        b('cyl', [w, h, d], [0, h / 2, 0]);
        b('cyl', [w * 1.03, h * 0.1, d * 1.03], [0, h, 0], '#f6ecd6');
        break;
      case 'shelf':
        b('box', [w, h, d * 0.3], [0, h / 2, -d * 0.35], D);
        for (let i = 0; i < 3; i++) {
          b('box', [w, 0.04, d], [0, h * (0.05 + i * 0.33), 0]);
          for (let k = 0; k < 4; k++)
            b(
              'box',
              [w * 0.12, h * 0.2, d * 0.5],
              [(-0.35 + k * 0.22) * w, h * (0.18 + i * 0.33), 0.02],
              [pal.accent, pal.roof, '#f3ede2', pal.plant][(i + k) % 4]
            );
        }
        break;
      case 'book':
        b('box', [w, h, d], [0, h / 2, 0]);
        break;
      case 'statue':
        b('box', [w, h * 0.22, d], [0, h * 0.11, 0], D);
        b('taper', [w * 0.62, h * 0.48, d * 0.62], [0, h * 0.45, 0]);
        b('sph', [w * 0.42, h * 0.2, d * 0.42], [0, h * 0.8, 0]);
        b('box', [w * 0.9, h * 0.07, d * 0.18], [0, h * 0.58, 0.02], C, [0, 0, 0.5]);
        break;
      case 'ball':
        b('sph', [w, h, d], [0, h / 2, 0]);
        break;
      case 'mirror':
        b('box', [w, h, d], [0, h / 2, 0], '#d8a63f');
        l('box', [w * 0.82, h * 0.84, d * 1.2], [0, h / 2, 0], '#dff6ff');
        break;
      case 'fish':
        b('sph', [w * 0.8, h, d], [w * 0.05, h / 2, 0], a.c ? C : '#7fa8b8');
        b('cone', [h, w * 0.3, d * 0.6], [-w * 0.4, h / 2, 0], a.c ? D : '#5d8797', [0, 0, -1.571]);
        break;
      default:
        b('box', [w, h, d], [0, h / 2, 0]);
    }
  }

  /* AI-made SVG signs: allow-list of shapes, no scripts, styles, links or external references; then turned into pixels once. */
  const OKTAG = new Set('svg g path rect circle ellipse line polyline polygon text tspan'.split(' ')),
    OKATTR = new Set(
      'viewbox x y x1 y1 x2 y2 cx cy r rx ry width height d points fill stroke stroke-width stroke-linecap stroke-linejoin opacity fill-opacity transform font-size font-weight font-family text-anchor fill-rule'.split(
        ' '
      )
    );
  function cleanSVG(src) {
    if (typeof src !== 'string' || src.length > 7000 || !/^\s*<svg/i.test(src)) return null;
    if (!/xmlns=/.test(src)) src = src.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const doc = new DOMParser().parseFromString(src, 'image/svg+xml'),
      root = doc.documentElement;
    if (doc.querySelector('parsererror') || root.nodeName !== 'svg') return null;
    let n = 0;
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (!OKTAG.has(e.nodeName)) {
        e.remove();
        continue;
      }
      if (++n > 45) {
        e.remove();
        continue;
      }
      for (const a of [...e.attributes])
        if (
          (!OKATTR.has(a.name.toLowerCase()) && a.name !== 'xmlns') ||
          /url\(|javascript:|&|http/i.test(a.name === 'xmlns' ? '' : a.value)
        )
          e.removeAttribute(a.name);
    }
    if (n < 2) return null;
    if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', '0 0 120 80');
    root.setAttribute('width', 256);
    root.setAttribute('height', 170);
    root.setAttribute('preserveAspectRatio', 'none');
    return new XMLSerializer().serializeToString(root);
  }
  const signCache = new Map();
  function signTexture(card, pal, done) {
    const key = card.name + card.sign.length;
    if (signCache.has(key)) return signCache.get(key);
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 170;
    const g = cv.getContext('2d'),
      tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding;
    signCache.set(key, tex);
    if (signCache.size > 80) signCache.delete(signCache.keys().next().value);
    let h = 7;
    for (const ch of card.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    g.fillStyle = [pal.accent, pal.roof, '#f6efdf'][h % 3];
    g.fillRect(0, 0, 256, 170);
    g.fillStyle = h % 3 === 2 ? pal.accent : '#f6efdf';
    g.lineWidth = 12;
    g.strokeStyle = g.fillStyle;
    g.strokeRect(14, 14, 228, 142);
    g.font = '800 92px Gabarito, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(card.name.trim()[0].toUpperCase(), 128, 92);
    const svg = cleanSVG(card.sign);
    if (svg) {
      const im = new Image();
      im.onload = () => {
        g.fillStyle = '#f6efdf';
        g.fillRect(0, 0, 256, 170);
        g.drawImage(im, 0, 0, 256, 170);
        tex.needsUpdate = true;
        done && done();
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return tex;
  }
  /* Takes something out of the picture and frees its shapes on the graphics card */
  V.drop = g => {
    g.parent?.remove(g);
    g.traverse(o => {
      o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
  };
  Object.assign(V, { MATCOL, Build, s_, P0, shade, drawPart, cleanSVG, signTexture });
})();
