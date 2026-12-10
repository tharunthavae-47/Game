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
    const t = loader.load('./tex/' + name);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = G.maxAniso || 8;
    cache[name] = t;
    return t;
  };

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
