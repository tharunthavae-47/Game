// Builds data.js from Overpass JSON dumps (roads, bld, land, rail, places) in the given directory.
// Usage: node scripts/gen-map.js <dumpDir>
const fs = require('fs');
const path = require('path');
const SRC = process.argv[2] || './osm';
const OUT = path.join(__dirname, '..', 'data.js');
const load = (n) => JSON.parse(fs.readFileSync(path.join(SRC, n + '.json'), 'utf8')).elements;

const LAT0 = 47.0505, LON0 = 8.306, KX = Math.cos((LAT0 * Math.PI) / 180) * 111320, KZ = 110540;
const ll = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const R1 = (v) => Math.round(v * 10) / 10;
const BX0 = -5320, BX1 = 2440, BZ0 = -5040, BZ1 = 1840;
const inB = (p, m = 0) => p[0] > BX0 - m && p[0] < BX1 + m && p[1] > BZ0 - m && p[1] < BZ1 + m;

const roadsJ = load('roads'), bldJ = load('bld'), landJ = load('land'), railJ = load('rail'), placeJ = load('places');

const proj = (geom) => geom.filter(Boolean).map((g) => ll(g.lat, g.lon));
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const flat = (pts) => { const o = []; for (const p of pts) o.push(R1(p[0]), R1(p[1])); return o; };
const openRing = (pts) => { const o = pts.slice(); while (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.05) o.pop(); return o; };

function clipPoly(pts, x0, z0, x1, z1) {
  const edges = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= z0, (a, b) => [a[0] + ((b[0] - a[0]) * (z0 - a[1])) / (b[1] - a[1]), z0]],
    [(p) => p[1] <= z1, (a, b) => [a[0] + ((b[0] - a[0]) * (z1 - a[1])) / (b[1] - a[1]), z1]],
  ];
  let out = pts;
  for (const [inside, inter] of edges) {
    const inp = out; out = []; if (!inp.length) break;
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      if (inside(cur)) { if (!inside(prev)) out.push(inter(prev, cur)); out.push(cur); }
      else if (inside(prev)) out.push(inter(prev, cur));
    }
  }
  return out;
}
const clipB = (pts, m = 150) => clipPoly(pts, BX0 - m, BZ0 - m, BX1 + m, BZ1 + m);

function rings(el) {
  if (el.type === 'way') return { outer: [openRing(proj(el.geometry))], inner: [] };
  const res = { outer: [], inner: [] };
  const key = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  for (const role of ['outer', 'inner']) {
    const segs = (el.members || []).filter((m) => m.type === 'way' && m.geometry && (m.role === role || (role === 'outer' && m.role === ''))).map((m) => proj(m.geometry)).filter((s) => s.length >= 2);
    while (segs.length) {
      let ring = segs.shift(), guard = 0;
      while (key(ring[0]) !== key(ring[ring.length - 1]) && guard++ < 5000) {
        const end = key(ring[ring.length - 1]); let found = false;
        for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          if (key(s[0]) === end) { ring = ring.concat(s.slice(1)); segs.splice(i, 1); found = true; break; }
          if (key(s[s.length - 1]) === end) { ring = ring.concat(s.slice().reverse().slice(1)); segs.splice(i, 1); found = true; break; }
        }
        if (!found) break;
      }
      if (ring.length >= 3) res[role].push(openRing(ring));
    }
  }
  return res;
}
const area = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };

const names = [], nameIdx = new Map();
const nameOf = (n) => { if (!n) return -1; if (!nameIdx.has(n)) { nameIdx.set(n, names.length); names.push(n); } return nameIdx.get(n); };

