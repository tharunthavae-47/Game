(window.__parts = window.__parts || []).push(function () {
  // Begehbares Hochhaus "Nuraht47 Tower" .
  // Modell: models/london_skyscraper.glb (Draco-komprimiert), lokale Einheiten = Meter.
  // Alle Grundriss-Koordinaten unten sind im lokalen Modellraum (x/z), y = Höhe im Modell.
  const T = window.THREE, G = window.G, A = window.ADDONS;
  const $ = (id) => document.getElementById(id);

  const ROT = (112.6 * Math.PI) / 180, COS = Math.cos(ROT), SIN = Math.sin(ROT);
  const SITE = { x: 628, z: 96 };
  const RECT = { x0: -17.4, x1: 20.1, z0: -26.2, z1: 17.3 };
  const RECT_W = { x0: RECT.x0 - 1.2, x1: RECT.x1 + 1.2, z0: RECT.z0 - 1.2, z1: RECT.z1 + 1.2 };
  const FORECOURT = { x0: 18.0, x1: 50.0, z0: -20.0, z1: 16.0 };
  const GROUND = -4.13;
  const FLOORS = [7.05, 11.4, 15.8, 20.2, 24.55, 28.95, 33.35, 37.7, 42.1, 46.5, 50.85, 55.25, 59.65, 64.0, 68.4, 72.8,
    77.2, 81.55, 85.95, 90.35, 94.75, 99.15, 103.5, 107.85, 112.15, 116.5, 120.75, 125.05, 129.35, 133.6, 137.9, 142.3];
  const LEVEL_Y = [GROUND, ...FLOORS, 146.55];
  const TOP = LEVEL_Y.length - 1;
  const ceilY = (L) => (L < TOP ? LEVEL_Y[L + 1] - 0.7 : LEVEL_Y[L] + 14);

  const CORE = { x0: -7.0, x1: -2.4, z0: -11.6, z1: -2.4 };
  const SHAFT = { x0: -5.1, x1: -2.4, z0: -8.4, z1: -5.6 };
  const CAB = { x0: -4.85, x1: -2.62, z0: -8.12, z1: -5.88 };
  const CAB_WALK = { x0: -4.6, x1: -2.78, z0: -7.85, z1: -6.15 };
  const DOOR_ZONE = { x0: -2.8, x1: -2.05, z0: -7.42, z1: -6.58 };
  const LIFT_DOOR = { x: -2.62, z: -7.0 };
  // Treppenhaus (Podesttreppe) südlich vom Kern: Einstieg an der Südseite (z = SW.z1),
  // Ostlauf führt hinauf zum Podest, Westlauf vom Podest weiter hinauf zur nächsten Etage.
  const SW = { x0: -5.8, x1: -2.2, z0: -1.8, z1: 3.0 };
  const LANDING = { x0: -5.65, x1: -2.35, z0: -1.65, z1: -0.36 };
  const LANE_UP = { x0: -3.85, x1: -2.35 }, LANE_DN = { x0: -5.65, x1: -4.15 };
  const STAIR_RUN = SW.z1 - LANDING.z1, STEPS = 12, SR = 0.22;
  const inLane = (lane, lx) => lx > lane.x0 + SR && lx < lane.x1 - SR;
  const ENTR = { x0: -2.85, x1: 4.75, z: -18.5, o0: -0.3, o1: 2.2 };
  const ENTR_BAND = { x0: -2.95, x1: 4.85, z0: -19.25, z1: -17.75 };
  const ENTR_OPEN = { x0: -0.1, x1: 2.0 };

  const themeOf = (L) => L === 0 ? 'Eingangshalle' : L === TOP ? 'Aussichtsplattform' : L <= 10 ? 'Büros' : L <= 14 ? 'Konferenzzentrum'
    : L === 15 ? 'Lounge' : L <= 27 ? 'Wohnungen' : L <= 31 ? 'Restaurant' : 'Sky Bar';
  const levelName = (L) => L === 0 ? 'Lobby' : L === TOP ? 'Sky Lounge' : 'Etage ' + L;
  const levelShort = (L) => L === 0 ? 'L' : L === TOP ? 'SKY' : String(L);

  const B = (G.TOWER = {
    ready: false, level: null, stair: null, base: null, PY: 0, site: SITE, name: 'Nuraht47 Tower',
    entrance: 0, towerMode: false, shown: '', amb: null, ui: {},
  });
  const lift = { level: 0, y: GROUND, state: 'idle', target: 0, v: 0, door: 0, shownNum: '' };

  const toWorld = (lx, lz) => [SITE.x + lx * COS + lz * SIN, SITE.z - lx * SIN + lz * COS];
  const toLocal = (x, z) => { const dx = x - SITE.x, dz = z - SITE.z; return [dx * COS - dz * SIN, dx * SIN + dz * COS]; };
  const inBox = (r, x, z, p = 0) => x > r.x0 - p && x < r.x1 + p && z > r.z0 - p && z < r.z1 + p;
  const overlap = (a, b, gap = 0) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;
  B.inRect = (x, z) => { const [lx, lz] = toLocal(x, z); return inBox(RECT_W, lx, lz); };

  // ---------- Polygon helpers ----------
  function hull(pts) {
    if (pts.length < 3) return pts;
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop();
    const h = lo.concat(up), out = [];
    // Kurze Kanten zusammenfassen, damit der Versatz stabil bleibt.
    for (const p of h) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.35) out.push(p); }
    return out;
  }
  function offsetPoly(poly, d) {
    const n = poly.length; let area = 0;
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1, out = [];
    for (let i = 0; i < n; i++) {
      const p = poly[(i + n - 1) % n], c = poly[i], q = poly[(i + 1) % n];
      const e1 = norm(c[0] - p[0], c[1] - p[1]), e2 = norm(q[0] - c[0], q[1] - c[1]);
      const n1 = [-e1[1] * sgn, e1[0] * sgn], n2 = [-e2[1] * sgn, e2[0] * sgn];
      const m = norm(n1[0] + n2[0], n1[1] + n2[1]), k = Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]);
      out.push([c[0] + (m[0] * d) / k, c[1] + (m[1] * d) / k]);
    }
    return out;
  }
  function norm(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
  function inPoly(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  const polyBox = (poly) => { const r = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }; for (const [x, z] of poly) { r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.z0 = Math.min(r.z0, z); r.z1 = Math.max(r.z1, z); } return r; };

  // ---------- Occupancy grids ----------
  function makeGrid(r, res) {
    const nx = Math.ceil((r.x1 - r.x0) / res), nz = Math.ceil((r.z1 - r.z0) / res);
    return { x0: r.x0, z0: r.z0, res, nx, nz, g: new Uint8Array(nx * nz) };
  }
  const gridAt = (g, x, z) => { const ix = Math.floor((x - g.x0) / g.res), iz = Math.floor((z - g.z0) / g.res); return ix < 0 || iz < 0 || ix >= g.nx || iz >= g.nz ? 1 : g.g[iz * g.nx + ix]; };
  const gridFree = (g, x, z, r = 0.22) => !gridAt(g, x, z) && !gridAt(g, x + r, z) && !gridAt(g, x - r, z) && !gridAt(g, x, z + r) && !gridAt(g, x, z - r);
  function gridBox(g, x0, z0, x1, z1) {
    const i0 = Math.max(0, Math.floor((x0 - g.x0) / g.res)), i1 = Math.min(g.nx - 1, Math.floor((x1 - g.x0) / g.res));
    const j0 = Math.max(0, Math.floor((z0 - g.z0) / g.res)), j1 = Math.min(g.nz - 1, Math.floor((z1 - g.z0) / g.res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g.g[j * g.nx + i] = 1;
  }
  // Rasterisiert die Dreiecke der Modell-Meshes in Höhenbändern zu Hindernis-Rastern.
  function raster(list, bands) {
    const g0 = bands[0].g, x1 = g0.x0 + g0.nx * g0.res, z1 = g0.z0 + g0.nz * g0.res, res = g0.res;
    let ymin = Infinity, ymax = -Infinity; for (const b of bands) { ymin = Math.min(ymin, b.y0); ymax = Math.max(ymax, b.y1); }
    const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
    for (const m of list) {
      const bb = m.userData.bb;
      if (!m.visible || bb.max.y < ymin || bb.min.y > ymax || bb.max.x < g0.x0 || bb.min.x > x1 || bb.max.z < g0.z0 || bb.min.z > z1) continue;
      const pos = m.geometry.attributes.position, idx = m.geometry.index, e = m.userData.lm.elements, n = idx ? idx.count : pos.count;
      const tr = (i, v) => { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); v[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      for (let t = 0; t + 2 < n; t += 3) {
        tr(idx ? idx.getX(t) : t, a); tr(idx ? idx.getX(t + 1) : t + 1, b); tr(idx ? idx.getX(t + 2) : t + 2, c);
        if (Math.max(a[1], b[1], c[1]) < ymin || Math.min(a[1], b[1], c[1]) > ymax) continue;
        if (Math.max(a[0], b[0], c[0]) < g0.x0 || Math.min(a[0], b[0], c[0]) > x1 || Math.max(a[2], b[2], c[2]) < g0.z0 || Math.min(a[2], b[2], c[2]) > z1) continue;
        const L = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
        const N = Math.min(260, Math.ceil(L / (res * 0.5)) + 1);
        for (let u = 0; u <= N; u++) for (let v = 0; u + v <= N; v++) {
          const s = u / N, r = v / N, q = 1 - s - r, y = a[1] * q + b[1] * s + c[1] * r;
          if (y < ymin || y > ymax) continue;
          const x = a[0] * q + b[0] * s + c[0] * r, z = a[2] * q + b[2] * s + c[2] * r;
          for (const band of bands) {
            if (y < band.y0 || y > band.y1) continue;
            const g = band.g, ix = Math.floor((x - g.x0) / g.res), iz = Math.floor((z - g.z0) / g.res);
            if (ix >= 0 && iz >= 0 && ix < g.nx && iz < g.nz) g.g[iz * g.nx + ix] = 1;
          }
        }
      }
    }
  }

  // ---------- Hooks für den Weltaufbau (world.js) ----------
  B.flatten = (NE, land, render, wet) => {
    const st = NE.step, nx = NE.nx, nz = NE.nz, pad = 22.0;
    const cs = [RECT, FORECOURT].flatMap((r) => [[r.x0 - pad, r.z0 - pad], [r.x1 + pad, r.z0 - pad], [r.x0 - pad, r.z1 + pad], [r.x1 + pad, r.z1 + pad]]).map(([a, b]) => toWorld(a, b));
    const i0 = Math.max(0, Math.floor((Math.min(...cs.map((p) => p[0])) - NE.x0) / st)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...cs.map((p) => p[0])) - NE.x0) / st));
    const j0 = Math.max(0, Math.floor((Math.min(...cs.map((p) => p[1])) - NE.z0) / st)), j1 = Math.min(nz - 1, Math.ceil((Math.max(...cs.map((p) => p[1])) - NE.z0) / st));
    let sum = 0, cnt = 0;
    const rectDist = (r, lx, lz) => Math.hypot(Math.max(r.x0 - lx, 0, lx - r.x1), Math.max(r.z0 - lz, 0, lz - r.z1));
    const dOut = (lx, lz) => Math.min(rectDist(RECT, lx, lz), rectDist(FORECOURT, lx, lz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * nx + i, [lx, lz] = toLocal(NE.x0 + i * st, NE.z0 + j * st);
      if (!wet[k] && dOut(lx, lz) === 0) { sum += render[k]; cnt++; }
    }
    const base = cnt ? sum / cnt : 0.5;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * nx + i; if (wet[k]) continue;
      const [lx, lz] = toLocal(NE.x0 + i * st, NE.z0 + j * st), d = dOut(lx, lz);
      if (d > pad) continue;
      const t = G.clamp((d - 1.5) / (pad - 1.5), 0, 1), w = 1 - t * t * (3 - 2 * t);
      const h = render[k] + (base - render[k]) * w; render[k] = h; land[k] = h;
    }
    B.base = base;
    B.PY = base + 0.12 - GROUND;
  };
  B.reserve = (CB, cellData) => {
    for (let iz = 0; iz < CB.h; iz++) {
      const wz = CB.z0 + iz + 0.5; if (Math.abs(wz - SITE.z) > 65) continue;
      for (let ix = 0; ix < CB.w; ix++) {
        const wx = CB.x0 + ix + 0.5; if (Math.abs(wx - SITE.x) > 65) continue;
        const [lx, lz] = toLocal(wx, wz);
        if (!inBox(RECT, lx, lz, 1.0) && !inBox(FORECOURT, lx, lz, 1.0) && !inBox({ x0: 48.0, x1: 59.0, z0: -7.0, z1: 3.0 }, lx, lz, 1.0)) continue;
        const i = (iz * CB.w + ix) * 4; cellData[i] = 0; cellData[i + 1] = 0; cellData[i + 2] = 0;
      }
    }
  };
  G.poiList.push({ name: B.name, x: SITE.x, z: SITE.z, found: false });

  // ---------- Materialien & Geometrien für die Innenausstattung ----------
  const std = (color, rough = 0.7, metal = 0, emissive = 0, ei = 0) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei });
  const MAT = {
    slab: std(0xe7e4de, 0.92), carpet: std(0x6f747a, 0.97), wood: std(0x9c7652, 0.55), stone: std(0xd3cdc3, 0.42), dark: std(0x2a2d32, 0.6),
    core: std(0xd9d3c9, 0.8), clad: std(0xb8afa2, 0.5), steel: std(0xb9bec4, 0.3, 0.85), frame: std(0x23272c, 0.42, 0.6),
    oak: std(0x8a6242, 0.5), white: std(0xefece7, 0.55), fabA: std(0x4e5c6b, 0.92), fabB: std(0x8e6b53, 0.92), fabC: std(0x6d7b5a, 0.92),
    leaf: std(0x3c6833, 0.8), pot: std(0x58504a, 0.8), screen: std(0x0d141c, 0.3, 0, 0x1f3a58, 0.9), rug: std(0x9a8e7e, 1),
    light: std(0xffffff, 0.4, 0, 0xfff1dc, 1.35), amber: std(0x3a2a18, 0.4, 0, 0xffa94d, 1.2), mirror: std(0xc6ced5, 0.05, 1),
    cabWall: std(0x8a6a4e, 0.45), cabFloor: std(0x2b2d31, 0.35),
    doorGlass: new T.MeshPhysicalMaterial({ color: 0xbfd6e0, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false }),
  };
  const UB = new T.BoxGeometry(1, 1, 1), UC = new T.CylinderGeometry(0.5, 0.5, 1, 16), UP = new T.IcosahedronGeometry(0.5, 1);
  function part(g, geo, mat, x, y, z, sx, sy, sz, cast = true) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = cast; m.receiveShadow = true; g.add(m); return m;
  }
  // Platziert Teile im Objekt-Koordinatensystem (gedreht um 0/90/180/270 Grad).
  function placer(g, ox, oy, oz, rot) {
    const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot)), swap = s !== 0;
    return (geo, mat, ix, iy, iz, sx, sy, sz, cast) => part(g, geo, mat, ox + ix * c + iz * s, oy + iy, oz - ix * s + iz * c, swap ? sz : sx, sy, swap ? sx : sz, cast);
  }
  function signTexture(big, small, w = 512, h = 256) {
    const c = G.canvas(w, h), x = c.getContext('2d');
    x.fillStyle = '#1a1f26'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1c69d4'; x.fillRect(0, h - 10, w, 10);
    x.fillStyle = '#f2f4f7'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${Math.round(h * 0.46)}px Geist, Arial, sans-serif`; x.fillText(big, w / 2, h * 0.4);
    x.fillStyle = '#9aa4b2'; x.font = `600 ${Math.round(h * 0.15)}px Geist, Arial, sans-serif`; x.fillText(small.toUpperCase(), w / 2, h * 0.78);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function signMesh(g, tex, x, y, z, w, h) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
    m.position.set(x, y, z); m.rotation.y = Math.PI / 2; g.add(m); return m;
  }

  // ---------- Möbel ----------
  const F_ = {
    desk(b, ox, oz, f) {
      b(UB, MAT.white, ox, 0.74, oz, 1.6, 0.04, 0.8);
      for (const s of [-1, 1]) b(UB, MAT.steel, ox + s * 0.76, 0.36, oz, 0.04, 0.72, 0.7);
      b(UB, MAT.dark, ox, 1.07, oz - 0.26 * f, 0.62, 0.38, 0.03);
      b(UB, MAT.screen, ox, 1.07, oz - 0.243 * f, 0.57, 0.33, 0.006, false);
      b(UB, MAT.dark, ox, 0.86, oz - 0.29 * f, 0.05, 0.22, 0.05);
      b(UB, MAT.white, ox, 0.77, oz + 0.05 * f, 0.45, 0.02, 0.15, false);
      b(UB, MAT.fabA, ox, 0.47, oz + 0.66 * f, 0.5, 0.08, 0.5);
      b(UB, MAT.fabA, ox, 0.86, oz + 0.9 * f, 0.48, 0.62, 0.06);
      b(UC, MAT.dark, ox, 0.24, oz + 0.66 * f, 0.06, 0.45, 0.06);
      b(UC, MAT.dark, ox, 0.03, oz + 0.66 * f, 0.6, 0.04, 0.6);
    },
    deskCluster(b) { for (const x of [-0.81, 0.81]) { F_.desk(b, x, -0.42, -1); F_.desk(b, x, 0.42, 1); } },
    plant(b, s = 1) {
      b(UC, MAT.pot, 0, 0.25 * s, 0, 0.46 * s, 0.5 * s, 0.46 * s);
      b(UP, MAT.leaf, 0, 0.95 * s, 0, 0.85 * s, 1.05 * s, 0.85 * s);
      b(UP, MAT.leaf, 0.12 * s, 1.45 * s, -0.08 * s, 0.55 * s, 0.7 * s, 0.55 * s);
    },
    chair(b, x, z, fx, fz, mat = MAT.fabA) {
      b(UB, mat, x, 0.46, z, 0.46, 0.07, 0.46);
      b(UB, mat, x + fx * 0.21, 0.82, z + fz * 0.21, fz ? 0.44 : 0.06, 0.6, fx ? 0.44 : 0.06);
      for (const [dx, dz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) b(UB, MAT.steel, x + dx, 0.22, z + dz, 0.03, 0.44, 0.03, false);
    },
    conference(b) {
      b(UB, MAT.oak, 0, 0.74, 0, 4.2, 0.06, 1.3);
      for (const x of [-1.4, 1.4]) b(UB, MAT.dark, x, 0.36, 0, 0.18, 0.72, 0.8);
      for (let x = -1.6; x <= 1.61; x += 0.8) { F_.chair(b, x, -1.0, 0, -1); F_.chair(b, x, 1.0, 0, 1); }
      b(UB, MAT.dark, 0, 1.4, -1.55, 1.8, 1.0, 0.05);
      b(UB, MAT.screen, 0, 1.4, -1.52, 1.7, 0.92, 0.01, false);
    },
    sofaSet(b, mat = MAT.fabB) {
      b(UB, MAT.rug, 0, 0.006, -0.1, 3.2, 0.012, 2.8, false);
      b(UB, mat, 0, 0.22, -1.2, 2.2, 0.44, 0.9); b(UB, mat, 0, 0.62, -1.57, 2.2, 0.5, 0.18);
      for (const s of [-1, 1]) b(UB, mat, s * 1.03, 0.5, -1.2, 0.16, 0.3, 0.9);
      b(UB, MAT.oak, 0, 0.38, 0, 1.1, 0.06, 0.6);
      for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) b(UB, MAT.dark, x, 0.18, z, 0.04, 0.36, 0.04, false);
      for (const s of [-1, 1]) { b(UB, mat, s * 1.3, 0.24, 0.85, 0.8, 0.48, 0.8); b(UB, mat, s * 1.3, 0.6, 1.2, 0.8, 0.5, 0.14); }
      b(UP, MAT.leaf, 0.3, 0.52, 0, 0.22, 0.2, 0.22);
    },
    bed(b) {
      b(UB, MAT.oak, 0, 0.2, 0, 1.7, 0.4, 2.1); b(UB, MAT.white, 0, 0.5, 0.05, 1.6, 0.22, 1.95);
      b(UB, MAT.fabC, 0, 0.63, 0.35, 1.62, 0.06, 1.3);
      for (const s of [-1, 1]) { b(UB, MAT.white, s * 0.4, 0.68, -0.75, 0.6, 0.14, 0.35); b(UB, MAT.oak, s * 1.15, 0.28, -0.8, 0.45, 0.56, 0.4); b(UC, MAT.amber, s * 1.15, 0.74, -0.8, 0.22, 0.34, 0.22); }
      b(UB, MAT.fabA, 0, 0.75, -1.05, 1.8, 1.1, 0.08);
    },
    kitchen(b) {
      b(UB, MAT.white, 0, 0.46, -0.2, 2.4, 0.92, 0.95); b(UB, MAT.stone, 0, 0.94, -0.2, 2.5, 0.04, 1.05);
      for (const x of [-0.75, 0, 0.75]) { b(UC, MAT.dark, x, 0.33, 0.62, 0.36, 0.06, 0.36); b(UC, MAT.steel, x, 0.16, 0.62, 0.05, 0.32, 0.05, false); }
      b(UC, MAT.amber, -0.6, 2.1, -0.2, 0.26, 0.22, 0.26); b(UC, MAT.amber, 0.6, 2.1, -0.2, 0.26, 0.22, 0.26);
    },
    dining(b, mat = MAT.fabB) {
      b(UC, MAT.oak, 0, 0.74, 0, 1.1, 0.05, 1.1); b(UC, MAT.dark, 0, 0.37, 0, 0.12, 0.72, 0.12); b(UC, MAT.dark, 0, 0.02, 0, 0.6, 0.04, 0.6);
      F_.chair(b, 0.82, 0, 1, 0, mat); F_.chair(b, -0.82, 0, -1, 0, mat); F_.chair(b, 0, 0.82, 0, 1, mat); F_.chair(b, 0, -0.82, 0, -1, mat);
      b(UC, MAT.amber, 0, 0.84, 0, 0.08, 0.14, 0.08, false);
    },
    bar(b) {
      b(UB, MAT.dark, 0, 0.55, 0, 4.2, 1.1, 0.7); b(UB, MAT.stone, 0, 1.12, 0, 4.4, 0.05, 0.85);
      b(UB, MAT.oak, 0, 1.2, -1.25, 4.2, 2.4, 0.4); b(UB, MAT.amber, 0, 1.55, -1.04, 3.9, 0.05, 0.04, false);
      b(UB, MAT.amber, 0, 2.05, -1.04, 3.9, 0.05, 0.04, false);
      for (let x = -1.6; x <= 1.61; x += 0.8) { b(UC, MAT.dark, x, 0.72, 0.72, 0.38, 0.06, 0.38); b(UC, MAT.steel, x, 0.36, 0.72, 0.05, 0.72, 0.05, false); }
    },
    telescope(b) {
      b(UC, MAT.steel, 0, 0.04, 0, 0.5, 0.08, 0.5); b(UC, MAT.steel, 0, 0.6, 0, 0.13, 1.1, 0.13);
      b(UB, MAT.frame, 0, 1.25, 0, 0.34, 0.24, 0.52); b(UC, MAT.dark, -0.09, 1.25, -0.3, 0.12, 0.1, 0.12); b(UC, MAT.dark, 0.09, 1.25, -0.3, 0.12, 0.1, 0.12);
    },
    bench(b) {
      b(UB, MAT.oak, 0, 0.45, 0, 1.9, 0.08, 0.5);
      for (const s of [-1, 1]) b(UB, MAT.steel, s * 0.8, 0.22, 0, 0.08, 0.44, 0.46);
    },
  };

  // ---------- Modell laden ----------
  let root = null, model = null, interior = null, cab = null, leaves = null, entrance = null, cabIndicator = null;
  const meshes = [], fakes = [], crownFakes = [], floors = {}, slabs = {}, stairs = {}, glassMats = [], shownObjs = [];
  let lobbyPoly = null, lobbyIn = null, lobbyOut = null, lobbyNear = null, lobbyGrid = null, lobbyCam = null;
  let hooks = { toast: () => {} };

  B.init = (scene, opts) => {
    hooks = opts || hooks;
    if (B.base === null) { B.base = G.groundY(SITE.x, SITE.z); B.PY = B.base + 0.12 - GROUND; }
    root = new T.Group(); root.name = 'Nuraht47Tower'; root.position.set(SITE.x, B.PY, SITE.z); root.rotation.y = ROT; scene.add(root);
    interior = new T.Group(); root.add(interior);
    B.amb = new T.AmbientLight(0xfff0dc, 0); scene.add(B.amb);
    buildEntrance(); buildForecourt(); buildLobbyShaft(); buildCab(); buildLiftUI();
    const loader = new A.GLTFLoader();
    if (A.DRACOLoader) { const d = new A.DRACOLoader(); d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.162.0/examples/jsm/libs/draco/gltf/'); loader.setDRACOLoader(d); }
    loader.load('./models/london_skyscraper.glb', (gltf) => {
      try { G.pbrScene(gltf.scene, { skip: /Glass|Flare|Blinds|Curtains|Interior_Top|Furniture/, envMapIntensity: 1.1, normal: 0.5 }); prepModel(gltf.scene); B.ready = true; }
      catch (e) { console.error('Lakeside Tower konnte nicht vorbereitet werden:', e); }
    }, undefined, (err) => console.error('Lakeside Tower konnte nicht geladen werden:', err));
  };

  function prepModel(sc) {
    model = sc; model.updateMatrixWorld(true);
    model.traverse((o) => {
      if (!o.isMesh) return;
      const mn = (o.material && o.material.name) || '';
      o.userData.mn = mn; o.userData.lm = o.matrixWorld.clone(); o.userData.bb = new T.Box3().setFromObject(o);
      const glassy = /Glass|Blinds|Curtains|Flare/.test(mn);
      o.castShadow = !glassy && mn !== 'Furniture'; o.receiveShadow = !glassy;
      const bb = o.userData.bb;
      if (bb.min.z > -19.7 && bb.max.z < -17.4 && bb.max.y < 0.4 && bb.min.x > -3.4 && bb.max.x < 5.3) o.visible = false;
      if (mn === 'Interior_Top' || mn === 'Interior_Blinds' || mn === 'Furniture') fakes.push(o);
      if (mn === 'Top_Piece') crownFakes.push(o);
      if (mn === 'Glass_Lobby') {
        const m = o.material; m.color.setRGB(0.42, 0.52, 0.56); m.transparent = true; m.opacity = 0.3; m.depthWrite = false; m.roughness = 0.04; m.metalness = 0.15;
      }
      if ((mn === 'Glass_Generic' || mn === 'Glass_Generic_More_Opaque') && !glassMats.includes(o.material)) { o.material.userData.op = o.material.opacity; glassMats.push(o.material); }
      meshes.push(o);
    });
    root.add(model);

    // Lobby-Grundriss aus der Glasfassade und Kollisionsraster für Erdgeschoss + Vorplatz.
    const lobbyGlass = meshes.find((m) => m.userData.mn === 'Glass_Lobby' && m.userData.bb.max.x - m.userData.bb.min.x > 15);
    lobbyPoly = lobbyGlass ? ringOf([lobbyGlass], GROUND - 0.2, GROUND + 2.6) : [[-8.5, -18.5], [10.4, -18.5], [10.4, 9.5], [-8.5, 9.5]];
    lobbyIn = offsetPoly(lobbyPoly, 0.45); lobbyOut = offsetPoly(lobbyPoly, -0.35); lobbyNear = offsetPoly(lobbyPoly, -4);
    const gb = { x0: RECT_W.x0 - 0.6, x1: RECT_W.x1 + 0.6, z0: RECT_W.z0 - 0.6, z1: RECT_W.z1 + 0.6 };
    lobbyGrid = makeGrid(gb, 0.25); lobbyCam = makeGrid(gb, 0.25);
    const solid = meshes.filter((m) => !fakes.includes(m) && !/Glass_Generic|Flare|Top_Piece/.test(m.userData.mn));
    raster(solid, [{ y0: GROUND + 0.3, y1: GROUND + 1.65, g: lobbyGrid }, { y0: GROUND + 1.9, y1: GROUND + 2.9, g: lobbyCam }]);
    B.solid = solid;
  }

  function ringOf(list, y0, y1) {
    const pts = [];
    for (const m of list) {
      const pos = m.geometry.attributes.position, e = m.userData.lm.elements;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), wy = e[1] * x + e[5] * y + e[9] * z + e[13];
        if (wy < y0 || wy > y1) continue;
        pts.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14]]);
      }
    }
    return hull(pts);
  }
  const ringCache = {};
  function towerRing(L) {
    if (ringCache[L]) return ringCache[L];
    const y = LEVEL_Y[L];
    const list = meshes.filter((m) => m.userData.mn === 'Glass_Generic' && m.userData.bb.max.y > 100);
    let r = ringOf(list, y - 0.9, y + 0.9);
    if (r.length < 6) r = towerRing(Math.max(1, L - 1));
    return (ringCache[L] = r);
  }
  const crownRing = () => ringCache.crown || (ringCache.crown = ringOf(meshes.filter((m) => m.userData.mn === 'Glass_Generic_More_Opaque'), 146.3, 148.8));

  // ---------- Eingang mit Schiebetür ----------
  function buildEntrance() {
    const g = new T.Group(); root.add(g);
    const zc = ENTR.z, y0 = GROUND, top = -0.3, hdr = -0.95;
    part(g, UB, MAT.frame, (ENTR.x0 + ENTR.x1) / 2, (hdr + top) / 2, zc, ENTR.x1 - ENTR.x0 + 0.1, top - hdr, 0.3);
    for (const x of [ENTR.x0, ENTR.o0 - 0.04, ENTR.o1 + 0.04, ENTR.x1]) part(g, UB, MAT.frame, x, (y0 + hdr) / 2, zc, 0.08, hdr - y0, 0.14);
    part(g, UB, MAT.doorGlass, (ENTR.x0 + ENTR.o0) / 2, (y0 + hdr) / 2, zc, ENTR.o0 - ENTR.x0, hdr - y0, 0.03, false);
    part(g, UB, MAT.doorGlass, (ENTR.o1 + ENTR.x1) / 2, (y0 + hdr) / 2, zc, ENTR.x1 - ENTR.o1, hdr - y0, 0.03, false);
    part(g, UB, MAT.frame, (ENTR.x0 + ENTR.x1) / 2, y0 + 0.03, zc, ENTR.x1 - ENTR.x0, 0.06, 0.16, false);
    part(g, UB, MAT.light, (ENTR.o0 + ENTR.o1) / 2, hdr - 0.02, zc - 0.17, 0.5, 0.03, 0.05, false);
    part(g, UB, MAT.dark, (ENTR.o0 + ENTR.o1) / 2, y0 + 0.006, zc - 1.0, 2.6, 0.012, 1.6, false);
    part(g, UB, MAT.dark, (ENTR.o0 + ENTR.o1) / 2, y0 + 0.006, zc + 1.0, 2.6, 0.012, 1.6, false);
    const tex = signTexture('Nuraht47 TOWER', 'Luzern · Inseliquai', 1024, 160);
    const sign = new T.Mesh(new T.PlaneGeometry(3.6, 0.56), new T.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.5 }));
    sign.position.set((ENTR.o0 + ENTR.o1) / 2, (hdr + top) / 2, zc - 0.16); sign.rotation.y = Math.PI; g.add(sign);
    const lw = (ENTR.o1 - ENTR.o0) / 2 + 0.02, mk = () => {
      const leaf = new T.Group(); g.add(leaf);
      part(leaf, UB, MAT.doorGlass, 0, (y0 + hdr) / 2, 0, lw - 0.08, hdr - y0 - 0.1, 0.02, false);
      part(leaf, UB, MAT.steel, -lw / 2 + 0.03, (y0 + hdr) / 2, 0, 0.05, hdr - y0 - 0.04, 0.05, false);
      part(leaf, UB, MAT.steel, lw / 2 - 0.03, (y0 + hdr) / 2, 0, 0.05, hdr - y0 - 0.04, 0.05, false);
      part(leaf, UB, MAT.steel, 0, y0 + 0.06, 0, lw, 0.08, 0.05, false);
      part(leaf, UB, MAT.steel, 0, hdr - 0.07, 0, lw, 0.06, 0.05, false);
      return leaf;
    };
    entrance = { L: mk(), R: mk(), lw };
    entrance.L.position.z = entrance.R.position.z = zc + 0.1;
    setEntrance(0);
    // Überdachung, breite Eingangsstufen und hochwertige Begrünung vor dem Haupteingang.
    part(g, UB, MAT.frame, 1.0, -0.12, -19.65, 9.8, 0.22, 3.0);
    part(g, UB, MAT.stone, 1.0, -0.28, -20.95, 9.4, 0.12, 2.8);
    for (const x of [-3.6, 5.6]) {
      part(g, UB, MAT.frame, x, -1.9, -19.65, 0.22, 3.6, 0.24);
      part(g, UB, MAT.light, x, -0.28, -19.65, 0.42, 0.08, 0.42, false);
    }
    for (let k = 0; k < 3; k++) {
      part(g, UB, MAT.stone, 1.0, y0 - 0.12 + k * 0.045, -21.35 - k * 0.72, 7.2 + k * 1.2, 0.22, 0.72);
    }
    // Pflanztröge mit niedrigen Büschen flankieren den Eingang.
    for (const x of [-6.2, 8.2]) {
      part(g, UB, MAT.dark, x, y0 + 0.28, -19.0, 2.0, 0.56, 1.5);
      part(g, UB, MAT.leaf, x, y0 + 0.85, -19.0, 1.65, 0.72, 1.18, false);
      part(g, UC, MAT.light, x, y0 + 1.55, -19.0, 0.12, 0.24, 0.12, false);
    }
  }

  function setEntrance(o) {
    const e = o * o * (3 - 2 * o), lw = entrance.lw;
    entrance.L.position.x = ENTR.o0 + lw / 2 - e * (lw - 0.1);
    entrance.R.position.x = ENTR.o1 - lw / 2 + e * (lw - 0.1);
  }


  // ---------- Vorplatz und Besucherparkplätze rechts neben dem Tower ----------
  function buildForecourt() {
    const p = new T.Group(); p.name = 'Nuraht47TowerForecourt'; root.add(p);
    // Oberkante der Fahrflächen liegt praktisch auf Geländeniveau (B.base).
    const y = GROUND - 0.155;
    const asphalt = std(0x343a40, 0.96), line = std(0xf2f0e9, 0.72), curb = std(0xaaa9a3, 0.88);
    const green = std(0x426b3d, 0.95), lamp = std(0xffd99a, 0.35, 0, 0xffc56b, 1.4);
    // Gepflasterter Vorplatz und Zufahrt verbinden die Lobby mit dem Parkplatz.
    part(p, UB, MAT.stone, 1.0, y, -22.8, 17.5, 0.12, 7.8, false);
    part(p, UB, asphalt, 19.0, y - 0.015, -5.0, 13.0, 0.10, 27.0, false);
    // Parkplatzfläche und ebenerdige Zufahrt von der Aussenseite.
    part(p, UB, asphalt, 30.7, y - 0.02, -2.0, 19.0, 0.12, 33.0, false);
    part(p, UB, asphalt, 44.8, y - 0.02, -2.0, 10.0, 0.12, 9.0, false);
    // Bordsteine seitlich; an der Ostseite bleibt die Einfahrt bewusst offen.
    part(p, UB, curb, 21.2, y + 0.10, -2.0, 0.22, 0.22, 33.4, false);
    part(p, UB, curb, 40.2, y + 0.10, -13.0, 0.22, 0.22, 11.0, false);
    part(p, UB, curb, 40.2, y + 0.10, 8.0, 0.22, 0.22, 13.0, false);
    for (const z of [-18.7, 14.7]) part(p, UB, curb, 30.7, y + 0.10, z, 19.2, 0.22, 0.22, false);
    // Sieben Parkfelder mit gleichmässigem Abstand und klaren Begrenzungslinien.
    for (let i = 0; i <= 7; i++) {
      const x = 22.4 + i * 2.5;
      part(p, UB, line, x, y + 0.055, -2.0, 0.055, 0.018, 10.8, false);
    }
    // Markierung des ersten Feldes als barrierefreier Parkplatz.
    part(p, UB, line, 23.65, y + 0.06, -7.4, 2.35, 0.02, 0.055, false);
    part(p, UB, line, 23.65, y + 0.06, 3.4, 2.35, 0.02, 0.055, false);
    // Separater, ebener Fussweg vom Parkplatz bis direkt zum Haupteingang.
    part(p, UB, MAT.stone, 20.0, y + 0.005, -10.6, 2.2, 0.10, 16.8, false);
    part(p, UB, MAT.stone, 10.0, y + 0.005, -19.0, 18.0, 0.10, 2.2, false);
    // Kleine Grüninseln und moderne Pollerleuchten.
    for (const z of [-14.8, 10.8]) {
      part(p, UB, green, 30.7, y + 0.02, z, 16.8, 0.08, 1.4, false);
      for (const x of [24.5, 30.5, 36.5]) part(p, UP, MAT.leaf, x, y + 0.68, z, 0.85, 1.15, 0.85, false);
    }
    for (const x of [22.0, 39.2]) {
      part(p, UC, MAT.frame, x, y + 2.0, -17.0, 0.16, 4.0, 0.16, false);
      part(p, UC, lamp, x, y + 4.05, -17.0, 0.42, 0.32, 0.42, false);
    }
    // Dezente Wegbeleuchtung entlang des Zugangs.
    for (const x of [-7.0, 9.0]) {
      part(p, UC, MAT.frame, x, y + 0.72, -23.0, 0.12, 1.44, 0.12, false);
      part(p, UC, lamp, x, y + 1.48, -23.0, 0.28, 0.18, 0.28, false);
    }
  }

  // ---------- Aufzug ----------
  function shaftWalls(g, y0, y1, roof) {
    const h = y1 - y0, ym = (y0 + y1) / 2;
    part(g, UB, MAT.clad, SHAFT.x0 + 0.12, ym, (SHAFT.z0 + SHAFT.z1) / 2, 0.24, h, SHAFT.z1 - SHAFT.z0);
    part(g, UB, MAT.clad, (SHAFT.x0 + SHAFT.x1) / 2, ym, SHAFT.z0 + 0.13, SHAFT.x1 - SHAFT.x0, h, 0.26);
    part(g, UB, MAT.clad, (SHAFT.x0 + SHAFT.x1) / 2, ym, SHAFT.z1 - 0.13, SHAFT.x1 - SHAFT.x0, h, 0.26);
    jambs(g, y0, y1);
    if (roof) part(g, UB, MAT.clad, (SHAFT.x0 + SHAFT.x1) / 2, y1 + 0.1, (SHAFT.z0 + SHAFT.z1) / 2, SHAFT.x1 - SHAFT.x0, 0.2, SHAFT.z1 - SHAFT.z0);
  }
  function jambs(g, y0, y1) {
    const xf = SHAFT.x1 - 0.1;
    part(g, UB, MAT.clad, xf, (y0 + y1) / 2, (SHAFT.z0 + 0.26 + -7.65) / 2, 0.2, y1 - y0, -7.65 - SHAFT.z0 - 0.26);
    part(g, UB, MAT.clad, xf, (y0 + y1) / 2, (-6.35 + SHAFT.z1 - 0.26) / 2, 0.2, y1 - y0, SHAFT.z1 - 0.26 + 6.35);
    part(g, UB, MAT.clad, xf, (y0 + 2.35 + y1) / 2, -7.0, 0.2, y1 - y0 - 2.35, 1.3);
    part(g, UB, MAT.steel, SHAFT.x1 + 0.01, y0 + 1.19, -7.68, 0.04, 2.38, 0.06, false);
    part(g, UB, MAT.steel, SHAFT.x1 + 0.01, y0 + 1.19, -6.32, 0.04, 2.38, 0.06, false);
    part(g, UB, MAT.steel, SHAFT.x1 + 0.01, y0 + 2.38, -7.0, 0.04, 0.06, 1.42, false);
    part(g, UB, MAT.steel, SHAFT.x1 + 0.01, y0 + 1.15, -5.95, 0.02, 0.24, 0.1, false);
    part(g, UB, MAT.light, SHAFT.x1 + 0.025, y0 + 1.15, -5.95, 0.01, 0.05, 0.05, false);
  }
  function buildLobbyShaft() {
    const g = new T.Group(); root.add(g);
    shaftWalls(g, GROUND, 6.9, false);
    signMesh(g, signTexture('AUFZUG', 'Alle Etagen · Sky Lounge'), SHAFT.x1 + 0.02, GROUND + 2.95, -7.0, 1.3, 0.65);
  }
  function buildCab() {
    cab = new T.Group(); root.add(cab);
    const cx = (CAB.x0 + CAB.x1) / 2, cz = (CAB.z0 + CAB.z1) / 2, iw = CAB.x1 - CAB.x0, id = CAB.z1 - CAB.z0, H = 2.55;
    const cb = (mat, x, y, z, w, h, d, cast = false) => part(cab, UB, mat, x, y, z, w, h, d, cast);
    cb(MAT.cabFloor, cx, -0.05, cz, iw + 0.1, 0.1, id + 0.1);
    cb(MAT.cabWall, CAB.x0 - 0.04, H / 2, cz, 0.08, H, id + 0.16);
    cb(MAT.cabWall, cx, H / 2, CAB.z0 - 0.04, iw, H, 0.08); cb(MAT.cabWall, cx, H / 2, CAB.z1 + 0.04, iw, H, 0.08);
    cb(MAT.steel, CAB.x1 + 0.04, H / 2, (CAB.z0 - 0.08 + -7.6) / 2, 0.08, H, -7.6 - CAB.z0 + 0.08);
    cb(MAT.steel, CAB.x1 + 0.04, H / 2, (-6.4 + CAB.z1 + 0.08) / 2, 0.08, H, CAB.z1 + 0.08 + 6.4);
    cb(MAT.steel, CAB.x1 + 0.04, (2.3 + H) / 2, -7.0, 0.08, H - 2.3, 1.2);
    cb(MAT.cabWall, cx, H + 0.04, cz, iw + 0.16, 0.08, id + 0.16);
    cb(MAT.light, cx, H - 0.01, cz, 1.5, 0.02, 1.5);
    cb(MAT.mirror, CAB.x0 + 0.005, 1.5, cz, 0.01, 1.2, 1.7);
    cb(MAT.steel, CAB.x0 + 0.07, 0.95, cz, 0.04, 0.04, 1.9);
    for (const z of [CAB.z0 + 0.07, CAB.z1 - 0.07]) cb(MAT.steel, cx, 0.95, z, iw - 0.2, 0.04, 0.04);
    cb(MAT.dark, CAB.x1 - 0.01, 1.2, -6.14, 0.02, 0.62, 0.24);
    for (let i = 0; i < 5; i++) cb(MAT.light, CAB.x1 - 0.025, 1.0 + i * 0.1, -6.14, 0.01, 0.04, 0.04);
    const ic = G.canvas(256, 96); cabIndicator = { c: ic, t: new T.CanvasTexture(ic) }; cabIndicator.t.colorSpace = T.SRGBColorSpace;
    const ind = new T.Mesh(new T.PlaneGeometry(0.5, 0.19), new T.MeshBasicMaterial({ map: cabIndicator.t }));
    ind.position.set(CAB.x1 - 0.005, 2.42, -7.0); ind.rotation.y = -Math.PI / 2; cab.add(ind);
    drawIndicator('L', '');
    leaves = [];
    for (const s of [-1, 1]) {
      const leaf = part(cab, UB, MAT.steel, CAB.x1 + 0.12, 1.15, -7.0 + s * 0.3, 0.04, 2.3, 0.61);
      leaf.userData.z0 = -7.0 + s * 0.3; leaf.userData.s = s; leaves.push(leaf);
    }
    cab.position.y = lift.y;
  }
  function drawIndicator(num, arrow) {
    const x = cabIndicator.c.getContext('2d');
    x.fillStyle = '#07090c'; x.fillRect(0, 0, 256, 96);
    x.fillStyle = '#ff9d3b'; x.font = '700 64px Geist, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText((arrow ? arrow + ' ' : '') + num, 128, 50);
    cabIndicator.t.needsUpdate = true;
  }

  // ---------- Etagen ----------
  // Deckenaussparung für das Treppenhaus (ab Etage 2; Etage 1 liegt über der Lobby).
  function stairHole(shape, L) {
    if (L < 2) return shape;
    const p = [[LANDING.x0, LANDING.z0], [LANDING.x0, SW.z1], [LANDING.x1, SW.z1], [LANDING.x1, LANDING.z0]];
    shape.holes.push(new T.Path(p.map(([x, z]) => new T.Vector2(x, -z))));
    return shape;
  }
  function slabFor(L) {
    if (slabs[L]) return slabs[L];
    const ring = towerRing(L), y = LEVEL_Y[L];
    const shape = stairHole(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))), L);
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y - 0.7, 0);
    const m = new T.Mesh(geo, MAT.slab); m.receiveShadow = true; m.castShadow = true; m.visible = false; interior.add(m);
    return (slabs[L] = m);
  }
  function floorFinish(g, ring, y, mat, L) {
    const shape = stairHole(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))), L);
    const geo = new T.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.translate(0, y + 0.004, 0);
    const m = new T.Mesh(geo, mat); m.receiveShadow = true; g.add(m);
  }

  // ---------- Treppenhaus ----------
  function stairY(b, lx, lz) {
    const yb = LEVEL_Y[b], H = LEVEL_Y[b + 1] - yb, Hh = H / 2;
    if (lz <= LANDING.z1) return yb + Hh;
    const t = G.clamp((SW.z1 - lz) / STAIR_RUN, 0, 1);
    return lx > (LANE_DN.x1 + LANE_UP.x0) / 2 ? yb + t * Hh : yb + H - t * Hh;
  }
  function glassRail(g, x0, z0, x1, z1, y) {
    const len = Math.hypot(x1 - x0, z1 - z0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    part(g, UB, MAT.doorGlass, xm, y + 0.52, zm, alongX ? len : 0.02, 1.0, alongX ? 0.02 : len, false);
    part(g, UB, MAT.steel, xm, y + 1.04, zm, alongX ? len : 0.06, 0.05, alongX ? 0.06 : len, false);
  }
  // Läufe und Wände zwischen Etage b und b+1.
  function stairFor(b) {
    if (stairs[b]) return stairs[b];
    const g = new T.Group(); g.visible = false; interior.add(g);
    const yb = LEVEL_Y[b], H = LEVEL_Y[b + 1] - yb, Hh = H / 2, rise = Hh / STEPS, tread = STAIR_RUN / STEPS, th = 0.42;
    const upX = (LANE_UP.x0 + LANE_UP.x1) / 2, dnX = (LANE_DN.x0 + LANE_DN.x1) / 2, laneW = LANE_UP.x1 - LANE_UP.x0;
    for (let i = 0; i < STEPS; i++) {
      const zc = SW.z1 - (i + 0.5) * tread, up = yb + (i + 1) * rise, dn = yb + H - (i + 1) * rise;
      part(g, UB, MAT.stone, upX, up - th / 2, zc, laneW, th, tread + 0.012);
      part(g, UB, MAT.stone, dnX, dn - th / 2, zc, laneW, th, tread + 0.012);
      part(g, UB, MAT.dark, upX, up - 0.01, zc + tread / 2 - 0.03, laneW, 0.022, 0.05, false);
      part(g, UB, MAT.dark, dnX, dn - 0.01, zc + tread / 2 - 0.03, laneW, 0.022, 0.05, false);
    }
    part(g, UB, MAT.stone, (LANDING.x0 + LANDING.x1) / 2, yb + Hh - 0.13, (LANDING.z0 + LANDING.z1) / 2, LANDING.x1 - LANDING.x0, 0.26, LANDING.z1 - LANDING.z0);
    const ym = yb + H / 2, len = SW.z1 - SW.z0, zm = (SW.z0 + SW.z1) / 2;
    part(g, UB, MAT.core, SW.x0 + 0.075, ym, zm, 0.15, H, len);
    part(g, UB, MAT.core, SW.x1 - 0.075, ym, zm, 0.15, H, len);
    part(g, UB, MAT.core, (SW.x0 + SW.x1) / 2, ym, SW.z0 + 0.075, SW.x1 - SW.x0, H, 0.15);
    part(g, UB, MAT.core, (LANE_DN.x1 + LANE_UP.x0) / 2, ym, (LANDING.z1 + SW.z1) / 2, LANE_UP.x0 - LANE_DN.x1, H, STAIR_RUN);
    // Handläufe entlang der Wände
    const slope = Math.atan2(Hh, STAIR_RUN), railLen = Math.hypot(Hh, STAIR_RUN), zr = (LANDING.z1 + SW.z1) / 2;
    const rail = (x, y, ang) => { const m = part(g, UB, MAT.steel, x, y, zr, 0.05, 0.05, railLen, false); m.rotation.x = ang; };
    rail(LANE_UP.x1 - 0.06, yb + Hh / 2 + 0.92, slope); rail(LANE_UP.x0 + 0.06, yb + Hh / 2 + 0.92, slope);
    rail(LANE_DN.x0 + 0.06, yb + Hh + Hh / 2 + 0.92, -slope); rail(LANE_DN.x1 - 0.06, yb + Hh + Hh / 2 + 0.92, -slope);
    part(g, UB, MAT.light, (LANDING.x0 + LANDING.x1) / 2, yb + Hh + 2.5, SW.z0 + 0.2, 0.9, 0.08, 0.1, false);
    return (stairs[b] = g);
  }
  function stairDecor(g, L, y) {
    const tex = signTexture('TREPPE', L === 1 ? 'Nach oben' : L === TOP ? 'Nach unten' : 'Hoch · Runter');
    signMesh(g, tex, SW.x1 + 0.02, y + 1.8, SW.z1 - 0.9, 1.1, 0.55);
    if (L === 1) glassRail(g, LANE_DN.x0, SW.z1, LANE_DN.x1, SW.z1, y);
    if (L === TOP) {
      glassRail(g, SW.x0, SW.z0, SW.x0, SW.z1, y); glassRail(g, SW.x1, SW.z0, SW.x1, SW.z1, y);
      glassRail(g, SW.x0, SW.z0, SW.x1, SW.z0, y); glassRail(g, LANE_DN.x1, SW.z1, SW.x1, SW.z1, y);
      glassRail(g, (LANE_DN.x1 + LANE_UP.x0) / 2, LANDING.z1, (LANE_DN.x1 + LANE_UP.x0) / 2, SW.z1, y);
    }
  }
  function buildFloor(L) {
    if (floors[L]) return floors[L];
    const y = LEVEL_Y[L], theme = themeOf(L);
    const ring = L === TOP ? crownRing() : towerRing(L);
    const F = { L, y, ring, walk: offsetPoly(ring, 0.55), cam: offsetPoly(ring, 1.0), place: offsetPoly(ring, 1.3), group: new T.Group() };
    F.group.visible = false; interior.add(F.group);
    const bb = polyBox(ring); bb.x0 -= 1; bb.z0 -= 1; bb.x1 += 1; bb.z1 += 1;
    F.grid = makeGrid(bb, 0.25);
    const g = F.group, h = ceilY(L) - y;
    const floorMat = theme === 'Büros' || theme === 'Konferenzzentrum' ? MAT.carpet : theme === 'Wohnungen' || theme === 'Lounge' ? MAT.wood : MAT.stone;
    floorFinish(g, offsetPoly(ring, 0.15), y, floorMat, L);
    stairDecor(g, L, y);
    if (L === TOP) {
      shaftWalls(g, y, y + 3.4, true);
    } else {
      const cb = (x0, x1, z0, z1, y0, y1, mat = MAT.core) => part(g, UB, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
      cb(CORE.x0, CORE.x1, CORE.z0, SHAFT.z0, y, y + h); cb(CORE.x0, CORE.x1, SHAFT.z1, CORE.z1, y, y + h); cb(CORE.x0, SHAFT.x0, SHAFT.z0, SHAFT.z1, y, y + h);
      jambs(g, y, y + h);
      part(g, UB, MAT.steel, CORE.x1 + 0.01, y + 0.06, (CORE.z0 + CORE.z1) / 2, 0.02, 0.12, CORE.z1 - CORE.z0, false);
      // Deckenleuchten
      const pts = [];
      for (let x = bb.x0 + 1.6; x < bb.x1; x += 3.2) for (let z = bb.z0 + 1.6; z < bb.z1; z += 3.2) if (inPoly(F.place, x, z) && !inBox(CORE, x, z, 0.8) && !inBox(SW, x, z, 0.8)) pts.push([x, z]);
      if (pts.length) {
        const im = new T.InstancedMesh(UB, MAT.light, pts.length), mm = new T.Matrix4();
        pts.forEach(([x, z], i) => im.setMatrixAt(i, mm.compose(new T.Vector3(x, y + h - 0.03, z), new T.Quaternion(), new T.Vector3(1.2, 0.03, 0.3))));
        g.add(im);
      }
    }
    signMesh(g, signTexture(levelShort(L), theme), L === TOP ? SHAFT.x1 + 0.02 : CORE.x1 + 0.02, y + 1.75, L === TOP ? -5.0 : -9.9, 1.4, 0.7);
    if (L === TOP) signMesh(g, signTexture('SKY', 'Lounge · 150 m'), SHAFT.x1 + 0.02, y + 2.95, -7.0, 1.3, 0.65);
    layout(F, theme);
    raster(B.solid.filter((m) => !crownFakes.includes(m)), [{ y0: y + 0.35, y1: y + 1.7, g: F.grid }]);
    return (floors[L] = F);
  }

  function layout(F, theme) {
    let seed = F.L * 9301 + 49297; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const core = F.L === TOP ? SHAFT : CORE;
    const keep = [{ x0: core.x0 - 1.2, x1: core.x1 + 1.2, z0: core.z0 - 1.2, z1: core.z1 + 1.2 }, { x0: core.x1, x1: core.x1 + 4.4, z0: -9.8, z1: -4.2 },
      { x0: SW.x0 - 1.0, x1: SW.x1 + 1.4, z0: SW.z0 - 0.8, z1: SW.z1 + 2.4 }, { x0: SW.x1, x1: SW.x1 + 2.6, z0: -4.6, z1: SW.z1 + 2.4 }];
    const placed = [];
    const add = (cx, cz, rot, w, d, build, gap = 0.95) => {
      const sw = Math.abs(Math.sin(rot)) > 0.5, W = sw ? d : w, D = sw ? w : d;
      const r = { x0: cx - W / 2, x1: cx + W / 2, z0: cz - D / 2, z1: cz + D / 2 };
      for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1], [cx, cz]]) if (!inPoly(F.place, x, z)) return false;
      for (const k of keep) if (overlap(r, k)) return false;
      for (const p of placed) if (overlap(r, p, gap)) return false;
      placed.push(r); build(placer(F.group, cx, F.y, cz, rot));
      gridBox(F.grid, r.x0 + 0.1, r.z0 + 0.1, r.x1 - 0.1, r.z1 - 0.1);
      return true;
    };
    const bb = polyBox(F.place);
    const lattice = (sx, sz, fn) => { for (let x = bb.x0 + sx / 2; x < bb.x1; x += sx) for (let z = bb.z0 + sz / 2; z < bb.z1; z += sz) fn(x, z); };
    const plant = (b) => F_.plant(b, 0.9 + rnd() * 0.35);
    const rot4 = () => Math.floor(rnd() * 4) * Math.PI / 2;
    if (theme === 'Büros') {
      lattice(4.7, 4.5, (x, z) => { if (rnd() < 0.1) add(x, z, 0, 4.6, 3.2, F_.conference) || add(x, z, 0, 0.8, 0.8, plant); else add(x, z, 0, 3.3, 3.2, F_.deskCluster) || add(x, z, 0, 0.8, 0.8, plant); });
    } else if (theme === 'Konferenzzentrum') {
      lattice(6.4, 5.2, (x, z) => { const r = rnd() < 0.5 ? 0 : Math.PI / 2; add(x, z, r, 4.6, 3.2, F_.conference) || add(x, z, 0, 3.4, 3.6, F_.sofaSet) || add(x, z, 0, 0.8, 0.8, plant); });
    } else if (theme === 'Lounge') {
      lattice(5.2, 5.2, (x, z) => { if (rnd() < 0.18) add(x, z, rot4(), 4.6, 3.2, F_.bar) || add(x, z, 0, 0.8, 0.8, plant); else add(x, z, rot4(), 3.4, 3.6, (b) => F_.sofaSet(b, rnd() < 0.5 ? MAT.fabB : MAT.fabC)) || add(x, z, 0, 0.8, 0.8, plant); });
    } else if (theme === 'Wohnungen') {
      lattice(5.4, 5.4, (x, z) => {
        const k = rnd(), r = rot4();
        if (k < 0.3) add(x, z, r, 2.8, 2.3, F_.bed); else if (k < 0.55) add(x, z, r, 3.4, 3.6, (b) => F_.sofaSet(b, MAT.fabC)); else if (k < 0.78) add(x, z, r, 2.6, 2.4, F_.kitchen); else add(x, z, 0, 2.4, 2.4, F_.dining);
      });
    } else if (theme === 'Restaurant') {
      lattice(3.5, 3.5, (x, z) => { if (rnd() < 0.08) add(x, z, 0, 0.8, 0.8, plant); else add(x, z, 0, 2.4, 2.4, (b) => F_.dining(b, rnd() < 0.5 ? MAT.fabB : MAT.fabA), 0.7); });
    } else if (theme === 'Sky Bar') {
      let barDone = false;
      lattice(4.8, 4.8, (x, z) => { if (!barDone && add(x, z, 0, 4.6, 3.2, F_.bar)) { barDone = true; return; } if (rnd() < 0.5) add(x, z, rot4(), 3.4, 3.6, F_.sofaSet); else add(x, z, 0, 2.4, 2.4, F_.dining, 0.7); });
    } else if (theme === 'Aussichtsplattform') {
      lattice(5.4, 5.4, (x, z) => { if (rnd() < 0.45) add(x, z, rot4(), 1.9, 0.6, F_.bench); });
    }
    // Pflanzen bzw. Fernrohre entlang der Glasfassade
    const per = offsetPoly(F.ring, 1.9), n = per.length; let acc = 0;
    for (let i = 0; i < n; i++) {
      const a = per[i], b = per[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < len; t += 0.5) {
        acc += 0.5; if (acc < (theme === 'Aussichtsplattform' ? 5.5 : 7)) continue;
        const px = a[0] + ((b[0] - a[0]) * t) / len, pz = a[1] + ((b[1] - a[1]) * t) / len;
        if (theme === 'Aussichtsplattform') { const rot = Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) / (Math.PI / 2)) * (Math.PI / 2); if (add(px, pz, rot, 0.8, 0.8, F_.telescope, 0.5)) acc = 0; }
        else if (add(px, pz, 0, 0.8, 0.8, plant, 0.5)) acc = 0;
      }
    }
  }

  // ---------- Begehbarkeit ----------
  function free(L, lx, lz) {
    const cabHere = lift.level === L && lift.state === 'idle';
    if (inBox(CAB_WALK, lx, lz)) return cabHere;
    if (inBox(DOOR_ZONE, lx, lz)) return cabHere && lift.door > 0.85;
    if (inBox(SHAFT, lx, lz, 0.25)) return false;
    if (L === 0) {
      if (!inBox(RECT_W, lx, lz)) return false;
      if (inBox(ENTR_BAND, lx, lz)) return lx > ENTR_OPEN.x0 && lx < ENTR_OPEN.x1 && B.entrance > 0.8;
      return gridFree(lobbyGrid, lx, lz);
    }
    const F = buildFloor(L);
    if (L !== TOP && inBox(CORE, lx, lz, 0.25)) return false;
    if (inBox(SW, lx, lz, 0.25)) {
      const entry = lz > SW.z1 && ((inLane(LANE_UP, lx) && L < TOP) || (inLane(LANE_DN, lx) && L > 1));
      if (!entry) return false;
    }
    if (!inPoly(F.walk, lx, lz)) return false;
    return gridFree(F.grid, lx, lz);
  }
  function camBlocked(L, lx, lz, walkerInLobby) {
    if (inBox(SHAFT, lx, lz, 0.3)) return true;
    if (L === 0) {
      if (walkerInLobby) return !inPoly(lobbyIn, lx, lz) || !!gridAt(lobbyCam, lx, lz);
      return inPoly(lobbyOut, lx, lz) || !!gridAt(lobbyCam, lx, lz);
    }
    if (B.stair !== null) {
      const insideWell = lx > SW.x0 + 0.2 && lx < SW.x1 - 0.2 && lz > SW.z0 + 0.2 && lz < SW.z1 + 3.0;
      const midWall = lz > LANDING.z1 - 0.1 && lz < SW.z1 && lx > LANE_DN.x1 - 0.12 && lx < LANE_UP.x0 + 0.12;
      return !insideWell || midWall;
    }
    const F = buildFloor(L);
    if (L !== TOP && inBox(CORE, lx, lz, 0.35)) return true;
    if (inBox(SW, lx, lz, 0.15)) return true;
    return !inPoly(F.cam, lx, lz);
  }
  // Ein-/Aussteigen ins Treppenhaus. null = nicht zuständig, false = blockiert, Objekt = neuer Zustand.
  function stairStep(lx, lz) {
    const b = B.stair;
    if (b === null) {
      if (B.level < 1 || lz >= SW.z1 || !inBox(SW, lx, lz)) return null;
      if (lz < SW.z1 - 0.5) return false;
      if (inLane(LANE_UP, lx) && B.level < TOP) return { stair: B.level, level: B.level };
      if (inLane(LANE_DN, lx) && B.level > 1) return { stair: B.level - 1, level: B.level - 1 };
      return false;
    }
    if (lz >= SW.z1) {
      const up = lx > (LANE_DN.x1 + LANE_UP.x0) / 2, lv = up ? b : b + 1;
      if (!inLane(up ? LANE_UP : LANE_DN, lx)) return false;
      return free(lv, lx, lz) ? { stair: null, level: lv } : false;
    }
    const onLanding = lz <= LANDING.z1 + SR && lx > LANDING.x0 + SR && lx < LANDING.x1 - SR;
    const inside = lz > LANDING.z0 + SR && (onLanding || inLane(LANE_UP, lx) || inLane(LANE_DN, lx));
    return inside ? { stair: b, level: b } : false;
  }
  const walkerLocal = (w) => toLocal(w.x, w.z);
  const inCab = (w) => { if (B.level === null) return false; const [lx, lz] = walkerLocal(w); return inBox(CAB_WALK, lx, lz, 0.15); };

  B.locked = (w) => B.ready && inCab(w) && lift.state !== 'idle';
  B.claims = (w, nx, nz) => {
    if (!B.ready) return false;
    if (B.level !== null) return true;
    if (B.inRect(nx, nz) && Math.abs(w.y - (B.PY + GROUND)) < 1.3) { B.level = 0; return true; }
    return false;
  };
  B.move = (w, nx, nz) => {
    const dx = nx - w.x, dz = nz - w.z, steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
    let cx = w.x, cz = w.z;
    const ok = (x, z) => {
      if (B.level === 0 && !B.inRect(x, z)) return G.cell(x, z) !== 0 && Math.abs(G.groundY(x, z) - (B.PY + GROUND)) < 1.3 ? 'exit' : false;
      const [lx, lz] = toLocal(x, z);
      if (B.level >= 1) { const s = stairStep(lx, lz); if (s !== null) return s; }
      return free(B.level, lx, lz);
    };
    const take = (r) => { if (r && typeof r === 'object') { B.stair = r.stair; B.level = r.level; return true; } return r === true; };
    for (let s = 0; s < steps; s++) {
      const tx = cx + dx / steps, tz = cz + dz / steps;
      const r = ok(tx, tz);
      if (r === 'exit') { cx = tx; cz = tz; B.level = null; break; }
      if (take(r)) { cx = tx; cz = tz; continue; }
      if (take(ok(tx, cz))) { cx = tx; continue; }
      if (take(ok(cx, tz))) { cz = tz; continue; }
      // Tür- und Treppenassistent: zur Mitte der Öffnung schieben, damit man nicht am Rahmen hängen bleibt.
      const [lx, lz] = toLocal(cx, cz);
      let tl = null;
      if (B.stair === null && Math.abs(lx - LIFT_DOOR.x) < 1.4 && Math.abs(lz - LIFT_DOOR.z) < 1.0) tl = [lx, lz + Math.sign(LIFT_DOOR.z - lz) * Math.min(0.06, Math.abs(LIFT_DOOR.z - lz))];
      else if (B.level === 0 && Math.abs(lz - ENTR.z) < 1.4 && lx > ENTR.o0 - 0.8 && lx < ENTR.o1 + 0.8) { const mid = (ENTR.o0 + ENTR.o1) / 2; tl = [lx + Math.sign(mid - lx) * Math.min(0.06, Math.abs(mid - lx)), lz]; }
      else if (B.level >= 1 && lx > SW.x0 - 0.3 && lx < SW.x1 + 0.3 && lz > LANDING.z1 && lz < SW.z1 + 1.2) {
        const mid = lx > (LANE_DN.x1 + LANE_UP.x0) / 2 ? (LANE_UP.x0 + LANE_UP.x1) / 2 : (LANE_DN.x0 + LANE_DN.x1) / 2;
        tl = [lx + Math.sign(mid - lx) * Math.min(0.06, Math.abs(mid - lx)), lz];
      }
      if (tl && take(B.level >= 1 ? (stairStep(tl[0], tl[1]) ?? free(B.level, tl[0], tl[1])) : free(B.level, tl[0], tl[1]))) { [cx, cz] = toWorld(tl[0], tl[1]); }
      break;
    }
    w.x = cx; w.z = cz;
  };
  B.walkerY = (w) => {
    if (!B.ready || B.level === null) return null;
    if (B.stair !== null) { const [lx, lz] = walkerLocal(w); return { y: B.PY + stairY(B.stair, lx, lz) + 0.03, snap: false }; }
    if (inCab(w)) return { y: B.PY + lift.y + 0.03, snap: lift.state === 'moving' };
    return { y: B.PY + LEVEL_Y[B.level] + 0.03, snap: false };
  };
  B.canBoardCar = () => !B.ready || B.level === null || B.level === 0;
  B.reset = () => {
    B.level = null; B.stair = null;
    Object.assign(lift, { level: 0, y: GROUND, state: 'idle', target: 0, v: 0, door: 0, shownNum: '' });
    if (cabIndicator) drawIndicator('L', '');
    const r = $('liftRide'); if (r) r.hidden = true;
    hideLiftUI();
  };

  const _v = new T.Vector3();
  B.cameraFor = (w, outPos, outLook) => {
    if (!B.ready || B.level === null) return false;
    const L = B.level, [wl, wz] = walkerLocal(w);
    if (inCab(w)) {
      const [px, pz] = toWorld(CAB.x0 + 0.3, -7.0), [lx, lz] = toWorld(CAB.x1 + 1.0, -7.0);
      outPos.set(px, B.PY + lift.y + 2.15, pz); outLook.set(lx, B.PY + lift.y + 1.15, lz);
      return 'snap';
    }
    const lobbyInside = L === 0 && inPoly(lobbyPoly, wl, wz);
    if (L === 0 && !lobbyInside && !inPoly(lobbyNear, wl, wz)) return false;
    const onStair = B.stair !== null;
    const dist = L === 0 ? 4.4 : onStair ? 2.8 : 3.5, hgt = L === 0 ? 2.35 : onStair ? 1.8 : 1.95;
    const fx = Math.cos(w.h), fz = Math.sin(w.h);
    const tx = w.x - fx * dist, tz = w.z - fz * dist;
    let f = 1;
    for (let s = 1; s <= 16; s++) {
      const k = s / 16, [lx, lz] = toLocal(w.x + (tx - w.x) * k, w.z + (tz - w.z) * k);
      if (camBlocked(L, lx, lz, lobbyInside)) { f = Math.max(0.1, (s - 1.6) / 16); break; }
    }
    let ty = w.y + hgt;
    if (L > 0 && L < TOP && !onStair) ty = Math.min(ty, B.PY + ceilY(L) - 0.4);
    outPos.set(w.x + (tx - w.x) * f, ty, w.z + (tz - w.z) * f);
    outLook.set(w.x + fx * 1.4, w.y + 1.4, w.z + fz * 1.4);
    return f < 1 ? 'clip' : 'lerp';
  };

  // ---------- Aufzugsbedienung ----------
  function buildLiftUI() {
    const grid = $('liftButtons'); if (!grid) return;
    const order = [TOP, ...Array.from({ length: TOP - 1 }, (_, i) => TOP - 1 - i), 0];
    for (const L of order) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.level = String(L);
      b.textContent = L === 0 ? 'Lobby' : L === TOP ? 'Sky Lounge' : String(L);
      b.setAttribute('aria-label', levelName(L) + ' – ' + themeOf(L));
      if (L === 0 || L === TOP) b.classList.add('wide');
      b.addEventListener('click', (e) => { e.preventDefault(); B.request(L); });
      grid.appendChild(b); B.ui[L] = b;
    }
  }
  function showLiftUI() {
    const p = $('liftPanel'); if (!p) return;
    if (p.hidden) { p.hidden = false; }
    if (B.ui.cur !== lift.level) {
      for (const k in B.ui) if (k !== 'cur') { const on = Number(k) === lift.level; B.ui[k].setAttribute('aria-current', on ? 'true' : 'false'); B.ui[k].disabled = on; }
      $('liftCurrent').textContent = levelName(lift.level); $('liftTheme').textContent = themeOf(lift.level); B.ui.cur = lift.level;
    }
  }
  function hideLiftUI() { const p = $('liftPanel'); if (p && !p.hidden) p.hidden = true; const r = $('liftRide'); if (r && !r.hidden && lift.state === 'idle') r.hidden = true; }
  B.request = (L) => {
    if (!B.ready || lift.state !== 'idle' || L === lift.level || L < 0 || L > TOP) return;
    if (!B.walker || !inCab(B.walker)) return;
    lift.target = L; lift.state = 'closing';
    const p = $('liftPanel'); if (p) p.hidden = true;
    const r = $('liftRide'); if (r) r.hidden = false;
  };
  B.onKey = (code) => {
    if (!B.ready || !B.walker || !inCab(B.walker) || lift.state !== 'idle') return false;
    if (code === 'KeyR') { B.request(Math.min(TOP, lift.level + 1)); return true; }
    if (code === 'KeyF') { B.request(Math.max(0, lift.level - 1)); return true; }
    if (code === 'KeyG') { B.request(0); return true; }
    if (code === 'KeyT') { B.request(TOP); return true; }
    return false;
  };
  const nearestLevel = (y) => { let best = 0; for (let i = 1; i <= TOP; i++) if (Math.abs(LEVEL_Y[i] - y) < Math.abs(LEVEL_Y[best] - y)) best = i; return best; };

  function updateLift(dt, w) {
    const riding = w && inCab(w);
    if (lift.state === 'idle') {
      let want = 0;
      const near = w && B.level !== null && (() => { const [lx, lz] = walkerLocal(w); return Math.hypot(lx - LIFT_DOOR.x, lz - LIFT_DOOR.z) < 2.5; })();
      if (near && B.level !== lift.level) {
        lift.target = B.level; lift.state = lift.door > 0 ? 'closing' : 'moving'; lift.v = 0;
        hooks.toast('Der Aufzug ist unterwegs', levelName(B.level));
      } else if (w && B.level === lift.level && (riding || near)) want = 1;
      lift.door += G.clamp(want - lift.door, -dt * 1.6, dt * 1.6);
    } else if (lift.state === 'closing') {
      lift.door -= dt * 1.5;
      if (lift.door <= 0) { lift.door = 0; lift.state = 'moving'; lift.v = 0; }
    } else if (lift.state === 'moving') {
      const ty = LEVEL_Y[lift.target], d = ty - lift.y, dir = Math.sign(d), ad = Math.abs(d), acc = 3.2, vmax = 15;
      lift.v = Math.min(vmax, lift.v + acc * dt, Math.sqrt(2 * acc * ad) + 0.4);
      const step = lift.v * dt;
      if (step >= ad) {
        lift.y = ty; lift.level = lift.target; lift.state = 'opening'; lift.v = 0;
        if (riding) { B.level = lift.level; hooks.toast(levelName(lift.level) + ' · ' + themeOf(lift.level), B.name); }
      } else lift.y += dir * step;
      if (riding) {
        const n = nearestLevel(lift.y), lbl = levelShort(n), arrow = dir > 0 ? '▲' : '▼';
        if (lift.shownNum !== lbl + arrow) { lift.shownNum = lbl + arrow; drawIndicator(lbl, arrow); const r = $('liftRide'); if (r) r.textContent = arrow + ' ' + levelName(n); }
      }
    } else if (lift.state === 'opening') {
      lift.door += dt * 1.5;
      if (lift.door >= 1) { lift.door = 1; lift.state = 'idle'; drawIndicator(levelShort(lift.level), ''); lift.shownNum = ''; const r = $('liftRide'); if (r) r.hidden = true; }
    }
    cab.position.y = lift.y;
    const e = lift.door * lift.door * (3 - 2 * lift.door);
    for (const leaf of leaves) leaf.position.z = leaf.userData.z0 + leaf.userData.s * e * 0.58;
    if (riding && lift.state === 'idle') showLiftUI(); else if (lift.state === 'idle') hideLiftUI();
  }

  // ---------- Sichtbarkeit innen/aussen ----------
  function setTowerMode(on) {
    if (on === B.towerMode) return;
    B.towerMode = on;
    for (const m of fakes) m.visible = !on;
    for (const m of crownFakes) m.visible = !on;
    for (const m of glassMats) m.opacity = on ? 0.14 : m.userData.op;
  }
  // Zeigt die Etagen (Ausstattung, Boden, Decke) und die angrenzenden Treppenläufe.
  function showLevels(levels) {
    const key = levels.join(',');
    if (key === B.shown) return;
    for (const o of shownObjs) o.visible = false;
    shownObjs.length = 0; B.shown = key;
    const vis = (o) => { o.visible = true; shownObjs.push(o); };
    for (const L of levels) { if (L < 1) continue; vis(buildFloor(L).group); vis(slabFor(L)); if (L < TOP) vis(slabFor(L + 1)); }
    if (!levels.length) return;
    const lo = Math.min(...levels), hi = Math.max(...levels);
    for (let b = Math.max(1, lo - 1); b <= Math.min(TOP - 1, hi); b++) vis(stairFor(b));
  }

  B.update = (dt, w) => {
    if (!root) return;
    B.walker = w;
    if (!w && B.level !== null) B.level = null;
    if (!B.ready) return;
    // Eingangstür
    let wantDoor = 0;
    if (w && (B.level === null || B.level === 0)) { const [lx, lz] = walkerLocal(w); if (Math.hypot(lx - (ENTR.o0 + ENTR.o1) / 2, lz - ENTR.z) < 3.6) wantDoor = 1; }
    B.entrance = G.clamp(B.entrance + G.clamp(wantDoor - B.entrance, -dt * 1.8, dt * 1.8), 0, 1);
    setEntrance(B.entrance);
    updateLift(dt, w);
    const riding = w && inCab(w);
    const inTower = !!w && B.level !== null && (B.level > 0 || (riding && lift.y > GROUND + 0.5));
    setTowerMode(inTower);
    if (!inTower) showLevels([]);
    else if (lift.state === 'moving' && riding) showLevels([]);
    else if (B.stair !== null) showLevels([B.stair, B.stair + 1]);
    else showLevels([riding ? lift.level : B.level]);
    cab.visible = inTower || lift.y < GROUND + 0.5;
    let ambT = 0;
    if (inTower) ambT = 1.15;
    else if (w && B.level === 0) { const [lx, lz] = walkerLocal(w); if (inPoly(lobbyPoly, lx, lz)) ambT = 0.55; }
    B.amb.intensity += (ambT - B.amb.intensity) * Math.min(1, dt * 4);
    if (!w) hideLiftUI();
  };
});
