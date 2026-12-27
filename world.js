(window.__parts = window.__parts || []).push(function () {
  const T = window.THREE, G = window.G, D = window.LUZ;
  const ROAD_W = (G.ROAD_W = [12, 10, 8, 6.5, 5, 4.5, 6, 4]);
  const NE = G.near;
  const CH = 300;
  const ck = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);

  function bucketMap() {
    const m = new Map();
    m.at = (key) => { let b = m.get(key); if (!b) { b = { p: [], n: [], u: [], c: [] }; m.set(key, b); } return b; };
    return m;
  }
  function V(b, x, y, z, nx, ny, nz, u, v, col) { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.u.push(u, v); b.c.push(col[0], col[1], col[2]); }
  function flush(map, matFor, parent, cast) {
    for (const [key, b] of map) {
      if (!b.p.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, matFor(key.split('|')[0]));
      mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh);
    }
  }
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
  function polyPath(ctx, arr, s) { ctx.beginPath(); ctx.moveTo(arr[s], arr[s + 1]); for (let k = s + 2; k + 1 < arr.length; k += 2) ctx.lineTo(arr[k], arr[k + 1]); ctx.closePath(); }
  const subdiv = (pts, maxL) => { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / maxL)); for (let k = 1; k <= n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } return o; };
  const roadKey = (p) => Math.round(p[0]) + ',' + Math.round(p[1]);
  const smooth5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const SIDEWALK_W = 1.8, CURB_H = 0.12, BRIDGE_RAMP = 42, MAX_GRADE = 0.10;
  const hasSidewalk = (type) => type <= 4;
  const roadOuterHalf = (type) => ROAD_W[type] / 2 + (hasSidewalk(type) ? SIDEWALK_W : 0);

  function nearestFull(sp, x, z) {
    let best = Infinity, bi = 0, bt = 0;
    for (let i = 0; i < sp.length - 1; i++) {
      const a = sp[i], b = sp[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
      const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
      const d2 = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
      if (d2 < best) { best = d2; bi = i; bt = t; }
    }
    return [bi, bt, best];
  }

  // Road heights are computed once, before any terrain or road geometry exists, so
  // the terrain can be shaped to the asphalt instead of the asphalt floating over it.
  function prepareRoads() {
    const list = [];
    D.roads.forEach((r, ri) => {
      const type = r[0], name = r[1], flag = r[2];
      if (flag === 2) return;
      const pts = ptsOf(r, 3);
      if (pts.length < 2) return;
      const sp = [pts[0]], ptIdx = [0];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5));
        for (let k = 1; k <= n; k++) sp.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
        ptIdx.push(sp.length - 1);
      }
      const cum = [0];
      for (let i = 0; i < sp.length - 1; i++) cum.push(cum[i] + Math.hypot(sp[i + 1][0] - sp[i][0], sp[i + 1][1] - sp[i][1]));
      const ground = sp.map((p) => G.groundY(p[0], p[1]));
      const deckLift = flag === 1 ? Math.max(1.5, 1.8 - Math.min(...ground)) : 0;
      const profile = ground.map((g) => g + 0.19);
      for (let pass = 0; pass < 14; pass++) {
        const next = profile.slice();
        for (let i = 1; i < profile.length - 1; i++) next[i] = profile[i] * 0.5 + (profile[i - 1] + profile[i + 1]) * 0.25;
        for (let i = 0; i < profile.length; i++) profile[i] = next[i];
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < profile.length; i++) { const m = (cum[i] - cum[i - 1]) * MAX_GRADE; profile[i] = G.clamp(profile[i], profile[i - 1] - m, profile[i - 1] + m); }
        for (let i = profile.length - 2; i >= 0; i--) { const m = (cum[i + 1] - cum[i]) * MAX_GRADE; profile[i] = G.clamp(profile[i], profile[i + 1] - m, profile[i + 1] + m); }
      }
      list.push({ ri, type, name, flag, pts, w: ROAD_W[type], sp, ptIdx, cum, total: cum[cum.length - 1], ground, profile, deckLift, gaps: [] });
    });

    // Every shared map node: endpoints snap to the height of through-roads (or to the
    // mean of all meeting ends) so junctions and road-to-bridge joins have no step.
    const nodes = new Map();
    for (const R of list) R.pts.forEach((p, pi) => {
      const k = roadKey(p);
      if (!nodes.has(k)) nodes.set(k, []);
      nodes.get(k).push({ R, si: R.ptIdx[pi], end: pi === 0 || pi === R.pts.length - 1 });
    });
    const junctions = [...nodes.values()].filter((entries) => entries.length >= 2);
    // Every road meeting at a node is eased toward the node's mean height; repeated
    // passes converge so crossings and road-to-bridge joins end up seamless.
    for (let pass = 0; pass < 10; pass++) for (const entries of junctions) {
      const roadsHere = entries.filter((e) => e.R.type !== 7);
      if (roadsHere.length < 2) continue;
      const targetY = roadsHere.reduce((s, e) => s + e.R.profile[e.si], 0) / roadsHere.length;
      for (const e of roadsHere) {
        const R = e.R, delta = targetY - R.profile[e.si];
        if (Math.abs(delta) < 1e-4) continue;
        const blend = Math.max(2.5, Math.min(30, R.total * 0.5));
        for (let j = 0; j < R.sp.length; j++) {
          const d = Math.abs(R.cum[j] - R.cum[e.si]);
          if (d < blend) { const t = 1 - d / blend; R.profile[j] += delta * t * t * (3 - 2 * t); }
        }
      }
    }
    for (const entries of junctions) {
      // Open the curbs where another road enters, so no sidewalk crosses its asphalt.
      // Two ways simply continuing into each other keep their curbs.
      if (entries.length === 2 && entries.every((e) => e.end)) continue;
      for (const e of entries) {
        let half = 0;
        for (const o of entries) if (o.R !== e.R) half = Math.max(half, roadOuterHalf(o.R.type));
        if (half > 0) { const along = e.R.cum[e.si]; e.R.gaps.push([along - half - 0.8, along + half + 0.8]); }
      }
    }

    for (const R of list) {
      // Geometry is generated in order along the road, so search near the last hit
      // first and only scan the whole polyline when that local answer is too far.
      let hint = 0;
      const near = R.w * 0.5 + SIDEWALK_W + 3;
      const nearestOnPolyline = (sp, x, z) => {
        const lo = Math.max(0, hint - 6), hi = Math.min(sp.length - 1, hint + 7);
        let best = Infinity, bi = lo, bt = 0;
        for (let i = lo; i < hi; i++) {
          const a = sp[i], b = sp[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
          const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
          const d2 = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
          if (d2 < best) { best = d2; bi = i; bt = t; }
        }
        // A hit pinned to the window border means the true nearest point lies outside it.
        const pinned = (bi === lo && bt === 0 && lo > 0) || (bi === hi - 1 && bt === 1 && hi < sp.length - 1);
        const res = best <= near * near && !pinned ? [bi, bt, best] : nearestFull(sp, x, z);
        hint = res[0];
        return res;
      };
      R.heightAt = (x, z, extra = 0) => {
        const [i, t] = nearestOnPolyline(R.sp, x, z);
        return R.profile[i] + (R.profile[i + 1] - R.profile[i]) * t + extra;
      };
      if (R.flag !== 1) continue;
      R.bridgeAt = (x, z, extra = 0) => {
        const [i, t] = nearestOnPolyline(R.sp, x, z);
        const along = R.cum[i] + (R.cum[i + 1] - R.cum[i]) * t;
        const normal = R.profile[i] + (R.profile[i + 1] - R.profile[i]) * t;
        const ground = R.ground[i] + (R.ground[i + 1] - R.ground[i]) * t;
        const ramp = smooth5(G.clamp(Math.min(along, R.total - along) / BRIDGE_RAMP, 0, 1));
        const highDeck = Math.max(normal + 1.5, ground + R.deckLift + 0.30);
        return normal + (highDeck - normal) * ramp + extra;
      };
    }
    return list;
  }

  // Pull the terrain grid onto each road's surface (slightly below it) and blend it
  // back into the natural slope, so asphalt sits flush on the ground everywhere.
  function flattenTerrain(list, land, render, wet) {
    const nx = NE.nx, nz = NE.nz, st = NE.step;
    const best = new Float32Array(nx * nz).fill(Infinity), target = new Float32Array(nx * nz);
    // Cells covered by several roads stay under the lowest of them.
    const coreMin = new Float32Array(nx * nz).fill(Infinity);
    const REACH = 36;
    for (const R of list) {
      if (R.flag === 1 || R.type === 7) continue;
      const core = roadOuterHalf(R.type) + st * 0.75, sp = R.sp, pr = R.profile, r = core + REACH;
      for (let s = 0; s < sp.length - 1; s++) {
        const a = sp[s], b = sp[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
        const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - NE.x0) / st)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + r - NE.x0) / st));
        const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - NE.z0) / st)), j1 = Math.min(nz - 1, Math.ceil((Math.max(a[1], b[1]) + r - NE.z0) / st));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = NE.x0 + i * st, z = NE.z0 + j * st;
          const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
          const e = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - core;
          const k = j * nx + i;
          const y = pr[s] + (pr[s + 1] - pr[s]) * t - 0.16;
          if (e <= 2 - st * 0.75 && y < coreMin[k]) coreMin[k] = y;
          if (e < REACH && e < best[k]) { best[k] = e; target[k] = y; }
        }
      }
    }
    for (let k = 0; k < best.length; k++) {
      if (best[k] === Infinity || wet[k]) continue;
      const u = Math.max(0, best[k]) / REACH, weight = 1 - u * u * (3 - 2 * u);
      const h = coreMin[k] !== Infinity ? coreMin[k] : render[k] + (target[k] - render[k]) * weight;
      render[k] = h; land[k] = h;
    }

    // Relax the terrain between roads: asphalt cells (and everything outside the reach)
    // stay fixed while the cells in between diffuse toward their neighbours, so the
    // ground eases from one street to the next instead of dropping in a cliff.
    const free = new Uint8Array(nx * nz);
    for (let k = 0; k < free.length; k++) free[k] = best[k] !== Infinity && !wet[k] && coreMin[k] === Infinity ? 1 : 0;
    let src = render.slice(), dst = render.slice();
    for (let it = 0; it < 60; it++) {
      for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (!free[k]) continue;
        const avg = (src[k - 1] + src[k + 1] + src[k - nx] + src[k + nx]) * 0.25;
        dst[k] = src[k] * 0.4 + avg * 0.6;
      }
      const t = src; src = dst; dst = t;
      dst.set(src);
    }
    for (let k = 0; k < free.length; k++) if (free[k]) { render[k] = src[k]; land[k] = src[k]; }
  }

  G.buildWorld = function (scene, renderer) {
    const world = new T.Group(); scene.add(world);
    const out = {};

    {
      const c = G.canvas(NE.nx, NE.nz), x = c.getContext('2d');
      x.setTransform(1 / NE.step, 0, 0, 1 / NE.step, -NE.x0 / NE.step + 0.5, -NE.z0 / NE.step + 0.5);
      x.fillStyle = '#fff'; for (const w of D.water) if (w[0] !== -1) { polyPath(x, w, 0); x.fill(); }
      x.globalCompositeOperation = 'destination-out'; for (const w of D.water) if (w[0] === -1) { polyPath(x, w, 1); x.fill(); }
      const d = x.getImageData(0, 0, NE.nx, NE.nz).data;
      const land = new Float32Array(NE.h.length), render = new Float32Array(NE.h.length), wet = new Uint8Array(NE.h.length);
      for (let i = 0; i < NE.h.length; i++) {
        const isWet = d[i * 4 + 3] > 110, h = NE.h[i];
        wet[i] = isWet ? 1 : 0;
        land[i] = isWet ? 0.8 : Math.max(h, 0.3);
        render[i] = isWet ? Math.min(h, -4) : Math.max(h, 0.3);
      }
      NE.land = land; NE.render = render;
      out.prepared = prepareRoads();
      flattenTerrain(out.prepared, land, render, wet);
      if (G.TOWER) G.TOWER.flatten(NE, land, render, wet);
    }

    const CB = (out.CB = { x0: -1820, z0: -1530, x1: 2330, z1: 1650 });
    CB.w = CB.x1 - CB.x0; CB.h = CB.z1 - CB.z0;
    const cellData = new Uint8ClampedArray(CB.w * CB.h * 4);
    {
      const c = G.canvas(CB.w, CB.h), x = c.getContext('2d');
      x.setTransform(1, 0, 0, 1, -CB.x0, -CB.z0);
      x.fillStyle = '#ff0000'; x.fillRect(CB.x0, CB.z0, CB.w, CB.h);
      x.fillStyle = '#0000ff'; for (const w of D.water) if (w[0] !== -1) { polyPath(x, w, 0); x.fill(); }
      x.fillStyle = '#ff0000'; for (const w of D.water) if (w[0] === -1) { polyPath(x, w, 1); x.fill(); }
      x.fillStyle = '#000000'; for (const b of D.buildings) { polyPath(x, b, 5); x.fill(); }
      x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#ffff00'; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const r of D.roads) { if (r[2] === 2) continue; x.lineWidth = r[0] === 7 ? 3.6 : ROAD_W[r[0]]; x.beginPath(); x.moveTo(r[3], r[4]); for (let k = 5; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke(); }
      cellData.set(x.getImageData(0, 0, CB.w, CB.h).data);
    }

    // Die Gebäude-Footprints im Bereich des eigens modellierten Bahnhofs
    // stammen aus den Kartendaten, obwohl dort das alte Gebäudemodell fehlt.
    // Nur diese schwarzen Gebäude-Sperren entfernen; Wasser und Kartenrand
    // bleiben weiterhin gesperrt.
    {
      const station = G.ll(47.0502, 8.3099), radius = 135;
      const minX = Math.max(0, Math.floor(station[0] - radius - CB.x0));
      const maxX = Math.min(CB.w - 1, Math.ceil(station[0] + radius - CB.x0));
      const minZ = Math.max(0, Math.floor(station[1] - radius - CB.z0));
      const maxZ = Math.min(CB.h - 1, Math.ceil(station[1] + radius - CB.z0));
      for (let iz = minZ; iz <= maxZ; iz++) for (let ix = minX; ix <= maxX; ix++) {
        const wx = CB.x0 + ix + 0.5, wz = CB.z0 + iz + 0.5;
        if (Math.hypot(wx - station[0], wz - station[1]) > radius) continue;
        const i = (iz * CB.w + ix) * 4;
        if (cellData[i] < 128 && cellData[i + 2] < 128) {
          cellData[i] = 255; cellData[i + 1] = 0; cellData[i + 2] = 0; cellData[i + 3] = 255;
        }
      }
    }

    // Baufeld des Lakeside Tower: keine Vegetation, Laternen oder Autos auf dem Vorplatz.
    if (G.TOWER) G.TOWER.reserve(CB, cellData);

    G.cell = (x, z) => {
      const ix = Math.floor(x - CB.x0), iz = Math.floor(z - CB.z0);
      if (ix < 0 || iz < 0 || ix >= CB.w || iz >= CB.h) return 0;
      const i = (iz * CB.w + ix) * 4;
      return cellData[i] < 128 ? 0 : cellData[i + 1] > 128 ? 2 : 1;
    };
    G.camBlock = (x, z) => {
      const ix = Math.floor(x - CB.x0), iz = Math.floor(z - CB.z0);
      if (ix < 0 || iz < 0 || ix >= CB.w || iz >= CB.h) return false;
      const i = (iz * CB.w + ix) * 4;
      return cellData[i] < 128 && cellData[i + 2] < 128;
    };
    const block = (x, z, r) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const ix = Math.floor(x - CB.x0) + dx, iz = Math.floor(z - CB.z0) + dz; if (ix >= 0 && iz >= 0 && ix < CB.w && iz < CB.h) cellData[(iz * CB.w + ix) * 4] = 0; } };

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
      x.fillStyle = '#5a7535'; for (const p of D.parks) { polyPath(x, p, 0); x.fill(); }
      x.fillStyle = '#2d4021'; for (const f of D.forests) { polyPath(x, f, 0); x.fill(); }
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
      // Terrain UVs span the whole DEM, so the grass relief map is repeated to
      // match the shader's world-space detail scale (vWXZ * 0.22).
      const terrainRepeat = new T.Vector2((nx - 1) * NE.step * 0.22, (nz - 1) * NE.step * 0.22);
      G.pbr(mat, detail, { strength: 5, normal: 0.9, rough: [0.78, 1], ao: 0.9, repeat: terrainRepeat, size: 512 });
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.detailMap = { value: detail };
        sh.vertexShader = 'varying vec2 vWXZ;\nvarying float vUp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;');
        sh.fragmentShader = 'uniform sampler2D detailMap;\nvarying vec2 vWXZ;\nvarying float vUp;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          vec3 dt = texture2D(detailMap, vWXZ * 0.22).rgb * 0.6 + texture2D(detailMap, vWXZ * 0.051).rgb * 0.4;
          float dl = dot(dt, vec3(0.333));
          diffuseColor.rgb *= 0.5 + dl * 1.35;
          // Large, soft patches of lusher and drier meadow break up the uniform green.
          float patchA = dot(texture2D(detailMap, vWXZ * 0.0041 + vec2(0.31, 0.77)).rgb, vec3(0.333));
          float patchB = dot(texture2D(detailMap, vWXZ * 0.0113 + vec2(0.63, 0.12)).rgb, vec3(0.333));
          float patchMix = smoothstep(0.28, 0.72, patchA * 0.65 + patchB * 0.35);
          float greenness = clamp((diffuseColor.g / (max(diffuseColor.r, diffuseColor.b) + 0.001) - 1.0) * 4.0, 0.0, 1.0);
          vec3 lush = diffuseColor.rgb * vec3(0.86, 1.06, 0.82);
          vec3 dry = diffuseColor.rgb * vec3(1.14, 1.04, 0.80);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(lush, dry, patchMix), greenness * 0.85);
          // Steep embankments show earth and stone instead of flat lawn.
          // Embankments next to roads are grassy; bare earth only shows on near-vertical cuts.
          float embank = smoothstep(0.995, 0.93, vUp);
          vec3 turf = vec3(0.30, 0.46, 0.17) * (0.55 + dl * 1.1);
          turf = mix(turf, turf * vec3(1.18, 1.0, 0.78), patchMix * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, turf, embank * 0.92);
          float cliff = smoothstep(0.72, 0.5, vUp);
          vec3 earth = vec3(0.36, 0.31, 0.24) * (0.6 + dl * 0.9);
          diffuseColor.rgb = mix(diffuseColor.rgb, earth, cliff * 0.6);`);
      };
      const mesh = new T.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = true; world.add(mesh);
      out.groundTex = tex;
    }

    {
      const F = G.far, nx = F.nx, nz = F.nz, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
      const hAt = (i, j) => F.h[G.clamp(j, 0, nz - 1) * nx + G.clamp(i, 0, nx - 1)];
      // The far mesh's 120 m triangles interpolate linearly, so inside the near area they
      // cut through hollows and slopes of the detailed terrain and cover roads. Each far
      // vertex takes the lowest near height across all triangles touching it, which keeps
      // every far triangle strictly beneath the detailed terrain.
      const nearMinBelow = (x, z) => {
        const r = F.step + NE.step;
        const i0 = Math.max(0, Math.floor((x - r - NE.x0) / NE.step)), i1 = Math.min(NE.nx - 1, Math.ceil((x + r - NE.x0) / NE.step));
        const j0 = Math.max(0, Math.floor((z - r - NE.z0) / NE.step)), j1 = Math.min(NE.nz - 1, Math.ceil((z + r - NE.z0) / NE.step));
        let m = Infinity;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) m = Math.min(m, NE.render[j * NE.nx + i]);
        return m;
      };
      const cMeadow = new T.Color(0x5d6b34), cMeadow2 = new T.Color(0x7a7a44), cForest = new T.Color(0x24341b), cRock = new T.Color(0x77716a), cSnow = new T.Color(0xeef2f6), tmp = new T.Color();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, x = F.x0 + i * F.step, z = F.z0 + j * F.step;
        let h = F.h[k];
        const slope = Math.hypot(hAt(i + 1, j) - hAt(i - 1, j), hAt(i, j + 1) - hAt(i, j - 1)) / (2 * F.step);
        if (G.inNear(x, z, 30)) h = nearMinBelow(x, z) - 1.5;
        else if (h < 0.8) h = -6;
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
      // Water is built only inside the mapped lake/river polygons. A huge plane
      // used to cover roads, bridges and land everywhere at y=0.
      const waterPolys = D.water
        .filter((poly) => poly[0] !== -1)
        .map((poly) => ptsOf(poly, 0))
        .filter((poly) => poly.length >= 3);
      const waterHoles = D.water
        .filter((poly) => poly[0] === -1)
        .map((poly) => ptsOf(poly, 1))
        .filter((poly) => poly.length >= 3);
      const polygonArea = (poly) => Math.abs(poly.reduce((sum, p, i) => {
        const q = poly[(i + 1) % poly.length];
        return sum + p[0] * q[1] - q[0] * p[1];
      }, 0) * 0.5);
      const assignedHoles = waterPolys.map(() => []);
      for (const hole of waterHoles) {
        const candidates = [];
        for (let i = 0; i < waterPolys.length; i++) {
          const flat = waterPolys[i].flat();
          if (pip(hole[0][0], hole[0][1], flat)) candidates.push(i);
        }
        if (candidates.length) {
          candidates.sort((a, b) => polygonArea(waterPolys[a]) - polygonArea(waterPolys[b]));
          assignedHoles[candidates[0]].push(hole);
        }
      }
      const waterPositions = [], waterUvs = [], waterIndices = [];
      for (let i = 0; i < waterPolys.length; i++) {
        const contour = waterPolys[i].map((p) => new T.Vector2(p[0], p[1]));
        const holes = assignedHoles[i].map((poly) => poly.map((p) => new T.Vector2(p[0], p[1])));
        const vertices = contour.concat(...holes);
        const faces = T.ShapeUtils.triangulateShape(contour, holes);
        for (const face of faces) {
          const a = vertices[face[0]], b = vertices[face[1]], c = vertices[face[2]];
          // Keep every triangle facing upward for the animated water material.
          const crossY = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y);
          const tri = crossY >= 0 ? [a, b, c] : [a, c, b];
          for (const p of tri) {
            waterIndices.push(waterPositions.length / 3);
            waterPositions.push(p.x, 0.035, p.y);
            waterUvs.push(p.x / 120, p.y / 120);
          }
        }
      }
      const waterGeometry = new T.BufferGeometry();
      waterGeometry.setAttribute('position', new T.Float32BufferAttribute(waterPositions, 3));
      waterGeometry.setAttribute('uv', new T.Float32BufferAttribute(waterUvs, 2));
      waterGeometry.setIndex(waterIndices);
      waterGeometry.computeVertexNormals();
      const water = new Water(waterGeometry, {
        textureWidth: 1024, textureHeight: 1024, waterNormals: normals, sunDirection: new T.Vector3(0, 1, 0),
        sunColor: 0xffe7c4, waterColor: 0x123f50, distortionScale: 2.35, fog: true,
      });
      water.material.side = T.DoubleSide;
      water.material.uniforms.size.value = 1.65;
      world.add(water); out.water = water;
    }

    // Procedural micro-relief adds fine grain without changing road geometry or terrain heights.
    const makeSurfaceBump = (seed, contrast = 1) => {
      const size = 256, canvas = G.canvas(size, size), ctx = canvas.getContext('2d');
      const img = ctx.createImageData(size, size);
      let state = seed >>> 0;
      for (let i = 0; i < size * size; i++) {
        state = (state * 1664525 + 1013904223) >>> 0;
        const grain = 112 + ((state >>> 24) - 128) * contrast * 0.72;
        const v = G.clamp(grain, 0, 255), p = i * 4;
        img.data[p] = img.data[p + 1] = img.data[p + 2] = v; img.data[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const tex = new T.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(4, 4);
      tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
      tex.magFilter = T.LinearFilter; tex.anisotropy = G.maxAniso || 8;
      return tex;
    };
    const asphaltBump = makeSurfaceBump(417, 1.15);
    const concreteBump = makeSurfaceBump(913, 0.72);
    const asph = G.antiTile(new T.MeshStandardMaterial({
      name: 'asph', color: 0x46474a, map: G.tex('asphalt.jpg'), bumpMap: asphaltBump, bumpScale: 0.06,
      roughness: 0.9, metalness: 0, vertexColors: true, side: T.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4
    }));
    const side = G.antiTile(new T.MeshStandardMaterial({
      name: 'side', map: G.tex('sidewalk.jpg'), bumpMap: concreteBump, bumpScale: 0.045,
      roughness: 0.91, metalness: 0, vertexColors: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
    }));
    const cobble = G.antiTile(new T.MeshStandardMaterial({
      name: 'cobble', map: G.tex('cobble.jpg'), bumpMap: concreteBump, bumpScale: 0.09,
      roughness: 0.88, metalness: 0, vertexColors: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4
    }));
    const wood = new T.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.85, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const bridgeAsph = new T.MeshStandardMaterial({ name: 'bridgeAsph', color: 0x252a30, roughness: 0.97, metalness: 0, side: T.DoubleSide, depthWrite: true });
    const mark = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const curb = G.antiTile(new T.MeshStandardMaterial({
      name: 'curb', color: 0xb9b6ae, map: G.tex('sidewalk.jpg'), bumpMap: concreteBump, bumpScale: 0.03,
      roughness: 0.88, metalness: 0, vertexColors: true, side: T.DoubleSide
    }));
    const conc = G.antiTile(new T.MeshStandardMaterial({
      name: 'conc', color: 0x9d9a93, map: G.tex('sidewalk.jpg'), bumpMap: concreteBump, bumpScale: 0.05,
      roughness: 0.92, metalness: 0, vertexColors: true, side: T.DoubleSide
    }));
    G.pbr(asph, asph.map, { strength: 5, normal: 0.9, rough: [0.62, 0.96], roughDir: 1, ao: 1 });
    G.pbr(side, side.map, { strength: 4, normal: 0.8, rough: [0.7, 0.97], ao: 1 });
    G.pbr(cobble, cobble.map, { strength: 7, normal: 1.2, rough: [0.55, 0.95], ao: 1.2 });
    G.pbr(curb, curb.map, { strength: 4, normal: 0.6, rough: [0.7, 0.95], ao: 0.8 });
    G.pbr(conc, conc.map, { strength: 4, normal: 0.7, rough: [0.72, 0.97], ao: 0.9 });
    const roadMats = { asph, bridgeAsph, side, cobble, wood, mark, curb, conc };
    const RB = bucketMap();
    const KB = bucketMap();
    const OT = G.ll(47.0518, 8.3045), CEN = G.ll(47.0505, 8.308);
    const nrm = new T.Vector3();
    const gv = (b, x, z, yOff, uvs, col, minY = -Infinity, heightFn = null) => { const y = heightFn ? heightFn(x, z) : Math.max(G.groundY(x, z) + yOff, minY); G.groundN(x, z, nrm); V(b, x, y, z, nrm.x, nrm.y, nrm.z, x * uvs, z * uvs, col); };
    // Per-point left normals (averaged over neighbours) keep offset strips continuous at bends.
    const leftNormals = (pts) => pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      return [-tz, tx];
    });
    // Horizontal strip between lateral offsets o0 < o1 (positive = left of travel).
    function band(mat, pts, o0, o1, uvs, col, heightFn) {
      const N = leftNormals(pts), A = [], B = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], n = N[i]; A.push([p[0] + n[0] * o1, p[1] + n[1] * o1]); B.push([p[0] + n[0] * o0, p[1] + n[1] * o0]); }
      for (let i = 0; i < pts.length - 1; i++) {
        const b = RB.at(mat + '|' + ck(pts[i][0], pts[i][1]));
        for (const q of [A[i], B[i + 1], B[i], A[i], A[i + 1], B[i + 1]]) gv(b, q[0], q[1], 0, uvs, col, -Infinity, heightFn);
      }
    }
    function ribbon(mat, pts, w, yOff, uvs, col = WHITE, minY = -Infinity, heightFn = null) {
      band(mat, pts, -w / 2, w / 2, uvs, col, heightFn || ((x, z) => Math.max(G.groundY(x, z) + yOff, minY)));
    }
    // Vertical face at lateral offset `off`. facing = +1 points left of travel, -1 right.
    function wall(mat, pts, off, bottomFn, topFn, facing, col) {
      const N = leftNormals(pts), P = pts.map((p, i) => [p[0] + N[i][0] * off, p[1] + N[i][1] * off]);
      let along = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], c = P[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (L < 0.01) continue;
        const nx = (-(c[1] - a[1]) / L) * facing, nz = ((c[0] - a[0]) / L) * facing;
        const ab = bottomFn(a[0], a[1]), at = topFn(a[0], a[1]), cb = bottomFn(c[0], c[1]), ct = topFn(c[0], c[1]);
        const u0 = along * 0.35, u1 = (along + L) * 0.35; along += L;
        const vA = [a[0], ab, a[1], u0, ab * 0.35], vB = [c[0], cb, c[1], u1, cb * 0.35], vC = [c[0], ct, c[1], u1, ct * 0.35], vD = [a[0], at, a[1], u0, at * 0.35];
        const order = facing > 0 ? [vA, vB, vC, vA, vC, vD] : [vA, vC, vB, vA, vD, vC];
        const b = RB.at(mat + '|' + ck(a[0], a[1]));
        for (const v of order) V(b, v[0], v[1], v[2], nx, 0, nz, v[3], v[4], col);
      }
    }
    function disc(mat, p, r, yOff, uvs, col = WHITE, minY = -Infinity, heightFn = null) {
      const b = RB.at(mat + '|' + ck(p[0], p[1])), N = 18;
      for (let k = 0; k < N; k++) {
        const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
        gv(b, p[0], p[1], yOff, uvs, col, minY, heightFn); gv(b, p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r, yOff, uvs, col, minY, heightFn); gv(b, p[0] + Math.cos(a0) * r, p[1] + Math.sin(a0) * r, yOff, uvs, col, minY, heightFn);
      }
    }
    function lineRange(pts, cum, d0, d1, off, w, col, yLift = 0, heightFn = null) {
      let i = 0;
      const P = (d) => { while (i < pts.length - 2 && cum[i + 1] < d) i++; const a = pts[i], b = pts[i + 1], sl = cum[i + 1] - cum[i] || 1, t = (d - cum[i]) / sl; const tx = (b[0] - a[0]) / sl, tz = (b[1] - a[1]) / sl; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, tz]; };
      for (let s = d0; s < d1 - 0.01; s += 2.5) {
        const s1 = Math.min(d1, s + 2.5), A = P(s), B = P(s1);
        const q = (p, o) => [p[0] - p[3] * o, p[1] + p[2] * o];
        const a1 = q(A, off - w / 2), a2 = q(A, off + w / 2), b1 = q(B, off - w / 2), b2 = q(B, off + w / 2);
        const bk = RB.at('mark|' + ck(A[0], A[1]));
        gv(bk, a1[0], a1[1], 0.16 + yLift, 0, col, -Infinity, heightFn); gv(bk, a2[0], a2[1], 0.16 + yLift, 0, col, -Infinity, heightFn); gv(bk, b2[0], b2[1], 0.16 + yLift, 0, col, -Infinity, heightFn);
        gv(bk, a1[0], a1[1], 0.16 + yLift, 0, col, -Infinity, heightFn); gv(bk, b2[0], b2[1], 0.16 + yLift, 0, col, -Infinity, heightFn); gv(bk, b1[0], b1[1], 0.16 + yLift, 0, col, -Infinity, heightFn);
      }
    }
    const WL = [0.97, 0.97, 0.94], YL = [0.95, 0.72, 0.05];
    function markings(pts, type, w, seed, yLift = 0, heightFn = null) {
      const cum = [0]; for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
      const total = cum[cum.length - 1], trim = 5; if (total < 2 * trim + 4) return;
      const dashed = (off) => { for (let d = trim; d < total - trim; d += 9) lineRange(pts, cum, d, Math.min(d + 3.5, total - trim), off, 0.15, WL, yLift, heightFn); };
      if (type === 0) { lineRange(pts, cum, trim, total - trim, -0.14, 0.12, WL, yLift, heightFn); lineRange(pts, cum, trim, total - trim, 0.14, 0.12, WL, yLift, heightFn); dashed(-3); dashed(3); }
      else if (type <= 3) dashed(0);
      if (type <= 4) { const e = w / 2 - 0.4, ew = type <= 2 ? 0.17 : 0.12; lineRange(pts, cum, trim, total - trim, -e, ew, WL, yLift, heightFn); lineRange(pts, cum, trim, total - trim, e, ew, WL, yLift, heightFn); }
      if (type <= 2 && total > 45) for (const [k, d0] of [[1, 3.5], [2, total - 7.5]]) {
        if (G.hash(seed * 3.7 + k) > 0.45) continue;
        for (let o = -w / 2 + 0.6; o < w / 2 - 0.5; o += 1.0) lineRange(pts, cum, d0, d0 + 4, o + 0.25, 0.5, YL, yLift, heightFn);
      }
    }

    const roads = (out.roads = []);
    const segs = new Map(); const SC = 40;
    const graph = new Map(); const gk = roadKey;
    // Points of a prepared road between two along-distances, with exact interpolated ends.
    function sliceRoad(R, d0, d1) {
      const { sp, cum } = R;
      const at = (d) => {
        let i = 0; while (i < cum.length - 2 && cum[i + 1] < d) i++;
        const t = G.clamp((d - cum[i]) / ((cum[i + 1] - cum[i]) || 1), 0, 1);
        return [sp[i][0] + (sp[i + 1][0] - sp[i][0]) * t, sp[i][1] + (sp[i + 1][1] - sp[i][1]) * t];
      };
      const o = [at(d0)];
      for (let i = 0; i < sp.length; i++) if (cum[i] > d0 + 0.05 && cum[i] < d1 - 0.05) o.push(sp[i]);
      o.push(at(d1));
      return o;
    }
    // Along-distance spans of a road that are not interrupted by joining streets.
    function openSpans(R) {
      const gaps = R.gaps.slice().sort((a, b) => a[0] - b[0]), spans = [];
      let cur = 0;
      for (const [g0, g1] of gaps) { if (g0 > cur) spans.push([cur, Math.min(g0, R.total)]); cur = Math.max(cur, g1); }
      if (cur < R.total) spans.push([cur, R.total]);
      return spans.filter(([a, b]) => b - a > 1.2);
    }
    const isWater = (x, z) => G.inNear(x, z) && G.renderY(x, z) < 0;
    const CURB_COL = [0.93, 0.92, 0.9], SIDEWALK_COL = [0.86, 0.85, 0.83], CONC_COL = [0.82, 0.81, 0.79], PARAPET_H = 1.0;

    for (const R of out.prepared) {
      const { ri, type, name, flag, pts, w, sp, deckLift } = R;
      const isBridge = flag === 1;
      const surfaceAt = isBridge ? R.bridgeAt : R.heightAt;
      const old = Math.hypot(pts[0][0] - OT[0], pts[0][1] - OT[1]) < 330;
      const asphaltTone = 0.9 + G.hash(ri) * 0.08;
      const tint = [asphaltTone, asphaltTone, asphaltTone];

      if (type === 7) {
        ribbon('wood', sp, 4.2, 0, 0.14, WHITE, -Infinity, R.bridgeAt);
      } else {
        // Without sidewalks a bridge's asphalt runs right up to its parapet.
        const deckHalf = isBridge && !hasSidewalk(type) ? w / 2 + 0.35 : w / 2;
        band('asph', sp, -deckHalf, deckHalf, 0.14, tint, surfaceAt);
        disc('asph', sp[0], w / 2, 0, 0.14, tint, -Infinity, surfaceAt);
        disc('asph', sp[sp.length - 1], w / 2, 0, 0.14, tint, -Infinity, surfaceAt);

        if (hasSidewalk(type)) {
          const top = (x, z) => surfaceAt(x, z, CURB_H);
          for (const [d0, d1] of openSpans(R)) {
            const piece = sliceRoad(R, d0, d1);
            for (const s of [-1, 1]) {
              const inner = s * (w / 2), outer = s * (w / 2 + SIDEWALK_W);
              band('side', piece, Math.min(inner, outer), Math.max(inner, outer), 0.28, SIDEWALK_COL, top);
              // Curb face toward the carriageway.
              wall('curb', piece, inner, (x, z) => surfaceAt(x, z, -0.02), top, -s, CURB_COL);
              // Outer face closes the step down to the terrain on normal streets.
              if (!isBridge) wall('curb', piece, outer, (x, z) => Math.min(surfaceAt(x, z, -0.34), G.renderY(x, z) - 0.12), top, s, CURB_COL);
            }
          }
        } else if (!isBridge) {
          // A dark skirt reaches down into the ground so no gap opens under the asphalt edge.
          for (const s of [-1, 1]) wall('asph', sp, s * (w / 2), (x, z) => Math.min(surfaceAt(x, z, -0.3), G.renderY(x, z) - 0.12), (x, z) => surfaceAt(x, z), s, tint);
        }

        if (isBridge) {
          const walk = hasSidewalk(type) ? CURB_H : 0;
          const edge = hasSidewalk(type) ? w / 2 + SIDEWALK_W : deckHalf;
          const rise = (x, z) => G.clamp((R.bridgeAt(x, z) - R.heightAt(x, z)) / 0.9, 0, 1);
          const parapetTop = (x, z) => R.bridgeAt(x, z, walk) + PARAPET_H * smooth5(rise(x, z));
          // Deck slab bottom; over land it reaches down to the ground so ramps read as embankments.
          const slabBottom = (x, z) => {
            const deck = R.bridgeAt(x, z) - 0.9;
            return isWater(x, z) ? deck : Math.min(deck, G.renderY(x, z) - 0.3);
          };
          for (const s of [-1, 1]) {
            const innerOff = s * edge, outerOff = s * (edge + 0.3);
            wall('conc', sp, innerOff, (x, z) => R.bridgeAt(x, z, walk), parapetTop, -s, CONC_COL);
            band('conc', sp, Math.min(innerOff, outerOff), Math.max(innerOff, outerOff), 0.3, CONC_COL, parapetTop);
            wall('conc', sp, outerOff, slabBottom, parapetTop, s, CONC_COL);
          }
          // Underside of the deck slab.
          {
            const N = leftNormals(sp), half = edge + 0.3;
            for (let i = 0; i < sp.length - 1; i++) {
              const b = RB.at('conc|' + ck(sp[i][0], sp[i][1]));
              const A0 = [sp[i][0] + N[i][0] * half, sp[i][1] + N[i][1] * half], B0 = [sp[i][0] - N[i][0] * half, sp[i][1] - N[i][1] * half];
              const A1 = [sp[i + 1][0] + N[i + 1][0] * half, sp[i + 1][1] + N[i + 1][1] * half], B1 = [sp[i + 1][0] - N[i + 1][0] * half, sp[i + 1][1] - N[i + 1][1] * half];
              for (const q of [A0, B0, B1, A0, B1, A1]) { const y = R.bridgeAt(q[0], q[1]) - 0.9; V(b, q[0], y, q[1], 0, -1, 0, q[0] * 0.3, q[1] * 0.3, CONC_COL); }
            }
          }
          // Piers wherever the deck spans open water.
          for (let d = 14; d < R.total - 14; d += 24) {
            const piece = sliceRoad(R, d - 0.7, d + 0.7);
            const mid = piece[Math.floor(piece.length / 2)];
            if (!isWater(mid[0], mid[1])) continue;
            const pierHalf = edge * 0.72, bottom = () => -6, top = (x, z) => R.bridgeAt(x, z) - 0.88;
            for (const s of [-1, 1]) wall('conc', piece, s * pierHalf, bottom, top, s, CONC_COL);
            const a = piece[0], c = piece[piece.length - 1], N = leftNormals([a, c]);
            for (const [p, dir] of [[a, -1], [c, 1]]) {
              const left = [p[0] + N[0][0] * pierHalf, p[1] + N[0][1] * pierHalf], right = [p[0] - N[0][0] * pierHalf, p[1] - N[0][1] * pierHalf];
              wall('conc', dir > 0 ? [left, right] : [right, left], 0, bottom, top, 1, CONC_COL);
            }
          }
        }
      }

      if (type <= 4 && (!old || type <= 2)) markings(sp, type, w, ri, 0, (x, z) => surfaceAt(x, z, 0.035));
      const road = { type, name, w, pts, idx: roads.length, bridge: isBridge, deckLift, rampLength: BRIDGE_RAMP, surfaceYAt: surfaceAt };
      roads.push(road);
      if (type <= 4) for (const [p, start] of [[pts[0], true], [pts[pts.length - 1], false]]) { const k = gk(p); if (!graph.has(k)) graph.set(k, []); graph.get(k).push({ road: road.idx, start }); }
      if (name >= 0) for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], key = Math.floor((a[0] + b[0]) / 2 / SC) + ',' + Math.floor((a[1] + b[1]) / 2 / SC);
        if (!segs.has(key)) segs.set(key, []); segs.get(key).push([a[0], a[1], b[0], b[1], name]);
      }
      if (type === 7) kapell(sp, deckLift);
    }
    out.roadSurfaceAt = (x, z) => {
      let best = Infinity, height = null;
      for (const road of roads) {
        if (road.type > 6 || !road.surfaceYAt) continue;
        const pts = road.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
          const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
          const d2 = (x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2;
          const limit = (road.w * 0.5 + 2.5) ** 2;
          if (d2 < best && d2 <= limit) { best = d2; height = road.surfaceYAt(x, z); }
        }
      }
      return height;
    };
    out.graph = graph; out.gk = gk; out.segs = segs; out.SC = SC;

    function kapell(sp, deckLift = 0) {
      const roofC = hexRGB(0x7d3b2a), woodC = hexRGB(0x5a3a22);
      for (let i = 0; i < sp.length - 1; i++) {
        const a = sp[i], b = sp[i + 1]; let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        const nx = -tz, nz = tx, ya = G.groundY(a[0], a[1]) + 0.13 + deckLift, yb = G.groundY(b[0], b[1]) + 0.13 + deckLift;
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
          // Repeated timber balusters make the bridge railing read as a crafted wooden structure.
          if (i % 2 === 0) {
            const postBase = ya + 0.08, postTop = ya + 1.18, half = 0.105;
            const cx = a[0] + nx * 2.12 * s, cz = a[1] + nz * 2.12 * s;
            const corners = [
              [cx - tx * half - nx * half * s, cz - tz * half - nz * half * s],
              [cx + tx * half - nx * half * s, cz + tz * half - nz * half * s],
              [cx + tx * half + nx * half * s, cz + tz * half * s],
              [cx - tx * half + nx * half * s, cz - tz * half + nz * half * s],
            ];
            const pb = KB.at('woodb|' + ck(cx, cz));
            for (let f = 0; f < 4; f++) {
              const p0 = corners[f], p1 = corners[(f + 1) % 4];
              const npx = (p1[1] - p0[1]) * s, npz = (p0[0] - p1[0]) * s;
              for (const v of [[p0[0], postBase, p0[1]], [p1[0], postBase, p1[1]], [p1[0], postTop, p1[1]], [p0[0], postBase, p0[1]], [p1[0], postTop, p1[1]], [p0[0], postTop, p0[1]]]) V(pb, v[0], v[1], v[2], npx, 0, npz, 0, 0, woodC);
            }
          }
        }
      }
    }

    const oldFacade = G.tex('facade_old.jpg'), classicFacade = G.tex('facade_classic.jpg');
    const modernFacade = G.tex('facade_modern.jpg'), shopFacade = G.tex('shop.jpg');
    const roofTexture = G.tex('roof.jpg'), concreteTexture = G.tex('sidewalk.jpg');
    // The existing facade maps already contain window layouts. Reusing them as
    // subtle bump maps gives those details depth while keeping the wall meshes
    // as clean, separate shells for a future interior/doorway system.
    const facM = {
      old: G.facadeGlow(new T.MeshStandardMaterial({ map: oldFacade, bumpMap: oldFacade, bumpScale: 0.035, vertexColors: true, roughness: 0.84, metalness: 0, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      classic: G.facadeGlow(new T.MeshStandardMaterial({ map: classicFacade, bumpMap: classicFacade, bumpScale: 0.045, vertexColors: true, roughness: 0.78, metalness: 0.015, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      modern: G.facadeGlow(new T.MeshStandardMaterial({ map: modernFacade, bumpMap: modernFacade, bumpScale: 0.065, vertexColors: true, roughness: 0.48, metalness: 0.12, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), false),
      shop: G.facadeGlow(new T.MeshStandardMaterial({ map: shopFacade, bumpMap: shopFacade, bumpScale: 0.05, vertexColors: true, roughness: 0.42, metalness: 0.08, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), true),
      roof: G.antiTile(new T.MeshStandardMaterial({ name: 'roof', map: roofTexture, bumpMap: roofTexture, bumpScale: 0.025, color: new T.Color(1.38, 1.28, 1.22), vertexColors: true, roughness: 0.8, side: T.DoubleSide })),
      flat: G.antiTile(new T.MeshStandardMaterial({ name: 'flat', map: concreteTexture, bumpMap: concreteTexture, bumpScale: 0.035, color: 0xa3a19c, vertexColors: true, roughness: 0.93, side: T.DoubleSide })),
      woodb: wood,
      detail: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12, side: T.DoubleSide }),
      // Stone trim: socles, cornices, floor bands, chimneys and rooftop plant.
      trim: G.antiTile(new T.MeshStandardMaterial({ name: 'trim', map: concreteTexture, bumpMap: concreteTexture, bumpScale: 0.03, vertexColors: true, roughness: 0.88, side: T.DoubleSide })),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55, side: T.DoubleSide }),
  };
  // Dark facade pixels are window glass: they get low roughness so the sky
  // reflects in them, while plaster and stone stay matte.
  G.pbr(facM.old, oldFacade, { strength: 3, normal: 0.8, rough: [0.18, 0.92], roughDir: 1, ao: 1 });
  G.pbr(facM.classic, classicFacade, { strength: 3, normal: 0.8, rough: [0.15, 0.9], roughDir: 1, ao: 1 });
  G.pbr(facM.modern, modernFacade, { strength: 2.5, normal: 0.6, rough: [0.08, 0.7], roughDir: 1, ao: 0.9 });
  G.pbr(facM.shop, shopFacade, { strength: 2.5, normal: 0.6, rough: [0.1, 0.75], roughDir: 1, ao: 0.9 });
  G.pbr(facM.roof, roofTexture, { strength: 6, normal: 1, rough: [0.6, 0.95], ao: 1.2 });
  G.pbr(facM.flat, concreteTexture, { strength: 4, normal: 0.7, rough: [0.75, 0.97], ao: 1 });
  G.pbr(facM.trim, concreteTexture, { strength: 4, normal: 0.7, rough: [0.7, 0.95], ao: 1 });
    for (const k of ['old', 'classic', 'modern', 'shop']) facM[k].emissiveMap = null;
    const PAL = {
      old: [0xf3e9d2, 0xefd9a8, 0xe8c39a, 0xf2d5c4, 0xdfe6e3, 0xf4f1ea, 0xe9d8b0, 0xd9b99b, 0xc9d6c1, 0xf0c9a8],
      classic: [0xefe3c6, 0xe6d6b5, 0xf1ead8, 0xd8c7a6, 0xf3eee4],
      modern: [0xe8e8e6, 0xd8d8d4, 0xcfcac0, 0xe2ddd2, 0xbfc4c6, 0xd6d0c4],
      // Multipliers over the terracotta tile texture: fresh, sun-bleached, weathered,
      // sooty brown and two slate-like greys.
      roof: [0xfff4ec, 0xf2e2d6, 0xe8d0c0, 0xd9c2b4, 0xc9b2a6, 0xb3a8a6, 0x9fa2a8],
    };
    const BB = bucketMap();
    // Separate, chunk-batched geometry for per-building architectural details.
    const DB = bucketMap();
    const quadV = (b, p0, p1, p2, p3, n, uv, c0, c1) => { const P = [p0, p1, p2, p0, p2, p3], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]], C = [c0, c0, c1, c0, c1, c1]; for (let i = 0; i < 6; i++) V(b, P[i][0], P[i][1], P[i][2], n[0], n[1], n[2], U[i][0], U[i][1], C[i]); };
    // Lässt eine echte, bodentiefe Türöffnung in einer triangulierten Fassadenfläche frei.
    function quadDoor(b, p0, p1, p2, p3, n, uv, c0, c1, fraction, vBottom, vTop) {
      const sample = (u, v) => {
        const a = 1 - u, d = 1 - v;
        const pos = [0, 1, 2].map((k) => p0[k] * a * d + p1[k] * u * d + p2[k] * u * v + p3[k] * a * v);
        const tex = [0, 1].map((k) => uv[0][k] * a * d + uv[1][k] * u * d + uv[2][k] * u * v + uv[3][k] * a * v);
        const col = [0, 1, 2].map((k) => c0[k] * d + c1[k] * v);
        return { pos, tex, col };
      };
      const add = (u0, v0, u1, v1) => {
        if (u1 - u0 < 1e-5 || v1 - v0 < 1e-5) return;
        const a = sample(u0, v0), bb = sample(u1, v0), c = sample(u1, v1), d = sample(u0, v1);
        quadV(b, a.pos, bb.pos, c.pos, d.pos, n, [a.tex, bb.tex, c.tex, d.tex], a.col, c.col);
      };
      const half = Math.min(0.18, 0.82 / Math.max(1.4, Math.hypot(p1[0] - p0[0], p1[2] - p0[2])));
      add(0, 0, 1, vBottom); add(0, vBottom, 0.5 - half, vTop); add(0.5 + half, vBottom, 1, vTop); add(0, vTop, 1, 1);
    }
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
    // Horizontal ledge projecting `out` metres from a wall edge between y0 and y1.
    // Ends are stretched along the wall so neighbouring ledges close at corners.
    const UP = [0, 1, 0], DOWN = [0, -1, 0];
    function ledge(b, p, q, nn, tx, tz, y0, y1, out, col, withBottom) {
      const ax = p[0] - tx * out, az = p[1] - tz * out, bx = q[0] + tx * out, bz = q[1] + tz * out;
      const aox = ax + nn[0] * out, aoz = az + nn[2] * out, bOutX = bx + nn[0] * out, bOutZ = bz + nn[2] * out;
      const L = Math.hypot(bx - ax, bz - az) / 3, H = (y1 - y0) / 3;
      const shade = col.map((v) => v * 0.78);
      quadV(b, [aox, y0, aoz], [bOutX, y0, bOutZ], [bOutX, y1, bOutZ], [aox, y1, aoz], nn, [[0, 0], [L, 0], [L, H], [0, H]], shade, col);
      if (withBottom) quadV(b, [ax, y0, az], [bx, y0, bz], [bOutX, y0, bOutZ], [aox, y0, aoz], DOWN, [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], shade, shade);
      quadV(b, [aox, y1, aoz], [bOutX, y1, bOutZ], [bx, y1, bz], [ax, y1, az], UP, [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], col, col);
    }
    // Upright box on an oriented footprint (no bottom face).
    function prism(b, cx, cz, ux, uz, hu, hv, y0, y1, col, topCol = col) {
      const vx = -uz, vz = ux;
      const c = [[hu, hv], [-hu, hv], [-hu, -hv], [hu, -hv]].map(([u, v]) => [cx + ux * u + vx * v, cz + uz * u + vz * v]);
      const H = (y1 - y0) / 3, sides = col.map((v) => v * 0.86);
      for (let i = 0; i < 4; i++) {
        const a = c[i], d = c[(i + 1) % 4], L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
        let nx = (d[1] - a[1]) / L, nz = -(d[0] - a[0]) / L;
        if (nx * ((a[0] + d[0]) / 2 - cx) + nz * ((a[1] + d[1]) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
        quadV(b, [a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [a[0], y1, a[1]], [nx, 0, nz], [[0, 0], [L / 3, 0], [L / 3, H], [0, H]], i % 2 ? sides : col, i % 2 ? sides : col);
      }
      quadV(b, [c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], UP, [[0, 0], [hu, 0], [hu, hv], [0, hv]], topCol, topCol);
    }

    // Kleine Metadaten bleiben für alle Gebäude erhalten; Räume und Ausstattung werden später erst in Spielnähe erzeugt.
    out.interiorBuildings = [];
    // Eigenes Landmark-Modell für den Bahnhof Luzern.
    const stationCenter = G.ll(47.0502, 8.3099);
    const stationX = stationCenter[0], stationZ = stationCenter[1];
    D.buildings.forEach((b, bi) => {
      const info = bInfo[bi]; if (!info || info.A < 8) return;
      // Bahnhofareal freihalten; hier entsteht das eigene Bahnhofsmodell.
      if (Math.abs(info.cx - stationX) < 92 && Math.abs(info.cz - stationZ) < 92) return;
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
      const trimCol = tint.map((v) => Math.min(1, v * 1.08 + 0.04));
      const socleCol = hexRGB([0x8e877b, 0x7c766d, 0x9a9184, 0x6f6c66][Math.floor(hs2 * 4)]);
      const socleModern = hexRGB(hs < 0.5 ? 0x5d6064 : 0x8a8a86), copingCol = hexRGB(0x6d7378);
      const fasciaCol = hexRGB([0x2c3238, 0x3b2f2a, 0x24384a, 0x4a3a2c][Math.floor(hs * 4)]);
      const gys = pts.map((p) => G.groundY(p[0], p[1]));
      const baseY = Math.min(...gys) - 1.5, topG = Math.max(...gys), wallTop = topG + h;
      const key = ck(cx, cz);
      let doorEdge = -1, doorLen = 0;
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len > doorLen) { doorLen = len; doorEdge = i; } }
      const towerLandmark = G.TOWER && Math.hypot(cx - G.TOWER.site.x, cz - G.TOWER.site.z) < 45;
      const roomArea = A >= 22 && doorLen >= 2.6 && h >= 3.1 && !towerLandmark;
      if (roomArea) {
        const p = pts[doorEdge], q = pts[(doorEdge + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), nx = sgn * dz / len, nz = -sgn * dx / len;
        const floorY = G.groundY(cx, cz) + 0.035;
        const category = shop ? 'Laden' : kind === 1 ? 'Kirche' : kind === 2 ? 'Öffentliches Gebäude' : h > 14 ? 'Wohnhaus' : 'Haus';
        out.interiorBuildings.push({ id: bi, pts, outline: pts.flat(), cx, cz, area: A, height: h, floorY, floors: Math.max(1, Math.min(6, Math.floor(h / 3.2))), category, shop,
          obb: obbOf(pts), door: { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, nx, nz, tx: dx / len, tz: dz / len, len } });
      }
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
          const shopFace = [[p[0], eg, p[1]], [q[0], eg, q[1]], [q[0], eg + 4.2, q[1]], [p[0], eg + 4.2, p[1]]];
          if (i === doorEdge && roomArea) quadDoor(sb, ...shopFace, nn, [[0, 0.01], [sbays, 0.01], [sbays, 0.99], [0, 0.99]], tintAO, WHITE, 0.5, 0, 2.25 / 4.2);
          else quadV(sb, ...shopFace, nn, [[0, 0.01], [sbays, 0.01], [sbays, 0.99], [0, 0.99]], tintAO, WHITE);
          quadV(fb, [p[0], baseY, p[1]], [q[0], baseY, q[1]], [q[0], eg, q[1]], [p[0], eg, p[1]], nn, [[0.02, 0.03], [0.04, 0.03], [0.04, 0.05], [0.02, 0.05]], tintAO, tintAO);
        }
        const yb = shop ? start : baseY;
        const facadeFace = [[p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], wallTop, q[1]], [p[0], wallTop, p[1]]];
        const facadeUv = [[0, (yb - start) / fh], [bays, (yb - start) / fh], [bays, floors], [0, floors]], facadeBottom = shop ? tint.map((v) => v * 0.85) : tintAO;
        if (i === doorEdge && roomArea && !shop) {
          const doorBottom = G.clamp((eg - yb) / (wallTop - yb), 0, 1), doorTop = G.clamp((eg + 2.35 - yb) / (wallTop - yb), 0, 1);
          quadDoor(fb, ...facadeFace, nn, facadeUv, facadeBottom, tint, 0.5, doorBottom, doorTop);
        } else quadV(fb, ...facadeFace, nn, facadeUv, facadeBottom, tint);
        if (A >= 45 && L > 1.6) {
          const tx = dx / L, tz = dz / L, tb = DB.at('trim|' + key);
          const historic = variant === 'old' || variant === 'classic' || kind === 1 || kind === 2;
          // Stone socle grounds the building instead of the wall just vanishing into the terrain.
          if (!shop) {
            if (i === doorEdge && roomArea) {
              const half = Math.min(0.18, 0.82 / L), point = (t) => [p[0] + dx * t, p[1] + dz * t];
              ledge(tb, p, point(0.5 - half), nn, tx, tz, baseY, eg + (historic ? 0.85 : 0.5), 0.07, historic ? socleCol : socleModern, false);
              ledge(tb, point(0.5 + half), q, nn, tx, tz, baseY, eg + (historic ? 0.85 : 0.5), 0.07, historic ? socleCol : socleModern, false);
            } else ledge(tb, p, q, nn, tx, tz, baseY, eg + (historic ? 0.85 : 0.5), 0.07, historic ? socleCol : socleModern, false);
          }
          // Shop fascia above the display windows.
          else ledge(tb, p, q, nn, tx, tz, eg + 4.05, eg + 4.5, 0.16, fasciaCol, true);
          if (historic && h >= 6) {
            // Profiled main cornice under the eaves plus a floor band above the ground floor.
            ledge(tb, p, q, nn, tx, tz, wallTop - 0.55, wallTop - 0.32, 0.12, trimCol, true);
            ledge(tb, p, q, nn, tx, tz, wallTop - 0.32, wallTop - 0.04, 0.26, trimCol, true);
            if (floors >= 3 && !shop) ledge(tb, p, q, nn, tx, tz, start + fh - 0.12, start + fh + 0.08, 0.09, trimCol, true);
          } else if (h >= 6) {
            // Modern buildings get a slim metal coping instead.
            ledge(tb, p, q, nn, tx, tz, wallTop - 0.18, wallTop + 0.02, 0.06, copingCol, true);
          }
        }
        // Give buildings individual silhouettes: deterministic balconies, railings
        // and facade accents, all merged into one mesh per 300 m world chunk.
        const balconyChance = G.hash(bi * 19.73 + i * 5.17);
        if (A > 65 && kind !== 1 && kind !== 2 && L > 5.5 && balconyChance > 0.28 && balconyChance < 0.9) {
          const tangentX = dx / L, tangentZ = dz / L;
          const depth = 0.72 + hs * 0.42;
          const balconyHalf = Math.min(0.78, (L / bays) * (0.27 + hs2 * 0.08));
          const detail = DB.at('detail|' + key);
          const slabCol = hexRGB(hs < 0.5 ? 0x777b7d : 0xaaa69d);
          const railCol = hexRGB(hs2 < 0.5 ? 0x343b40 : 0x59636a);
          const glassCol = hexRGB(0x8da9b2);
          for (let bay = 0; bay < bays; bay++) {
            if ((bay + bi) % 2 !== 0 || G.hash(bi * 31.7 + i * 7.1 + bay * 13.3) < 0.38) continue;
            const floorIndex = 1 + Math.floor(G.hash(bi * 17.1 + bay * 3.7 + i) * Math.max(1, floors - 1));
            if (floorIndex >= floors) continue;
            const along = (bay + 0.5) * (L / bays);
            const bx = p[0] + tangentX * along + nn[0] * 0.12;
            const bz = p[1] + tangentZ * along + nn[2] * 0.12;
            const by = start + floorIndex * fh + 0.12;
            const lx = bx - tangentX * balconyHalf, lz = bz - tangentZ * balconyHalf;
            const rx = bx + tangentX * balconyHalf, rz = bz + tangentZ * balconyHalf;
            const olx = lx + nn[0] * depth, olz = lz + nn[2] * depth;
            const orx = rx + nn[0] * depth, orz = rz + nn[2] * depth;
            // Concrete balcony floor.
            quadV(detail, [lx, by, lz], [rx, by, rz], [orx, by, orz], [olx, by, olz], [0, 1, 0],
              [[0, 0], [1, 0], [1, 1], [0, 1]], slabCol, slabCol);
            // Front glass/metal balustrade and its top rail.
            const railBottom = by + 0.12, railTop = by + 0.92;
            quadV(detail, [olx, railBottom, olz], [orx, railBottom, orz], [orx, railTop, orz], [olx, railTop, olz], nn,
              [[0, 0], [1, 0], [1, 1], [0, 1]], glassCol, glassCol);
            quadV(detail,
              [olx, railTop, olz], [orx, railTop, orz],
              [orx + nn[0] * 0.07, railTop + 0.07, orz + nn[2] * 0.07],
              [olx + nn[0] * 0.07, railTop + 0.07, olz + nn[2] * 0.07],
              nn, [[0, 0], [1, 0], [1, 1], [0, 1]], railCol, railCol);
            // Short side rails make the balcony read as a real projecting structure.
            for (const side of [-1, 1]) {
              const sx = side < 0 ? lx : rx, sz = side < 0 ? lz : rz;
              const ex = side < 0 ? olx : orx, ez = side < 0 ? olz : orz;
              const sideNormal = [side * tangentX, 0, side * tangentZ];
              quadV(detail, [sx, railBottom, sz], [ex, railBottom, ez], [ex, railTop, ez], [sx, railTop, sz],
                sideNormal, [[0, 0], [1, 0], [1, 1], [0, 1]], glassCol, glassCol);
            }
          }
        }
      }
      // Mapped roof colours are lifted toward white, since they multiply a texture that is already coloured.
      const roofCol = rcol >= 0 ? hexRGB(rcol).map((v) => 0.45 + v * 0.6) : hexRGB(PAL.roof[Math.floor(hs * PAL.roof.length)]);
      let flat = roofTag === 1 || A > 1500 || (variant === 'modern' && hs < 0.65 && A > 45) || (kind === 3 && A > 500);
      if (roofTag === 2 || kind === 1 || kind === 2 || (variant === 'old' && A < 1500)) flat = false;
      if (flat) {
        const fb = BB.at('flat|' + key); const tris = triangulate(pts);
        const c = hexRGB(0xb0aca6);
        for (const t of tris) for (const k of t) V(fb, pts[k][0], wallTop, pts[k][1], 0, 1, 0, pts[k][0] * 0.25, pts[k][1] * 0.25, c);
        const pb = BB.at(variant + '|' + key);
        for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; quadV(pb, [p[0], wallTop, p[1]], [q[0], wallTop, q[1]], [q[0], wallTop + 0.7, q[1]], [p[0], wallTop + 0.7, p[1]], [(sgn * dz) / L, 0, (-sgn * dx) / L], [[0.02, 0.03], [0.04, 0.03], [0.04, 0.05], [0.02, 0.05]], tint, tint); }
        // Rooftop plant: ventilation units, a stair/lift housing and skylight boxes.
        const ob = A > 90 ? obbOf(pts) : null;
        if (ob && ob.hu > 3 && ob.hv > 2.5) {
          const flatPoly = pts.flat(), mb = DB.at('metal|' + key), tb = DB.at('trim|' + key);
          const units = Math.min(5, 1 + Math.floor(hs * 2 + A / 500));
          for (let k = 0; k < units; k++) {
            const r1 = G.hash(bi * 13.7 + k * 3.1), r2 = G.hash(bi * 5.9 + k * 7.3), r3 = G.hash(bi * 2.3 + k * 11.9);
            const housing = k === 0 && A > 300;
            const hu = housing ? 1.6 + r3 * 0.8 : 0.5 + r3 * 0.9, hv = housing ? 1.3 + r1 * 0.6 : 0.4 + r1 * 0.6;
            const u = (r1 * 2 - 1) * Math.max(0, ob.hu - hu - 1.2), v = (r2 * 2 - 1) * Math.max(0, ob.hv - hv - 1.2);
            const ux = ob.cx + ob.ux * u + ob.vx * v, uz = ob.cz + ob.uz * u + ob.vz * v;
            let inside = pip(ux, uz, flatPoly);
            for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) if (inside) inside = pip(ux + ob.ux * hu * su + ob.vx * hv * sv, uz + ob.uz * hu * su + ob.vz * hv * sv, flatPoly);
            if (!inside) continue;
            if (housing) prism(tb, ux, uz, ob.ux, ob.uz, hu, hv, wallTop, wallTop + 2.6, tint.map((c) => c * 0.92), hexRGB(0x8f8c87));
            else prism(mb, ux, uz, ob.ux, ob.uz, hu, hv, wallTop, wallTop + 0.7 + r2 * 0.9, hexRGB(r3 < 0.5 ? 0xa9adb0 : 0x8d9296), hexRGB(0x7d8286));
          }
        }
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
          // Chimneys poke through the roof slopes of houses (not churches or halls).
          if (kind !== 1 && kind !== 2 && A > 50 && A < 1400) {
            const count = hs2 < 0.3 ? 2 : hs2 < 0.88 ? 1 : 0;
            const roofAt = (u, v) => {
              let y = ey + rise * (1 - Math.abs(v) / bb);
              if (inset > 0) y = Math.min(y, ey + (rise * (a - Math.abs(u))) / inset);
              return y;
            };
            const cb = DB.at('trim|' + key);
            const chimneyCol = hexRGB(hs < 0.4 ? 0x8a5a48 : 0xb5ada0).map((c, ci) => c * (0.9 + tint[ci] * 0.1));
            for (let k = 0; k < count; k++) {
              const u = (G.hash(bi * 5.3 + k * 11.1) * 2 - 1) * Math.max(0, (gable ? ob.hu : ob.hu - inset * 0.6) * 0.62);
              const v = (k % 2 ? 1 : -1) * bb * (0.18 + G.hash(bi * 2.1 + k) * 0.32);
              const ccx = ob.cx + ob.ux * u + ob.vx * v, ccz = ob.cz + ob.uz * u + ob.vz * v;
              const surf = roofAt(u, v), top = Math.max(surf + 1.1, ey + rise * 0.82) + hs * 0.5;
              prism(cb, ccx, ccz, ob.ux, ob.uz, 0.36, 0.3, surf - 0.6, top, chimneyCol, hexRGB(0x3a3633));
              prism(cb, ccx, ccz, ob.ux, ob.uz, 0.44, 0.38, top, top + 0.14, hexRGB(0x6b6863));
            }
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
    // Nur schmale Durchgänge an den tatsächlich modellierten Eingängen freigeben.
    for (const b of out.interiorBuildings) {
      const d = b.door;
      for (let along = -0.82; along <= 0.82; along += 0.25) for (let depth = -0.85; depth <= 0.6; depth += 0.25) {
        const x = d.x + d.tx * along + d.nx * depth, z = d.z + d.tz * along + d.nz * depth;
        const ix = Math.floor(x - CB.x0), iz = Math.floor(z - CB.z0);
        if (ix < 0 || iz < 0 || ix >= CB.w || iz >= CB.h) continue;
        const k = (iz * CB.w + ix) * 4;
        if (cellData[k + 2] < 128) { cellData[k] = 255; cellData[k + 1] = 0; cellData[k + 2] = 0; cellData[k + 3] = 255; }
      }
    }
    flush(BB, (m) => facM[m], world, true);
    flush(DB, (m) => facM[m], world, true);
    flush(KB, (m) => facM[m], world, true);
    flush(RB, (m) => roadMats[m], world, false);
    // Bahnhof Luzern: gewölbte Glas-Perronhalle, Stahlrippen und historisches Steinportal.
    {
      const station = new T.Group();
      const sx = stationX, sz = stationZ, sy = G.groundY(sx, sz);
      world.add(station);
      const mat = (color, roughness = 0.8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
      const stone = mat(0xb8b4aa, 0.9), stoneLight = mat(0xd0cbc0, 0.86);
      const steel = mat(0x454d55, 0.38, 0.78), darkSteel = mat(0x252c33, 0.48, 0.65);
      const glass = new T.MeshPhysicalMaterial({ color: 0x9dbbc9, roughness: 0.2, metalness: 0.18, transparent: true, opacity: 0.72, side: T.DoubleSide, depthWrite: false });
      const darkGlass = new T.MeshPhysicalMaterial({ color: 0x263d4b, roughness: 0.25, metalness: 0.22, transparent: true, opacity: 0.82, side: T.DoubleSide });
      const addBox = (w, h, d, x, y, z, material, cast = true) => {
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
        mesh.position.set(sx + x, sy + y, sz + z); mesh.castShadow = cast; mesh.receiveShadow = true; station.add(mesh); return mesh;
      };
      // Fundament und langgestreckter Bahnhofskörper.
      addBox(142, 1.6, 76, 0, 0.8, 25, stone);
      addBox(136, 1.1, 70, 0, 1.9, 25, darkSteel);
      addBox(132, 12, 2.2, 0, 8, -9, stoneLight);
      addBox(132, 12, 2.2, 0, 8, 59, stone);
      for (const z of [-9, 59]) {
        addBox(128, 9.4, 0.42, 0, 8.2, z, glass, false);
        for (let x = -63; x <= 63; x += 10.5) addBox(0.42, 11, 0.8, x, 7.8, z, steel);
        addBox(132, 0.55, 1.1, 0, 13.5, z, darkSteel);
      }
      for (const x of [-67, 67]) {
        addBox(1.4, 13, 68, x, 8, 25, stone);
        addBox(0.5, 9.5, 54, x + (x < 0 ? 0.8 : -0.8), 8.2, 25, darkGlass, false);
      }
      // Durchgehendes gewölbtes Glasdach.
      const roofGeo = new T.BufferGeometry(), roofPos = [], roofUv = [], roofIdx = [];
      const nx = 48, nz = 18;
      for (let ix = 0; ix <= nx; ix++) {
        const x = -68 + (136 * ix) / nx;
        for (let iz = 0; iz <= nz; iz++) {
          const zOff = -35 + (70 * iz) / nz;
          const archY = Math.sqrt(Math.max(0, 1 - (zOff / 35) ** 2));
          roofPos.push(sx + x, sy + 14.5 + archY * 15, sz + 25 + zOff);
          roofUv.push(ix / nx, iz / nz);
          if (ix < nx && iz < nz) {
            const a = ix * (nz + 1) + iz, b = a + nz + 1;
            roofIdx.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      roofGeo.setAttribute('position', new T.Float32BufferAttribute(roofPos, 3));
      roofGeo.setAttribute('uv', new T.Float32BufferAttribute(roofUv, 2));
      roofGeo.setIndex(roofIdx); roofGeo.computeVertexNormals();
      const roof = new T.Mesh(roofGeo, new T.MeshPhysicalMaterial({ color: 0x91aab7, roughness: 0.27, metalness: 0.22, transparent: true, opacity: 0.76, side: T.DoubleSide }));
      roof.receiveShadow = true; station.add(roof);
      // Sichtbare Stahlbögen über die ganze Hallenbreite.
      for (let x = -64; x <= 64; x += 16) {
        const points = [];
        for (let j = 0; j <= 24; j++) {
          const zOff = -35 + (70 * j) / 24;
          const archY = Math.sqrt(Math.max(0, 1 - (zOff / 35) ** 2));
          points.push(new T.Vector3(sx + x, sy + 14.5 + archY * 15, sz + 25 + zOff));
        }
        const curve = new T.CatmullRomCurve3(points);
        const rib = new T.Mesh(new T.TubeGeometry(curve, 32, 0.34, 7, false), steel);
        rib.castShadow = true; station.add(rib);
      }
      // Querträger und Stützen im Inneren.
      for (let z = -7; z <= 57; z += 8) addBox(136, 0.22, 0.28, 0, 15.1 + 15 * Math.sqrt(Math.max(0, 1 - ((z - 25) / 35) ** 2)), z, darkSteel, false);
      for (let x = -52; x <= 52; x += 26) {
        addBox(0.65, 8, 0.65, x, 5.5, 4, steel);
        addBox(0.65, 8, 0.65, x, 5.5, 46, steel);
      }
      for (const x of [-38, 0, 38]) {
        addBox(8, 0.45, 1.1, x, 2.4, 5, darkSteel);
        addBox(8, 0.45, 1.1, x, 2.4, 45, darkSteel);
      }
      // Historisches Steinportal auf der Seite des Bahnhofplatzes.
      const portalZ = -15;
      addBox(4.2, 14, 3.8, -12, 7, portalZ, stoneLight);
      addBox(4.2, 14, 3.8, 12, 7, portalZ, stoneLight);
      addBox(29, 2.2, 4.2, 0, 14.2, portalZ, stone);
      const arch = new T.Mesh(new T.TorusGeometry(8.3, 1.25, 12, 48, Math.PI), stoneLight);
      arch.position.set(sx, sy + 14.2, sz + portalZ); arch.castShadow = true; station.add(arch);
      addBox(14.5, 12.5, 0.7, 0, 7.2, portalZ - 1.8, darkGlass, false);
      addBox(34, 0.8, 5.2, 0, 16.2, portalZ, stoneLight);
      // Uhr am Portal.
      const clock = new T.Mesh(new T.CylinderGeometry(1.65, 1.65, 0.45, 32), mat(0xe6e0d0, 0.38, 0.1));
      clock.rotation.x = Math.PI / 2; clock.position.set(sx, sy + 20.4, sz + portalZ - 2.1); station.add(clock);
      const clockFace = new T.Mesh(new T.CircleGeometry(1.38, 32), mat(0x26323a, 0.35));
      clockFace.position.set(sx, sy + 20.4, sz + portalZ - 2.36); station.add(clockFace);
      addBox(0.12, 0.92, 0.08, 0, 20.55, portalZ - 2.43, stoneLight, false);
      const hand = addBox(0.78, 0.1, 0.08, 0.25, 20.4, portalZ - 2.43, stoneLight, false);
      hand.rotation.z = -0.42;
      const signCanvas = G.canvas(1024, 128), signCtx = signCanvas.getContext('2d');
      signCtx.fillStyle = '#26333c'; signCtx.fillRect(0, 0, 1024, 128);
      signCtx.fillStyle = '#f4f1e8'; signCtx.font = 'bold 66px Arial'; signCtx.textAlign = 'center'; signCtx.textBaseline = 'middle';
      signCtx.fillText('BAHNHOF LUZERN', 512, 66);
      const signTex = new T.CanvasTexture(signCanvas); signTex.colorSpace = T.SRGBColorSpace;
      const sign = new T.Mesh(new T.PlaneGeometry(23, 2.9), new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide }));
      sign.position.set(sx, sy + 17.7, sz + portalZ - 2.25); station.add(sign);
    }


    const treeGroup = new T.Group(); world.add(treeGroup);
    // Merges coloured parts into one vertex-coloured geometry. Foliage parts carry
    // their crown centre and radius, so each crown is darker underneath and inside,
    // sunlit at the top and slightly speckled — this reads as dense leaves rather
    // than a flat-shaded ball. Blades fade from a dark root to a light tip.
    function mergeColored(parts) {
      const P = [], N = [], C = [];
      for (const [geo, hex, opt] of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals();
        const c = hexRGB(hex); const p = g.attributes.position.array, nn = g.attributes.normal.array;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          P.push(x, y, z); N.push(nn[i], nn[i + 1], nn[i + 2]);
          let r = c[0], gr = c[1], b = c[2];
          if (opt && opt.crown) {
            const [ccx, ccy, ccz, cr] = opt.crown;
            const rel = G.clamp(((y - ccy) / cr) * 0.5 + 0.5, 0, 1);
            const edge = G.clamp(Math.hypot(x - ccx, y - ccy, z - ccz) / cr, 0, 1.2);
            const speck = 0.88 + G.hash(x * 12.9898 + y * 78.233 + z * 37.719) * 0.24;
            const lit = (0.46 + rel * 0.42 + edge * 0.14 + Math.max(0, nn[i + 1]) * 0.08) * speck;
            r *= lit * (1 + rel * 0.1); gr *= lit * (1 + rel * 0.04); b *= lit * (1 - rel * 0.14);
          } else if (opt && opt.blade) {
            const t = G.clamp(y / opt.blade, 0, 1), lit = 0.5 + t * 0.7;
            r *= lit * (1 + t * 0.12); gr *= lit; b *= lit * (1 - t * 0.2);
          } else {
            const sh = 0.72 + Math.min(1, Math.max(0, y) * 0.08) * 0.28;
            r *= sh; gr *= sh; b *= sh;
          }
          C.push(r, gr, b);
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
    }
    const tr = (g, x, y, z) => { g.translate(x, y, z); return g; };
    // Lumpy foliage clump: an icosphere with noisy radius so silhouettes stay irregular.
    const makeCrown = (radius, seed, detail = 1, squash = 0.88) => {
      const geo = new T.IcosahedronGeometry(radius, detail), p = geo.attributes.position;
      const off = new Map();
      for (let i = 0; i < p.count; i++) {
        // Seam-sharing vertices get identical offsets so the clump stays closed.
        const k = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
        if (!off.has(k)) off.set(k, 0.78 + G.hash(seed + off.size * 1.37) * 0.42);
        const s = off.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * squash, p.getZ(i) * s);
      }
      geo.computeVertexNormals(); return geo;
    };
    const crown = (r, seed, x, y, z, hex, detail = 1, squash = 0.88) => [tr(makeCrown(r, seed, detail, squash), x, y, z), hex, { crown: [x, y, z, r * 1.05] }];
    // Spruce tier: a cone whose rim is ragged and drooping like real branch ends.
    const tier = (r, h, y, seed, hex) => {
      const geo = new T.ConeGeometry(r, h, 9, 2), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const py = p.getY(i); if (py > h / 2 - 0.01) continue;
        const a = Math.atan2(p.getZ(i), p.getX(i)), t = (h / 2 - py) / h;
        const rag = 1 + (G.hash(seed + Math.round(a * 1.43) * 3.7) - 0.5) * 0.36 * t;
        p.setXYZ(i, p.getX(i) * rag, py - t * t * 0.35 * rag, p.getZ(i) * rag);
      }
      geo.computeVertexNormals();
      return [tr(geo, 0, y, 0), hex, { crown: [0, y - h * 0.15, 0, Math.max(r, h * 0.5)] }];
    };
    const pineG = mergeColored([
      [tr(new T.CylinderGeometry(0.11, 0.27, 9.6, 7), 0, 4.8, 0), 0x4f3a29],
      tier(2.9, 3.6, 2.7, 3, 0x2a472a),
      tier(2.4, 3.5, 4.5, 7, 0x2f4f2e),
      tier(1.9, 3.2, 6.2, 13, 0x375a34),
      tier(1.35, 2.8, 7.8, 17, 0x40633a),
      tier(0.8, 2.3, 9.3, 19, 0x47693d)
    ]);
    // Distant mountain forests keep the cheaper silhouette.
    const pineFarG = mergeColored([
      [tr(new T.CylinderGeometry(0.13, 0.25, 8.8, 6), 0, 4.4, 0), 0x59412d],
      [tr(new T.ConeGeometry(2.65, 4.0, 8, 1), 0, 3.0, 0), 0x29482a, { crown: [0, 3, 0, 2.7] }],
      [tr(new T.ConeGeometry(2.0, 4.4, 8, 1), 0, 5.2, 0), 0x315331, { crown: [0, 5.2, 0, 2.4] }],
      [tr(new T.ConeGeometry(1.2, 3.2, 7, 1), 0, 7.8, 0), 0x456b3b, { crown: [0, 7.8, 0, 1.8] }]
    ]);
    const branch = (len, rad, x, y, z, rz, ry) => { const g = new T.CylinderGeometry(rad * 0.6, rad, len, 5); g.translate(0, len / 2, 0); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; };
    // Broad lime/maple type with a forked trunk and many overlapping clumps.
    const leafG = mergeColored([
      [tr(new T.CylinderGeometry(0.19, 0.32, 3.6, 7), 0, 1.8, 0), 0x55402e],
      [branch(2.6, 0.16, 0, 3.2, 0, 0.62, 0.3), 0x55402e],
      [branch(2.4, 0.15, 0, 3.3, 0, -0.58, -0.4), 0x55402e],
      [branch(2.2, 0.13, 0, 3.4, 0, 0.5, 1.9), 0x55402e],
      crown(2.55, 17, 0, 5.4, 0, 0x40612d),
      crown(1.9, 29, -1.75, 5.2, 0.55, 0x4b6f35),
      crown(1.85, 43, 1.65, 5.35, -0.6, 0x46693a),
      crown(1.7, 61, 0.35, 5.0, 1.75, 0x4f7238, 0),
      crown(1.65, 73, -0.4, 5.1, -1.7, 0x44672f, 0),
      crown(1.6, 89, 0.1, 7.0, 0.3, 0x58793d),
      crown(1.2, 97, -1.1, 6.6, -0.8, 0x52753a, 0)
    ]);
    // Slender birch/poplar type with a pale trunk and a tall, narrow crown.
    const birchG = mergeColored([
      [tr(new T.CylinderGeometry(0.11, 0.19, 6.2, 7), 0, 3.1, 0), 0xd9d3c7],
      [tr(new T.CylinderGeometry(0.115, 0.13, 0.35, 7), 0, 1.6, 0), 0x2d2a27],
      [tr(new T.CylinderGeometry(0.1, 0.12, 0.3, 7), 0, 3.4, 0), 0x2d2a27],
      crown(1.6, 211, 0, 4.6, 0, 0x5a7d38, 1, 1.35),
      crown(1.35, 223, 0.45, 6.4, -0.25, 0x638840, 1, 1.4),
      crown(1.05, 233, -0.35, 7.9, 0.2, 0x6b9046, 0, 1.35),
      crown(0.95, 241, -0.6, 5.6, 0.6, 0x587a37, 0, 1.2)
    ]);
    const bushG = mergeColored([
      crown(1.05, 101, 0, 0.8, 0, 0x3f6830),
      crown(0.82, 117, -0.72, 0.62, 0.22, 0x4f7937, 0),
      crown(0.9, 131, 0.68, 0.66, -0.18, 0x456f36, 0),
      crown(0.68, 149, 0.05, 1.25, 0.58, 0x5a803e, 0),
      crown(0.6, 157, -0.3, 1.2, -0.5, 0x527a3a, 0)
    ]);
    const treeMat = G.sway(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 2.2, 0.0042, 'tree');
    const bushMat = G.sway(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.25, 0.016, 'bush');
    const flowerMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    const treeChunks = new Map(), bushChunks = new Map();
    const addTree = (x, z, kindT, s) => { const k = kindT + '|' + Math.floor(x / 600) + ',' + Math.floor(z / 600); if (!treeChunks.has(k)) treeChunks.set(k, []); treeChunks.get(k).push([x, G.groundY(x, z) - 0.2, z, s, G.hash(x * 0.37 + z)]); };
    const forestArea = D.forests.map((f) => { let a = 0; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) a += f[j] * f[i + 1] - f[i] * f[j + 1]; return Math.abs(a / 2); });
    const totalF = forestArea.reduce((a, b) => a + b, 0), density = Math.min(1 / 55, 9000 / Math.max(1, totalF));
    D.forests.forEach((f, fi) => {
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < f.length; k += 2) { mnx = Math.min(mnx, f[k]); mxx = Math.max(mxx, f[k]); mnz = Math.min(mnz, f[k + 1]); mxz = Math.max(mxz, f[k + 1]); }
      const want = Math.round(forestArea[fi] * density); let got = 0, tries = 0;
      while (got < want && tries < want * 4) { tries++; const x = mnx + G.hash(fi * 91.7 + tries * 1.31) * (mxx - mnx), z = mnz + G.hash(fi * 13.3 + tries * 2.77) * (mxz - mnz); if (!pip(x, z, f)) continue; const c = G.inNear(x, z) && x > CB.x0 && x < CB.x1 && z > CB.z0 && z < CB.z1 ? G.cell(x, z) : 1; if (c !== 1) continue; const sp = G.hash(x + z * 3.1); addTree(x, z, sp < 0.62 ? 'p' : sp < 0.88 ? 'l' : 'b', 0.8 + G.hash(x * 1.1 + z) * 0.6); block(x, z, 0); got++; }
    });
    D.parks.forEach((f, fi) => {
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < f.length; k += 2) { mnx = Math.min(mnx, f[k]); mxx = Math.max(mxx, f[k]); mnz = Math.min(mnz, f[k + 1]); mxz = Math.max(mxz, f[k + 1]); }
      const want = Math.min(60, Math.round(((mxx - mnx) * (mxz - mnz)) / 320));
      for (let t = 0; t < want * 3; t++) { const x = mnx + G.hash(fi * 5.7 + t * 1.9) * (mxx - mnx), z = mnz + G.hash(fi * 8.1 + t * 2.3) * (mxz - mnz); if (!pip(x, z, f) || G.cell(x, z) !== 1) continue; addTree(x, z, G.hash(t * 3.3 + fi) < 0.72 ? 'l' : 'b', 0.9 + G.hash(t + fi) * 0.5); block(x, z, 0); }
    });
    for (let t = 0, placed = 0; t < 60000 && placed < 6000; t++) {
      const ang = G.hash(t * 1.17) * Math.PI * 2, r = 3800 + G.hash(t * 2.31) * 6000, x = Math.cos(ang) * r, z = Math.sin(ang) * r;
      if (G.inNear(x, z)) continue;
      const h = G.sampleArr(G.far, G.far.h, x, z); if (h < 3 || h > 1300) continue;
      if (G.fbm(x * 0.0009, z * 0.0009) < 0.55) continue;
      addTree(x, z, 'f', 1.6 + G.hash(t) * 0.8); placed++;
    }
    // Scatter understory shrubs and meadow tufts only on walkable green cells.
    // They are instanced in batches to keep draw calls and mobile cost controlled.
    const addBush = (x, z, s) => {
      const k = Math.floor(x / 600) + ',' + Math.floor(z / 600);
      if (!bushChunks.has(k)) bushChunks.set(k, []);
      bushChunks.get(k).push([x, G.groundY(x, z) - 0.08, z, s, G.hash(x * 0.73 + z * 1.17)]);
    };
    const greenPolys = [...D.forests, ...D.parks];
    let bushCount = 0, grassCount = 0;
    const grassPoints = [];
    for (let fi = 0; fi < greenPolys.length; fi++) {
      const poly = greenPolys[fi];
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (let j = 0; j < poly.length; j += 2) { minX = Math.min(minX, poly[j]); maxX = Math.max(maxX, poly[j]); minZ = Math.min(minZ, poly[j + 1]); maxZ = Math.max(maxZ, poly[j + 1]); }
      const area = Math.max(1, (maxX - minX) * (maxZ - minZ));
      const attempts = Math.min(9000, Math.max(160, Math.round(area / 13)));
      for (let j = 0; j < attempts && (bushCount < 2600 || grassCount < 7800); j++) {
        const seed = fi * 193.7 + j * 7.13;
        const x = minX + G.hash(seed + 1.7) * (maxX - minX), z = minZ + G.hash(seed + 8.9) * (maxZ - minZ);
        if (!pip(x, z, poly) || G.cell(x, z) !== 1) continue;
        const h = G.hash(seed + 17.3);
        if (h < 0.24 && bushCount < 2600) { addBush(x, z, 0.65 + G.hash(seed + 29) * 0.75); bushCount++; }
        if (h > 0.18 && grassCount < 7800 && G.hash(seed + 37) > 0.35) { grassPoints.push([x, G.groundY(x, z) - 0.02, z, 0.65 + G.hash(seed + 41) * 0.8, G.hash(seed + 53)]); grassCount++; }
      }
    }
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), s4 = new T.Vector3(), p4 = new T.Vector3(), yAx = new T.Vector3(0, 1, 0), tc = new T.Color();
    for (const [k, list] of treeChunks) {
      const geoFor = { p: pineG, f: pineFarG, l: leafG, b: birchG };
      const im = new T.InstancedMesh(geoFor[k[0]] || leafG, treeMat, list.length);
      // Instance tint stays near white so trunks keep their colour; only foliage
      // brightness and warmth vary from tree to tree.
      list.forEach((t, i) => { q4.setFromAxisAngle(yAx, t[4] * 6.28); s4.set(t[3], t[3] * (0.9 + t[4] * 0.3), t[3]); p4.set(t[0], t[1], t[2]); m4.compose(p4, q4, s4); im.setMatrixAt(i, m4); const v = 0.9 + G.hash(t[4] * 91.3) * 0.22, w = G.hash(t[4] * 47.1) * 2 - 1; tc.setRGB(v * (1 + w * 0.07), v, v * (1 - w * 0.1)); im.setColorAt(i, tc); });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); treeGroup.add(im);
    }
    for (const list of bushChunks.values()) {
      const im = new T.InstancedMesh(bushG, bushMat, list.length);
      list.forEach((t, i) => { q4.setFromAxisAngle(yAx, t[4] * 6.28); s4.set(t[3], t[3] * (0.82 + t[4] * 0.22), t[3]); p4.set(t[0], t[1], t[2]); m4.compose(p4, q4, s4); im.setMatrixAt(i, m4); const v = 0.88 + t[4] * 0.24; tc.setRGB(v * (0.96 + t[4] * 0.1), v, v * 0.92); im.setColorAt(i, tc); });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); treeGroup.add(im);
    }
    // Tapered, slightly leaning blades fanned around the tuft centre.
    const grassBlade = (angle, x, z, h, lean) => {
      const g = new T.PlaneGeometry(0.16, h, 1, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setX(i, p.getX(i) * (1 - t * 0.85)); p.setZ(i, t * t * lean); }
      g.translate(0, h / 2, 0); g.rotateY(angle); g.translate(x, 0, z); return g;
    };
    const grassGeo = mergeColored([
      [grassBlade(0, 0, 0, 0.86, 0.12), 0x527d35, { blade: 0.86 }],
      [grassBlade(1.05, 0.04, 0.02, 0.74, 0.16), 0x6b9141, { blade: 0.74 }],
      [grassBlade(2.1, -0.04, -0.02, 0.92, 0.1), 0x78984a, { blade: 0.92 }],
      [grassBlade(3.15, 0.01, -0.04, 0.68, 0.18), 0x456d31, { blade: 0.68 }],
      [grassBlade(4.2, 0.05, -0.03, 0.8, 0.14), 0x628a3c, { blade: 0.8 }],
      [grassBlade(5.25, -0.03, 0.05, 0.62, 0.2), 0x7a9a4c, { blade: 0.62 }]
    ]);
    const grassMat = G.sway(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }), 0.0, 0.11, 'grass');
    if (grassPoints.length) {
      const grass = new T.InstancedMesh(grassGeo, grassMat, grassPoints.length);
      grassPoints.forEach((t, i) => { q4.setFromAxisAngle(yAx, t[4] * 6.28); s4.set(t[3], t[3], t[3]); p4.set(t[0], t[1], t[2]); m4.compose(p4, q4, s4); grass.setMatrixAt(i, m4); const v = 0.86 + t[4] * 0.26; tc.setRGB(v * (0.95 + t[4] * 0.14), v, v * 0.9); grass.setColorAt(i, tc); });
      grass.castShadow = false; grass.receiveShadow = false; grass.computeBoundingSphere(); treeGroup.add(grass);
    }

    // Parkränder erhalten niedrige, dicht bewachsene Hecken. Die Segmente
    // folgen den vorhandenen Grünflächen-Umrissen; Strassen und Gebäude bleiben frei.
    const hedgeGeo = mergeColored([
      crown(0.82, 307, 0, 0.58, 0, 0x3a622e),
      crown(0.66, 311, -0.58, 0.48, 0.08, 0x4a7539, 0),
      crown(0.68, 317, 0.58, 0.5, -0.06, 0x446d33, 0)
    ]);
    const hedgeList = [];
    for (let fi = 0; fi < D.parks.length; fi++) {
      const poly = D.parks[fi];
      for (let j = 0; j < poly.length; j += 2) {
        const ax = poly[j], az = poly[j + 1], bx = poly[(j + 2) % poly.length], bz = poly[(j + 3) % poly.length];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len < 7) continue;
        const steps = Math.floor(len / 3.4);
        for (let s = 1; s < steps; s++) {
          const t = s / steps, x = ax + dx * t, z = az + dz * t;
          const nx = -dz / len, nz = dx / len;
          const hx = x + nx * 1.1, hz = z + nz * 1.1;
          if (G.cell(hx, hz) !== 1 || G.cell(hx + nx * 1.8, hz + nz * 1.8) !== 1) continue;
          hedgeList.push([hx, G.groundY(hx, hz), hz, Math.atan2(dx, dz), G.hash(fi * 71 + j * 3 + s)]);
          if (hedgeList.length >= 1800) break;
        }
        if (hedgeList.length >= 1800) break;
      }
      if (hedgeList.length >= 1800) break;
    }
    if (hedgeList.length) {
      const hedges = new T.InstancedMesh(hedgeGeo, bushMat, hedgeList.length);
      hedgeList.forEach((h, i) => {
        q4.setFromAxisAngle(yAx, h[3]); s4.set(1.9, 0.78 + h[4] * 0.18, 0.78);
        p4.set(h[0], h[1], h[2]); m4.compose(p4, q4, s4); hedges.setMatrixAt(i, m4);
        const v = 0.86 + h[4] * 0.18; tc.setRGB(v, v, v * 0.94); hedges.setColorAt(i, tc);
      });
      hedges.castShadow = true; hedges.receiveShadow = true; hedges.computeBoundingSphere(); treeGroup.add(hedges);
    }

    // Kleine Wildblumen lockern Parkwiesen auf; einzelne Farbtöne variieren
    // deterministisch, damit die Landschaft bei jedem Start gleich bleibt.
    const flowerGeo = mergeColored([
      [tr(new T.CylinderGeometry(0.025, 0.035, 0.48, 5), 0, 0.24, 0), 0x47733a],
      [tr(new T.SphereGeometry(0.105, 6, 5), 0, 0.49, 0), 0xf0d66a],
      [tr(new T.SphereGeometry(0.105, 6, 5), 0.15, 0.48, 0), 0xf4e6c5],
      [tr(new T.SphereGeometry(0.105, 6, 5), -0.15, 0.48, 0), 0xf4e6c5],
      [tr(new T.SphereGeometry(0.105, 6, 5), 0, 0.48, 0.15), 0xf4e6c5],
      [tr(new T.SphereGeometry(0.105, 6, 5), 0, 0.48, -0.15), 0xf4e6c5]
    ]);
    const flowerPoints = [];
    for (let fi = 0; fi < D.parks.length; fi++) {
      const poly = D.parks[fi];
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (let j = 0; j < poly.length; j += 2) { minX = Math.min(minX, poly[j]); maxX = Math.max(maxX, poly[j]); minZ = Math.min(minZ, poly[j + 1]); maxZ = Math.max(maxZ, poly[j + 1]); }
      const area = (maxX - minX) * (maxZ - minZ), attempts = Math.min(2400, Math.max(80, Math.round(area / 9)));
      for (let j = 0; j < attempts && flowerPoints.length < 1500; j++) {
        const seed = fi * 281.3 + j * 11.7, x = minX + G.hash(seed + 2) * (maxX - minX), z = minZ + G.hash(seed + 7) * (maxZ - minZ);
        if (!pip(x, z, poly) || G.cell(x, z) !== 1 || G.hash(seed + 13) < 0.42) continue;
        flowerPoints.push([x, G.groundY(x, z), z, 0.55 + G.hash(seed + 19) * 0.75, G.hash(seed + 23)]);
      }
    }
    if (flowerPoints.length) {
      const flowers = new T.InstancedMesh(flowerGeo, flowerMat, flowerPoints.length);
      flowerPoints.forEach((f, i) => {
        q4.setFromAxisAngle(yAx, f[4] * 6.28); s4.set(f[3], f[3], f[3]);
        p4.set(f[0], f[1], f[2]); m4.compose(p4, q4, s4); flowers.setMatrixAt(i, m4);
        tc.setHSL(f[4] < 0.33 ? 0.12 : f[4] < 0.66 ? 0.92 : 0.72, 0.52, 0.78); flowers.setColorAt(i, tc);
      });
      flowers.castShadow = false; flowers.receiveShadow = false; flowers.computeBoundingSphere(); treeGroup.add(flowers);
    }

    // Dezente Natursteine an Grünflächenrändern sorgen für mehr Maßstab und Tiefe.
    // Faceted boulders with weathered grey sides and a mossy top.
    const rockGeo = (() => {
      const g = makeCrown(0.55, 401, 1, 0.9), p = g.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), moss = G.clamp((y - 0.12) / 0.35, 0, 1), n = 0.82 + G.hash(i * 3.17 + y * 41.3) * 0.3;
        col.push((0.47 * (1 - moss) + 0.33 * moss) * n, (0.46 * (1 - moss) + 0.42 * moss) * n, (0.42 * (1 - moss) + 0.22 * moss) * n);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
    })();
    const rockMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: true });
    const rockPoints = [];
    for (let t = 0; t < 3200 && rockPoints.length < 650; t++) {
      const seed = t * 17.31, ang = G.hash(seed) * Math.PI * 2, r = 5 + G.hash(seed + 3) * 55;
      const poly = D.parks[Math.floor(G.hash(seed + 5) * Math.max(1, D.parks.length))];
      if (!poly) break;
      let cx = 0, cz = 0; for (let j = 0; j < poly.length; j += 2) { cx += poly[j]; cz += poly[j + 1]; }
      cx /= poly.length / 2; cz /= poly.length / 2;
      const x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r;
      if (!pip(x, z, poly) || G.cell(x, z) !== 1) continue;
      rockPoints.push([x, G.groundY(x, z) - 0.05, z, 0.35 + G.hash(seed + 9) * 0.9, G.hash(seed + 11)]);
    }
    if (rockPoints.length) {
      const rocks = new T.InstancedMesh(rockGeo, rockMat, rockPoints.length);
      rockPoints.forEach((r, i) => {
        q4.setFromAxisAngle(yAx, r[4] * 6.28); s4.set(r[3] * 1.25, r[3] * 0.55, r[3]);
        p4.set(r[0], r[1], r[2]); m4.compose(p4, q4, s4); rocks.setMatrixAt(i, m4);
      });
      rocks.castShadow = true; rocks.receiveShadow = true; rocks.computeBoundingSphere(); treeGroup.add(rocks);
    }

    {
      const lamps = [], poles = [];
      const yaw = [];
      roads.forEach((r) => {
        if (r.type > 3 || r.type === 7) return;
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
      const MS = 0.5, c = G.canvas(Math.ceil(CB.w * MS), Math.ceil(CB.h * MS)), x = c.getContext('2d');
      x.setTransform(MS, 0, 0, MS, -CB.x0 * MS, -CB.z0 * MS);
      x.fillStyle = '#d9d4c3'; x.fillRect(CB.x0, CB.z0, CB.w, CB.h);
      x.fillStyle = '#b5c98f'; for (const p of D.parks) { polyPath(x, p, 0); x.fill(); }
      x.fillStyle = '#8fb07a'; for (const f of D.forests) { polyPath(x, f, 0); x.fill(); }
      x.fillStyle = '#7fb3d5'; for (const w of D.water) if (w[0] !== -1) { polyPath(x, w, 0); x.fill(); }
      x.fillStyle = '#d9d4c3'; for (const w of D.water) if (w[0] === -1) { polyPath(x, w, 1); x.fill(); }
      x.fillStyle = '#b3ab9c'; for (const b of D.buildings) { polyPath(x, b, 5); x.fill(); }
      x.lineCap = 'round'; x.lineJoin = 'round';
      for (const pass of [0, 1]) for (const r of D.roads) {
        if (r[2] === 2) continue; const t = r[0];
        x.strokeStyle = pass === 0 ? '#9d968a' : t <= 1 ? '#f6c85f' : '#ffffff'; x.lineWidth = Math.max(3, ROAD_W[t] + (pass === 0 ? 3 : 0));
        x.beginPath(); x.moveTo(r[3], r[4]); for (let k = 5; k + 1 < r.length; k += 2) x.lineTo(r[k], r[k + 1]); x.stroke();
      }
      out.minimap = c; out.MS = MS;
    }

    const see = roads.find((r) => D.names[r.name] === 'Seebrücke') || roads[0];
    const a = see.pts[0], b = see.pts[1];
    out.spawn = { x: a[0] + (b[0] - a[0]) * 0.3, z: a[1] + (b[1] - a[1]) * 0.3, h: Math.atan2(b[1] - a[1], b[0] - a[0]) };

    // Startpunkte möglichst nahe an den gewünschten Bahnhöfen platzieren.
    // Falls ein Bahnhof ausserhalb der vorhandenen Karte liegt, wird der nächste
    // befahrbare Strassenabschnitt innerhalb der Karten-/Kollisionsgrenzen gewählt.
    const nearestRoadSpawn = (lat, lon) => {
      const target = G.ll(lat, lon);
      const margin = 20;
      let best = null;
      for (const road of roads) {
        for (let i = 0; i < road.pts.length - 1; i++) {
          const p = road.pts[i], q = road.pts[i + 1];
          const dx = q[0] - p[0], dz = q[1] - p[1];
          const len2 = dx * dx + dz * dz;
          const t = len2 ? G.clamp(((target[0] - p[0]) * dx + (target[1] - p[1]) * dz) / len2, 0, 1) : 0;
          const x = p[0] + dx * t, z = p[1] + dz * t;
          if (x < CB.x0 + margin || x > CB.x1 - margin || z < CB.z0 + margin || z > CB.z1 - margin) continue;
          const dist2 = (x - target[0]) ** 2 + (z - target[1]) ** 2;
          if (!best || dist2 < best.dist2) best = { x, z, h: Math.atan2(dz, dx), dist2 };
        }
      }
      return best ? { x: best.x, z: best.z, h: best.h } : out.spawn;
    };
    out.spawns = {
      luzern: out.spawn,
      littau: nearestRoadSpawn(47.053061, 8.257097),
      emmen: nearestRoadSpawn(47.07061, 8.28246),
    };
    // ---------- Prozedurale Gebäude-Innenräume (nur in der Nähe laden) ----------
    const roomFloorMat = new T.MeshStandardMaterial({ color: 0x827568, roughness: 0.92, side: T.DoubleSide });
    const roomCeilMat = new T.MeshStandardMaterial({ color: 0xc9c4bb, roughness: 0.95, side: T.DoubleSide });
    const roomWallMat = new T.MeshStandardMaterial({ color: 0xb7afa3, roughness: 0.88 });
    const roomWoodMat = new T.MeshStandardMaterial({ color: 0x654b37, roughness: 0.78 });
    const roomDeskMat = new T.MeshStandardMaterial({ color: 0xc5b9a7, roughness: 0.72 });
    const roomSeatMat = new T.MeshStandardMaterial({ color: 0x58636a, roughness: 0.88 });
    const roomPlantMat = new T.MeshStandardMaterial({ color: 0x3f693d, roughness: 0.9 });
    const roomGlassMat = new T.MeshPhysicalMaterial({ color: 0x9dbbc9, roughness: 0.2, metalness: 0.12, transparent: true, opacity: 0.54, side: T.DoubleSide, depthWrite: false });
    const roomMetalMat = new T.MeshStandardMaterial({ color: 0x343b40, roughness: 0.42, metalness: 0.6 });
    const rBox = new T.BoxGeometry(1, 1, 1);
    const activeRoom = { current: null, prompt: null, nearby: new Set(), lastSearch: 0 };
    const roomCellSize = 120, roomsByCenter = new Map(), roomsByDoor = new Map();
    const roomCellKey = (x, z) => Math.floor(x / roomCellSize) + ',' + Math.floor(z / roomCellSize);
    const addRoomIndex = (index, x, z, b) => { const k = roomCellKey(x, z); let list = index.get(k); if (!list) index.set(k, list = []); list.push(b); };
    const nearbyRooms = (index, x, z, radius) => {
      const out = [], x0 = Math.floor((x - radius) / roomCellSize), x1 = Math.floor((x + radius) / roomCellSize), z0 = Math.floor((z - radius) / roomCellSize), z1 = Math.floor((z + radius) / roomCellSize);
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) { const list = index.get(ix + ',' + iz); if (list) out.push(...list); }
      return out;
    };
    for (const b of out.interiorBuildings) { addRoomIndex(roomsByCenter, b.cx, b.cz, b); addRoomIndex(roomsByDoor, b.door.x, b.door.z, b); }
    const pointIn = (b, x, z) => pip(x, z, b.outline);
    const doorDistance = (b, x, z) => Math.hypot(x - b.door.x, z - b.door.z);
    function createRoom(b) {
      if (b.room) return;
      const root = new T.Group(); root.visible = false; world.add(root); b.room = root;
      const shape = new T.Shape(b.pts.map(([x, z]) => new T.Vector2(x, -z)));
      const floor = new T.Mesh(new T.ShapeGeometry(shape), roomFloorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = b.floorY; floor.receiveShadow = true; root.add(floor);
      const capHeight = Math.min(3.05, b.height - 0.12);
      if (capHeight > 2.4) { const ceiling = new T.Mesh(new T.ShapeGeometry(shape), roomCeilMat); ceiling.rotation.x = -Math.PI / 2; ceiling.position.y = b.floorY + capHeight; ceiling.receiveShadow = true; root.add(ceiling); }
      const o = b.obb; b.obstacles = [];
      if (o && o.hu > 2.4 && o.hv > 2.1) {
        const place = (geo, mat, u, v, y, sx, sy, sz, rot = 0) => {
          const x = o.cx + o.ux * u + o.vx * v, z = o.cz + o.uz * u + o.vz * v;
          const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = Math.atan2(-o.uz, o.ux) + rot; m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; root.add(m);
          if (sx > 0.34 && sz > 0.34) b.obstacles.push({ u, v, hu: sx * 0.5 + 0.28, hv: sz * 0.5 + 0.28 });
          return m;
        };
        const y = b.floorY, hu = Math.min(o.hu - 0.8, 8), hv = Math.min(o.hv - 0.8, 7);
        // A short partition creates a small entry vestibule while keeping a clear path from the door.
        if (hu > 3.3 && hv > 3.4) place(rBox, roomWallMat, -hu * 0.25, hv * 0.22, y + 1.25, 0.12, 2.5, hv * 0.6);
        if (b.category === 'Laden') {
          place(rBox, roomWoodMat, 0, -hv * 0.2, y + 0.58, Math.min(hu * 0.8, 4.4), 1.16, 0.72);
          for (let i = -1; i <= 1; i++) place(rBox, roomDeskMat, i * Math.min(1.2, hu * 0.25), hv * 0.62, y + 1.15, 0.42, 2.3, 0.38);
        } else if (b.category === 'Kirche') {
          for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) place(rBox, roomWoodMat, i * Math.min(1.3, hu * 0.22), (j - 1.5) * Math.min(1.4, hv * 0.19), y + 0.55, Math.min(hu * 0.36, 2.2), 0.18, 0.62);
        } else if (b.category === 'Wohnhaus') {
          place(rBox, roomDeskMat, -hu * 0.28, -hv * 0.18, y + 0.38, 1.4, 0.76, 1.2);
          place(rBox, roomSeatMat, hu * 0.25, hv * 0.15, y + 0.42, Math.min(hu * 0.55, 2.7), 0.84, 0.92);
          place(rBox, roomWoodMat, 0, hv * 0.62, y + 0.55, Math.min(hu * 0.65, 3.2), 1.1, 0.65);
        } else {
          place(rBox, roomDeskMat, -hu * 0.25, hv * 0.14, y + 0.42, Math.min(hu * 0.6, 3.0), 0.84, 1.25);
          place(rBox, roomSeatMat, hu * 0.24, -hv * 0.22, y + 0.42, Math.min(hu * 0.48, 2.3), 0.84, 1.0);
          place(rBox, roomWoodMat, 0, hv * 0.62, y + 0.5, Math.min(hu * 0.65, 3.2), 1.0, 0.55);
        }
        if (hu > 4.2 && hv > 4.2) for (const [u, v] of [[-hu * 0.72, -hv * 0.7], [hu * 0.72, hv * 0.7]]) {
          const pot = place(new T.CylinderGeometry(0.16, 0.22, 0.36, 8), roomMetalMat, u, v, y + 0.18, 1, 1, 1);
          place(new T.SphereGeometry(0.4, 8, 6), roomPlantMat, u, v, y + 0.65, 1, 1, 1);
          pot.castShadow = true;
        }
      }
      const d = b.door, door = new T.Group(); door.position.set(d.x, b.floorY, d.z); door.rotation.y = Math.atan2(-d.tz, d.tx); world.add(door); b.doorGroup = door;
      const width = 1.64, height = 2.32;
      const frame = (x, y, z, sx, sy, sz) => { const m = new T.Mesh(rBox, roomMetalMat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); door.add(m); };
      frame(-width / 2, height / 2, 0, 0.08, height, 0.12); frame(width / 2, height / 2, 0, 0.08, height, 0.12); frame(0, height, 0, width + 0.08, 0.08, 0.12);
      b.doorLeaves = [];
      for (const side of [-1, 1]) {
        const leaf = new T.Group(); leaf.position.x = side * width * 0.25; door.add(leaf);
        const pane = new T.Mesh(rBox, roomGlassMat); pane.position.y = height / 2; pane.scale.set(width * 0.49, height - 0.1, 0.035); leaf.add(pane);
        const stile = new T.Mesh(rBox, roomMetalMat); stile.position.set(side * width * 0.245, height / 2, 0); stile.scale.set(0.045, height, 0.075); leaf.add(stile);
        b.doorLeaves.push({ group: leaf, side });
      }
      b.doorOpen = 0;
    }
    function disposeRoom(b) {
      if (!b.room) return;
      world.remove(b.room); world.remove(b.doorGroup);
      for (const r of [b.room, b.doorGroup]) r.traverse((o) => { if (o.geometry && o.geometry !== rBox) o.geometry.dispose(); });
      b.room = b.doorGroup = null; b.doorLeaves = null; b.doorOpen = 0;
    }
    function nearestDoor(x, z, maxDist) {
      let best = null, bestD = maxDist;
      for (const b of nearbyRooms(roomsByDoor, x, z, maxDist)) { const d = doorDistance(b, x, z); if (d < bestD) { best = b; bestD = d; } }
      return best ? { building: best, distance: bestD } : null;
    }
    out.buildingInteriors = {
      records: out.interiorBuildings, active: null,
      nearby(x, z, maxDist = 3.0) { return nearestDoor(x, z, maxDist); },
      enter(w, b = null) {
        if (!w || this.active) return false;
        const hit = b ? { building: b, distance: doorDistance(b, w.x, w.z) } : nearestDoor(w.x, w.z, 3.2);
        if (!hit || hit.distance > 3.2) return false;
        const r = hit.building, d = r.door;
        createRoom(r); this.active = r; r.room.visible = true;
        w.x = d.x - d.nx * 1.35; w.z = d.z - d.nz * 1.35; w.y = r.floorY + 0.04; w.vy = 0; w.air = false;
        return true;
      },
      exit(w) {
        const r = this.active; if (!r || !w) return false;
        const d = r.door; w.x = d.x + d.nx * 1.8; w.z = d.z + d.nz * 1.8; w.y = G.groundY(w.x, w.z) + 0.04;
        r.room.visible = false; this.active = null; return true;
      },
      key(code, w) { if (code !== 'KeyE') return false; return this.active ? this.exit(w) : this.enter(w); },
      floorY(w) { return this.active ? { y: this.active.floorY + 0.04, snap: false } : null; },
      cameraFor(w, pos, look) {
        const b = this.active; if (!b || !b.obb) return false;
        const o = b.obb, fx = Math.cos(w.h), fz = Math.sin(w.h), dist = 2.3;
        let x = w.x - fx * dist, z = w.z - fz * dist, dx = x - o.cx, dz = z - o.cz;
        const u = G.clamp(dx * o.ux + dz * o.uz, -Math.max(0.45, o.hu - 0.65), Math.max(0.45, o.hu - 0.65));
        const v = G.clamp(dx * o.vx + dz * o.vz, -Math.max(0.45, o.hv - 0.65), Math.max(0.45, o.hv - 0.65));
        x = o.cx + o.ux * u + o.vx * v; z = o.cz + o.uz * u + o.vz * v;
        pos.set(x, Math.min(w.y + 2.3, b.floorY + 2.7), z); look.set(w.x + fx * 1.3, w.y + 1.35, w.z + fz * 1.3); return true;
      },
      tryMove(w, nx, nz) {
        const r = this.active;
        if (r) {
          if (pointIn(r, nx, nz)) {
            const o = r.obb, dx = nx - o.cx, dz = nz - o.cz, u = dx * o.ux + dz * o.uz, v = dx * o.vx + dz * o.vz;
            if ((r.obstacles || []).some((box) => Math.abs(u - box.u) < box.hu && Math.abs(v - box.v) < box.hv)) return true;
            w.x = nx; w.z = nz; return true;
          }
          if (doorDistance(r, nx, nz) < 1.35) { r.room.visible = false; this.active = null; return false; }
          return true;
        }
        const hit = nearestDoor(nx, nz, 1.35);
        if (!hit || !pointIn(hit.building, nx, nz)) return false;
        createRoom(hit.building); this.active = hit.building; hit.building.room.visible = true; w.x = nx; w.z = nz; return true;
      },
      update(dt, w) {
        const x = w ? w.x : NaN, z = w ? w.z : NaN;
        const candidates = [];
        if (w) for (const b of nearbyRooms(roomsByCenter, x, z, 42)) {
          const d2 = (b.cx - x) ** 2 + (b.cz - z) ** 2;
          if (d2 >= 42 ** 2) continue;
          let i = candidates.findIndex((v) => d2 < v.d2); if (i < 0) i = candidates.length;
          if (i < 6) { candidates.splice(i, 0, { b, d2 }); if (candidates.length > 6) candidates.pop(); }
        }
        if (this.active && !candidates.some((v) => v.b === this.active)) candidates.unshift({ b: this.active, d2: 0 });
        const wanted = new Set(candidates.map((v) => v.b));
        for (const b of wanted) createRoom(b);
        for (const b of activeRoom.nearby) if (!wanted.has(b)) disposeRoom(b);
        activeRoom.nearby = wanted;
        for (const b of wanted) {
          const d = w ? doorDistance(b, x, z) : Infinity, want = this.active === b || d < 3.0 ? 1 : 0;
          b.doorOpen += G.clamp(want - (b.doorOpen || 0), -dt * 2.2, dt * 2.2);
          const e = b.doorOpen * b.doorOpen * (3 - 2 * b.doorOpen);
          if (b.doorLeaves) for (const leaf of b.doorLeaves) leaf.group.position.x = leaf.side * 0.41 + leaf.side * e * 0.47;
        }
      },
      reset(w) { if (this.active) { this.active.room.visible = false; this.active = null; } if (w) this.update(0, null); },
    };
    out.stats = { roads: roads.length, buildings: D.buildings.length };
    return out;
  };
});
