(window.__parts = window.__parts || []).push(function () {
  const T = window.THREE, G = window.G, D = window.LUZ;
  const ROAD_W = (G.ROAD_W = [12, 10, 8, 6.5, 5, 4.5, 6, 4]);
  const NE = G.near;
  const CH = 300;
  const ck = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);

  function bucketMap() {
    const m = new Map();
    m.at = (key) => { let b = m.get(key); if (!b) { b = { n: 0, cap: 0, p: null, nr: null, u: null, c: null }; m.set(key, b); } return b; };
    return m;
  }
  function grow(b) {
    const cap = Math.max(96, b.cap * 2), re = (a, k) => { const o = new Float32Array(cap * k); if (a) o.set(a); return o; };
    b.p = re(b.p, 3); b.nr = re(b.nr, 3); b.u = re(b.u, 2); b.c = re(b.c, 3); b.cap = cap;
  }
  function V(b, x, y, z, nx, ny, nz, u, v, col) {
    if (b.n === b.cap) grow(b);
    const i = b.n++, i3 = i * 3, i2 = i * 2;
    b.p[i3] = x; b.p[i3 + 1] = y; b.p[i3 + 2] = z; b.nr[i3] = nx; b.nr[i3 + 1] = ny; b.nr[i3 + 2] = nz;
    b.u[i2] = u; b.u[i2 + 1] = v; b.c[i3] = col[0]; b.c[i3 + 1] = col[1]; b.c[i3 + 2] = col[2];
  }
  function flush(map, matFor, parent, cast) {
    for (const [key, b] of map) {
      if (!b.n) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(b.p.slice(0, b.n * 3), 3));
      g.setAttribute('normal', new T.BufferAttribute(b.nr.slice(0, b.n * 3), 3));
      g.setAttribute('uv', new T.BufferAttribute(b.u.slice(0, b.n * 2), 2));
      g.setAttribute('color', new T.BufferAttribute(b.c.slice(0, b.n * 3), 3));
      b.p = b.nr = b.u = b.c = null;
      g.computeBoundingSphere();
      for (const name of ['position', 'normal', 'uv', 'color']) g.attributes[name].onUpload(releaseArray);
      const mesh = new T.Mesh(g, matFor(key.split('|')[0]));
      mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh);
    }
    map.clear();
  }
  // Static world geometry is never read back on the CPU, so free the JS copy once it lives on the GPU.
  function releaseArray() { this.array = new this.array.constructor(0); }
  const hexRGB = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  const WHITE = [1, 1, 1];
  const ptsOf = (arr, s) => { const o = []; for (let k = s; k + 1 < arr.length; k += 2) o.push([arr[k], arr[k + 1]]); return o; };
  function pip(px, pz, poly) {
    let ins = false;
    for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
      const xi = poly[i], zi = poly[i + 1], xj = poly[j], zj = poly[j + 1];
      if (zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) ins = !ins;
    }
    return ins;
  }
  const triangulateRing = (pts) => { try { return T.ShapeUtils.triangulateShape(pts.map((p) => new T.Vector2(p[0], p[1])), []); } catch (e) { return []; } };
  function polyPath(ctx, arr, s) { ctx.beginPath(); ctx.moveTo(arr[s], arr[s + 1]); for (let k = s + 2; k + 1 < arr.length; k += 2) ctx.lineTo(arr[k], arr[k + 1]); ctx.closePath(); }

  G.buildWorld = function (scene, renderer) {
    const world = new T.Group(); scene.add(world);
    const out = {};

    const RS = 5;
    const roadW = (r) => r[3] / 10;
    const waterKind = (i) => (D.waterKind ? D.waterKind[i] : 0);
    const rawH = (x, z) => G.sampleArr(NE, NE.h, x, z);
    {
      const mask = (kind) => {
        const c = G.canvas(NE.nx, NE.nz), x = c.getContext('2d');
        x.setTransform(1 / NE.step, 0, 0, 1 / NE.step, -NE.x0 / NE.step + 0.5, -NE.z0 / NE.step + 0.5);
        x.fillStyle = '#fff'; D.water.forEach((w, i) => { if (w[0] !== -1 && waterKind(i) === kind) { polyPath(x, w, 0); x.fill(); } });
        x.globalCompositeOperation = 'destination-out'; D.water.forEach((w, i) => { if (w[0] === -1 && waterKind(i) === kind) { polyPath(x, w, 1); x.fill(); } });
        return x.getImageData(0, 0, NE.nx, NE.nz).data;
      };
      const lakeD = mask(0), riverD = mask(1);
      const land = new Float32Array(NE.h.length), render = new Float32Array(NE.h.length);
      for (let i = 0; i < NE.h.length; i++) {
        const h = NE.h[i];
        if (lakeD[i * 4 + 3] > 110) { land[i] = 0.8; render[i] = Math.min(h, -4); }
        else if (riverD[i * 4 + 3] > 110) { land[i] = h - 0.4; render[i] = h - 2.8; }
        else { land[i] = h; render[i] = h; }
      }
      NE.land = land; NE.render = render;
    }

    {
      const R = (r) => r.map((v) => Math.round(v / NE.step));
      const nb = G.canvas(NE.nx, NE.nz), nx = nb.getContext('2d');
      nx.setTransform(1 / NE.step, 0, 0, 1 / NE.step, -NE.x0 / NE.step + 0.5, -NE.z0 / NE.step + 0.5);
      nx.strokeStyle = '#fff'; nx.lineCap = 'round'; nx.lineJoin = 'round';
      for (const r of D.roads) { if (r[2] !== 0 || r[0] === 6) continue; nx.lineWidth = roadW(r) + 8; nx.beginPath(); nx.moveTo(r[5], r[6]); for (let k = 7; k + 1 < r.length; k += 2) nx.lineTo(r[k], r[k + 1]); nx.stroke(); }
      const busy = nx.getImageData(0, 0, NE.nx, NE.nz).data;
      const decks = (out.decks = []);
      const addDeck = (pts, w) => {
        const cum = [0]; for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
        const total = cum[cum.length - 1]; if (total < 6) return;
        const hA = G.sampleArr(NE, NE.land, pts[0][0], pts[0][1]), hB = G.sampleArr(NE, NE.land, pts[pts.length - 1][0], pts[pts.length - 1][1]);
        const deckAt = (s) => hA + (hB - hA) * (s / total);
        const Rr = w / 2 + 15;
        const edits = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
          const [i0, j0] = R([Math.min(a[0], b[0]) - Rr - NE.x0, Math.min(a[1], b[1]) - Rr - NE.z0]), [i1, j1] = R([Math.max(a[0], b[0]) + Rr - NE.x0, Math.max(a[1], b[1]) + Rr - NE.z0]);
          for (let j = Math.max(0, j0); j <= Math.min(NE.nz - 1, j1); j++) for (let ii = Math.max(0, i0); ii <= Math.min(NE.nx - 1, i1); ii++) {
            const k = j * NE.nx + ii; if (busy[k * 4 + 3] > 40) continue;
            const px = NE.x0 + ii * NE.step, pz = NE.z0 + j * NE.step;
            const t = G.clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L2, 0, 1);
            const d = Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); if (d > Rr) continue;
            edits.push([k, d, deckAt(cum[i] + t * (cum[i + 1] - cum[i]))]);
          }
        }
        const best = new Map(); for (const e of edits) { const o = best.get(e[0]); if (!o || e[1] < o[1]) best.set(e[0], e); }
        for (const [k, e] of best) NE.land[k] = e[2];
        decks.push({ pts, cum, total, w, deckAt });
      };
      for (const r of D.roads) if (r[2] === 1) addDeck(ptsOf(r, RS), r[0] === 7 ? 4.2 : roadW(r));
      for (const r of D.rails || []) if (r[0] === 1) addDeck(ptsOf(r, 1), 4.5);
      const DH = 40, hash = new Map();
      decks.forEach((dk) => {
        const m = dk.w / 2 + 2;
        for (let i = 0; i < dk.pts.length - 1; i++) {
          const a = dk.pts[i], b = dk.pts[i + 1];
          for (let gz = Math.floor((Math.min(a[1], b[1]) - m) / DH); gz <= Math.floor((Math.max(a[1], b[1]) + m) / DH); gz++)
            for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / DH); gx <= Math.floor((Math.max(a[0], b[0]) + m) / DH); gx++) {
              const key = gx + ',' + gz; if (!hash.has(key)) hash.set(key, []); hash.get(key).push([dk, i]);
            }
        }
      });
      G.deckAt = (x, z) => {
        const list = hash.get(Math.floor(x / DH) + ',' + Math.floor(z / DH)); if (!list) return null;
        let best = null, bd = 1e9;
        for (const [dk, i] of list) {
          const a = dk.pts[i], b = dk.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
          const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
          if (d < dk.w / 2 + 1.5 && d < bd) { bd = d; best = dk.deckAt(dk.cum[i] + t * (dk.cum[i + 1] - dk.cum[i])); }
        }
        return best;
      };
      G.surfaceY = (x, z, ref) => {
        const g = G.groundY(x, z), d = G.deckAt(x, z);
        if (d === null) return g;
        return ref === undefined || ref > d - 2.5 ? d : g;
      };
    }

    const CB = (out.CB = { x0: -5320, z0: -5040, x1: 2440, z1: 1840, res: 1.25 });
    CB.w = CB.x1 - CB.x0; CB.h = CB.z1 - CB.z0; CB.nx = Math.ceil(CB.w / CB.res); CB.nz = Math.ceil(CB.h / CB.res);
    const cellData = new Uint8Array(CB.nx * CB.nz);
    {
      const bbox = (arr, s) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = s; k + 1 < arr.length; k += 2) { a = Math.min(a, arr[k]); b = Math.min(b, arr[k + 1]); c = Math.max(c, arr[k]); d = Math.max(d, arr[k + 1]); } return [a, b, c, d]; };
      const items = (list, s) => list.map((it) => [it, bbox(it, s)]);
      const wI = D.water.map((w, i) => [w, bbox(w, w[0] === -1 ? 1 : 0)]), bI = items(D.buildings, 5), rI = items(D.roads.filter((r) => r[2] !== 2), RS);
      const TS = 2048, c = G.canvas(TS, TS), x = c.getContext('2d');
      for (let ty = 0; ty < CB.nz; ty += TS) for (let tx = 0; tx < CB.nx; tx += TS) {
        const tw = Math.min(TS, CB.nx - tx), th = Math.min(TS, CB.nz - ty);
        const wx0 = CB.x0 + tx * CB.res, wz0 = CB.z0 + ty * CB.res, wx1 = wx0 + tw * CB.res, wz1 = wz0 + th * CB.res;
        const vis = (bb) => bb[2] > wx0 - 20 && bb[0] < wx1 + 20 && bb[3] > wz0 - 20 && bb[1] < wz1 + 20;
        x.globalCompositeOperation = 'source-over'; x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = '#ff0000'; x.fillRect(0, 0, TS, TS);
        x.setTransform(1 / CB.res, 0, 0, 1 / CB.res, -wx0 / CB.res, -wz0 / CB.res);
        x.fillStyle = '#0000ff'; for (const [w, bb] of wI) if (w[0] !== -1 && vis(bb)) { polyPath(x, w, 0); x.fill(); }
        x.fillStyle = '#ff0000'; for (const [w, bb] of wI) if (w[0] === -1 && vis(bb)) { polyPath(x, w, 1); x.fill(); }
        x.fillStyle = '#000000'; for (const [b, bb] of bI) if (vis(bb)) { polyPath(x, b, 5); x.fill(); }
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#ffff00'; x.lineCap = 'round'; x.lineJoin = 'round';
        for (const [r, bb] of rI) { if (!vis(bb)) continue; x.lineWidth = r[0] === 7 ? 3.6 : roadW(r); x.beginPath(); x.moveTo(r[RS], r[RS + 1]); for (let k = RS + 2; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke(); }
        const d = x.getImageData(0, 0, tw, th).data;
        for (let j = 0; j < th; j++) { let o = (ty + j) * CB.nx + tx, k = j * tw * 4; for (let i = 0; i < tw; i++, o++, k += 4) cellData[o] = d[k] < 128 ? (d[k + 2] >= 128 ? 3 : 0) : d[k + 1] > 128 ? 2 : 1; }
      }
    }
    const cellIdx = (x, z) => { const ix = Math.floor((x - CB.x0) / CB.res), iz = Math.floor((z - CB.z0) / CB.res); return ix < 0 || iz < 0 || ix >= CB.nx || iz >= CB.nz ? -1 : iz * CB.nx + ix; };
    G.cell = (x, z) => { const i = cellIdx(x, z); if (i < 0) return 0; const v = cellData[i]; return v === 3 ? 0 : v; };
    G.camBlock = (x, z) => { const i = cellIdx(x, z); return i >= 0 && cellData[i] === 0; };
    const block = (x, z, r) => { const ix0 = Math.floor((x - CB.x0) / CB.res), iz0 = Math.floor((z - CB.z0) / CB.res); for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const ix = ix0 + dx, iz = iz0 + dz; if (ix >= 0 && iz >= 0 && ix < CB.nx && iz < CB.nz) cellData[iz * CB.nx + ix] = 0; } };

    const bInfo = [];
    for (let bi = 0; bi < D.buildings.length; bi++) {
      const b = D.buildings[bi], pts = ptsOf(b, 5); if (pts.length < 3) { bInfo.push(null); continue; }
      let a = 0, cx = 0, cz = 0;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; cx += p[0]; cz += p[1]; }
      bInfo.push({ pts, area: a / 2, A: Math.abs(a / 2), cx: cx / pts.length, cz: cz / pts.length });
    }

    {
      const S = 4096, gx0 = NE.x0, gz0 = NE.z0, gw = NE.x1 - NE.x0, gh = NE.z1 - NE.z0;
      const c = G.canvas(S, S), x = c.getContext('2d');
      const sx = S / gw, sz = S / gh;
      x.setTransform(sx, 0, 0, sz, -gx0 * sx, -gz0 * sz);
      x.fillStyle = '#6a7141'; x.fillRect(gx0, gz0, gw, gh);
      for (let i = 0; i < 2600; i++) { const r = 20 + G.hash(i * 3.3) * 120; x.fillStyle = `rgba(${90 + G.hash(i) * 60},${95 + G.hash(i * 1.7) * 50},${50 + G.hash(i * 2.9) * 30},0.25)`; x.beginPath(); x.arc(gx0 + G.hash(i * 5.1) * gw, gz0 + G.hash(i * 7.7) * gh, r, 0, 7); x.fill(); }
      const layer = (size, draw) => { const lc = G.canvas(size, size), lx = lc.getContext('2d'); const ls = size / gw, lz = size / gh; lx.setTransform(ls, 0, 0, lz, -gx0 * ls, -gz0 * lz); draw(lx); return lc; };
      const urban = layer(1024, (lx) => { lx.fillStyle = '#8c887d'; for (const bi of bInfo) if (bi) { lx.beginPath(); lx.arc(bi.cx, bi.cz, Math.sqrt(bi.A) * 0.65 + 15, 0, 7); lx.fill(); } });
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'blur(10px)'; x.drawImage(urban, 0, 0, S, S); x.restore();
      const FIELD_COL = ['#5f7d37', '#7b8143', '#4c7f36', '#6f685c'];
      for (const f of D.fields || []) { x.fillStyle = FIELD_COL[f[0]] || FIELD_COL[0]; polyPath(x, f, 1); x.fill(); }
      x.fillStyle = '#5a7535'; for (const p of D.parks) { polyPath(x, p, 0); x.fill(); }
      x.fillStyle = '#2d4021'; for (const f of D.forests) { polyPath(x, f, 0); x.fill(); }
      x.strokeStyle = 'rgba(92,86,78,0.9)'; x.lineCap = 'round';
      for (const r of D.rails || []) { x.lineWidth = 4.5; x.beginPath(); x.moveTo(r[1], r[2]); for (let k = 3; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke(); }
      const ao = layer(2048, (lx) => { lx.fillStyle = 'rgba(25,22,18,0.6)'; for (const b of D.buildings) { polyPath(lx, b, 5); lx.fill(); } });
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'blur(3px)'; x.drawImage(ao, 0, 0, S, S); x.restore();
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = G.maxAniso; tex.generateMipmaps = true;

      const nx = NE.nx, nz = NE.nz, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i; pos[k * 3] = NE.x0 + i * NE.step; pos[k * 3 + 1] = NE.render[k]; pos[k * 3 + 2] = NE.z0 + j * NE.step;
        uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = 1 - j / (nz - 1);
      }
      const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let n = 0;
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c2 = a + nx, d = c2 + 1; idx[n++] = a; idx[n++] = c2; idx[n++] = b; idx[n++] = b; idx[n++] = c2; idx[n++] = d; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
      const detail = G.tex('grass.jpg');
      const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.96 });
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.detailMap = { value: detail };
        sh.vertexShader = 'varying vec2 vWXZ;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
        sh.fragmentShader = 'uniform sampler2D detailMap;\nvarying vec2 vWXZ;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          vec3 dt = texture2D(detailMap, vWXZ * 0.22).rgb * 0.6 + texture2D(detailMap, vWXZ * 0.051).rgb * 0.4;
          float dl = dot(dt, vec3(0.333));
          diffuseColor.rgb *= 0.5 + dl * 1.35;`);
      };
      const mesh = new T.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = true; world.add(mesh);
      out.groundTex = tex;
    }

    {
      const F = G.far, nx = F.nx, nz = F.nz, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
      let lakeMask = null;
      if (D.lake && D.lake.length) {
        const c = G.canvas(nx, nz), x = c.getContext('2d');
        x.setTransform(1 / F.step, 0, 0, 1 / F.step, -F.x0 / F.step + 0.5, -F.z0 / F.step + 0.5);
        x.fillStyle = '#fff'; for (const r of D.lake) if (r[0] !== -1) { polyPath(x, r, 0); x.fill(); }
        x.globalCompositeOperation = 'destination-out'; for (const r of D.lake) if (r[0] === -1) { polyPath(x, r, 1); x.fill(); }
        lakeMask = x.getImageData(0, 0, nx, nz).data;
      }
      const isLake = (k, h) => (lakeMask ? lakeMask[k * 4 + 3] > 60 : h < 0.8);
      const hAt = (i, j) => F.h[G.clamp(j, 0, nz - 1) * nx + G.clamp(i, 0, nx - 1)];
      const cMeadow = new T.Color(0x5d6b34), cMeadow2 = new T.Color(0x7a7a44), cForest = new T.Color(0x24341b), cRock = new T.Color(0x77716a), cSnow = new T.Color(0xeef2f6), tmp = new T.Color();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, x = F.x0 + i * F.step, z = F.z0 + j * F.step;
        let h = F.h[k];
        const slope = Math.hypot(hAt(i + 1, j) - hAt(i - 1, j), hAt(i, j + 1) - hAt(i, j - 1)) / (2 * F.step);
        if (G.inNear(x, z, 30)) h = G.renderY(x, z) - 1.5;
        else if (isLake(k, h)) h = Math.min(h, -6);
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
        const fn = G.fbm(x * 0.0009, z * 0.0009);
        tmp.copy(cMeadow).lerp(cMeadow2, G.fbm(x * 0.003 + 9, z * 0.003));
        if (fn > 0.5 && h < 1350) tmp.lerp(cForest, G.clamp((fn - 0.5) * 6, 0, 1));
        if (slope > 0.55 || h > 1500) tmp.lerp(cRock, G.clamp(Math.max((slope - 0.55) * 3, (h - 1500) / 200), 0, 1));
        const snowLine = 1250 + G.fbm(x * 0.002, z * 0.002) * 260;
        if (h > snowLine && slope < 1.1) tmp.lerp(cSnow, G.clamp((h - snowLine) / 140, 0, 1) * (slope > 0.8 ? 0.5 : 1));
        col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
      }
      const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let n = 0;
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c2 = a + nx, d = c2 + 1; idx[n++] = a; idx[n++] = c2; idx[n++] = b; idx[n++] = b; idx[n++] = c2; idx[n++] = d; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
      const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 })); mesh.receiveShadow = true; world.add(mesh);
    }

    {
      const { Water } = window.ADDONS;
      const normals = G.tex('waternormals.jpg', false);
      let lakeGeo;
      if (D.lake && D.lake.length) {
        const toV = (r, s) => { const o = []; for (let k = s; k + 1 < r.length; k += 2) o.push(new T.Vector2(r[k], -r[k + 1])); return o; };
        const holes = D.lake.filter((r) => r[0] === -1).map((r) => new T.Path(toV(r, 1)));
        const shapes = D.lake.filter((r) => r[0] !== -1).map((r) => { const s = new T.Shape(toV(r, 0)); s.holes = holes; return s; });
        lakeGeo = new T.ShapeGeometry(shapes);
      } else lakeGeo = new T.PlaneGeometry(70000, 70000);
      const water = new Water(lakeGeo, {
        textureWidth: 1024, textureHeight: 1024, waterNormals: normals, sunDirection: new T.Vector3(0, 1, 0),
        sunColor: 0xffe7c4, waterColor: 0x0d3442, distortionScale: 1.6, fog: true,
      });
      water.rotation.x = -Math.PI / 2; water.position.y = 0;
      water.material.uniforms.size.value = 2.2;
      world.add(water); out.water = water;

      const rn = new T.TextureLoader(G.manager).load('./tex/waternormals.jpg'); rn.wrapS = rn.wrapT = T.RepeatWrapping;
      const riverMat = (out.riverMat = new T.MeshStandardMaterial({ color: 0x24525a, roughness: 0.12, metalness: 0.35, normalMap: rn, normalScale: new T.Vector2(0.35, 0.35), transparent: true, opacity: 0.93, side: T.DoubleSide }));
      const P = [], U = [], I = [];
      D.water.forEach((w, wi) => {
        if (w[0] === -1 || waterKind(wi) === 0) return;
        const pts = ptsOf(w, 0); if (pts.length < 3) return;
        const tris = triangulateRing(pts); if (!tris.length) return;
        const base = P.length / 3;
        for (const p of pts) {
          let m = 1e9; for (let dz = -8; dz <= 8; dz += 8) for (let dx = -8; dx <= 8; dx += 8) m = Math.min(m, rawH(p[0] + dx, p[1] + dz));
          P.push(p[0], m - 0.35, p[1]); U.push(p[0] * 0.04, p[1] * 0.04);
        }
        for (const t of tris) I.push(base + t[0], base + t[2], base + t[1]);
      });
      if (P.length) {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
        const nrmA = g.attributes.normal; for (let i = 0; i < nrmA.count; i++) if (nrmA.getY(i) < 0) nrmA.setXYZ(i, -nrmA.getX(i), -nrmA.getY(i), -nrmA.getZ(i));
        const rm = new T.Mesh(g, riverMat); rm.receiveShadow = true; rm.renderOrder = 1;
        rm.onBeforeRender = () => { const t = performance.now() * 0.00003; rn.offset.set(t * 0.6, t); };
        world.add(rm);
      }
    }

    const asph = G.antiTile(new T.MeshStandardMaterial({ name: 'asph', map: G.tex('asphalt.jpg'), roughness: 0.88, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const side = G.antiTile(new T.MeshStandardMaterial({ name: 'side', map: G.tex('sidewalk.jpg'), roughness: 0.9, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    const cobble = G.antiTile(new T.MeshStandardMaterial({ name: 'cobble', map: G.tex('cobble.jpg'), roughness: 0.85, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    const wood = new T.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.85, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const mark = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const roadMats = { asph, side, cobble, wood, mark };
    const RB = bucketMap();
    const KB = bucketMap();
    const OT = G.ll(47.0518, 8.3045), CEN = G.ll(47.0505, 8.308);
    const nrm = new T.Vector3();
    const subdiv = (pts, maxL) => { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / maxL)); for (let k = 1; k <= n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } return o; };
    let curY = null;
    const deckOrGround = (x, z) => { const d = G.deckAt(x, z); return d === null ? G.groundY(x, z) : d; };
    const gv = (b, x, z, yOff, uvs, col) => { const y = (curY ? curY(x, z) : G.groundY(x, z)) + yOff; if (curY) nrm.set(0, 1, 0); else G.groundN(x, z, nrm); V(b, x, y, z, nrm.x, nrm.y, nrm.z, x * uvs, z * uvs, col); };
    function vstrip(key, pts, off, yAt, h0, h1, col) {
      const s = Math.sign(off) || 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        const nx = -tz, nz = tx, ax = a[0] + nx * off, az = a[1] + nz * off, bx = b[0] + nx * off, bz = b[1] + nz * off;
        const ya = yAt(a[0], a[1]), yb = yAt(b[0], b[1]), bk = KB.at(key + '|' + ck(a[0], a[1]));
        for (const p of [[ax, ya + h0, az], [bx, yb + h0, bz], [bx, yb + h1, bz], [ax, ya + h0, az], [bx, yb + h1, bz], [ax, ya + h1, az]]) V(bk, p[0], p[1], p[2], nx * s, 0, nz * s, (p[0] * tx + p[2] * tz) / 3, p[1] / 3, col);
      }
    }
    function ribbon(mat, pts, w, yOff, uvs, col = WHITE) {
      const n = pts.length, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const hw = w / 2; L.push([p[0] - tz * hw, p[1] + tx * hw]); R.push([p[0] + tz * hw, p[1] - tx * hw]);
      }
      for (let i = 0; i < n - 1; i++) {
        const b = RB.at(mat + '|' + ck(pts[i][0], pts[i][1]));
        gv(b, L[i][0], L[i][1], yOff, uvs, col); gv(b, R[i + 1][0], R[i + 1][1], yOff, uvs, col); gv(b, R[i][0], R[i][1], yOff, uvs, col);
        gv(b, L[i][0], L[i][1], yOff, uvs, col); gv(b, L[i + 1][0], L[i + 1][1], yOff, uvs, col); gv(b, R[i + 1][0], R[i + 1][1], yOff, uvs, col);
      }
    }
    function disc(mat, p, r, yOff, uvs, col = WHITE) {
      const b = RB.at(mat + '|' + ck(p[0], p[1])), N = 14;
      for (let k = 0; k < N; k++) {
        const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
        gv(b, p[0], p[1], yOff, uvs, col); gv(b, p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r, yOff, uvs, col); gv(b, p[0] + Math.cos(a0) * r, p[1] + Math.sin(a0) * r, yOff, uvs, col);
      }
    }
    function lineRange(pts, cum, d0, d1, off, w, col, yOff = 0.16, step = 2.5) {
      let i = 0;
      const P = (d) => { while (i < pts.length - 2 && cum[i + 1] < d) i++; const a = pts[i], b = pts[i + 1], sl = cum[i + 1] - cum[i] || 1, t = (d - cum[i]) / sl; const tx = (b[0] - a[0]) / sl, tz = (b[1] - a[1]) / sl; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, tz]; };
      for (let s = d0; s < d1 - 0.01; s += step) {
        const s1 = Math.min(d1, s + step), A = P(s), B = P(s1);
        const q = (p, o) => [p[0] - p[3] * o, p[1] + p[2] * o];
        const a1 = q(A, off - w / 2), a2 = q(A, off + w / 2), b1 = q(B, off - w / 2), b2 = q(B, off + w / 2);
        const bk = RB.at('mark|' + ck(A[0], A[1]));
        gv(bk, a1[0], a1[1], yOff, 0, col); gv(bk, a2[0], a2[1], yOff, 0, col); gv(bk, b2[0], b2[1], yOff, 0, col);
        gv(bk, a1[0], a1[1], yOff, 0, col); gv(bk, b2[0], b2[1], yOff, 0, col); gv(bk, b1[0], b1[1], yOff, 0, col);
      }
    }
    const cumOf = (pts) => { const cum = [0]; for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])); return cum; };
    const WL = [0.92, 0.92, 0.9], YL = [0.95, 0.72, 0.05];
    function markings(pts, rd, seed) {
      const { type, w, lanes } = rd;
      const cum = cumOf(pts);
      const total = cum[cum.length - 1], trim = type >= 8 ? 1 : 9; if (total < 2 * trim + 4) return;
      const solid = (off, lw = 0.15) => lineRange(pts, cum, trim, total - trim, off, lw, WL);
      const dashed = (off, on = 3, period = 9) => { for (let d = trim; d < total - trim; d += period) lineRange(pts, cum, d, Math.min(d + on, total - trim), off, 0.15, WL); };
      if (rd.oneway) {
        const ext = type === 8 ? 2.8 : type === 9 ? 1.6 : 0.6;
        const lw = Math.max(2.5, (w - ext) / lanes), left = -w / 2 + (type >= 8 ? 0.5 : 0.3);
        if (type >= 8 || type <= 2) { solid(left, type >= 8 ? 0.2 : 0.15); solid(Math.min(w / 2 - 0.3, left + lanes * lw), type >= 8 ? 0.25 : 0.15); }
        for (let k = 1; k < lanes; k++) dashed(left + k * lw, type >= 8 ? 6 : 3, type >= 8 ? 18 : 9);
        return;
      }
      const lw = w / Math.max(2, lanes);
      if (lanes >= 4) { solid(-0.14, 0.12); solid(0.14, 0.12); for (let k = 1; k < lanes / 2; k++) { dashed(-k * lw); dashed(k * lw); } }
      else dashed(0);
      if (type <= 2) { solid(-(w / 2 - 0.35), 0.15); solid(w / 2 - 0.35, 0.15); }
      if (total > 45 && !rd.roundabout) for (const [k, d0] of [[1, 3.5], [2, total - 7.5]]) {
        if (G.hash(seed * 3.7 + k) > 0.45) continue;
        for (let o = -w / 2 + 0.6; o < w / 2 - 0.5; o += 1.0) lineRange(pts, cum, d0, d0 + 4, o + 0.25, 0.5, YL);
      }
    }

    const roads = (out.roads = []);
    const segs = new Map(); const SC = 40;
    const graph = new Map(); const gk = (p) => Math.round(p[0]) + ',' + Math.round(p[1]);
    const drivable = (t) => t <= 4 || t >= 8;
    const guardC = [0.78, 0.8, 0.83];
    D.roads.forEach((r, ri) => {
      const type = r[0], name = r[1], flag = r[2]; if (flag === 2) return;
      const pts = ptsOf(r, RS); if (pts.length < 2) return;
      const w = roadW(r), meta = r[4];
      const rd = { type, w, oneway: (meta & 1) === 1, roundabout: (meta & 2) === 2, noSide: (meta & 4) === 4, lanes: Math.max(1, meta >> 3) };
      const sp = subdiv(pts, type === 5 ? 7 : 5);
      const bridge = flag === 1;
      curY = bridge ? deckOrGround : null;
      const old = Math.hypot(pts[0][0] - OT[0], pts[0][1] - OT[1]) < 330;
      if (type <= 4 && !rd.noSide) { const ww = w + 4; ribbon('side', sp, ww, 0.09, 0.28); disc('side', sp[0], ww / 2, 0.09, 0.28); disc('side', sp[sp.length - 1], ww / 2, 0.09, 0.28); }
      const surf = type === 7 ? 'wood' : type === 6 || (old && type >= 3 && type <= 5) ? 'cobble' : 'asph';
      const asphaltTone = (type >= 8 ? 0.68 : 0.76) + G.hash(ri) * 0.08; const tint = surf === 'asph' ? [asphaltTone, asphaltTone, asphaltTone * 1.02] : WHITE;
      const sw = type === 7 ? 4.2 : w, uvs = surf === 'cobble' ? 0.35 : 0.14;
      ribbon(surf, sp, sw, 0.13, uvs, tint);
      if (type !== 7) { disc(surf, sp[0], sw / 2, 0.13, uvs, tint); disc(surf, sp[sp.length - 1], sw / 2, 0.13, uvs, tint); }
      if ((type <= 2 || type >= 8) && !old) markings(sp, rd, ri);
      if (type >= 8 && !bridge) { const yA = (x, z) => G.groundY(x, z); vstrip('guard', sp, -(w / 2 + 0.35), yA, 0.45, 0.85, guardC); vstrip('guard', sp, w / 2 + 0.35, yA, 0.45, 0.85, guardC); }
      curY = null;
      const road = { type, name, w, pts, idx: roads.length, bridge, oneway: rd.oneway, lanes: rd.lanes };
      roads.push(road);
      if (drivable(type)) for (const [p, start] of [[pts[0], true], [pts[pts.length - 1], false]]) { const k = gk(p); if (!graph.has(k)) graph.set(k, []); graph.get(k).push({ road: road.idx, start }); }
      if (name >= 0) for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], key = Math.floor((a[0] + b[0]) / 2 / SC) + ',' + Math.floor((a[1] + b[1]) / 2 / SC);
        if (!segs.has(key)) segs.set(key, []); segs.get(key).push([a[0], a[1], b[0], b[1], name]);
      }
      if (type === 7) kapell(sp);
    });
    out.graph = graph; out.gk = gk; out.segs = segs; out.SC = SC;

    {
      const conc = [0.74, 0.72, 0.69], concD = [0.52, 0.51, 0.49];
      for (const dk of out.decks) {
        const sp = subdiv(dk.pts, 4), cum = cumOf(sp), scale = dk.total / (cum[cum.length - 1] || 1);
        const yAt = (i) => dk.deckAt(cum[i] * scale);
        let gap = 0; for (let i = 0; i < sp.length; i++) gap = Math.max(gap, yAt(i) - G.renderY(sp[i][0], sp[i][1]));
        if (gap < 1.6) continue;
        const hw = dk.w / 2 + 0.3, idxOf = new Map(sp.map((p, i) => [p, i]));
        const yFn = (x, z) => { const d = G.deckAt(x, z); return d === null ? G.groundY(x, z) : d; };
        vstrip('flat', sp, -hw, yFn, -1.1, 0.95, conc); vstrip('flat', sp, hw, yFn, -1.1, 0.95, conc);
        for (let i = 0; i < sp.length - 1; i++) {
          const a = sp[i], b = sp[i + 1]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
          const nx = -tz, nz = tx, ya = yAt(idxOf.get(a)) - 1.1, yb = yAt(idxOf.get(b)) - 1.1, bk = KB.at('flat|' + ck(a[0], a[1]));
          const p1 = [a[0] - nx * hw, ya, a[1] - nz * hw], p2 = [a[0] + nx * hw, ya, a[1] + nz * hw], p3 = [b[0] + nx * hw, yb, b[1] + nz * hw], p4 = [b[0] - nx * hw, yb, b[1] - nz * hw];
          for (const p of [p1, p3, p2, p1, p4, p3]) V(bk, p[0], p[1], p[2], 0, -1, 0, p[0] / 3, p[2] / 3, concD);
        }
        for (let s = 14; s < dk.total - 8; s += 26) {
          let i = 0; while (i < sp.length - 2 && cum[i + 1] * scale < s) i++;
          const a = sp[i], b = sp[i + 1], top = dk.deckAt(s) - 1.1, bot = G.renderY(a[0], a[1]) - 1;
          if (top - bot < 2.6) continue;
          let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
          const nx = -tz, nz = tx, pw = Math.min(dk.w * 0.32, 4), pd = 0.75, bk = KB.at('flat|' + ck(a[0], a[1]));
          const C = [[-pw, -pd], [pw, -pd], [pw, pd], [-pw, pd]].map(([u, v]) => [a[0] + nx * u + tx * v, a[1] + nz * u + tz * v]);
          for (let k = 0; k < 4; k++) {
            const p = C[k], q = C[(k + 1) % 4], ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez) || 1, fn = [ez / el, 0, -ex / el];
            for (const v of [[p[0], bot, p[1]], [q[0], bot, q[1]], [q[0], top, q[1]], [p[0], bot, p[1]], [q[0], top, q[1]], [p[0], top, p[1]]]) V(bk, v[0], v[1], v[2], fn[0], fn[1], fn[2], (v[0] * tx + v[2] * tz) / 3, v[1] / 3, conc);
          }
        }
      }
    }

    {
      const ballast = [0.56, 0.52, 0.47], steel = [0.42, 0.4, 0.38], sleeper = [0.38, 0.33, 0.28];
      for (const r of D.rails || []) {
        const pts = ptsOf(r, 1); if (pts.length < 2) continue;
        const sp = subdiv(pts, 6); curY = r[0] === 1 ? deckOrGround : null;
        ribbon('side', sp, 3.4, 0.07, 0.3, ballast);
        const cum = cumOf(sp), total = cum[cum.length - 1];
        lineRange(sp, cum, 0, total, 0, 2.5, sleeper, 0.1, 5);
        lineRange(sp, cum, 0, total, -0.72, 0.09, steel, 0.2, 5);
        lineRange(sp, cum, 0, total, 0.72, 0.09, steel, 0.2, 5);
        curY = null;
      }
    }

    function kapell(sp) {
      const roofC = hexRGB(0x7d3b2a), woodC = hexRGB(0x5a3a22);
      for (let i = 0; i < sp.length - 1; i++) {
        const a = sp[i], b = sp[i + 1]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        const nx = -tz, nz = tx, ya = G.groundY(a[0], a[1]) + 0.13, yb = G.groundY(b[0], b[1]) + 0.13;
        const bk = KB.at('roof|' + ck(a[0], a[1]));
        for (const s of [-1, 1]) {
          const e0 = [a[0] + nx * 2.5 * s, ya + 2.9, a[1] + nz * 2.5 * s], e1 = [b[0] + nx * 2.5 * s, yb + 2.9, b[1] + nz * 2.5 * s];
          const r0 = [a[0], ya + 4.1, a[1]], r1 = [b[0], yb + 4.1, b[1]];
          const n = [nx * s * 0.7, 0.7, nz * s * 0.7];
          for (const p of [e0, e1, r1, e0, r1, r0]) V(bk, p[0], p[1], p[2], n[0], n[1], n[2], (p[0] * tx + p[2] * tz) / 3, p[1] / 3 + s, roofC);
          const rb = KB.at('woodb|' + ck(a[0], a[1]));
          const q0 = [a[0] + nx * 2.05 * s, ya, a[1] + nz * 2.05 * s], q1 = [b[0] + nx * 2.05 * s, yb, b[1] + nz * 2.05 * s];
          for (const p of [[q0[0], q0[1], q0[2]], [q1[0], q1[1], q1[2]], [q1[0], q1[1] + 1.0, q1[2]], [q0[0], q0[1], q0[2]], [q1[0], q1[1] + 1.0, q1[2]], [q0[0], q0[1] + 1.0, q0[2]]]) V(rb, p[0], p[1], p[2], nx * s, 0, nz * s, 0, 0, woodC);
          if (i % 1 === 0) for (const p of [q0]) {
            const pw = 0.12, cx = p[0], cz = p[2];
            const quad = (x0, z0, x1, z1) => { for (const v of [[x0, ya, z0], [x1, ya, z1], [x1, ya + 2.95, z1], [x0, ya, z0], [x1, ya + 2.95, z1], [x0, ya + 2.95, z0]]) V(rb, v[0], v[1], v[2], nx * s, 0, nz * s, 0, 0, woodC); };
            quad(cx - tx * pw, cz - tz * pw, cx + tx * pw, cz + tz * pw);
          }
        }
      }
    }

    const facM = {
      old: G.facadeGlow(new T.MeshStandardMaterial({ map: G.tex('facade_old.jpg'), vertexColors: true, roughness: 0.88, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      classic: G.facadeGlow(new T.MeshStandardMaterial({ map: G.tex('facade_classic.jpg'), vertexColors: true, roughness: 0.85, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      modern: G.facadeGlow(new T.MeshStandardMaterial({ map: G.tex('facade_modern.jpg'), vertexColors: true, roughness: 0.6, metalness: 0.05, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      shop: G.facadeGlow(new T.MeshStandardMaterial({ map: G.tex('shop.jpg'), vertexColors: true, roughness: 0.6, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), true),
      roof: G.antiTile(new T.MeshStandardMaterial({ name: 'roof', map: G.tex('roof.jpg'), vertexColors: true, roughness: 0.8, side: T.DoubleSide })),
      flat: G.antiTile(new T.MeshStandardMaterial({ name: 'flat', map: G.tex('sidewalk.jpg'), color: 0x8a8885, vertexColors: true, roughness: 0.95, side: T.DoubleSide })),
      woodb: wood,
      guard: new T.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 0.7, roughness: 0.35, vertexColors: true, side: T.DoubleSide }),
    };
    for (const k of ['old', 'classic', 'modern', 'shop']) facM[k].emissiveMap = null;
    const PAL = {
      old: [0xf3e9d2, 0xefd9a8, 0xe8c39a, 0xf2d5c4, 0xdfe6e3, 0xf4f1ea, 0xe9d8b0, 0xd9b99b, 0xc9d6c1, 0xf0c9a8],
      classic: [0xefe3c6, 0xe6d6b5, 0xf1ead8, 0xd8c7a6, 0xf3eee4],
      modern: [0xe8e8e6, 0xd8d8d4, 0xcfcac0, 0xe2ddd2, 0xbfc4c6, 0xd6d0c4],
      roof: [0x9c4a32, 0x8a3f2b, 0xa65a3c, 0x7a3a28, 0x6b6a68, 0x8d5b45, 0x5e5b58],
    };
    const BB = bucketMap();
    const quadV = (b, p0, p1, p2, p3, n, uv, c0, c1) => { const P = [p0, p1, p2, p0, p2, p3], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]], C = [c0, c0, c1, c0, c1, c1]; for (let i = 0; i < 6; i++) V(b, P[i][0], P[i][1], P[i][2], n[0], n[1], n[2], U[i][0], U[i][1], C[i]); };
    const tri = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
    function face(b, verts, uvs, col, cx, cz) {
      e1.set(verts[1][0] - verts[0][0], verts[1][1] - verts[0][1], verts[1][2] - verts[0][2]);
      e2.set(verts[2][0] - verts[0][0], verts[2][1] - verts[0][1], verts[2][2] - verts[0][2]);
      tri.crossVectors(e1, e2).normalize();
      if (Math.abs(tri.y) > 0.05) { if (tri.y < 0) tri.negate(); }
      else { let mx = 0, mz = 0; for (const v of verts) { mx += v[0]; mz += v[2]; } mx /= verts.length; mz /= verts.length; if (tri.x * (mx - cx) + tri.z * (mz - cz) < 0) tri.negate(); }
      for (let i = 1; i < verts.length - 1; i++) for (const k of [0, i, i + 1]) V(b, verts[k][0], verts[k][1], verts[k][2], tri.x, tri.y, tri.z, uvs[k][0], uvs[k][1], col);
    }
    function obbOf(pts) {
      let best = null;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length]; let ux = b[0] - a[0], uz = b[1] - a[1]; const L = Math.hypot(ux, uz); if (L < 0.5) continue; ux /= L; uz /= L;
        const vx = -uz, vz = ux; let mnu = 1e9, mxu = -1e9, mnv = 1e9, mxv = -1e9;
        for (const p of pts) { const du = p[0] * ux + p[1] * uz, dv = p[0] * vx + p[1] * vz; mnu = Math.min(mnu, du); mxu = Math.max(mxu, du); mnv = Math.min(mnv, dv); mxv = Math.max(mxv, dv); }
        const area = (mxu - mnu) * (mxv - mnv);
        if (!best || area < best.area) best = { area, ux, uz, vx, vz, cu: (mnu + mxu) / 2, cv: (mnv + mxv) / 2, hu: (mxu - mnu) / 2, hv: (mxv - mnv) / 2 };
      }
      if (!best) return null;
      const o = best; o.cx = o.cu * o.ux + o.cv * o.vx; o.cz = o.cu * o.uz + o.cv * o.vz;
      if (o.hv > o.hu) { [o.ux, o.uz, o.vx, o.vz] = [o.vx, o.vz, -o.ux, -o.uz]; [o.hu, o.hv] = [o.hv, o.hu]; }
      return o;
    }
    const triangulate = (pts) => { try { return T.ShapeUtils.triangulateShape(pts.map((p) => new T.Vector2(p[0], p[1])), []); } catch (e) { return []; } };

    D.buildings.forEach((b, bi) => {
      const info = bInfo[bi]; if (!info || info.A < 8) return;
      const [hTag, kind, roofTag, bcol, rcol] = b;
      const { pts, A, cx, cz } = info; const sgn = info.area > 0 ? 1 : -1; const n = pts.length;
      const hs = G.hash(bi * 7.13), hs2 = G.hash(bi * 3.71);
      const dOT = Math.hypot(cx - OT[0], cz - OT[1]), dC = Math.hypot(cx - CEN[0], cz - CEN[1]);
      let h = hTag || (A < 45 ? 3 + hs * 2 : kind === 1 ? 20 : kind === 2 ? 24 : dOT < 350 ? 13 + hs * 6 : dC < 1100 ? 12 + hs * 10 : 8 + hs * 8);
      let variant = kind === 1 || kind === 2 ? 'classic' : kind === 3 ? (hs < 0.5 ? 'classic' : 'modern') : dOT < 350 ? 'old' : dC < 700 ? (hs < 0.45 ? 'classic' : hs < 0.8 ? 'old' : 'modern') : hs < 0.6 ? 'modern' : 'old';
      if (A < 45) variant = 'modern';
      const shop = h > 8 && dC < 1300 && kind !== 1 && kind !== 2 && A > 60 && hs2 < 0.75;
      let tintHex = bcol >= 0 ? bcol : PAL[variant][Math.floor(hs2 * PAL[variant].length)];
      if (kind === 1 || kind === 2) tintHex = [0xd8cfbf, 0xc9c0b0, 0xe0d8c8][Math.floor(hs * 3)];
      const tint = hexRGB(tintHex), tintAO = tint.map((v) => v * 0.68);
      const gys = pts.map((p) => G.groundY(p[0], p[1]));
      const baseY = Math.min(...gys) - 1.5, topG = Math.max(...gys), wallTop = topG + h;
      const key = ck(cx, cz);
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const nn = [(sgn * dz) / L, 0, (-sgn * dx) / L];
        const eg = (gys[i] + gys[(i + 1) % n]) / 2;
        const bays = Math.max(1, Math.round(L / 3.4));
        const start = shop ? eg + 4.2 : eg;
        const floors = Math.max(1, Math.round((wallTop - start) / 3.2)), fh = (wallTop - start) / floors;
        const fb = BB.at(variant + '|' + key);
        if (shop) {
          const sb = BB.at('shop|' + key), sbays = Math.max(1, Math.round(L / 4.6));
          quadV(sb, [p[0], eg, p[1]], [q[0], eg, q[1]], [q[0], eg + 4.2, q[1]], [p[0], eg + 4.2, p[1]], nn, [[0, 0.01], [sbays, 0.01], [sbays, 0.99], [0, 0.99]], tintAO, WHITE);
          quadV(fb, [p[0], baseY, p[1]], [q[0], baseY, q[1]], [q[0], eg, q[1]], [p[0], eg, p[1]], nn, [[0.02, 0.03], [0.04, 0.03], [0.04, 0.05], [0.02, 0.05]], tintAO, tintAO);
        }
        const yb = shop ? start : baseY;
        quadV(fb, [p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], wallTop, q[1]], [p[0], wallTop, p[1]], nn, [[0, (yb - start) / fh], [bays, (yb - start) / fh], [bays, floors], [0, floors]], shop ? tint.map((v) => v * 0.85) : tintAO, tint);
      }
      const roofCol = hexRGB(rcol >= 0 ? rcol : PAL.roof[Math.floor(hs * PAL.roof.length)]);
      let flat = roofTag === 1 || A > 1500 || (variant === 'modern' && hs < 0.65 && A > 45) || (kind === 3 && A > 500);
      if (roofTag === 2 || kind === 1 || kind === 2 || (variant === 'old' && A < 1500)) flat = false;
      if (flat) {
        const fb = BB.at('flat|' + key); const tris = triangulate(pts);
        const c = hexRGB(0xb0aca6);
        for (const t of tris) for (const k of t) V(fb, pts[k][0], wallTop, pts[k][1], 0, 1, 0, pts[k][0] * 0.25, pts[k][1] * 0.25, c);
        const pb = BB.at(variant + '|' + key);
        for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; quadV(pb, [p[0], wallTop, p[1]], [q[0], wallTop, q[1]], [q[0], wallTop + 0.7, q[1]], [p[0], wallTop + 0.7, p[1]], [(sgn * dz) / L, 0, (-sgn * dx) / L], [[0.02, 0.03], [0.04, 0.03], [0.04, 0.05], [0.02, 0.05]], tint, tint); }
      } else {
        const rb = BB.at('roof|' + key);
        const ob = obbOf(pts); const fill = ob ? A / (4 * ob.hu * ob.hv) : 0;
        if (ob && fill > 0.78) {
          const ov = 0.4, a = ob.hu + ov, bb = ob.hv + ov, ey = wallTop - 0.15;
          const steep = kind === 1 ? 1.3 : 0.85 + hs * 0.25;
          const rise = Math.min(bb * steep, kind === 1 ? 16 : 9);
          const gable = (ob.hu / ob.hv > 1.5 && hs2 < 0.5) || kind === 1;
          const inset = gable ? 0 : Math.min(bb * 0.95, a * 0.9);
          const P = (u, v, y) => [ob.cx + ob.ux * u + ob.vx * v, y, ob.cz + ob.uz * u + ob.vz * v];
          const p1 = P(a, bb, ey), p2 = P(-a, bb, ey), p3 = P(-a, -bb, ey), p4 = P(a, -bb, ey);
          const r1 = P(a - inset, 0, ey + rise), r2 = P(-(a - inset), 0, ey + rise);
          const slopeL = Math.hypot(bb, rise) / 3;
          const uvU = (p) => (p[0] * ob.ux + p[2] * ob.uz) / 3;
          face(rb, [p1, p2, r2, r1], [[uvU(p1), 0], [uvU(p2), 0], [uvU(r2), slopeL], [uvU(r1), slopeL]], roofCol, ob.cx, ob.cz);
          face(rb, [p3, p4, r1, r2], [[uvU(p3), 0], [uvU(p4), 0], [uvU(r1), slopeL], [uvU(r2), slopeL]], roofCol, ob.cx, ob.cz);
          if (gable) {
            const gb = BB.at(variant + '|' + key);
            const g1 = P(ob.hu, ob.hv, wallTop), g2 = P(ob.hu, -ob.hv, wallTop), g3 = P(-ob.hu, ob.hv, wallTop), g4 = P(-ob.hu, -ob.hv, wallTop);
            const gr1 = P(ob.hu, 0, ey + rise - 0.3), gr2 = P(-ob.hu, 0, ey + rise - 0.3);
            const gv2 = rise / 3.2;
            face(gb, [g2, g1, gr1], [[0, 0], [Math.round(ob.hv * 2 / 3.4) || 1, 0], [(Math.round(ob.hv * 2 / 3.4) || 1) / 2, gv2]], tint, ob.cx, ob.cz);
            face(gb, [g3, g4, gr2], [[0, 0], [Math.round(ob.hv * 2 / 3.4) || 1, 0], [(Math.round(ob.hv * 2 / 3.4) || 1) / 2, gv2]], tint, ob.cx, ob.cz);
            face(rb, [p1, r1, p4], [[0, 0], [0, 0], [0, 0]], roofCol.map((v) => v * 0.7), ob.cx, ob.cz);
          } else {
            const sl2 = Math.hypot(a - (a - inset), rise) / 3, vv = (p) => (p[0] * ob.vx + p[2] * ob.vz) / 3;
            face(rb, [p4, p1, r1], [[vv(p4), 0], [vv(p1), 0], [vv(r1), sl2]], roofCol, ob.cx, ob.cz);
            face(rb, [p2, p3, r2], [[vv(p2), 0], [vv(p3), 0], [vv(r2), sl2]], roofCol, ob.cx, ob.cz);
          }
        } else {
          const rise = G.clamp(Math.sqrt(A) * 0.3, 2, 7), ey = wallTop - 0.1;
          const top = pts.map((p) => [cx + (p[0] - cx) * 0.32, cz + (p[1] - cz) * 0.32]);
          const exp = pts.map((p) => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1; return [p[0] + (dx / l) * 0.35, p[1] + (dz / l) * 0.35]; });
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n; const L = Math.hypot(exp[j][0] - exp[i][0], exp[j][1] - exp[i][1]) / 3;
            face(rb, [[exp[i][0], ey, exp[i][1]], [exp[j][0], ey, exp[j][1]], [top[j][0], ey + rise, top[j][1]], [top[i][0], ey + rise, top[i][1]]], [[0, 0], [L, 0], [L * 0.6, rise / 2.5], [L * 0.4, rise / 2.5]], roofCol, cx, cz);
          }
          for (const t of triangulate(top)) for (const k of t) V(rb, top[k][0], ey + rise, top[k][1], 0, 1, 0, top[k][0] / 3, top[k][1] / 3, roofCol);
        }
        if (kind === 2 || (kind === 1 && A < 260)) {
          let r = 0; for (const p of pts) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cz));
          const sy = wallTop + (kind === 2 ? 0 : 2), sh = kind === 2 ? r * 1.8 : r * 3.2, N = 8;
          for (let k = 0; k < N; k++) {
            const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
            face(rb, [[cx + Math.cos(a0) * r * 1.05, sy, cz + Math.sin(a0) * r * 1.05], [cx + Math.cos(a1) * r * 1.05, sy, cz + Math.sin(a1) * r * 1.05], [cx, sy + sh, cz]], [[0, 0], [1, 0], [0.5, sh / 3]], kind === 2 ? roofCol : hexRGB(0x4f6b60), cx, cz);
          }
        }
      }
    });
    flush(BB, (m) => facM[m], world, true);
    flush(KB, (m) => facM[m], world, true);
    flush(RB, (m) => roadMats[m], world, false);
    bInfo.length = 0;

    const treeGroup = new T.Group(); world.add(treeGroup);
    function mergeColored(parts) {
      const P = [], N = [], C = [];
      for (const [geo, hex] of parts) { const g = geo.toNonIndexed(); const c = hexRGB(hex); const p = g.attributes.position.array, nn = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(nn[i], nn[i + 1], nn[i + 2]); const sh = 0.85 + Math.max(0, p[i + 1]) * 0.015; C.push(c[0] * sh, c[1] * sh, c[2] * sh); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
    }
    const tr = (g, x, y, z) => { g.translate(x, y, z); return g; };
    const pineG = mergeColored([[tr(new T.CylinderGeometry(0.14, 0.22, 3, 5), 0, 1.5, 0), 0x4a3424], [tr(new T.ConeGeometry(2.3, 4.6, 8), 0, 4.0, 0), 0x2b4527], [tr(new T.ConeGeometry(1.75, 3.9, 8), 0, 6.1, 0), 0x2f4c2a], [tr(new T.ConeGeometry(1.1, 3.1, 8), 0, 8.0, 0), 0x35552e]]);
    const leafIco = new T.IcosahedronGeometry(2.6, 1); { const p = leafIco.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.85 + G.hash(i * 1.3) * 0.3; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.9, p.getZ(i) * s); } leafIco.computeVertexNormals(); }
    const leafG = mergeColored([[tr(new T.CylinderGeometry(0.16, 0.25, 3.4, 5), 0, 1.7, 0), 0x4d3a2a], [tr(leafIco, 0, 4.8, 0), 0x47652e], [tr(new T.IcosahedronGeometry(1.7, 1), 1.2, 5.8, 0.6), 0x4f7034]]);
    const treeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    const treeChunks = new Map();
    const addTree = (x, z, kindT, s) => { const k = kindT + '|' + Math.floor(x / 600) + ',' + Math.floor(z / 600); if (!treeChunks.has(k)) treeChunks.set(k, []); treeChunks.get(k).push([x, G.groundY(x, z) - 0.2, z, s, G.hash(x * 0.37 + z)]); };
    const forestArea = D.forests.map((f) => { let a = 0; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) a += f[j] * f[i + 1] - f[i] * f[j + 1]; return Math.abs(a / 2); });
    const totalF = forestArea.reduce((a, b) => a + b, 0), density = Math.min(1 / 55, 22000 / Math.max(1, totalF));
    D.forests.forEach((f, fi) => {
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < f.length; k += 2) { mnx = Math.min(mnx, f[k]); mxx = Math.max(mxx, f[k]); mnz = Math.min(mnz, f[k + 1]); mxz = Math.max(mxz, f[k + 1]); }
      const want = Math.round(forestArea[fi] * density); let got = 0, tries = 0;
      while (got < want && tries < want * 4) { tries++; const x = mnx + G.hash(fi * 91.7 + tries * 1.31) * (mxx - mnx), z = mnz + G.hash(fi * 13.3 + tries * 2.77) * (mxz - mnz); if (!pip(x, z, f)) continue; const c = G.inNear(x, z) && x > CB.x0 && x < CB.x1 && z > CB.z0 && z < CB.z1 ? G.cell(x, z) : 1; if (c !== 1) continue; addTree(x, z, G.hash(x + z * 3.1) < 0.7 ? 'p' : 'l', 0.8 + G.hash(x * 1.1 + z) * 0.6); block(x, z, 0); got++; }
    });
    D.parks.forEach((f, fi) => {
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < f.length; k += 2) { mnx = Math.min(mnx, f[k]); mxx = Math.max(mxx, f[k]); mnz = Math.min(mnz, f[k + 1]); mxz = Math.max(mxz, f[k + 1]); }
      const want = Math.min(60, Math.round(((mxx - mnx) * (mxz - mnz)) / 320));
      for (let t = 0; t < want * 3; t++) { const x = mnx + G.hash(fi * 5.7 + t * 1.9) * (mxx - mnx), z = mnz + G.hash(fi * 8.1 + t * 2.3) * (mxz - mnz); if (!pip(x, z, f) || G.cell(x, z) !== 1) continue; addTree(x, z, 'l', 0.9 + G.hash(t + fi) * 0.5); block(x, z, 0); }
    });
    for (let t = 0, placed = 0; t < 60000 && placed < 6000; t++) {
      const ang = G.hash(t * 1.17) * Math.PI * 2, r = 3800 + G.hash(t * 2.31) * 6000, x = Math.cos(ang) * r, z = Math.sin(ang) * r;
      if (G.inNear(x, z)) continue;
      const h = G.sampleArr(G.far, G.far.h, x, z); if (h < 3 || h > 1300) continue;
      if (G.fbm(x * 0.0009, z * 0.0009) < 0.55) continue;
      addTree(x, z, 'p', 1.6 + G.hash(t) * 0.8); placed++;
    }
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), s4 = new T.Vector3(), p4 = new T.Vector3(), yAx = new T.Vector3(0, 1, 0), tc = new T.Color();
    for (const [k, list] of treeChunks) {
      const im = new T.InstancedMesh(k[0] === 'p' ? pineG : leafG, treeMat, list.length);
      list.forEach((t, i) => { q4.setFromAxisAngle(yAx, t[4] * 6.28); s4.set(t[3], t[3] * (0.9 + t[4] * 0.3), t[3]); p4.set(t[0], t[1], t[2]); m4.compose(p4, q4, s4); im.setMatrixAt(i, m4); tc.setHSL(0.25 + t[4] * 0.06, 0.25, 0.75 + t[4] * 0.3); im.setColorAt(i, tc); });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); treeGroup.add(im);
    }

    {
      const lamps = [], poles = [];
      const yaw = [];
      roads.forEach((r) => {
        if (r.type > 3 || r.bridge) return;
        const sp = subdiv(r.pts, 2); let acc = G.hash(r.idx) * 30, sideS = 1;
        for (let i = 0; i < sp.length - 1; i++) {
          const a = sp[i], b = sp[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += L;
          if (acc < 34) continue; acc = 0; sideS = -sideS;
          const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz * sideS, nz = tx * sideS;
          const x = a[0] + nx * (r.w / 2 + 2.0), z = a[1] + nz * (r.w / 2 + 2.0);
          if (G.cell(x, z) !== 1) continue;
          lamps.push([x, G.groundY(x, z), z, Math.atan2(-nx, -nz)]); block(x, z, 0);
        }
        if (r.type === 0) {
          const pts = []; for (const p of sp) pts.push(p);
          poles.push(pts);
        }
      });
      const poleG = new T.CylinderGeometry(0.07, 0.1, 7.5, 7); poleG.translate(0, 3.75, 0);
      const armG = new T.BoxGeometry(0.07, 0.07, 1.6); armG.translate(0, 7.3, 0.75);
      const headG = new T.BoxGeometry(0.28, 0.1, 0.55); headG.translate(0, 7.22, 1.45);
      const metal = new T.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.45, metalness: 0.7 });
      const headMat = (out.lampMat = new T.MeshStandardMaterial({ color: 0xdedad0, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.3 }));
      const poolTex = (() => { const c = G.canvas(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,200,130,1)'); g.addColorStop(0.5, 'rgba(255,170,90,0.35)'); g.addColorStop(1, 'rgba(255,150,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
      const poolMat = (out.poolMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
      const poolG = new T.PlaneGeometry(14, 14); poolG.rotateX(-Math.PI / 2);
      const mk = (geo, mat, cast) => { const im = new T.InstancedMesh(geo, mat, lamps.length); im.castShadow = cast; return im; };
      const ip = mk(poleG, metal, true), ia = mk(armG, metal, true), ih = mk(headG, headMat, false), ipl = new T.InstancedMesh(poolG, poolMat, lamps.length);
      lamps.forEach((l, i) => {
        q4.setFromAxisAngle(yAx, l[3]); p4.set(l[0], l[1], l[2]); s4.set(1, 1, 1); m4.compose(p4, q4, s4);
        ip.setMatrixAt(i, m4); ia.setMatrixAt(i, m4); ih.setMatrixAt(i, m4);
        const fx = Math.sin(l[3]) * 2.2, fz = Math.cos(l[3]) * 2.2; p4.set(l[0] + fx, G.groundY(l[0] + fx, l[2] + fz) + 0.3, l[2] + fz); q4.identity(); m4.compose(p4, q4, s4); ipl.setMatrixAt(i, m4);
      });
      for (const im of [ip, ia, ih, ipl]) { im.computeBoundingSphere(); world.add(im); }
      ipl.renderOrder = 3;
      const wp = [];
      for (const pts of poles) {
        for (let i = 0; i < pts.length - 1; i++) for (const o of [-0.6, 0.6]) {
          const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
          wp.push(a[0] + nx * o, G.groundY(a[0], a[1]) + 6.4, a[1] + nz * o, b[0] + nx * o, G.groundY(b[0], b[1]) + 6.4, b[1] + nz * o);
        }
      }
      const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3));
      world.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x1c1d20, transparent: true, opacity: 0.85 })));
    }

    {
      const MS = 0.4, c = G.canvas(Math.ceil(CB.w * MS), Math.ceil(CB.h * MS)), x = c.getContext('2d');
      x.setTransform(MS, 0, 0, MS, -CB.x0 * MS, -CB.z0 * MS);
      x.fillStyle = '#d9d4c3'; x.fillRect(CB.x0, CB.z0, CB.w, CB.h);
      const FM = ['#c9d6a6', '#dcd9b0', '#b5c98f', '#cbc4b6'];
      for (const f of D.fields || []) { x.fillStyle = FM[f[0]] || FM[0]; polyPath(x, f, 1); x.fill(); }
      x.fillStyle = '#b5c98f'; for (const p of D.parks) { polyPath(x, p, 0); x.fill(); }
      x.fillStyle = '#8fb07a'; for (const f of D.forests) { polyPath(x, f, 0); x.fill(); }
      x.fillStyle = '#7fb3d5'; for (const w of D.water) if (w[0] !== -1) { polyPath(x, w, 0); x.fill(); }
      x.fillStyle = '#d9d4c3'; for (const w of D.water) if (w[0] === -1) { polyPath(x, w, 1); x.fill(); }
      x.fillStyle = '#b3ab9c'; for (const b of D.buildings) { polyPath(x, b, 5); x.fill(); }
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.setLineDash([8, 8]); x.strokeStyle = '#7d766c'; x.lineWidth = 2.5;
      for (const r of D.rails || []) { x.beginPath(); x.moveTo(r[1], r[2]); for (let k = 3; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke(); }
      x.setLineDash([]);
      const order = D.roads.filter((r) => r[2] !== 2).sort((a, b) => (a[0] >= 8 ? 1 : -a[0]) - (b[0] >= 8 ? 1 : -b[0]));
      for (const pass of [0, 1]) for (const r of order) {
        const t = r[0];
        x.strokeStyle = pass === 0 ? (t >= 8 ? '#b0552c' : '#9d968a') : t >= 8 ? '#f08a4b' : t <= 1 ? '#f6c85f' : '#ffffff'; x.lineWidth = Math.max(3.5, roadW(r) + (pass === 0 ? 3 : 0));
        x.beginPath(); x.moveTo(r[RS], r[RS + 1]); for (let k = RS + 2; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke();
      }
      out.minimap = c; out.MS = MS;
    }

    const see = roads.find((r) => D.names[r.name] === 'Seebrücke') || roads[0];
    const a = see.pts[0], b = see.pts[1];
    out.spawn = { x: a[0] + (b[0] - a[0]) * 0.3, z: a[1] + (b[1] - a[1]) * 0.3, h: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    out.stats = { roads: roads.length, buildings: D.buildings.length };
    return out;
  };
});