// Road types: 0 primary/trunk, 1 secondary, 2 tertiary, 3 residential, 4 living street, 5 service, 6 pedestrian, 7 covered wooden bridge, 8 motorway, 9 motorway link
const TYPE = { motorway: 8, motorway_link: 9, trunk: 0, trunk_link: 0, primary: 0, primary_link: 0, secondary: 1, secondary_link: 1, tertiary: 2, tertiary_link: 2, residential: 3, unclassified: 3, road: 3, living_street: 4, service: 5, pedestrian: 6, footway: 6, path: 6 };
const LANE_W = { 8: 3.75, 9: 3.6, 0: 3.35, 1: 3.2, 2: 3.05, 3: 2.75, 4: 2.5, 5: 3.4 };
const roads = [];
for (const e of roadsJ) {
  const t = e.tags, hw = t.highway; let type = TYPE[hw]; if (type === undefined) continue;
  if (hw === 'service' && /^(driveway|parking_aisle|emergency_access|drive-through)$/.test(t.service || '')) continue;
  if (type === 5 && t.access === 'private') continue;
  if (t.area === 'yes') continue;
  if ((hw === 'footway' || hw === 'path') && !t.bridge) continue;
  if (/^(Kapellbrücke|Spreuerbrücke)$/.test(t.name || '')) type = 7;
  const tunnel = t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage';
  const bridge = t.bridge && t.bridge !== 'no';
  const flag = tunnel ? 2 : bridge ? 1 : 0;
  const roundabout = t.junction === 'roundabout' || t.junction === 'circular';
  let oneway = t.oneway === 'yes' || t.oneway === '1' || t.oneway === 'true' || roundabout || (type >= 8 && t.oneway !== 'no');
  let pts = proj(e.geometry);
  if (t.oneway === '-1') { oneway = true; pts.reverse(); }
  const tagLanes = parseInt(t.lanes, 10);
  let lanes = tagLanes > 0 && tagLanes < 9 ? tagLanes : type === 9 ? 1 : type === 8 ? 2 : type === 5 ? 1 : oneway && type >= 2 ? 1 : 2;
  if (roundabout && !(tagLanes > 0)) lanes = 1;
  let w = parseFloat(t.width);
  if (!(w >= 2 && w <= 30)) {
    if (type === 6 || type === 7) w = type === 7 ? 4.2 : bridge ? 3.5 : 6;
    else w = lanes * LANE_W[type] + (type === 8 ? 2.8 : type === 9 ? 1.6 : type <= 1 ? 0.6 : 0.3);
  }
  if (hw.endsWith('_link') && type <= 2) w = Math.min(w, lanes * 3.4 + 0.8);
  const sw = t.sidewalk || t['sidewalk:both'] || '';
  const noSide = type >= 8 || /^(no|none|separate)$/.test(sw) || hw.endsWith('_link') || (flag === 1 && type >= 3);
  const meta = (oneway ? 1 : 0) | (roundabout ? 2 : 0) | (noSide ? 4 : 0) | (lanes << 3);
  pts = dp(pts, 0.15);
  const pieces = []; let cur = [];
  for (let i = 0; i < pts.length; i++) {
    if (inB(pts[i], 30)) cur.push(pts[i]);
    else { if (cur.length) { cur.push(pts[i]); pieces.push(cur); } cur = []; if (i + 1 < pts.length && inB(pts[i + 1], 30)) cur.push(pts[i]); }
  }
  if (cur.length > 1) pieces.push(cur);
  const nm = t.name || (t.ref && hw.startsWith('motorway') ? 'A' + t.ref.replace(/^A\s*/, '') : null);
  for (const p of pieces) if (p.length > 1) roads.push([type, nameOf(nm), flag, Math.round(w * 10), meta, ...flat(p)]);
}

