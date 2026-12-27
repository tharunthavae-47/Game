(window.__parts = window.__parts || []).push(function () {
  const T = window.THREE;
  const G = (window.G = {});
  G.hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.vnoise = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const s = (t) => t * t * (3 - 2 * t);
    const h = (a, b) => G.hash(a * 157.31 + b * 911.7);
    const u = s(xf), v = s(zf);
    return G.lerp(G.lerp(h(xi, zi), h(xi + 1, zi), u), G.lerp(h(xi, zi + 1), h(xi + 1, zi + 1), u), v);
  };
  G.fbm = (x, z) => { let f = 0, a = 0.5; for (let i = 0; i < 4; i++) { f += a * G.vnoise(x, z); x *= 2.03; z *= 2.03; a *= 0.5; } return f; };

  const LAT0 = 47.0505, LON0 = 8.306, KX = Math.cos((LAT0 * Math.PI) / 180) * 111320, KZ = 110540;
  G.ll = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

  function decode(g) {
    const bin = atob(g.b64); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const q = new Int16Array(u8.buffer); const h = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) h[i] = q[i] * 0.1;
    return { x0: g.x0, z0: g.z0, step: g.step, nx: g.nx, nz: g.nz, x1: g.x0 + (g.nx - 1) * g.step, z1: g.z0 + (g.nz - 1) * g.step, h };
  }
  G.near = decode(window.DEM.near);
  G.far = decode(window.DEM.far);
  G.near.land = G.near.h;
  G.near.render = G.near.h;

  G.sampleArr = (g, arr, x, z) => {
    let gx = (x - g.x0) / g.step, gz = (z - g.z0) / g.step;
    gx = G.clamp(gx, 0, g.nx - 1.0001); gz = G.clamp(gz, 0, g.nz - 1.0001);
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * g.nx + i;
    const h00 = arr[k], h10 = arr[k + 1], h01 = arr[k + g.nx], h11 = arr[k + g.nx + 1];
    if (fx + fz < 1) return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  };
  G.inNear = (x, z, m = 0) => x > G.near.x0 + m && x < G.near.x1 - m && z > G.near.z0 + m && z < G.near.z1 - m;
  G.groundY = (x, z) => (G.inNear(x, z) ? G.sampleArr(G.near, G.near.land, x, z) : Math.max(G.sampleArr(G.far, G.far.h, x, z), 0.3));
  G.renderY = (x, z) => G.sampleArr(G.near, G.near.render, x, z);
  const _n = new T.Vector3();
  G.groundN = (x, z, out = _n) => {
    const e = 2;
    const dx = G.groundY(x + e, z) - G.groundY(x - e, z), dz = G.groundY(x, z + e) - G.groundY(x, z - e);
    return out.set(-dx / (2 * e), 1, -dz / (2 * e)).normalize();
  };

  G.manager = new T.LoadingManager();
  const loader = new T.TextureLoader(G.manager);
  const cache = {};
  G.tex = (name, srgb = true) => {
    if (cache[name]) return cache[name];
    let resolve;
    const ready = new Promise((r) => (resolve = r));
    const t = loader.load('./tex/' + name, () => resolve(t.image));
    t.userData.ready = ready;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = G.maxAniso || 8;
    cache[name] = t;
    return t;
  };

  // ---- PBR ---------------------------------------------------------------
  // Bakes a tangent-space normal map and a packed AO(R)/roughness(G) map from an
  // albedo texture (height = luminance), so every textured surface gets proper
  // micro-relief, varying gloss and cavity occlusion without extra downloads.
  const blurWrap = (src, w, h, r) => {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length), n = r * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w; let acc = 0;
      for (let k = -r; k <= r; k++) acc += src[row + ((k % w) + w) % w];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / n;
        acc += src[row + (x + r + 1) % w] - src[row + ((x - r) % w + w) % w];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += tmp[(((k % h) + h) % h) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / n;
        acc += tmp[((y + r + 1) % h) * w + x] - tmp[(((y - r) % h + h) % h) * w + x];
      }
    }
    return out;
  };

  function bakePBR(img, o) {
    const max = o.size || 1024, k = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(4, Math.round(img.width * k)), h = Math.max(4, Math.round(img.height * k));
    const src = G.canvas(w, h), sx = src.getContext('2d', { willReadFrequently: true });
    sx.drawImage(img, 0, 0, w, h);
    const px = sx.getImageData(0, 0, w, h).data, N = w * h;
    const lum = new Float32Array(N);
    let mean = 0;
    for (let i = 0; i < N; i++) { const p = i * 4; lum[i] = (px[p] * 0.299 + px[p + 1] * 0.587 + px[p + 2] * 0.114) / 255; mean += lum[i]; }
    mean /= N;
    let vr = 0; for (let i = 0; i < N; i++) vr += (lum[i] - mean) ** 2;
    const sd = Math.sqrt(vr / N) || 0.1;

    const height = blurWrap(lum, w, h, 1), wide = blurWrap(lum, w, h, Math.max(3, Math.round(w / 96)));
    const nc = G.canvas(w, h), nx = nc.getContext('2d'), nImg = nx.createImageData(w, h);
    const oc = G.canvas(w, h), ox = oc.getContext('2d'), oImg = ox.createImageData(w, h);
    const s = (o.strength || 4) * (w / 512), ySign = o.flipY === false ? -1 : 1;
    const [rLo, rHi] = o.rough || [0.6, 0.95], rMid = (rLo + rHi) / 2, rSpan = (rHi - rLo) / 2, dir = o.roughDir || 1;
    for (let y = 0; y < h; y++) {
      const yu = ((y - 1 + h) % h) * w, yd = ((y + 1) % h) * w, yc = y * w;
      for (let x = 0; x < w; x++) {
        const xl = (x - 1 + w) % w, xr = (x + 1) % w, i = yc + x, p = i * 4;
        const dx = (height[yc + xr] - height[yc + xl]) * s;
        const dy = (height[yd + x] - height[yu + x]) * s * ySign;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        nImg.data[p] = (-dx * inv * 0.5 + 0.5) * 255;
        nImg.data[p + 1] = (dy * inv * 0.5 + 0.5) * 255;
        nImg.data[p + 2] = (inv * 0.5 + 0.5) * 255;
        nImg.data[p + 3] = 255;
        const cavity = G.clamp((wide[i] - height[i]) / (sd * 2.2), 0, 1);
        const z = G.clamp((lum[i] - mean) / (sd * 2.5), -1, 1);
        oImg.data[p] = (1 - cavity * 0.75) * 255;
        oImg.data[p + 1] = G.clamp(rMid + z * rSpan * dir + cavity * rSpan * 0.5, 0.02, 1) * 255;
        oImg.data[p + 2] = 0; oImg.data[p + 3] = 255;
      }
    }
    nx.putImageData(nImg, 0, 0); ox.putImageData(oImg, 0, 0);
    return { normal: nc, orm: oc };
  }

  const bakeQueue = [];
  let baking = false;
  const pump = () => {
    if (baking || !bakeQueue.length) return;
    baking = true;
    setTimeout(() => {
      const job = bakeQueue.shift();
      try { job(); } catch (e) { console.warn('PBR bake failed:', e); }
      baking = false; pump();
    }, 0);
  };
  const pbrCache = new Map();
  const mapFrom = (canvas, base, repeat) => {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.NoColorSpace;
    t.wrapS = base.wrapS; t.wrapT = base.wrapT; t.flipY = base.flipY; t.channel = base.channel;
    t.offset.copy(base.offset); t.center.copy(base.center); t.rotation = base.rotation;
    t.repeat.copy(repeat || base.repeat);
    t.anisotropy = G.maxAniso || 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };

  // G.pbr(material, albedoTexture, { strength, normal, rough: [lo, hi], roughDir, ao, repeat, size })
  G.pbr = (mat, tex, o = {}) => {
    if (!mat || !tex) return mat;
    const ready = tex.userData.ready || (tex.image ? Promise.resolve(tex.image) : null);
    if (!ready) return mat;
    ready.then((img) => {
      if (!img || !img.width) return;
      bakeQueue.push(() => {
        const key = tex.uuid + '|' + (o.rough || '') + '|' + (o.roughDir || 1) + '|' + (o.strength || 4) + '|' + (o.repeat ? o.repeat.x + 'x' + o.repeat.y : '');
        let maps = pbrCache.get(key);
        if (!maps) {
          const baked = bakePBR(img, { ...o, flipY: tex.flipY });
          maps = { normal: mapFrom(baked.normal, tex, o.repeat), orm: mapFrom(baked.orm, tex, o.repeat) };
          pbrCache.set(key, maps);
        }
        if (!o.keepNormal || !mat.normalMap) {
          mat.normalMap = maps.normal;
          const ns = o.normal ?? 1;
          mat.normalScale.set(ns, ns);
          mat.bumpMap = null;
        }
        if (o.rough !== false && !mat.roughnessMap) { mat.roughnessMap = maps.orm; mat.roughness = 1; }
        if (o.ao !== false && !mat.aoMap) { mat.aoMap = maps.orm; mat.aoMapIntensity = o.ao ?? 1; }
        mat.needsUpdate = true;
      });
      pump();
    });
    return mat;
  };

  // Upgrades every material of a loaded glTF scene: sharp texture filtering,
  // consistent environment response, and baked normal/AO/roughness where the
  // asset ships only a colour map.
  G.pbrScene = (root, o = {}) => {
    const seen = new Set();
    root.traverse((m) => {
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (!mat || seen.has(mat) || !mat.isMeshStandardMaterial) continue;
        seen.add(mat);
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (mat[k]) { mat[k].anisotropy = G.maxAniso || 8; mat[k].needsUpdate = true; }
        if (o.envMapIntensity) mat.envMapIntensity = o.envMapIntensity;
        if (o.skip && o.skip.test(mat.name || '')) continue;
        if (mat.transparent || mat.opacity < 0.98 || mat.transmission > 0) continue;
        if (mat.map && (!mat.normalMap || !mat.roughnessMap)) {
          G.pbr(mat, mat.map, { strength: o.strength || 3, normal: o.normal ?? 0.6, rough: [Math.max(0.05, mat.roughness - 0.2), Math.min(1, mat.roughness + 0.15)], keepNormal: true, ao: o.ao ?? 0.8, size: 1024 });
        }
      }
    });
    return root;
  };

  // three r162 dropped KHR_materials_pbrSpecularGlossiness; this converts it to
  // metal/rough so assets authored that way keep their colour and gloss maps.
  G.specGlossPlugin = (parser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    getMaterialType(i) {
      const d = parser.json.materials[i];
      return d.extensions && d.extensions[this.name] ? T.MeshStandardMaterial : null;
    },
    extendMaterialParams(i, p) {
      const ext = (parser.json.materials[i].extensions || {})[this.name];
      if (!ext) return Promise.resolve();
      const jobs = [], df = ext.diffuseFactor || [1, 1, 1, 1], gloss = ext.glossinessFactor ?? 1;
      p.color = new T.Color().setRGB(df[0], df[1], df[2], T.LinearSRGBColorSpace);
      p.opacity = df[3]; p.metalness = 0; p.roughness = 1 - gloss;
      if (ext.diffuseTexture) jobs.push(parser.assignTexture(p, 'map', ext.diffuseTexture, T.SRGBColorSpace));
      if (ext.specularGlossinessTexture) {
        jobs.push(parser.getDependency('texture', ext.specularGlossinessTexture.index).then((t) => {
          const img = t.image; if (!img || !img.width) return;
          const w = img.width, h = img.height, c = G.canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, w, h);
          for (let q = 0; q < d.data.length; q += 4) {
            const r = (1 - (d.data[q + 3] / 255) * gloss) * 255;
            d.data[q] = 255; d.data[q + 1] = r; d.data[q + 2] = 0; d.data[q + 3] = 255;
          }
          x.putImageData(d, 0, 0);
          const rt = new T.CanvasTexture(c);
          rt.flipY = t.flipY; rt.colorSpace = T.NoColorSpace; rt.wrapS = t.wrapS; rt.wrapT = t.wrapT;
          p.roughnessMap = rt; p.roughness = 1;
        }));
      }
      return Promise.all(jobs);
    },
  });

  G.antiTile = (m) => {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv ) * 0.62 + texture2D( map, vMapUv * 0.27 + vec2(0.37, 0.71) ) * 0.38;
          diffuseColor *= sampledDiffuseColor;
        #endif`
      );
    };
    m.customProgramCacheKey = () => 'antitile' + (m.name || '');
    return m;
  };

  G.night = { value: 0 };
  G.facadeGlow = (m, isShop) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = G.night;
      sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          float lumW = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec2 cellW = floor(vMapUv + 0.001);
          float rndW = fract(sin(dot(cellW, vec2(12.9898, 78.233))) * 43758.5453);
          float winGlow = ${isShop ? 'pow(lumW, 2.2) * 2.2' : 'smoothstep(0.34, 0.16, lumW) * step(0.45, rndW)'};`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += uNight * winGlow * vec3(1.0, 0.68, 0.34) * ${isShop ? '1.6' : '2.4'};`);
    };
    m.customProgramCacheKey = () => 'facade' + (isShop ? 's' : 'w');
    return m;
  };

  // Wind sway for instanced vegetation: vertices bend more the higher they sit
  // above `base`, with a per-instance phase so neighbouring plants move apart.
  G.wind = { value: 0 };
  G.sway = (m, base, amount, key) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = G.wind;
      sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 swayOrigin = instanceMatrix[3].xyz;
          float swayH = max(transformed.y - ${base.toFixed(2)}, 0.0);
          float swayPh = uWind * 1.35 + swayOrigin.x * 0.043 + swayOrigin.z * 0.061;
          float swayGust = 0.65 + 0.35 * sin(uWind * 0.37 + swayOrigin.x * 0.011);
          float swayK = swayH * swayH * ${amount.toFixed(4)} * swayGust;
          transformed.x += sin(swayPh) * swayK + sin(swayPh * 2.7 + transformed.z) * swayK * 0.18;
          transformed.z += cos(swayPh * 0.83) * swayK * 0.7;
        #endif`);
    };
    m.customProgramCacheKey = () => 'sway' + key;
    return m;
  };

  G.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  G.poiList = [
    ['Kapellbrücke', 47.0516, 8.3076], ['Wasserturm', 47.0515, 8.3079], ['KKL Luzern', 47.0505, 8.3117],
    ['Bahnhof Luzern', 47.0502, 8.3102], ['Hofkirche St. Leodegar', 47.0548, 8.3107], ['Löwendenkmal', 47.0584, 8.3105],
    ['Spreuerbrücke', 47.0525, 8.3017], ['Jesuitenkirche', 47.0504, 8.3054], ['Rathaus am Kornmarkt', 47.0519, 8.3058],
    ['Museggmauer', 47.0562, 8.3042], ['Schwanenplatz', 47.0526, 8.3091], ['Luzerner Theater', 47.0510, 8.3070],
  ].map(([name, lat, lon]) => { const [x, z] = G.ll(lat, lon); return { name, x, z, found: false }; });
});
