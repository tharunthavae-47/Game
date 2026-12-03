(window.__parts = window.__parts || []).push(function () {
  const T = window.THREE, G = window.G;

  G.CARS = [
    {
      id: 'e92', name: 'BMW 335i Coupé', short: '335i', info: '306 PS · 0–100 in 5,5 s · 250 km/h', plate: 'LU 214566',
      L: 4.61, W: 1.78, wb: 2.76, R: 0.335, tireW: 0.245, track: 1.52, xF: 1.515,
      planP: 4.5, secN: 3.2, tumble: 0.06,
      top: [[-2.305, 0.6], [-2.29, 0.8], [-2.22, 0.93], [-2.05, 0.985], [-1.6, 1.0], [-1.0, 0.985], [0.2, 0.955], [0.9, 0.92], [1.5, 0.86], [1.95, 0.79], [2.2, 0.72], [2.29, 0.64], [2.305, 0.52]],
      bottom: [[-2.305, 0.42], [-2.2, 0.27], [-1.9, 0.22], [1.9, 0.2], [2.2, 0.24], [2.305, 0.36]],
      cab: { x0: -1.62, x1: 0.98, roof: [[-1.62, 0.99], [-1.35, 1.17], [-1.0, 1.32], [-0.55, 1.375], [-0.1, 1.38], [0.25, 1.35], [0.55, 1.22], [0.98, 0.93]], tR0: 0.22, tR1: 0.78, tC: 0.27, kink: 0.1, tA: 0.8, tB: 0.52 },
      grille: { y: 0.585, w: 0.17, h: 0.13, gap: 0.115, chrome: true },
      head: { y: 0.665, z: 0.6, w: 0.34, h: 0.13 }, tail: { y: 0.86, z: 0.62 },
      plateF: 0.38, plateR: 0.74, exhaust: [[0.56, 0.3]], wheel: 'silver', caliper: 0x4a4d52,
      colors: [['Le-Mans-Blau', 0x1f4fa3], ['Alpinweiss', 0xe9ebec], ['Saphirschwarz', 0x0b0d12], ['Melbourne-Rot', 0x8c0f16]],
      phys: { acc: 8.4, vmax: 69.5, grip: 8.2, hbGrip: 1.3, steer: 0.62, yawK: 1.0 },
      sound: { pulses: 3, cut: 1300, gain: 0.07 },
      brand: 'bmw', gears: [0, 62, 102, 142, 182, 222, 260], pops: 0.08,
    },
    {
      id: 'f98', name: 'BMW X4 M Competition', short: 'X4 M', info: '360 PS · 0–100 in 3,8 s · 285 km/h', plate: 'LU 214055',
      L: 4.76, W: 1.93, wb: 2.864, R: 0.375, tireW: 0.275, track: 1.62, xF: 1.51,
      planP: 4.0, secN: 3.0, tumble: 0.07,
      top: [[-2.38, 0.8], [-2.36, 1.0], [-2.28, 1.1], [-2.1, 1.14], [-1.6, 1.155], [-0.9, 1.15], [0.2, 1.12], [0.9, 1.08], [1.5, 1.02], [1.95, 0.96], [2.22, 0.9], [2.33, 0.8], [2.38, 0.62]],
      bottom: [[-2.38, 0.5], [-2.25, 0.34], [-1.9, 0.27], [1.9, 0.26], [2.25, 0.3], [2.38, 0.42]],
      cab: { x0: -1.95, x1: 1.0, roof: [[-1.95, 1.15], [-1.7, 1.28], [-1.3, 1.45], [-0.8, 1.57], [-0.3, 1.615], [0.2, 1.61], [0.55, 1.5], [1.0, 1.1]], tR0: 0.29, tR1: 0.78, tC: 0.32, kink: 0.1, tA: 0.78, tB: 0.55 },
      grille: { y: 0.71, w: 0.31, h: 0.29, gap: 0.19, chrome: false },
      head: { y: 0.84, z: 0.69, w: 0.43, h: 0.12 }, tail: { y: 1.0, z: 0.66 },
      plateF: 0.47, plateR: 0.86, exhaust: [[0.5, 0.36], [0.63, 0.36]], wheel: 'black', caliper: 0x1c4fd8,
      colors: [['Toronto-Rot', 0xa3121b], ['Marina-Bay-Blau', 0x1a3f8f], ['Donington-Grau', 0x5c6166], ['Saphirschwarz', 0x0b0d12]],
      phys: { acc: 10.6, vmax: 79, grip: 9.6, hbGrip: 1.7, steer: 0.56, yawK: 0.92 },
      sound: { pulses: 3, cut: 900, gain: 0.09 },
      brand: 'bmw', gears: [0, 58, 92, 128, 162, 196, 230, 262, 300], pops: 0.22,
    },
    {
      id: 'f10', name: 'BMW 530d M Sport (F10)', short: '530d', info: '258 PS · 560 Nm · 0–100 in 5,8 s · 250 km/h', plate: 'LU 191547',
      L: 4.899, W: 1.86, wb: 2.968, R: 0.339, tireW: 0.245, track: 1.6, xF: 1.62,
      planP: 4.4, secN: 3.2, tumble: 0.06,
      top: [[-2.4495, 0.63], [-2.43, 0.85], [-2.34, 0.97], [-2.1, 1.01], [-1.6, 1.02], [-1.0, 1.0], [0.2, 0.97], [0.9, 0.93], [1.5, 0.87], [1.95, 0.8], [2.25, 0.72], [2.42, 0.63], [2.4495, 0.5]],
      bottom: [[-2.4495, 0.42], [-2.32, 0.27], [-1.95, 0.21], [1.95, 0.2], [2.3, 0.24], [2.4495, 0.35]],
      cab: { x0: -1.7, x1: 1.05, roof: [[-1.7, 1.01], [-1.42, 1.2], [-1.0, 1.38], [-0.5, 1.455], [0.0, 1.465], [0.35, 1.43], [0.65, 1.29], [1.05, 0.94]], tR0: 0.2, tR1: 0.79, tC: 0.25, kink: 0.1, tA: 0.8, tB: 0.52 },
      grille: { y: 0.62, w: 0.21, h: 0.15, gap: 0.125, chrome: true },
      head: { y: 0.69, z: 0.6, w: 0.38, h: 0.12 }, tail: { y: 0.86, z: 0.64 },
      plateF: 0.4, plateR: 0.76, exhaust: [[0.55, 0.3]], wheel: 'silver', caliper: 0x3d4045, spokes: 10,
      beltChrome: true,
      colors: [['Carbonschwarz', 0x0c0f18], ['Alpinweiss', 0xe9ebec], ['Imperialblau', 0x1d2e5a], ['Glaciersilber', 0xb6b9bd], ['Havanna', 0x3b2a22]],
      phys: { acc: 7.9, vmax: 69.4, grip: 8.4, hbGrip: 1.3, steer: 0.56, yawK: 0.94, roll: 1.05 },
      sound: { pulses: 3, cut: 620, gain: 0.08 },
      brand: 'bmw', gears: [0, 50, 82, 115, 148, 180, 210, 240, 268], redline: 5000, pops: 0.03,
    },
    {
      id: 's80', name: 'Volvo S80 T6 AWD', short: 'S80', info: '304 PS · Allrad · 0–100 in 6,9 s · 250 km/h', plate: 'LU 199152',
      L: 4.851, W: 1.861, wb: 2.835, R: 0.33, tireW: 0.225, track: 1.59, xF: 1.495,
      planP: 4.2, secN: 3.0, tumble: 0.07,
      top: [[-2.4255, 0.62], [-2.41, 0.85], [-2.33, 0.98], [-2.1, 1.03], [-1.6, 1.04], [-1.0, 1.02], [0.2, 0.99], [0.9, 0.95], [1.5, 0.89], [1.95, 0.82], [2.25, 0.75], [2.4, 0.65], [2.4255, 0.52]],
      bottom: [[-2.4255, 0.42], [-2.3, 0.28], [-1.9, 0.22], [1.9, 0.21], [2.25, 0.25], [2.4255, 0.36]],
      cab: { x0: -1.75, x1: 1.0, roof: [[-1.75, 1.03], [-1.45, 1.2], [-1.05, 1.38], [-0.55, 1.475], [-0.05, 1.493], [0.3, 1.465], [0.6, 1.33], [1.0, 0.96]], tR0: 0.17, tR1: 0.79, tC: 0.25, kink: 0.06, tA: 0.8, tB: 0.5 },
      vgrille: { y: 0.6, wt: 0.6, wb: 0.54, h: 0.2 },
      head: { y: 0.69, z: 0.6 }, tail: { y: 0.88, z: 0.63 },
      plateF: 0.38, plateR: 0.76, exhaust: [[0.58, 0.3]], wheel: 'silver', caliper: 0x55585c, spokes: 10, spokeW: 0.05,
      beltChrome: true,
      colors: [['Ice White', 0xe6e8e8], ['Saville Grey', 0x5d6064], ['Black Sapphire', 0x101216], ['Flamenco Red', 0x7a1418], ['Electric Silver', 0xb0b4b8]],
      phys: { acc: 6.7, vmax: 69.4, grip: 8.6, hbGrip: 1.9, steer: 0.55, yawK: 0.88, roll: 1.25 },
      sound: { pulses: 3, cut: 1050, gain: 0.07 },
      brand: 'volvo', gears: [0, 55, 95, 140, 185, 225, 260], redline: 6500, pops: 0.04,
    },
    {
      id: 'c4p', name: 'Citroën Grand C4 Picasso', short: 'C4 Picasso', info: '2.0 HDi · 150 PS · 7 Sitze · 0–100 in 10,6 s · 200 km/h', plate: 'LU 160931',
      L: 4.59, W: 1.83, wb: 2.728, R: 0.33, tireW: 0.215, track: 1.53, xF: 1.375,
      planP: 4.2, secN: 3.3, tumble: 0.08,
      top: [[-2.295, 0.75], [-2.29, 1.0], [-2.25, 1.08], [-2.0, 1.1], [-1.0, 1.07], [0.0, 1.03], [0.8, 0.98], [1.3, 0.93], [1.75, 0.86], [2.05, 0.77], [2.23, 0.67], [2.295, 0.55]],
      bottom: [[-2.295, 0.45], [-2.2, 0.3], [-1.9, 0.24], [1.9, 0.23], [2.2, 0.27], [2.295, 0.4]],
      cab: { x0: -2.27, x1: 1.75, roof: [[-2.27, 1.1], [-2.24, 1.45], [-2.12, 1.6], [-1.8, 1.645], [-0.6, 1.655], [0.2, 1.645], [0.6, 1.6], [1.0, 1.45], [1.4, 1.2], [1.75, 0.88]], tR0: 0.05, tR1: 0.56, tC: 0.045, kink: 0.0, tA: 0.66, tB: 0.42 },
      head: { y: 0.71, z: 0.6 }, tail: { y: 0.9, z: 0.62 },
      plateF: 0.44, plateR: 0.8, exhaust: [], wheel: 'silver', caliper: 0x3a3c40, spokes: 14, spokeW: 0.03,
      rails: true, handles: [0.25, -0.85],
      colors: [['Gris Thorium', 0x7d7b86], ['Blanc Banquise', 0xeceeee], ['Noir Perla Nera', 0x0e0f12], ['Bleu Récif', 0x2a4766], ['Rouge Lucifer', 0x8c1216]],
      phys: { acc: 4.6, vmax: 55.5, grip: 7.2, hbGrip: 1.4, steer: 0.6, yawK: 0.86, roll: 1.6 },
      sound: { pulses: 2, cut: 560, gain: 0.065 },
      brand: 'citroen', gears: [0, 42, 75, 110, 145, 178, 205], redline: 4800, pops: 0,
    },
  ];

  G.TRAFFIC_SPECS = [
    { id: 'sedan', L: 4.5, W: 1.8, wb: 2.7, R: 0.32, tireW: 0.22, track: 1.54, xF: 1.45, planP: 4, secN: 3, tumble: 0.06,
      top: [[-2.25, 0.62], [-2.2, 0.9], [-1.9, 0.98], [-1, 0.97], [0.9, 0.92], [1.8, 0.82], [2.2, 0.68], [2.25, 0.5]],
      bottom: [[-2.25, 0.4], [-2.0, 0.24], [2.0, 0.22], [2.25, 0.36]],
      cab: { x0: -1.5, x1: 0.95, roof: [[-1.5, 0.98], [-1.0, 1.38], [0.2, 1.42], [0.95, 0.92]], tR0: 0.25, tR1: 0.7, tC: 0.2, kink: 0, tA: 0.8, tB: 0.5 } },
    { id: 'hatch', L: 4.1, W: 1.78, wb: 2.6, R: 0.31, tireW: 0.21, track: 1.52, xF: 1.3, planP: 4, secN: 3, tumble: 0.07,
      top: [[-2.05, 0.7], [-2.03, 0.95], [-1.8, 1.0], [0.8, 0.95], [1.6, 0.84], [2.0, 0.7], [2.05, 0.52]],
      bottom: [[-2.05, 0.42], [-1.8, 0.24], [1.8, 0.22], [2.05, 0.38]],
      cab: { x0: -1.95, x1: 0.85, roof: [[-1.95, 1.0], [-1.85, 1.42], [0.0, 1.48], [0.85, 0.95]], tR0: 0.1, tR1: 0.7, tC: 0.16, kink: 0, tA: 0.8, tB: 0.5 } },
    { id: 'suv', L: 4.7, W: 1.9, wb: 2.8, R: 0.36, tireW: 0.24, track: 1.62, xF: 1.5, planP: 3.6, secN: 2.8, tumble: 0.06,
      top: [[-2.35, 0.82], [-2.32, 1.08], [-2.1, 1.14], [0.9, 1.1], [1.8, 1.02], [2.3, 0.86], [2.35, 0.62]],
      bottom: [[-2.35, 0.5], [-2.1, 0.32], [2.1, 0.3], [2.35, 0.44]],
      cab: { x0: -2.2, x1: 1.0, roof: [[-2.2, 1.14], [-2.05, 1.66], [0.2, 1.72], [1.0, 1.1]], tR0: 0.1, tR1: 0.72, tC: 0.14, kink: 0, tA: 0.8, tB: 0.5 } },
  ];

  function profile(pts) {
    const curve = new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1])));
    const s = curve.getPoints(500).sort((a, b) => a.x - b.x);
    return (x) => {
      if (x <= s[0].x) return s[0].y;
      if (x >= s[s.length - 1].x) return s[s.length - 1].y;
      let lo = 0, hi = s.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].x <= x) lo = m; else hi = m; }
      const t = (x - s[lo].x) / (s[hi].x - s[lo].x || 1);
      return s[lo].y + (s[hi].y - s[lo].y) * t;
    };
  }

  function bodyModel(S) {
    const hl = S.L / 2, top = profile(S.top), bot = profile(S.bottom), roof = profile(S.cab.roof);
    const xR = S.xF - S.wb;
    const sec = (x) => {
      const u = G.clamp(x / hl, -1, 1);
      let hw = (S.W / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), S.planP)), 1 / S.planP);
      if (u > 0) hw *= 1 - 0.035 * u;
      let yt = top(x), yb = bot(x);
      for (const ax of [S.xF, xR]) { const dx = x - ax, r = S.R + 0.06; if (Math.abs(dx) < r) yb = Math.max(yb, S.R + Math.sqrt(r * r - dx * dx)); }
      yb = Math.min(yb, yt - 0.05);
      return { hw, yc: (yt + yb) / 2, hh: (yt - yb) / 2, yt, yb };
    };
    const inside = (x, y, z) => {
      const s = sec(x); if (s.hw <= 0.001) return false;
      const py = (y - s.yc) / s.hh; if (Math.abs(py) > 1) return false;
      const taper = 1 - S.tumble * Math.max(0, py) - 0.06 * Math.max(0, -py);
      const pz = z / (s.hw * taper);
      return Math.pow(Math.abs(py), S.secN) + Math.pow(Math.abs(pz), S.secN) <= 1;
    };
    const surfX = (y, z, front = true) => {
      for (let x = hl; x > 0; x -= 0.004) { const xx = front ? x : -x; if (inside(xx, y, z)) return xx; }
      return front ? hl : -hl;
    };
    const surfZ = (x, y) => {
      const s = sec(x); const py = G.clamp((y - s.yc) / s.hh, -1, 1);
      const taper = 1 - S.tumble * Math.max(0, py) - 0.06 * Math.max(0, -py);
      return s.hw * taper * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(py), S.secN)), 1 / S.secN);
    };
    return { hl, top, bot, roof, sec, surfX, surfZ, xR };
  }

  function bodyGeometry(S, M, NX, NA) {
    const pos = [], idx = [];
    for (let i = 0; i <= NX; i++) {
      const u = -Math.cos((i / NX) * Math.PI), x = M.hl * u, s = M.sec(x);
      for (let j = 0; j < NA; j++) {
        const a = (j / NA) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const py = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / S.secN);
        const pz = Math.sign(c) * Math.pow(Math.abs(c), 2 / S.secN);
        const taper = 1 - S.tumble * Math.max(0, py) - 0.06 * Math.max(0, -py);
        pos.push(x, s.yc + py * s.hh, pz * s.hw * taper);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) {
      const a = i * NA + j, b = i * NA + ((j + 1) % NA), c = (i + 1) * NA + j, d = (i + 1) * NA + ((j + 1) % NA);
      idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  const TEMPLATE = [[1, 0], [0.985, 0.18], [0.95, 0.4], [0.88, 0.62], [0.8, 0.78], [0.7, 0.9], [0.55, 0.965], [0.32, 0.995], [0.12, 1], [0, 1]];
  function cabinGeometry(S, M, NX) {
    const row = [...TEMPLATE, ...TEMPLATE.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
    const pos = [], secA = [], idx = [];
    for (let i = 0; i <= NX; i++) {
      const t = i / NX, x = S.cab.x0 + (S.cab.x1 - S.cab.x0) * t;
      const yb = M.top(x) - 0.012; let yr = Math.max(M.roof(x), yb);
      if (i === 0 || i === NX) yr = yb;
      const hb = M.sec(x).hw * 0.95;
      for (const [zn, yn] of row) { pos.push(x, yb + yn * (yr - yb), zn * hb); secA.push(t, yn, zn); }
    }
    const NR = row.length;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NR - 1; j++) {
      const a = i * NR + j, b = a + 1, c = a + NR, d = c + 1; idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSec', new T.Float32BufferAttribute(secA, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  function cabinMat(base, wantPaint, S) {
    const m = base.clone();
    const c = S.cab;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec3 aSec;\nvarying vec3 vSec;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSec = aSec;');
      sh.fragmentShader = 'varying vec3 vSec;\n' + sh.fragmentShader.replace('void main() {', `void main() {
        float t = vSec.x; float yn = vSec.y; float az = abs(vSec.z);
        bool roofP = yn > 0.955 && t > ${c.tR0.toFixed(3)} && t < ${c.tR1.toFixed(3)};
        float cK = ${c.tC.toFixed(3)} + (yn < 0.35 ? ${c.kink.toFixed(3)} * (1.0 - yn / 0.35) : 0.0);
        bool cP = t < cK && az > 0.5;
        bool aP = t > ${c.tA.toFixed(3)} && az > 0.6 && az < 0.84;
        bool bP = abs(t - ${c.tB.toFixed(3)}) < 0.018 && az > 0.75;
        bool belt = yn < 0.045;
        bool isPaint = roofP || cP || aP || belt || (bP && ${S.id === 'e92' ? 'false' : 'false'});
        ${wantPaint ? 'if (!isPaint) discard;' : 'if (isPaint) discard;'}`);
    };
    m.customProgramCacheKey = () => (wantPaint ? 'cabP' : 'cabG') + S.id;
    return m;
  }

  const MAT = {};
  function mats() {
    if (MAT.glass) return MAT;
    MAT.glass = new T.MeshPhysicalMaterial({ color: 0x06090c, metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, side: T.DoubleSide });
    MAT.black = new T.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.55, metalness: 0.2 });
    MAT.gloss = new T.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.15, metalness: 0.4, clearcoat: 1 });
    MAT.chrome = new T.MeshStandardMaterial({ color: 0xe8eaee, roughness: 0.08, metalness: 1, envMapIntensity: 1.4 });
    MAT.darkChrome = new T.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.18, metalness: 1 });
    MAT.tire = new T.MeshStandardMaterial({ color: 0x141416, roughness: 0.92 });
    MAT.disc = new T.MeshStandardMaterial({ color: 0x6d6f72, roughness: 0.4, metalness: 0.9 });
    MAT.rimSilver = new T.MeshStandardMaterial({ color: 0xb9bdc3, roughness: 0.22, metalness: 1 });
    MAT.rimBlack = new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.3, metalness: 0.8 });
    MAT.well = new T.MeshBasicMaterial({ color: 0x050505 });
    MAT.lens = new T.MeshPhysicalMaterial({ color: 0x1a1d22, roughness: 0.05, metalness: 0.6, transmission: 0, clearcoat: 1 });
    MAT.amber = new T.MeshStandardMaterial({ color: 0x5a3000, emissive: 0xff8a00, emissiveIntensity: 0.5, roughness: 0.25 });
    MAT.rail = new T.MeshStandardMaterial({ color: 0xa9adb2, roughness: 0.35, metalness: 1 });
    return MAT;
  }
  G.carMats = mats;

  G.paintMat = (hex) => new T.MeshPhysicalMaterial({ color: hex, metalness: 0.65, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.95, side: T.DoubleSide });

  function plateTexture(text) {
    const c = G.canvas(512, 112), x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(2, 2, 508, 108, 10); x.fill();
    x.strokeStyle = '#111'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#d52b1e'; x.fillRect(18, 26, 52, 60);
    x.fillStyle = '#fff'; x.fillRect(38, 34, 12, 44); x.fillRect(22, 50, 44, 12);
    x.fillStyle = '#2a63b0'; x.fillRect(442, 26, 52, 30); x.fillStyle = '#fff'; x.fillRect(442, 56, 52, 30);
    x.strokeStyle = '#111'; x.lineWidth = 2; x.strokeRect(442, 26, 52, 60);
    x.fillStyle = '#111'; x.font = 'bold 74px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 256, 60);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function roundelTexture() {
    const c = G.canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#111'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
    x.strokeStyle = '#ccc'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 38, 0, 7); x.fill();
    x.fillStyle = '#1c69d4'; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 38, -Math.PI / 2, 0); x.fill();
    x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 38, Math.PI / 2, Math.PI); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [['B', -0.55], ['M', 0], ['W', 0.55]].forEach(([ch, a]) => { x.save(); x.translate(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); x.rotate(a); x.fillText(ch, 0, 0); x.restore(); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function chromeGrad(x, s) {
    const g = x.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#f6f8fa'); g.addColorStop(0.45, '#8d939b'); g.addColorStop(0.6, '#dfe3e7'); g.addColorStop(1, '#a7adb4');
    return g;
  }
  function volvoTexture() {
    const c = G.canvas(256, 256), x = c.getContext('2d'), g = chromeGrad(x, 256);
    x.strokeStyle = g; x.fillStyle = g; x.lineWidth = 20;
    x.beginPath(); x.arc(118, 138, 78, 0, 7); x.stroke();
    x.save(); x.translate(118, 138); x.rotate(-Math.PI / 4); x.fillRect(66, -10, 42, 20);
    x.beginPath(); x.moveTo(142, 0); x.lineTo(102, -32); x.lineTo(102, 32); x.closePath(); x.fill(); x.restore();
    x.fillStyle = '#0d1b33'; x.fillRect(26, 116, 184, 44); x.lineWidth = 4; x.strokeRect(26, 116, 184, 44);
    x.fillStyle = '#e8ebee'; x.font = 'bold 32px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOLVO', 118, 139);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function wordmarkTexture(word) {
    const c = G.canvas(512, 64), x = c.getContext('2d');
    x.fillStyle = chromeGrad(x, 512); x.font = 'bold 50px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const step = 512 / (word.length + 1);
    [...word].forEach((ch, i) => x.fillText(ch, step * (i + 1), 34));
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function chevronGeom(w, h, t) {
    const s = new T.Shape();
    s.moveTo(-w / 2, -h / 2 + t); s.lineTo(0, h / 2); s.lineTo(w / 2, -h / 2 + t); s.lineTo(w / 2, -h / 2); s.lineTo(0, h / 2 - t * 1.15); s.lineTo(-w / 2, -h / 2); s.closePath();
    return new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
  }
  function shadowTexture() {
    const c = G.canvas(128, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 128, 10, 64, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 256);
    return new T.CanvasTexture(c);
  }

  function wheel(S, rimMat, caliperColor, detail) {
    const m = mats(), R = S.R, w = S.tireW;
    const root = new T.Group(), spin = new T.Group(); root.add(spin);
    const prof = [[R * 0.7, -w / 2], [R * 0.93, -w / 2 - 0.005], [R * 0.995, -w / 2 + 0.03], [R, 0], [R * 0.995, w / 2 - 0.03], [R * 0.93, w / 2 + 0.005], [R * 0.7, w / 2]].map(([a, b]) => new T.Vector2(a, b));
    const tire = new T.Mesh(new T.LatheGeometry(prof, detail ? 32 : 14), m.tire); tire.rotation.x = Math.PI / 2; spin.add(tire);
    const barrel = new T.Mesh(new T.CylinderGeometry(R * 0.7, R * 0.7, w * 0.9, detail ? 28 : 12, 1, true), rimMat); barrel.rotation.x = Math.PI / 2; spin.add(barrel);
    const face = new T.Mesh(new T.CircleGeometry(R * 0.7, detail ? 28 : 12), detail ? m.black : rimMat); face.position.z = w * 0.25; spin.add(face);
    if (detail) {
      const n = S.spokes || 10, sw = S.spokeW || 0.035, pair = n <= 10 ? 0.07 : 0.11;
      const spokeG = new T.BoxGeometry(sw, R * 0.58, 0.035); spokeG.translate(0, R * 0.36, 0);
      for (let i = 0; i < n; i++) { const sp = new T.Mesh(spokeG, rimMat); sp.rotation.z = (i / n) * Math.PI * 2 + (n > 10 ? pair : i % 2 ? pair : -pair); sp.position.z = w * 0.42; spin.add(sp); }
      const lip = new T.Mesh(new T.TorusGeometry(R * 0.69, 0.012, 6, 32), rimMat); lip.position.z = w * 0.44; spin.add(lip);
      const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.04, 16), rimMat); hub.rotation.x = Math.PI / 2; hub.position.z = w * 0.45; spin.add(hub);
      const disc = new T.Mesh(new T.CylinderGeometry(R * 0.58, R * 0.58, 0.028, 28), m.disc); disc.rotation.x = Math.PI / 2; disc.position.z = w * 0.28; spin.add(disc);
      const cal = new T.Mesh(new T.BoxGeometry(0.1, 0.17, 0.06), new T.MeshStandardMaterial({ color: caliperColor, roughness: 0.35, metalness: 0.3 }));
      cal.position.set(-R * 0.42, R * 0.25, w * 0.3); root.add(cal);
    }
    return { root, spin };
  }

  G.buildCar = function (S, paint, detail) {
    const m = mats(), M = bodyModel(S);
    const root = new T.Group(), tilt = new T.Group(), body = new T.Group();
    root.add(tilt); tilt.add(body);
    const add = (mesh, parent = body) => { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; };

    add(new T.Mesh(bodyGeometry(S, M, detail ? 120 : 44, detail ? 56 : 24), paint)).userData.paint = true;
    const cg = cabinGeometry(S, M, detail ? 70 : 24);
    const cabPaint = cabinMat(paint, true, S);
    add(new T.Mesh(cg, cabPaint)).userData.cabPaint = true;
    add(new T.Mesh(cg, cabinMat(m.glass, false, S)));

    for (const ax of [S.xF, M.xR]) {
      const well = new T.Mesh(new T.CylinderGeometry(S.R + 0.05, S.R + 0.05, S.W - 0.16, 20), m.well);
      well.rotation.x = Math.PI / 2; well.position.set(ax, S.R, 0); body.add(well);
    }
    const under = new T.Mesh(new T.BoxGeometry(S.L * 0.8, 0.1, S.W * 0.74), m.black); under.position.y = M.bot(0) + 0.07; body.add(under);

    const tailMat = new T.MeshStandardMaterial({ color: 0x3a0306, emissive: 0xff1a1a, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.3 });
    const headMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf2ff, emissiveIntensity: 2.0 });
    const onFront = (obj, y, z) => {
      const e = 0.02, x = M.surfX(y, z, true);
      const fy = (M.surfX(y + e, z) - M.surfX(y - e, z)) / (2 * e), fz = (M.surfX(y, z + e) - M.surfX(y, z - e)) / (2 * e);
      const n = new T.Vector3(1, -fy, -fz).normalize();
      obj.position.set(x, y, z).addScaledVector(n, 0.004); obj.lookAt(obj.position.clone().add(n)); body.add(obj); return obj;
    };
    const onRear = (obj, y, z) => {
      const e = 0.02, x = M.surfX(y, z, false);
      const gy = (M.surfX(y + e, z, false) - M.surfX(y - e, z, false)) / (2 * e), gz = (M.surfX(y, z + e, false) - M.surfX(y, z - e, false)) / (2 * e);
      const n = new T.Vector3(-1, gy, gz).normalize();
      obj.position.set(x, y, z).addScaledVector(n, 0.004); obj.lookAt(obj.position.clone().add(n)); body.add(obj); return obj;
    };
    const rrect = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };

    if (S.brand) {
      const ledRed = headMat.clone(); ledRed.emissive.set(0xff3020); ledRed.emissiveIntensity = 3;
      const lensGeo = (shape) => new T.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
      if (S.brand === 'bmw') {
      const gr = S.grille;
      for (const sgn of [-1, 1]) {
        const z = sgn * gr.gap;
        const frame = new T.Mesh(new T.ExtrudeGeometry(rrect(gr.w, gr.h, gr.w * 0.32), { depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), gr.chrome ? m.chrome : m.darkChrome);
        onFront(frame, gr.y, z);
        const inner = new T.Mesh(new T.ShapeGeometry(rrect(gr.w - 0.025, gr.h - 0.025, gr.w * 0.28)), m.gloss); inner.position.z = 0.03; frame.add(inner);
        for (let k = -3; k <= 3; k++) { const slat = new T.Mesh(new T.BoxGeometry(0.008, gr.h - 0.03, 0.012), gr.chrome ? m.chrome : m.darkChrome); slat.position.set(k * (gr.w / 8), 0, 0.034); frame.add(slat); }
      }
      const h = S.head;
      for (const sgn of [-1, 1]) {
        const hs = new T.Shape(); const w = h.w, hh = h.h;
        hs.moveTo(-w / 2, -hh / 2); hs.lineTo(w / 2 - 0.04, -hh / 2); hs.quadraticCurveTo(w / 2, -hh / 2, w / 2, 0); hs.lineTo(w / 2 - 0.02, hh / 2); hs.lineTo(-w / 2 + 0.08, hh / 2); hs.quadraticCurveTo(-w / 2, hh / 2, -w / 2, 0); hs.closePath();
        const housing = new T.Mesh(new T.ExtrudeGeometry(hs, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), m.lens);
        housing.scale.x = sgn;
        const g = new T.Group(); onFront(g, h.y, sgn * h.z); g.add(housing);
        for (const off of [-0.075, 0.075]) {
          const ring = new T.Mesh(new T.TorusGeometry(0.042, 0.007, 8, 28), headMat); ring.position.set(off * sgn * -1 + (sgn > 0 ? 0.02 : -0.02), 0, 0.03); g.add(ring);
          const proj = new T.Mesh(new T.CircleGeometry(0.03, 20), m.chrome); proj.position.copy(ring.position); proj.position.z = 0.028; g.add(proj);
        }
        const brow = new T.Mesh(new T.BoxGeometry(w * 0.7, 0.008, 0.01), headMat); brow.position.set(0, hh / 2 - 0.015, 0.03); g.add(brow);
      }
      const intake = new T.Mesh(new T.ShapeGeometry(rrect(S.W * 0.55, 0.11, 0.03)), m.gloss); onFront(intake, M.bot(M.hl) + 0.12, 0);
      for (const sgn of [-1, 1]) { const si = new T.Mesh(new T.ShapeGeometry(rrect(0.22, 0.12, 0.03)), m.gloss); onFront(si, M.bot(M.hl) + 0.14, sgn * S.W * 0.36); }
      } else if (S.brand === 'volvo') {
        const vg = S.vgrille, r = 0.035, gs = new T.Shape();
        gs.moveTo(-vg.wb / 2 + r, -vg.h / 2); gs.lineTo(vg.wb / 2 - r, -vg.h / 2); gs.quadraticCurveTo(vg.wb / 2, -vg.h / 2, vg.wb / 2 + 0.006, -vg.h / 2 + r);
        gs.lineTo(vg.wt / 2, vg.h / 2 - r); gs.quadraticCurveTo(vg.wt / 2 + 0.004, vg.h / 2, vg.wt / 2 - r, vg.h / 2);
        gs.lineTo(-vg.wt / 2 + r, vg.h / 2); gs.quadraticCurveTo(-vg.wt / 2 - 0.004, vg.h / 2, -vg.wt / 2, vg.h / 2 - r);
        gs.lineTo(-vg.wb / 2 - 0.006, -vg.h / 2 + r); gs.quadraticCurveTo(-vg.wb / 2, -vg.h / 2, -vg.wb / 2 + r, -vg.h / 2);
        const grille = new T.Group(); onFront(grille, vg.y, 0);
        grille.add(new T.Mesh(new T.ExtrudeGeometry(gs, { depth: 0.022, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.008, bevelSegments: 2 }), m.chrome));
        const inner = new T.Mesh(new T.ShapeGeometry(gs), m.gloss); inner.scale.set(0.93, 0.84, 1); inner.position.z = 0.032; grille.add(inner);
        for (let k = -6; k <= 6; k++) { const sl = new T.Mesh(new T.BoxGeometry(0.007, vg.h * 0.78, 0.012), m.chrome); sl.position.set(k * vg.wb * 0.072, 0, 0.036); grille.add(sl); }
        const sashA = Math.atan2(vg.h * 0.78, vg.wb * 0.9);
        const sash = new T.Mesh(new T.BoxGeometry(Math.hypot(vg.h * 0.78, vg.wb * 0.9), 0.02, 0.012), m.chrome); sash.rotation.z = sashA; sash.position.z = 0.043; grille.add(sash);
        const logo = new T.Mesh(new T.PlaneGeometry(0.13, 0.13), new T.MeshStandardMaterial({ map: volvoTexture(), transparent: true, alphaTest: 0.1, metalness: 0.7, roughness: 0.22 }));
        logo.position.set(0.008, -0.008, 0.052); grille.add(logo);
        for (const sgn of [-1, 1]) {
          const hs = new T.Shape();
          hs.moveTo(0.19, -0.035); hs.lineTo(-0.13, -0.065); hs.quadraticCurveTo(-0.21, -0.07, -0.21, -0.005); hs.lineTo(-0.185, 0.07); hs.lineTo(0.12, 0.045); hs.quadraticCurveTo(0.2, 0.035, 0.19, -0.035);
          const g = new T.Group(); onFront(g, S.head.y, sgn * S.head.z);
          const housing = new T.Mesh(lensGeo(hs), m.lens); housing.scale.x = sgn; g.add(housing);
          for (const [ox, oy, rr] of [[-0.1, 0.0, 0.052], [0.04, -0.012, 0.042]]) {
            const bowl = new T.Mesh(new T.CircleGeometry(rr, 24), m.chrome); bowl.position.set(sgn * ox, oy, 0.028); g.add(bowl);
            const proj = new T.Mesh(new T.CircleGeometry(rr * 0.55, 20), headMat); proj.position.set(sgn * ox, oy, 0.031); g.add(proj);
          }
          const ind = new T.Mesh(new T.BoxGeometry(0.09, 0.012, 0.008), m.amber); ind.position.set(sgn * 0.12, 0.028, 0.03); ind.rotation.z = -sgn * 0.09; g.add(ind);
        }
        const low = M.bot(M.hl) + 0.13;
        const intake = new T.Group(); onFront(intake, low, 0);
        intake.add(new T.Mesh(new T.ShapeGeometry(rrect(0.86, 0.12, 0.035)), m.gloss));
        for (const dy of [-0.032, 0, 0.032]) { const bar = new T.Mesh(new T.BoxGeometry(0.8, 0.008, 0.01), m.darkChrome); bar.position.set(0, dy, 0.006); intake.add(bar); }
        for (const sgn of [-1, 1]) {
          const d = new T.Group(); onFront(d, low + 0.02, sgn * 0.66);
          d.add(new T.Mesh(new T.ShapeGeometry(rrect(0.2, 0.075, 0.02)), m.gloss));
          const led = new T.Mesh(new T.BoxGeometry(0.15, 0.014, 0.008), headMat); led.position.z = 0.006; d.add(led);
          const trim = new T.Mesh(new T.BoxGeometry(0.2, 0.008, 0.008), m.chrome); trim.position.set(0, 0.044, 0.004); d.add(trim);
        }
      } else if (S.brand === 'citroen') {
        const slot = new T.Group(); onFront(slot, 0.6, 0);
        slot.add(new T.Mesh(new T.ShapeGeometry(rrect(0.74, 0.075, 0.03)), m.gloss));
        const chev = chevronGeom(0.2, 0.05, 0.018);
        for (const dy of [0.026, -0.026]) { const c = new T.Mesh(chev, m.chrome); c.position.set(0, dy, 0.006); slot.add(c); }
        for (const sgn of [-1, 1]) { const wing = new T.Mesh(new T.BoxGeometry(0.27, 0.014, 0.012), m.chrome); wing.position.set(sgn * 0.235, -0.03, 0.008); wing.rotation.z = sgn * 0.12; slot.add(wing); }
        for (const sgn of [-1, 1]) {
          const hs = new T.Shape();
          hs.moveTo(0.22, -0.01); hs.lineTo(0.02, -0.06); hs.quadraticCurveTo(-0.2, -0.09, -0.24, 0.02); hs.lineTo(-0.21, 0.09); hs.quadraticCurveTo(-0.05, 0.08, 0.1, 0.04); hs.lineTo(0.22, -0.01);
          const g = new T.Group(); onFront(g, S.head.y, sgn * S.head.z);
          const housing = new T.Mesh(lensGeo(hs), m.lens); housing.scale.x = sgn; g.add(housing);
          for (const [ox, oy, rr] of [[-0.12, 0.01, 0.055], [0.02, -0.015, 0.042]]) {
            const bowl = new T.Mesh(new T.CircleGeometry(rr, 24), m.chrome); bowl.position.set(sgn * ox, oy, 0.028); g.add(bowl);
            const proj = new T.Mesh(new T.CircleGeometry(rr * 0.5, 20), headMat); proj.position.set(sgn * ox, oy, 0.031); g.add(proj);
          }
          const ind = new T.Mesh(new T.BoxGeometry(0.08, 0.016, 0.008), m.amber); ind.position.set(sgn * 0.14, -0.01, 0.03); ind.rotation.z = sgn * 0.22; g.add(ind);
        }
        const intake = new T.Group(); onFront(intake, 0.42, 0);
        intake.add(new T.Mesh(new T.ShapeGeometry(rrect(0.98, 0.17, 0.05)), m.gloss));
        for (const dy of [-0.045, 0.045]) { const bar = new T.Mesh(new T.BoxGeometry(0.9, 0.01, 0.01), m.darkChrome); bar.position.set(0, dy, 0.006); intake.add(bar); }
        for (const sgn of [-1, 1]) {
          const f = new T.Group(); onFront(f, 0.41, sgn * 0.66);
          f.add(new T.Mesh(new T.CircleGeometry(0.05, 24), m.gloss));
          const ring = new T.Mesh(new T.TorusGeometry(0.046, 0.007, 8, 28), m.chrome); ring.position.z = 0.004; f.add(ring);
          const lens = new T.Mesh(new T.CircleGeometry(0.036, 20), m.chrome); lens.position.z = 0.006; f.add(lens);
        }
      }
      const tl = S.tail;
      if (S.brand === 'volvo') {
        for (const sgn of [-1, 1]) {
          const ls = new T.Shape();
          ls.moveTo(-0.2, -0.06); ls.lineTo(0.15, -0.035); ls.quadraticCurveTo(0.2, -0.03, 0.2, 0.01); ls.lineTo(0.18, 0.05); ls.lineTo(-0.15, 0.072); ls.quadraticCurveTo(-0.21, 0.075, -0.21, 0.02); ls.closePath();
          const tm = new T.Mesh(lensGeo(ls), tailMat); tm.scale.x = -sgn;
          const g = new T.Group(); onRear(g, tl.y, sgn * tl.z); g.add(tm);
          for (const [dy, len] of [[0.035, 0.3], [-0.018, 0.26]]) { const strip = new T.Mesh(new T.BoxGeometry(len, 0.01, 0.01), ledRed); strip.position.set(0, dy, 0.028); strip.rotation.z = sgn * 0.06; g.add(strip); }
        }
        const bar = new T.Mesh(new T.BoxGeometry(0.62, 0.016, 0.01), m.chrome); onRear(bar, S.plateR + 0.095, 0);
        const wm = new T.Mesh(new T.PlaneGeometry(0.34, 0.042), new T.MeshStandardMaterial({ map: wordmarkTexture('VOLVO'), transparent: true, alphaTest: 0.1, metalness: 0.7, roughness: 0.22 }));
        onRear(wm, S.plateR + 0.145, 0);
      } else if (S.brand === 'citroen') {
        for (const sgn of [-1, 1]) {
          const ls = new T.Shape();
          ls.moveTo(-0.07, -0.17); ls.lineTo(0.05, -0.15); ls.lineTo(0.08, 0.12); ls.quadraticCurveTo(0.07, 0.18, 0.01, 0.18); ls.lineTo(-0.07, 0.16); ls.closePath();
          const tm = new T.Mesh(lensGeo(ls), tailMat); tm.scale.x = -sgn;
          const g = new T.Group(); onRear(g, tl.y, sgn * tl.z); g.add(tm);
          const strip = new T.Mesh(new T.BoxGeometry(0.012, 0.24, 0.01), ledRed); strip.position.set(-sgn * 0.0, 0.01, 0.028); g.add(strip);
        }
        const bar = new T.Mesh(new T.BoxGeometry(0.5, 0.016, 0.01), m.chrome); onRear(bar, S.plateR + 0.09, 0);
        const rc = new T.Group(); onRear(rc, S.plateR + 0.17, 0);
        for (const dy of [0.02, -0.02]) { const c = new T.Mesh(chevronGeom(0.12, 0.035, 0.012), m.chrome); c.position.y = dy; rc.add(c); }
      } else {
      for (const sgn of [-1, 1]) {
        const ls = new T.Shape(); ls.moveTo(0, 0); ls.lineTo(0.34, 0); ls.lineTo(0.34, 0.1); ls.lineTo(0.1, 0.1); ls.lineTo(0.08, 0.05); ls.lineTo(0, 0.04); ls.closePath();
        const tm = new T.Mesh(new T.ExtrudeGeometry(ls, { depth: 0.015, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 }), tailMat);
        tm.geometry.translate(-0.17, -0.05, 0); tm.scale.x = -sgn;
        const g = new T.Group(); onRear(g, tl.y, sgn * tl.z); g.add(tm);
        const strip = new T.Mesh(new T.BoxGeometry(0.2, 0.012, 0.01), headMat.clone()); strip.material.emissive.set(0xff3020); strip.material.emissiveIntensity = 3; strip.position.set(0, 0.02, 0.025); g.add(strip);
      }
      }
      const diff = new T.Mesh(new T.ShapeGeometry(rrect(S.W * 0.55, 0.07, 0.02)), m.gloss); onRear(diff, M.bot(-M.hl) + 0.04, 0);
      for (const [z, y] of S.exhaust) for (const sgn of [-1, 1]) {
        const pipe = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.16, 20, 1, true), m.chrome); pipe.rotation.z = Math.PI / 2;
        pipe.position.set(M.surfX(y, sgn * z, false) + 0.02, y, sgn * z); body.add(pipe);
        const inner = new T.Mesh(new T.CircleGeometry(0.04, 18), m.well); inner.position.set(pipe.position.x - 0.07, y, sgn * z); inner.rotation.y = -Math.PI / 2; body.add(inner);
      }
      const pf = new T.Mesh(new T.PlaneGeometry(0.52, 0.114), new T.MeshStandardMaterial({ map: plateTexture(S.plate), roughness: 0.4 }));
      onFront(pf, S.plateF, 0); pf.translateZ(0.008);
      const pr = new T.Mesh(pf.geometry, pf.material); onRear(pr, S.plateR, 0); pr.translateZ(0.008);
      if (S.brand === 'bmw') {
        const rt = roundelTexture();
        const roundel = new T.Mesh(new T.CircleGeometry(0.042, 24), new T.MeshStandardMaterial({ map: rt, roughness: 0.2, metalness: 0.3 }));
        const hx = M.hl - 0.18, hy = M.sec(hx).yt + 0.004; roundel.position.set(hx, hy, 0); roundel.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); roundel.rotateX(-0.25); body.add(roundel);
        const rr = new T.Mesh(roundel.geometry, roundel.material); onRear(rr, M.top(-M.hl + 0.05) - 0.07, 0);
      }
      if (S.beltChrome) for (const sgn of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 24; i++) { const x = S.cab.x0 + 0.15 + ((S.cab.x1 - S.cab.x0 - 0.33) * i) / 24; pts.push(new T.Vector3(x, M.top(x) - 0.008, sgn * (M.sec(x).hw * 0.95 + 0.004))); }
        body.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 64, 0.007, 6), m.chrome));
      }
      if (S.rails) for (const sgn of [-1, 1]) {
        const yAt = (x) => { const yb = M.top(x) - 0.012, yr = Math.max(M.roof(x), yb); return yb + 0.965 * (yr - yb); };
        const zAt = (x) => sgn * M.sec(x).hw * 0.95 * 0.55;
        const pts = [];
        for (let i = 0; i <= 16; i++) { const x = -2.0 + (2.15 * i) / 16; pts.push(new T.Vector3(x, yAt(x) + 0.05, zAt(x))); }
        add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.014, 8), m.rail));
        for (const i of [0, 8, 16]) { const p = pts[i]; const foot = new T.Mesh(new T.BoxGeometry(0.12, 0.05, 0.03), m.black); foot.position.set(p.x, p.y - 0.028, p.z); body.add(foot); }
      }
      for (const sgn of [-1, 1]) {
        const mx = S.cab.x1 - 0.25, my = M.top(mx) + 0.1, mz = sgn * (M.sec(mx).hw * 0.95 + 0.11);
        const mir = new T.Mesh(new T.SphereGeometry(0.1, 16, 10), paint); mir.scale.set(0.8, 0.62, 1.15); mir.position.set(mx, my, mz); add(mir).userData.paint = true;
        const stalk = new T.Mesh(new T.BoxGeometry(0.08, 0.03, 0.1), m.black); stalk.position.set(mx + 0.02, my - 0.05, mz - sgn * 0.09); body.add(stalk);
        for (const hxp of S.handles || [0.15, -0.95]) {
          const hy2 = M.top(hxp) - 0.1;
          const handle = new T.Mesh(new T.BoxGeometry(0.16, 0.025, 0.02), S.id === 'f98' ? m.darkChrome : m.chrome);
          handle.position.set(hxp, hy2, sgn * (M.surfZ(hxp, hy2) + 0.005)); body.add(handle);
          if (S.id === 'e92' && hxp < 0) handle.visible = false;
        }
        const skirt = new T.Mesh(new T.BoxGeometry(S.wb - 2 * S.R - 0.2, 0.1, 0.03), m.gloss);
        const sx = (S.xF + M.xR) / 2, sy = M.bot(sx) + 0.08; skirt.position.set(sx, sy, sgn * (M.surfZ(sx, sy) - 0.005)); body.add(skirt);
      }
      // F98 X4 M Competition: sporty fender gills, deeper side skirts,
      // a pronounced coupe roof spoiler and a sculpted rear diffuser.
      if (S.id === 'f98') {
        for (const sgn of [-1, 1]) {
          const vx = S.xF - 0.28, vy = 0.82, vz = sgn * (M.surfZ(vx, vy) + 0.014);
          const vent = new T.Mesh(new T.BoxGeometry(0.30, 0.115, 0.025), m.gloss);
          vent.position.set(vx, vy, vz); body.add(vent);
          for (let k = -1; k <= 1; k++) {
            const fin = new T.Mesh(new T.BoxGeometry(0.19, 0.012, 0.012), m.darkChrome);
            fin.position.set(vx, vy + k * 0.031, vz + sgn * 0.015); fin.rotation.z = -0.08; body.add(fin);
          }
          const blade = new T.Mesh(new T.BoxGeometry(0.22, 0.035, 0.075), m.black);
          const bx = (S.xF + M.xR) / 2;
          blade.position.set(bx, M.bot(bx) + 0.045, sgn * (M.surfZ(bx, M.bot(bx) + 0.045) + 0.012)); body.add(blade);
        }
        const spoilerX = S.cab.x0 - 0.12;
        const spoilerY = M.top(spoilerX) + 0.07;
        const spoiler = new T.Mesh(new T.BoxGeometry(0.16, 0.055, S.W * 0.82), m.black);
        spoiler.position.set(spoilerX, spoilerY, 0); body.add(spoiler);
        for (const sgn of [-1, 1]) {
          const support = new T.Mesh(new T.BoxGeometry(0.10, 0.09, 0.035), m.darkChrome);
          support.position.set(spoilerX + 0.015, spoilerY - 0.065, sgn * S.W * 0.27); body.add(support);
        }
        const diffuser = new T.Mesh(new T.BoxGeometry(0.13, 0.12, S.W * 0.72), m.black);
        diffuser.position.set(-M.hl + 0.12, 0.30, 0); body.add(diffuser);
        for (let k = -2; k <= 2; k++) {
          const fin = new T.Mesh(new T.BoxGeometry(0.22, 0.09, 0.018), m.darkChrome);
          fin.position.set(-M.hl + 0.16, 0.27, k * 0.24); body.add(fin);
        }
      }
    } else {
      for (const sgn of [-1, 1]) {
        const hl2 = new T.Mesh(new T.BoxGeometry(0.03, 0.08, 0.3), headMat); hl2.position.set(M.surfX(M.top(M.hl - 0.15) - 0.08, sgn * 0.6) - 0.005, M.top(M.hl - 0.15) - 0.08, sgn * 0.6); body.add(hl2);
        const tl2 = new T.Mesh(new T.BoxGeometry(0.03, 0.1, 0.32), tailMat); const ty = M.top(-M.hl + 0.1) - 0.1; tl2.position.set(M.surfX(ty, sgn * 0.6, false) + 0.005, ty, sgn * 0.6); body.add(tl2);
      }
      const gr2 = new T.Mesh(new T.BoxGeometry(0.03, 0.12, 0.7), m.black); const gy2 = M.bot(M.hl) + 0.16; gr2.position.set(M.surfX(gy2, 0) - 0.005, gy2, 0); body.add(gr2);
    }

    const rimMat = S.wheel === 'black' ? m.rimBlack : m.rimSilver;
    const wheels = [];
    for (const [ax, front] of [[S.xF, true], [M.xR, false]]) for (const sgn of [-1, 1]) {
      const wh = wheel(S, rimMat, S.caliper || 0x444444, detail);
      const pivot = new T.Group(); pivot.position.set(ax, S.R, sgn * (S.track / 2)); pivot.add(wh.root);
      if (sgn < 0) wh.root.scale.z = -1;
      wh.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      tilt.add(pivot); wheels.push({ pivot, spin: wh.spin, front });
    }

    const sh = new T.Mesh(new T.PlaneGeometry(S.L + 0.7, S.W + 0.6), new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -4 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.renderOrder = 2; tilt.add(sh);

    return { root, tilt, body, wheels, tailMat, headMat, model: M, spec: S, cabPaint };
  };
});