const COL = { white: 0xf2f0ea, red: 0xa83a2c, darkred: 0x7a2a22, grey: 0x8f8f8c, gray: 0x8f8f8c, lightgrey: 0xc8c8c4, lightgray: 0xc8c8c4, darkgrey: 0x55575a, darkgray: 0x55575a, brown: 0x7a5236, beige: 0xe6d8b8, yellow: 0xeed79a, black: 0x2a2b2d, green: 0x5f7a52, blue: 0x5a6f8c, orange: 0xd98a4a, pink: 0xe8c0b8, cream: 0xf0e6cc, tan: 0xcfb58c, maroon: 0x6b2a22, silver: 0xb8bcc0 };
const parseCol = (s) => { if (!s) return -1; s = s.trim().toLowerCase(); if (/^#[0-9a-f]{6}$/.test(s)) return parseInt(s.slice(1), 16); if (/^#[0-9a-f]{3}$/.test(s)) return parseInt(s[1] + s[1] + s[2] + s[2] + s[3] + s[3], 16); return COL[s] ?? -1; };
const buildings = [];
for (const e of bldJ) {
  const t = e.tags; if (!t || !t.building || t.building === 'no') continue;
  if (/^(construction|ruins|collapsed)$/.test(t.building)) continue;
  for (const ring of rings(e).outer) {
    if (ring.length < 3) continue;
    let cx = 0, cz = 0; for (const p of ring) { cx += p[0]; cz += p[1]; } cx /= ring.length; cz /= ring.length;
    if (!inB([cx, cz])) continue;
    const pts = dp(ring, 0.25); if (pts.length < 3 || area(pts) < 6) continue;
    let h = parseFloat(t.height);
    if (!(h > 1 && h < 200)) { const lv = parseFloat(t['building:levels']); h = lv > 0 && lv < 60 ? lv * 3.2 + 1.2 : 0; }
    const b = t.building;
    if ((b === 'roof' || b === 'carport') && !h) h = 4.2;
    const kind = /^(church|chapel|cathedral|basilica)$/.test(b) || t.amenity === 'place_of_worship' ? 1
      : b === 'tower' || b === 'bell_tower' || t.man_made === 'tower' ? 2
      : /^(commercial|industrial|retail|office|warehouse|school|university|college|hospital|public|civic|train_station|transportation|hotel|kindergarten|sports_hall|supermarket|manufacture|government|stadium|hangar|parking)$/.test(b) ? 3 : 0;
    const rs = t['roof:shape'] || '';
    const roofTag = rs === 'flat' ? 1 : rs ? 2 : 0;
    buildings.push([Math.round(h * 10) / 10, kind, roofTag, parseCol(t['building:colour']), parseCol(t['roof:colour']), ...flat(pts)]);
  }
}

const water = [], waterKind = [], lake = [], parks = [], forests = [], fields = [];
const pushPoly = (arr, pts, eps, prefix) => { const c = dp(clipB(pts), eps); if (c.length >= 3 && area(c) > 20) { arr.push(prefix !== undefined ? [prefix, ...flat(c)] : flat(c)); return true; } return false; };
for (const e of landJ) {
  const t = e.tags || {}; const rg = rings(e);
  if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir') {
    const isLake = /Vierwaldstättersee/.test(t.name || '');
    if (isLake) {
      for (const r of rg.outer) { const s = dp(r, 5); if (s.length >= 3) lake.push(flat(s)); }
      for (const r of rg.inner) { const s = dp(r, 5); if (s.length >= 3) lake.push([-1, ...flat(s)]); }
    }
    for (const r of rg.outer) if (pushPoly(water, r, 0.6)) waterKind.push(isLake ? 0 : 1);
    for (const r of rg.inner) if (pushPoly(water, r, 0.6, -1)) waterKind.push(isLake ? 0 : 1);
    continue;
  }
  const lu = t.landuse || '', le = t.leisure || '', na = t.natural || '';
  if (lu === 'forest' || na === 'wood') { for (const r of rg.outer) pushPoly(forests, r, 1.5); continue; }
  if (/^(park|garden|golf_course)$/.test(le) || /^(recreation_ground|village_green|cemetery)$/.test(lu)) { for (const r of rg.outer) pushPoly(parks, r, 1); continue; }
  // Field kinds: 0 grass/meadow, 1 farmland, 2 sports pitch, 3 railway land
  const fk = lu === 'farmland' ? 1 : le === 'pitch' ? 2 : lu === 'railway' ? 3 : /^(grass|meadow)$/.test(lu) ? 0 : -1;
  if (fk >= 0) for (const r of rg.outer) pushPoly(fields, r, 1, fk);
}

const rails = [];
for (const e of railJ) {
  const t = e.tags; if (t.tunnel && t.tunnel !== 'no') continue;
  const pts = dp(proj(e.geometry), 0.2).filter((p) => inB(p, 30)); if (pts.length < 2) continue;
  rails.push([t.bridge && t.bridge !== 'no' ? 1 : 0, ...flat(pts)]);
}

const places = [];
for (const e of placeJ) { if (e.type !== 'node' || !e.tags.place) continue; const [x, z] = ll(e.lat, e.lon); if (!inB([x, z], 600)) continue; places.push([e.tags.name, R1(x), R1(z)]); }

const out = { names, roads, buildings, water, waterKind, lake, parks, forests, fields, rails, places };
fs.writeFileSync(OUT, 'window.LUZ=' + JSON.stringify(out) + ';');
const tc = {}; for (const r of roads) tc[r[0]] = (tc[r[0]] || 0) + 1;
console.log({ names: names.length, roads: roads.length, buildings: buildings.length, water: water.length, lake: lake.length, lakePts: lake.reduce((a, b) => a + b.length / 2, 0), parks: parks.length, forests: forests.length, fields: fields.length, rails: rails.length, places: places.length, size: fs.statSync(OUT).size, types: tc });
