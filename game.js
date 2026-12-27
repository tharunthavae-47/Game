(window.__parts = window.__parts || []).push(function () {
  const T = window.THREE, G = window.G, A = window.ADDONS, D = window.LUZ;
  const $ = (id) => document.getElementById(id);
  const status = (t) => { $('status').textContent = t; };

  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { status('Dein Browser unterstützt kein WebGL – bitte Hardwarebeschleunigung aktivieren.'); $('go').textContent = 'WebGL nicht verfügbar'; return; }
  const isGL2 = renderer.capabilities.isWebGL2;
  G.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setSize(innerWidth, innerHeight);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.4, 60000);
  scene.fog = new T.FogExp2(0xcdb597, 0.00008);

  const sky = new A.Sky(); sky.scale.setScalar(50000); scene.add(sky);
  const envScene = new T.Scene(); const envSky = new A.Sky(); envSky.scale.setScalar(80); envScene.add(envSky);
  const envGround = new T.Mesh(new T.CircleGeometry(70, 24), new T.MeshBasicMaterial({ color: 0x6b5d4a })); envGround.rotation.x = -Math.PI / 2; envGround.position.y = -3; envScene.add(envGround);
  const pmrem = new T.PMREMGenerator(renderer);
  let envRT = null;

  const hemi = new T.HemisphereLight(0xc8d9f2, 0x51483d, 0.85); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffd2a1, 3.7); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 1800 });
  sun.shadow.bias = -0.00008; sun.shadow.normalBias = 0.035; sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun); scene.add(sun.target);

  const starGeo = new T.BufferGeometry(); { const p = []; for (let i = 0; i < 2500; i++) { const u = G.hash(i * 1.7) * 2 - 1, a = G.hash(i * 3.1) * Math.PI * 2, r = Math.sqrt(1 - u * u); if (u < 0.05) continue; p.push(Math.cos(a) * r * 30000, u * 30000, Math.sin(a) * r * 30000); } starGeo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
  const starMat = new T.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new T.Points(starGeo, starMat));

  const composer = new A.EffectComposer(renderer, new T.WebGLRenderTarget(innerWidth, innerHeight, { type: isGL2 ? T.HalfFloatType : T.UnsignedByteType, samples: isGL2 ? 4 : 0 }));
  composer.addPass(new A.RenderPass(scene, camera));
  const bloom = new A.UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.22, 0.5, 1.6); composer.addPass(bloom);
  composer.addPass(new A.OutputPass());
  const grade = new A.ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSat: { value: 1.08 }, uContrast: { value: 1.06 }, uTint: { value: new T.Vector3(1.03, 1, 0.96) }, uVig: { value: 0.32 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uSat, uContrast, uVig; uniform vec3 uTint; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, uSat); c = (c - 0.5) * uContrast + 0.5; c *= uTint;
        float d = distance(vUv, vec2(0.5)); c *= 1.0 - uVig * smoothstep(0.38, 0.9, d);
        float n = fract(sin(dot(vUv * vec2(1931.7, 1213.3) + uTime, vec2(12.9898, 78.233))) * 43758.5453); c += (n - 0.5) * 0.018;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
  });
  composer.addPass(grade);
  let smaa = null; if (!isGL2) { smaa = new A.SMAAPass(innerWidth, innerHeight); composer.addPass(smaa); }

  const isTouchDevice = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const QUAL = [{ name: 'Ultra', pr: Math.min(devicePixelRatio, 2), sh: 4096, bloom: true }, { name: 'Hoch', pr: Math.min(devicePixelRatio, isTouchDevice ? 1.25 : 1.6), sh: isTouchDevice ? 2048 : 4096, bloom: true }, { name: 'Leistung', pr: 1, sh: 1024, bloom: false }];
  // DRIVE47 nutzt eine moderne, feste Hoch-Einstellung mit stärkerer Kantenglättung und schärferen Schatten.
  let qi = 1;
  function applyQuality() {
    const q = QUAL[qi]; renderer.setPixelRatio(q.pr); composer.setPixelRatio(q.pr); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    sun.shadow.mapSize.set(q.sh, q.sh); sun.shadow.camera.updateProjectionMatrix();
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    bloom.enabled = q.bloom; $('qual').textContent = q.name;
  }

  const TIMES = [
    { name: 'Goldene Stunde', el: 8, az: 248, sun: 0xffc18a, sunI: 3.6, sky: 0xbcc8dc, gr: 0x5e5040, hemiI: 0.75, fog: 0xcdb597, fogD: 0.00008, exp: 0.58, turb: 6, ray: 2.2, mie: 0.006, night: 0, env: 0x6b5d4a, tint: [1.04, 1.0, 0.95] },
    { name: 'Mittag', el: 48, az: 195, sun: 0xfff3e2, sunI: 3.2, sky: 0xc3d8f0, gr: 0x66604c, hemiI: 0.9, fog: 0xbcd0e0, fogD: 0.00006, exp: 0.45, turb: 3, ray: 1.0, mie: 0.004, night: 0, env: 0x6d6a5e, tint: [1, 1, 1] },
    { name: 'Nacht', el: -10, az: 120, moon: [36, 140], sun: 0x8fa6ff, sunI: 0.4, sky: 0x2a3654, gr: 0x0b0d12, hemiI: 0.45, fog: 0x0b1120, fogD: 0.00011, exp: 0.95, turb: 2, ray: 0.6, mie: 0.003, night: 1, env: 0x0b0d12, tint: [0.95, 1.0, 1.08] },
  ];
  let ti = 0;
  const sunDir = new T.Vector3(), lightDir = new T.Vector3();
  let W = null;
  let bridgeRoads = [];
  const spots = [];
  function applyTime() {
    const t = TIMES[ti];
    sunDir.setFromSphericalCoords(1, T.MathUtils.degToRad(90 - t.el), T.MathUtils.degToRad(t.az));
    for (const s of [sky, envSky]) { const u = s.material.uniforms; u.turbidity.value = t.turb; u.rayleigh.value = t.ray; u.mieCoefficient.value = t.mie; u.mieDirectionalG.value = 0.85; u.sunPosition.value.copy(sunDir); }
    if (t.moon) lightDir.setFromSphericalCoords(1, T.MathUtils.degToRad(90 - t.moon[0]), T.MathUtils.degToRad(t.moon[1])); else lightDir.copy(sunDir);
    sun.color.set(t.sun); sun.intensity = t.sunI; hemi.color.set(t.sky); hemi.groundColor.set(t.gr); hemi.intensity = t.hemiI;
    scene.fog.color.set(t.fog); scene.fog.density = t.fogD; renderer.toneMappingExposure = t.exp;
    G.night.value = t.night; starMat.opacity = t.night * 0.9;
    grade.uniforms.uTint.value.set(...t.tint);
    envGround.material.color.set(t.env);
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0, 0.1, 1000); scene.environment = envRT.texture;
    if (W) { W.water.material.uniforms.sunDirection.value.copy(lightDir); W.water.material.uniforms.sunColor.value.set(t.night ? 0x6f7fa8 : t.sun); W.lampMat.emissiveIntensity = t.night * 7; W.poolMat.opacity = t.night * 0.55; }
    for (const s of spots) s.intensity = t.night ? 900 : 0;
    $('tod').textContent = t.name;
    document.querySelectorAll('.pauseTimeBtn').forEach((button) => { const active = Number(button.dataset.time) === ti; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  }

  let pc = null, carIdx = 0, colorIdx = 0;
  const P = { x: 0, z: 0, h: 0, vx: 0, vz: 0, y: 0, steer: 0, pitch: 0, roll: 0, bp: 0, br: 0, vf: 0, prevVf: 0, yaw: 0, slip: 0, throttle: 0, brake: false };
  for (const s of [-1, 1]) { const sp = new T.SpotLight(0xf2f5ff, 0, 140, 0.5, 0.45, 1.6); sp.userData.side = s; spots.push(sp); }
  function makePlayer() {
    if (pc) scene.remove(pc.root);
    const S = G.CARS[carIdx];
    pc = G.buildCar(S, G.specPaint(S, colorIdx), true);
    scene.add(pc.root);
    for (const sp of spots) { sp.position.set(S.L / 2 - 0.3, S.lampY || 0.75, sp.userData.side * 0.6); sp.target.position.set(S.L / 2 + 25, -2, sp.userData.side * 2); pc.root.add(sp); pc.root.add(sp.target); }
    $('carName').textContent = S.name;
    $('weapon').hidden = !pc.turret;
    document.body.classList.toggle('has-turret', !!pc.turret);
    if (pc.turret) { pc.turret.rotation.y = GUN.yaw; GUN.ui = ''; }
  }

  // Begehbarer Charakter für den Fussgängermodus.
  // Eigene Figur: GLB-Datei unter models/character.glb ablegen – sie ersetzt automatisch das Ersatzmännchen.
  // Animationen werden über ihren Namen erkannt (z. B. "Idle", "Walk", "Run").
  const CHARACTER = {
    glb: './models/character.glb',
    height: 1.7,
    yaw: Math.PI / 2,
    clips: { idle: /idle|stand|breath/i, walk: /walk/i, run: /run|sprint|jog/i },
  };
  const walker = { x: 0, z: 0, y: 0, h: 0, speed: 0, vy: 0, air: false, jumpHeld: false, root: new T.Group(), legs: [], arms: [], fallback: new T.Group(), mixer: null, rig: null, actions: {}, current: null };
  walker.fallback.rotation.y = Math.PI / 2;
  walker.root.add(walker.fallback);
  {
    const skin = new T.MeshStandardMaterial({ color: 0xc9916e, roughness: 0.82 });
    const jacket = new T.MeshStandardMaterial({ color: 0x263f5b, roughness: 0.76 });
    const pants = new T.MeshStandardMaterial({ color: 0x202a35, roughness: 0.9 });
    const shoes = new T.MeshStandardMaterial({ color: 0x15191e, roughness: 0.82 });
    const body = walker.fallback;
    const sphere = (r, x, y, z, material) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), material); m.position.set(x,y,z); m.castShadow = true; body.add(m); return m; };
    const limb = (r1, r2, len, x, y, material) => {
      const pivot = new T.Group(); pivot.position.set(x,y,0); body.add(pivot);
      const m = new T.Mesh(new T.CylinderGeometry(r2,r1,len,10), material); m.position.y = -len/2; m.castShadow = true; pivot.add(m); return pivot;
    };
    const torso = new T.Mesh(new T.CapsuleGeometry(0.32,0.55,5,10), jacket); torso.position.y=1.25; torso.castShadow=true; body.add(torso);
    sphere(0.22,0,1.91,0,skin);
    const hair = sphere(0.225,0,2.04,0,new T.MeshStandardMaterial({color:0x24201e,roughness:0.95}));
    hair.scale.set(1,0.55,1);
    walker.legs.push(limb(0.12,0.105,0.76,-0.16,0.88,pants),limb(0.12,0.105,0.76,0.16,0.88,pants));
    walker.arms.push(limb(0.105,0.085,0.68,-0.39,1.52,jacket),limb(0.105,0.085,0.68,0.39,1.52,jacket));
    for (const x of [-0.16,0.16]) { const shoe = new T.Mesh(new T.BoxGeometry(0.22,0.12,0.34), shoes); shoe.position.set(x,0.08,0.08); shoe.castShadow=true; body.add(shoe); }
    scene.add(walker.root); walker.root.visible = false;
  }
  new A.GLTFLoader().register(G.specGlossPlugin).load(CHARACTER.glb, (gltf) => {
    const model = gltf.scene;
    G.pbrScene(model, { envMapIntensity: 1, ao: 0.7 });
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
    const holder = new T.Group(); holder.rotation.y = CHARACTER.yaw; holder.add(model);
    model.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(model, true), size = box.getSize(new T.Vector3());
    const scale = size.y > 0 ? CHARACTER.height / size.y : 1;
    model.scale.setScalar(scale);
    const center = box.getCenter(new T.Vector3());
    model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    walker.root.remove(walker.fallback);
    walker.root.add(holder);
    walker.legs.length = 0; walker.arms.length = 0;
    if (gltf.animations.length) {
      walker.mixer = new T.AnimationMixer(model);
      for (const [name, pattern] of Object.entries(CHARACTER.clips)) {
        const clip = gltf.animations.find((c) => pattern.test(c.name));
        if (clip) walker.actions[name] = walker.mixer.clipAction(clip);
      }
      if (!walker.actions.walk && !walker.actions.idle && !walker.actions.run) walker.actions.walk = walker.mixer.clipAction(gltf.animations[0]);
    } else {
      walker.rig = buildGaitRig(model, holder);
    }
  }, undefined, () => console.info('Kein eigener Charakter unter', CHARACTER.glb, '– Ersatzfigur wird verwendet.'));
  // Prozedurale Geh-/Lauf-Animation für Modelle mit Skelett (Biped-Namen) aber ohne eigene Animationsclips.
  // Alle Rotationen laufen um feste Achsen des Charakters (vorne, oben, seitlich), unabhängig von den Bone-Achsen der Datei.
  function buildGaitRig(model, holder) {
    const find = (re) => { let hit = null; model.traverse((o) => { if (!hit && o.isBone && re.test(o.name.toLowerCase().replace(/\s+/g, '_'))) hit = o; }); return hit; };
    const side = (s) => ({
      thigh: find(new RegExp('^bip001_' + s + '_thigh_\\d+$')), calf: find(new RegExp('^bip001_' + s + '_calf_\\d+$')),
      foot: find(new RegExp('^bip001_' + s + '_foot_\\d+$')), toe: find(new RegExp('^bip001_' + s + '_toe0_\\d+$')),
      arm: find(new RegExp('^bip001_' + s + '_upperarm_\\d+$')), fore: find(new RegExp('^bip001_' + s + '_forearm_\\d+$')),
    });
    const L = side('l'), R = side('r');
    const spine = [find(/^bip001_spine_\d+$/), find(/^bip001_spine1_\d+$/), find(/^bip001_spine2_\d+$/)];
    if (![L.thigh, L.calf, L.foot, R.thigh, R.calf, R.foot].every(Boolean)) { console.info('Skelett nicht erkannt – keine Gehanimation.'); return null; }

    holder.rotation.y = 0; holder.updateMatrixWorld(true);
    const local = (o) => holder.worldToLocal(o.getWorldPosition(new T.Vector3()));
    const up = new T.Vector3(0, 1, 0);
    let forward = new T.Vector3(1, 0, 0);
    if (L.toe && R.toe) {
      const f = local(L.toe).sub(local(L.foot)).add(local(R.toe).sub(local(R.foot)));
      f.y = 0;
      if (f.lengthSq() > 1e-8) forward = f.normalize();
    }
    holder.rotation.y = Math.atan2(forward.z, forward.x);
    const lateral = new T.Vector3().crossVectors(forward, up).normalize();

    const armPose = (s) => {
      if (!s.arm || !s.fore) return new T.Quaternion();
      const dir = local(s.fore).sub(local(s.arm)).normalize();
      const out = Math.sign(dir.dot(lateral)) || 1;
      const target = new T.Vector3(0, -1, 0).addScaledVector(lateral, out * 0.16).normalize();
      return new T.Quaternion().setFromUnitVectors(dir, target);
    };
    const bones = [...spine, L.thigh, L.calf, L.foot, R.thigh, R.calf, R.foot, L.arm, L.fore, R.arm, R.fore].filter(Boolean);
    for (const b of bones) b.userData.rest = b.quaternion.clone();
    return { L, R, spine, lateral, forward, up, armPose: { L: armPose(L), R: armPose(R) }, phase: 0, smooth: 0, dir: 1, baseY: model.position.y, model, holder };
  }
  const rigTmp = { pq: new T.Quaternion(), inv: new T.Quaternion(), r: new T.Quaternion(), a: new T.Quaternion() };
  function rigDrive(rig, bone, rot) {
    if (!bone) return;
    const { pq, inv } = rigTmp;
    pq.identity();
    const chain = [];
    for (let n = bone.parent; n && n !== rig.holder; n = n.parent) chain.push(n);
    for (let i = chain.length - 1; i >= 0; i--) pq.multiply(chain[i].quaternion);
    inv.copy(pq).invert();
    bone.quaternion.copy(inv).multiply(rot).multiply(pq).multiply(bone.userData.rest);
  }
  function updateRig(rig, dt, forward, speed) {
    const lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp, now = performance.now() * 0.001;
    const target = forward ? speed : 0;
    rig.smooth += (target - rig.smooth) * Math.min(1, dt * 9);
    if (forward) rig.dir = Math.sign(forward);
    const move = clamp(rig.smooth / 2.5, 0, 1), run = clamp((rig.smooth - 4.8) / 3.4, 0, 1);
    rig.phase += rig.dir * dt * (rig.smooth / lerp(2.6, 3.7, run)) * Math.PI * 2;
    const ph = rig.phase;
    const about = (axis, ang, out) => out.setFromAxisAngle(axis, ang);
    const { lateral: Z, up: Y } = rig;
    const thighA = lerp(0.5, 0.82, run) * move, kneeA = lerp(0.85, 1.75, run) * move;
    const armA = lerp(0.42, 0.85, run) * move, lean = lerp(0.04, 0.2, run) * move;
    const q = rigTmp.r, qa = rigTmp.a, rot = new T.Quaternion();

    const leg = (s, phase) => {
      const swing = Math.sin(phase);
      const thigh = thighA * swing + lean * 0.6 * move;
      const knee = 0.06 * move + kneeA * Math.max(0, Math.cos(phase + 0.45)) * (0.55 + 0.45 * run);
      rigDrive(rig, s.thigh, about(Z, thigh, q));
      rigDrive(rig, s.calf, about(Z, -knee, q));
      rigDrive(rig, s.foot, about(Z, -(thigh - knee) * 0.75, q));
    };
    leg(rig.L, ph); leg(rig.R, ph + Math.PI);

    const arm = (s, pose, phase) => {
      const swing = -Math.sin(phase);
      rot.copy(about(Z, armA * swing, q)).multiply(pose);
      rigDrive(rig, s.arm, rot);
      const elbow = 0.14 + move * (lerp(0.22, 1.15, run) + 0.3 * swing);
      rigDrive(rig, s.fore, about(Z, elbow, q));
    };
    arm(rig.L, rig.armPose.L, ph); arm(rig.R, rig.armPose.R, ph + Math.PI);

    const breath = Math.sin(now * 1.7) * 0.012 * (1 - move);
    const twist = Math.sin(ph) * 0.09 * move;
    rigDrive(rig, rig.spine[0], rot.copy(about(Z, -lean * 0.4, q)).multiply(about(Y, twist * 0.4, qa)));
    rigDrive(rig, rig.spine[1], rot.copy(about(Z, -lean * 0.35 + breath, q)).multiply(about(Y, twist * 0.6, qa)));
    rigDrive(rig, rig.spine[2], rot.copy(about(Z, -lean * 0.25 - breath, q)).multiply(about(Y, twist, qa)));

    const bob = lerp(0.025, 0.065, run) * move * Math.cos(ph * 2);
    rig.model.position.y = rig.baseY + bob;
  }
  function playWalkerAction(name) {
    const next = walker.actions[name] || walker.actions.walk || walker.actions.run || walker.actions.idle;
    if (!next || next === walker.current) return;
    next.reset().fadeIn(0.2).play();
    if (walker.current) walker.current.fadeOut(0.2);
    walker.current = next;
  }
  let onFoot = false;
  let buildingPromptAt = 0, buildingPromptHit = null;
  function updateBuildingPrompt(force = false) {
    const prompt = $('buildingPrompt'); if (!prompt) return;
    const system = W && W.buildingInteriors;
    if (!onFoot || !system) { prompt.hidden = true; buildingPromptHit = null; return; }
    if (system.active) {
      prompt.hidden = false; prompt.textContent = 'E · Gebäude verlassen'; prompt.setAttribute('aria-label', 'Gebäude verlassen'); return;
    }
    const now = performance.now();
    if (force || now - buildingPromptAt > 300) { buildingPromptAt = now; buildingPromptHit = system.nearby(walker.x, walker.z, 3.1); }
    prompt.hidden = !buildingPromptHit;
    if (buildingPromptHit) { prompt.textContent = 'E · ' + buildingPromptHit.building.category + ' betreten'; prompt.setAttribute('aria-label', buildingPromptHit.building.category + ' betreten'); }
  }
  $('buildingPrompt').addEventListener('click', () => {
    if (!W || !W.buildingInteriors) return;
    const entered = W.buildingInteriors.key('KeyE', walker);
    if (entered) toast(W.buildingInteriors.active ? 'Du bist im ' + W.buildingInteriors.active.category : 'Du bist wieder draussen', 'Gebäude');
    updateBuildingPrompt(true);
  });
  function updateInteractUI() {
    $('speedo').hidden = onFoot;
    $('touch').hidden = onFoot;
    $('footTouch').hidden = !onFoot;
    $('footInteract').textContent = onFoot ? 'EINSTEIGEN' : 'AUSSTEIGEN';
    $('cameraBtn').hidden = onFoot;
    $('cameraResetBtn').hidden = onFoot;
    $('weapon').hidden = onFoot || !pc.turret;
    document.body.classList.toggle('on-foot', onFoot);
  }
  function toggleOnFoot() {
    if (!running || !$('pauseModal').hidden || !$('garageModal').hidden) return;
    if (!onFoot) {
      const speed = Math.hypot(P.vx, P.vz);
      if (speed > 1.2) { toast('Bitte zuerst anhalten'); return; }
      P.vx = P.vz = P.vf = P.prevVf = 0; P.throttle = 0; P.brake = false;
      const sideDist = pc.spec.W * 0.5 + 2.4;
      const candidates = [
        [P.x - Math.sin(P.h)*sideDist, P.z + Math.cos(P.h)*sideDist],
        [P.x + Math.sin(P.h)*sideDist, P.z - Math.cos(P.h)*sideDist],
        [P.x - Math.cos(P.h)*sideDist, P.z - Math.sin(P.h)*sideDist],
        [P.x + Math.cos(P.h)*sideDist, P.z + Math.sin(P.h)*sideDist],
        [P.x - Math.sin(P.h)*4.3, P.z + Math.cos(P.h)*4.3],
        [P.x + Math.sin(P.h)*4.3, P.z - Math.cos(P.h)*4.3]
      ];
      const exitSpot = candidates.find(([x,z]) => G.cell(x,z) !== 0 && Math.abs(G.groundY(x,z)-G.groundY(P.x,P.z)) < 1.5);
      if (!exitSpot) { toast('Hier ist kein Platz zum Aussteigen'); return; }
      if (G.TOWER) G.TOWER.reset();
      [walker.x,walker.z] = exitSpot;
      walker.y = G.groundY(walker.x, walker.z) + 0.04; walker.h = P.h;
      walker.vy = 0; walker.air = false; walker.jumpHeld = true;
      walker.root.position.set(walker.x, walker.y, walker.z); walker.root.rotation.y = -walker.h; walker.root.visible = true;
      pc.root.visible = true; onFoot = true;
      toast('Du bist ausgestiegen', 'Fussgängermodus');
    } else {
      if (G.TOWER && !G.TOWER.canBoardCar()) { toast('Fahr zuerst mit dem Aufzug in die Lobby', G.TOWER.name); return; }
      const d = Math.hypot(walker.x - P.x, walker.z - P.z);
      if (d > 7) { toast('Geh näher an dein Fahrzeug'); return; }
      if (G.TOWER) G.TOWER.reset();
      onFoot = false; walker.root.visible = false; walker.air = false; walker.vy = 0;
      rpm = (pc.spec.redline || 7300) * 0.42;
      P.vx = P.vz = P.vf = P.prevVf = 0; P.y = roadGroundY(P.x, P.z) + 0.13;
      camYaw = P.h; toast('Du bist eingestiegen', 'Fahrzeug');
    }
    updateInteractUI();
    releaseAllTouchKeys();
  }
  $('footInteract').addEventListener('click', toggleOnFoot);
  const footStick = { x:0, y:0, pointerId:null };
  const footJoystick = $('footJoystick'), footJoystickKnob = $('footJoystickKnob');
  function moveFootJoystick(e) {
    const rect = footJoystick.getBoundingClientRect();
    const radius = rect.width * 0.34;
    const dx = e.clientX - (rect.left + rect.width/2), dy = e.clientY - (rect.top + rect.height/2);
    const len = Math.hypot(dx,dy), scale = len > radius ? radius/len : 1;
    footStick.x = G.clamp(dx*scale/radius,-1,1);
    footStick.y = G.clamp(dy*scale/radius,-1,1);
    footJoystickKnob.style.transform = `translate(${footStick.x*radius}px,${footStick.y*radius}px)`;
  }
  function resetFootJoystick() {
    footStick.x = 0; footStick.y = 0; footStick.pointerId = null;
    footJoystickKnob.style.transform = 'translate(0px,0px)';
  }
  footJoystick.addEventListener('pointerdown', (e) => {
    if (!onFoot || !running || footStick.pointerId !== null) return;
    e.preventDefault(); footStick.pointerId = e.pointerId;
    try { footJoystick.setPointerCapture(e.pointerId); } catch (_) {}
    moveFootJoystick(e);
  });
  footJoystick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== footStick.pointerId) return;
    e.preventDefault(); moveFootJoystick(e);
  });
  const endFootJoystick = (e) => { if (e.pointerId === footStick.pointerId) resetFootJoystick(); };
  footJoystick.addEventListener('pointerup', endFootJoystick);
  footJoystick.addEventListener('pointercancel', endFootJoystick);
  footJoystick.addEventListener('lostpointercapture', endFootJoystick);

  function updateWalker(dt) {
    const tower = G.TOWER && G.TOWER.ready ? G.TOWER : null;
    const turn = (k('KeyD','ArrowRight') ? 1 : 0) - (k('KeyA','ArrowLeft') ? 1 : 0);
    walker.h += turn * 2.35 * dt;
    const keyboardForward = (k('KeyW','ArrowUp') ? 1 : 0) - (k('KeyS','ArrowDown') ? 1 : 0);
    let forward = keyboardForward || -footStick.y;
    let strafe = footStick.x;
    if (tower && tower.locked(walker)) { forward = 0; strafe = 0; }
    const magnitude = Math.min(1,Math.hypot(forward,strafe));
    const speed = k('ShiftLeft','ShiftRight') ? 8.2 : 4.8;
    const moveX = Math.cos(walker.h)*forward - Math.sin(walker.h)*strafe;
    const moveZ = Math.sin(walker.h)*forward + Math.cos(walker.h)*strafe;
    const nx = walker.x + moveX * speed * dt;
    const nz = walker.z + moveZ * speed * dt;
    if (magnitude > 0.04) {
      if (tower && tower.claims(walker, nx, nz)) tower.move(walker, nx, nz);
      else if (W && W.buildingInteriors && W.buildingInteriors.tryMove(walker, nx, nz)) { /* Interior system owns movement inside a streamed building. */ }
      else {
        const oldY = G.groundY(walker.x, walker.z), nextY = G.groundY(nx, nz);
        const clearOfCar = Math.hypot(nx-P.x,nz-P.z) > pc.spec.L*0.45 + 0.9;
        const clearOfTraffic = traffic.every((car) => Math.hypot(nx-car.x,nz-car.z) > 2.2);
        if (G.cell(nx,nz) !== 0 && Math.abs(nextY-oldY) < 1.15 && clearOfCar && clearOfTraffic) { walker.x=nx; walker.z=nz; }
      }
    }
    const towerY = tower ? tower.walkerY(walker) : null;
    const roomY = !towerY && W && W.buildingInteriors ? W.buildingInteriors.floorY(walker) : null;
    const floorY = towerY ? towerY.y : roomY ? roomY.y : G.groundY(walker.x,walker.z)+0.04;
    // Springen mit der Leertaste (bzw. SPRINGEN-Taste auf dem Handy).
    const jumpKey = k('Space');
    if (jumpKey && !walker.jumpHeld && !walker.air && !(towerY && towerY.snap) && !(tower && tower.locked(walker))) { walker.air = true; walker.vy = 5.6; }
    walker.jumpHeld = jumpKey;
    if (walker.air) {
      walker.vy -= 18 * dt; walker.y += walker.vy * dt;
      if (walker.vy <= 0 && walker.y <= floorY) { walker.y = floorY; walker.air = false; walker.vy = 0; }
    } else if (towerY && towerY.snap) walker.y = towerY.y;
    else if (floorY < walker.y - 0.6) { walker.air = true; walker.vy = 0; }
    else walker.y += (floorY-walker.y)*Math.min(1,dt*12);
    walker.root.position.set(walker.x,walker.y,walker.z); walker.root.rotation.y=-walker.h;
    const moving = magnitude > 0.04;
    if (walker.mixer) {
      const sprint = speed > 6;
      if (!moving && walker.actions.idle) playWalkerAction('idle');
      else if (moving) playWalkerAction(sprint && walker.actions.run ? 'run' : 'walk');
      const action = walker.current;
      if (action) {
        action.paused = !moving && action !== walker.actions.idle;
        const sprintBoost = sprint && action !== walker.actions.run ? 1.6 : 1;
        action.timeScale = moving ? (forward < -0.15 ? -1 : 1) * sprintBoost : 1;
      }
      walker.mixer.update(dt);
    } else if (walker.rig) {
      updateRig(walker.rig, dt, forward || magnitude, speed);
    } else if (walker.legs.length) {
      const swing = moving ? Math.sin(performance.now()*0.009) * 0.62 * (forward || magnitude) : 0;
      walker.legs[0].rotation.x=swing; walker.legs[1].rotation.x=-swing;
      walker.arms[0].rotation.x=-swing*0.72; walker.arms[1].rotation.x=swing*0.72;
    }
    walker.speed = magnitude * speed * (forward < -0.15 ? -1 : 1);
  }

  const traffic = [];
  const TCOL = [0xe6e6e4, 0x1a1c20, 0x7c8087, 0x2b3f6b, 0x8a1c1c, 0xb9b3a6, 0x395a3f, 0x4a4f56];
  function spawnAI(c) {
    // Ignore incomplete map-road fragments: every segment needs two valid points.
    const pool = W.roads.filter((r) => r && r.type <= 3 && Array.isArray(r.pts) &&
      r.pts.length >= 2 && r.pts.every((p) => Array.isArray(p) && p.length >= 2 &&
        Number.isFinite(p[0]) && Number.isFinite(p[1])));
    if (!pool.length) {
      c.road = null; c.disabled = true;
      if (c.car) c.car.root.visible = false;
      return;
    }
    const r = pool[Math.floor(Math.random() * pool.length)];
    c.disabled = false; c.road = r; c.dir = Math.random() < 0.5 ? 1 : -1;
    c.seg = Math.floor(Math.random() * (r.pts.length - 1)); c.t = 0;
    c.speed = 0; c.target = 8 + Math.random() * 6;
  }
  function buildTraffic() {
    for (let i = 0; i < 26; i++) {
      const spec = G.TRAFFIC_SPECS[i % 3];
      const car = G.buildCar(spec, G.paintMat(TCOL[i % TCOL.length]), false);
      car.tailMat.emissiveIntensity = 0.8;
      scene.add(car.root);
      const c = { car, spec }; spawnAI(c); traffic.push(c);
    }
  }
  function segAB(c) {
    const p = c && c.road && Array.isArray(c.road.pts) ? c.road.pts : [];
    if (!Number.isInteger(c.seg) || c.seg < 0 || c.seg >= p.length - 1) return [null, null];
    return c.dir > 0 ? [p[c.seg], p[c.seg + 1]] : [p[c.seg + 1], p[c.seg]];
  }
  function updateAI(c, dt) {
    if (c.disabled || !c.road || !Array.isArray(c.road.pts) || c.road.pts.length < 2) {
      spawnAI(c);
      if (c.disabled) return;
    }
    if (!c.road.pts[c.seg] || !c.road.pts[c.seg + 1]) { spawnAI(c); if (c.disabled) return; }
    let [a, b] = segAB(c);
    if (!a || !b) { spawnAI(c); if (c.disabled) return; [a, b] = segAB(c); }
    if (!a || !b || !Number.isFinite(a[0]) || !Number.isFinite(a[1]) || !Number.isFinite(b[0]) || !Number.isFinite(b[1])) return;
    let L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
    const fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L;
    const px = a[0] + fx * c.t, pz = a[1] + fz * c.t;
    const dx = P.x - px, dz = P.z - pz, along = dx * fx + dz * fz, lat = dx * -fz + dz * fx;
    let tgt = c.target; if (along > 0 && along < 12 && Math.abs(lat - c.road.w * 0.25) < 2.4) tgt = 0;
    if (c.stunned > 0) { c.stunned -= dt; tgt = 0; }
    c.speed += (tgt - c.speed) * Math.min(1, dt * (tgt < c.speed ? 4 : 1.2));
    let rem = c.speed * dt, guard = 0;
    while (rem > 0 && guard++ < 20) {
      [a, b] = segAB(c); L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
      if (c.t + rem < L) { c.t += rem; rem = 0; break; }
      rem -= L - c.t; c.t = 0; c.seg += c.dir;
      if (c.seg < 0 || c.seg > c.road.pts.length - 2) {
        const end = c.dir > 0 ? c.road.pts[c.road.pts.length - 1] : c.road.pts[0];
        const opts = (W.graph.get(W.gk(end)) || []).filter((o) => {
          const road = W.roads[o.road];
          return road && road !== c.road && road.type <= 4 && Array.isArray(road.pts) &&
            road.pts.length >= 2 && road.pts.every((p) => Array.isArray(p) && p.length >= 2 &&
              Number.isFinite(p[0]) && Number.isFinite(p[1]));
        });
        if (opts.length) {
          const o = opts[Math.floor(Math.random() * opts.length)];
          c.road = W.roads[o.road]; c.dir = o.start ? 1 : -1;
          c.seg = o.start ? 0 : c.road.pts.length - 2;
        }
        else { c.dir = -c.dir; c.seg += c.dir; c.seg = G.clamp(c.seg, 0, c.road.pts.length - 2); }
      }
    }
    [a, b] = segAB(c); L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, off = c.road.w * 0.25;
    const x = a[0] + ux * c.t - uz * off, z = a[1] + uz * c.t + ux * off;
    const hd = Math.atan2(uz, ux);
    c.h = c.h === undefined ? hd : c.h + Math.atan2(Math.sin(hd - c.h), Math.cos(hd - c.h)) * Math.min(1, dt * 6);
    const y = G.groundY(x, z) + 0.13;
    const pitch = Math.atan2(G.groundY(x + ux * 1.4, z + uz * 1.4) - G.groundY(x - ux * 1.4, z - uz * 1.4), 2.8);
    c.x = x; c.z = z;
    c.car.root.position.set(x, y, z); c.car.root.rotation.y = -c.h; c.car.tilt.rotation.z = pitch;
    for (const w of c.car.wheels) w.spin.rotation.z -= (c.speed * dt) / c.spec.R;
    const d2 = Math.hypot(P.x - x, P.z - z);
    const hitR = pc ? Math.max(2.6, pc.spec.L * 0.45) : 2.6;
    if (d2 < hitR && pc && !onFoot) {
      const nx = (P.x - x) / (d2 || 1), nz = (P.z - z) / (d2 || 1);
      P.x = x + nx * hitR; P.z = z + nz * hitR;
      const bounce = pc.spec.phys.heavy ? 1.05 : 1.4;
      const vn = P.vx * nx + P.vz * nz; if (vn < 0) { P.vx -= vn * bounce * nx; P.vz -= vn * bounce * nz; if (-vn > 4) impact(-vn); }
      c.speed = 0;
    }
    c.car.root.visible = Math.hypot(camera.position.x - x, camera.position.z - z) < 900;
  }

  const keys = {};
  const touchKeys = {};
  const touchPointers = new Map();
  const k = (...c) => c.some((x) => keys[x] || (touchKeys[x] && touchKeys[x].size > 0));
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (keys[e.code]) return; keys[e.code] = true;
    if (!running) return;
    if (e.code === 'KeyX') { toggleOnFoot(); return; }
    if (onFoot && G.TOWER && G.TOWER.onKey(e.code)) return;
    if (onFoot && W && W.buildingInteriors && W.buildingInteriors.key(e.code, walker)) {
      toast(W.buildingInteriors.active ? 'Du bist im ' + W.buildingInteriors.active.category : 'Du bist wieder draussen', 'Gebäude');
      updateBuildingPrompt(true); return;
    }
    if (onFoot) return;
    if (e.code === 'KeyC') cycleCamera();
    if (e.code === 'KeyM') toggleMap();
    if (e.code === 'KeyR') resetToRoad();
    if (e.code === 'KeyT') { muted = !muted; if (AU) AU.master.gain.value = muted ? 0 : 0.6; toast(muted ? 'Ton aus' : 'Ton an'); }
    if (e.code === 'KeyV') { carIdx = (carIdx + 1) % G.CARS.length; colorIdx = 0; makePlayer(); toast(G.CARS[carIdx].name); }
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  document.querySelectorAll('[data-key]').forEach((b) => {
    const code = b.dataset.key;
    if (!touchKeys[code]) touchKeys[code] = new Set();
    const release = (pointerId) => {
      const held = touchPointers.get(pointerId);
      if (!held) return;
      held.keys.delete(code);
      if (touchKeys[code]) touchKeys[code].delete(pointerId);
      if (held.keys.size === 0) touchPointers.delete(pointerId);
      if (touchKeys[code].size === 0) b.classList.remove('pressed');
    };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!touchPointers.has(e.pointerId)) touchPointers.set(e.pointerId, { keys: new Set() });
      touchPointers.get(e.pointerId).keys.add(code);
      touchKeys[code].add(e.pointerId);
      b.classList.add('pressed');
      if (b.setPointerCapture) b.setPointerCapture(e.pointerId);
    });
    const off = (e) => { e.preventDefault(); release(e.pointerId); };
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', (e) => release(e.pointerId));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  const releaseAllTouchKeys = () => {
    touchPointers.clear();
    Object.values(touchKeys).forEach((set) => set.clear());
    document.querySelectorAll('[data-key].pressed').forEach((b) => b.classList.remove('pressed'));
  };
  addEventListener('blur', releaseAllTouchKeys);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAllTouchKeys(); });

  // Returns the actual asphalt height when the vehicle is over a raised bridge deck.
  // The same height profile is used for rendering and vehicle suspension, so the car cannot
  // sink to the lake bed while its wheels are visually underneath the bridge.
  function bridgeSurfaceAt(x, z) {
    let bestY = null, bestD2 = Infinity;
    for (const road of bridgeRoads) {
      const pts = road.pts, limit = (road.w * 0.5 + 2.2) ** 2;
      const cum = [0]; for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
      const total = cum[cum.length - 1];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
        const len2 = dx * dx + dz * dz || 1;
        const t = G.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
        const px = a[0] + dx * t, pz = a[1] + dz * t;
        const d2 = (x - px) ** 2 + (z - pz) ** 2;
        if (d2 < limit && d2 < bestD2) {
          bestD2 = d2;
          const along = cum[i] + Math.sqrt(len2) * t;
          const ramp = G.clamp(Math.min(along, total - along) / (road.rampLength || 24), 0, 1);
          const smooth = ramp * ramp * (3 - 2 * ramp);
          const normalRoad = G.groundY(px, pz) + 0.19;
          const highDeck = Math.max(2.1, G.groundY(px, pz) + (road.deckLift || 0) + 0.30);
          bestY = normalRoad + (highDeck - normalRoad) * smooth;
        }
      }
    }
    return bestY;
  }
  function roadGroundY(x, z) { const road = W && W.roadSurfaceAt ? W.roadSurfaceAt(x, z) : null; if (road != null) return road; const deck = bridgeSurfaceAt(x, z); return deck == null ? G.groundY(x, z) : deck; }

  function free(x, z, h) {
    const S = pc.spec, c = Math.cos(h), s = Math.sin(h), hl = S.L * 0.47, hw = S.W * 0.44;
    for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw], [hl, 0], [0, hw], [0, -hw], [-hl, 0]]) if (G.cell(x + c * a - s * b, z + s * a + c * b) === 0) return false;
    return true;
  }
  let shake = 0;
  function impact(v) { shake = Math.min(1, v / 18); if (AU) AU.crash(Math.min(1, v / 20)); }

  const GUN = { ammo: 200, max: 200, reload: 0, reloadTime: 15, cd: 0, rate: 0.125, yaw: 0, turnSpeed: 1.25, flashT: 0, ui: '' };
  const tracerGeo = new T.BoxGeometry(2.2, 0.05, 0.05), tracerMat = new T.MeshBasicMaterial({ color: 0xffc35a, toneMapped: false });
  const bullets = [], puffs = [], puffGeo = new T.SphereGeometry(1, 8, 6), AXIS_X = new T.Vector3(1, 0, 0);
  for (let i = 0; i < 48; i++) { const m = new T.Mesh(tracerGeo, tracerMat); m.visible = false; m.frustumCulled = false; scene.add(m); bullets.push({ m, p: new T.Vector3(), v: new T.Vector3(), life: 0 }); }
  for (let i = 0; i < 40; i++) { const m = new T.Mesh(puffGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); puffs.push({ m, t: 0, dur: 1, s0: 0, s1: 0, op: 1 }); }
  let puffI = 0, bulletI = 0;
  const mz = new T.Vector3(), mzB = new T.Vector3(), dirV = new T.Vector3(), stepV = new T.Vector3(), velN = new T.Vector3();
  function puff(p, color, s0, s1, dur, op) {
    const f = puffs[puffI++ % puffs.length];
    f.m.position.copy(p); f.m.material.color.setHex(color); f.m.material.opacity = op; f.m.scale.setScalar(s0); f.m.visible = true;
    Object.assign(f, { t: 0, dur, s0, s1, op });
  }
  function hitFx(p) { puff(p, 0xffb24a, 0.12, 0.45, 0.16, 1); puff(p, 0x8b8578, 0.25, 1.4, 0.9, 0.55); }
  function fire() {
    pc.root.updateMatrixWorld(true);
    pc.turret.localToWorld(mz.copy(pc.muzzle));
    pc.turret.localToWorld(mzB.copy(pc.muzzle).setX(pc.muzzle.x - 1));
    dirV.subVectors(mz, mzB).normalize();
    dirV.x += (Math.random() - 0.5) * 0.008; dirV.y += (Math.random() - 0.5) * 0.006; dirV.z += (Math.random() - 0.5) * 0.008; dirV.normalize();
    const b = bullets[bulletI++ % bullets.length];
    b.p.copy(mz); b.v.copy(dirV).multiplyScalar(340); b.v.x += P.vx; b.v.z += P.vz; b.life = 2.4; b.m.visible = true;
    GUN.flashT = 0.045; shake = Math.max(shake, 0.05);
    if (AU) AU.shot();
  }
  function updateBullets(dt) {
    for (const b of bullets) {
      if (b.life <= 0) continue;
      b.life -= dt; b.v.y -= 4.9 * dt;
      const n = Math.max(1, Math.ceil((b.v.length() * dt) / 3));
      stepV.copy(b.v).multiplyScalar(dt / n);
      let hit = false;
      for (let i = 0; i < n && !hit; i++) {
        b.p.add(stepV);
        const gy = G.groundY(b.p.x, b.p.z);
        if (b.p.y <= gy + 0.05) { b.p.y = gy + 0.1; hit = true; break; }
        if (b.p.y < gy + 22 && G.cell(b.p.x, b.p.z) === 0) { hit = true; break; }
        for (const c of traffic) {
          const r = c.car.root.position;
          if (b.p.y < r.y + 1.7 && Math.hypot(b.p.x - r.x, b.p.z - r.z) < 2.2) { c.speed = 0; c.stunned = 4; hit = true; break; }
        }
      }
      if (hit || b.life <= 0) { if (hit) hitFx(b.p); b.life = 0; b.m.visible = false; continue; }
      b.m.position.copy(b.p); b.m.quaternion.setFromUnitVectors(AXIS_X, velN.copy(b.v).normalize());
    }
    for (const f of puffs) {
      if (!f.m.visible) continue;
      f.t += dt; const k = f.t / f.dur;
      if (k >= 1) { f.m.visible = false; continue; }
      f.m.scale.setScalar(f.s0 + (f.s1 - f.s0) * k); f.m.material.opacity = f.op * (1 - k);
      if (f.op < 1) f.m.position.y += dt * 0.6;
    }
  }
  function updateGun(dt) {
    updateBullets(dt);
    if (!pc.turret) return;
    GUN.yaw += ((k('KeyQ') ? 1 : 0) - (k('KeyE') ? 1 : 0)) * GUN.turnSpeed * dt;
    pc.turret.rotation.y = GUN.yaw;
    if (GUN.flashT > 0) { GUN.flashT -= dt; pc.flash.rotation.x = Math.random() * Math.PI; }
    pc.flash.visible = GUN.flashT > 0;
    const trigger = k('KeyF');
    GUN.cd = trigger ? GUN.cd - dt : Math.max(0, GUN.cd - dt);
    if (GUN.reload > 0) {
      GUN.reload -= dt;
      if (GUN.reload <= 0) { GUN.reload = 0; GUN.ammo = GUN.max; GUN.cd = 0; toast('Feuerbereit', 'MG nachgeladen'); }
    } else {
      while (trigger && GUN.cd <= 0 && GUN.ammo > 0) {
        GUN.cd += GUN.rate; GUN.ammo--; fire();
        if (GUN.ammo === 0) { GUN.reload = GUN.reloadTime; toast('Nachladen · 15 Sekunden', 'Munition leer'); }
      }
    }
    const reloading = GUN.reload > 0;
    $('ammoFill').style.transform = `scaleX(${(reloading ? 1 - GUN.reload / GUN.reloadTime : GUN.ammo / GUN.max).toFixed(3)})`;
    const ui = GUN.ammo + (reloading ? '|' + Math.ceil(GUN.reload) : '');
    if (ui !== GUN.ui) {
      GUN.ui = ui;
      $('ammo').innerHTML = `${GUN.ammo}<small> / ${GUN.max}</small>`;
      $('reloadText').textContent = reloading ? `Nachladen … ${Math.ceil(GUN.reload)} s` : 'Feuerbereit';
      $('weapon').classList.toggle('reloading', reloading);
    }
  }
  // DRIVE47 Fahrmodell: getrennte Vorwärts- und Rückwärts-Antriebslogik.
  function physics(dt) {
    const S = pc.spec, PH = S.phys;
    const up = k('KeyW', 'ArrowUp'), dn = k('KeyS', 'ArrowDown'), lf = k('KeyA', 'ArrowLeft'), rt = k('KeyD', 'ArrowRight'), hb = k('Space'), boost = k('ShiftLeft', 'ShiftRight');
    const fx = Math.cos(P.h), fz = Math.sin(P.h), rx = -fz, rz = fx;
    let vf = P.vx * fx + P.vz * fz;
    let vr = P.vx * rx + P.vz * rz;
    const cell = G.cell(P.x, P.z), onRoad = cell === 2;
    const speed = Math.abs(vf);
    const vmax = PH.vmax * (boost ? 1.08 : 1);
    const reverseMax = Math.min(PH.heavy ? 6.2 : 9.5, vmax * 0.20);
    const brakeA = PH.brake ?? 28;
    const wantsForward = up && !dn;
    const wantsReverse = dn && !up;

    // Gas wird nur gegeben, wenn das Fahrzeug bereits in die gewünschte Richtung
    // rollt oder praktisch steht. Beim Richtungswechsel wird zuerst sauber gebremst.
    const canDriveForward = wantsForward && vf >= -0.35;
    const canDriveReverse = wantsReverse && vf <= 0.35;
    const targetThrottle = canDriveForward || canDriveReverse ? 1 : 0;
    P.throttle += (targetThrottle - P.throttle) * Math.min(1, dt * (targetThrottle > P.throttle ? 4.8 : 7.5));
    P.brake = false;

    if (wantsForward && vf < -0.35) {
      vf = Math.min(0, vf + brakeA * dt);
      P.brake = true;
    } else if (wantsReverse && vf > 0.35) {
      vf = Math.max(0, vf - brakeA * dt);
      P.brake = true;
    } else if (canDriveForward && P.throttle > 0.001) {
      const powerFade = G.clamp(1 - Math.pow(Math.max(0, vf) / vmax, 1.55), 0.08, 1);
      vf += PH.acc * P.throttle * (boost ? 1.18 : 1) * powerFade * dt;
    } else if (canDriveReverse && P.throttle > 0.001) {
      // Rückwärtsgang hat ein eigenes, kräftiges Antriebsmoment und eine
      // realistische, niedrigere Höchstgeschwindigkeit – keine Dauerbremsung.
      const reverseFade = G.clamp(1 - Math.pow(Math.abs(Math.min(0, vf)) / reverseMax, 1.35), 0.12, 1);
      vf -= PH.acc * 0.58 * P.throttle * reverseFade * dt;
    } else if (!up && !dn) {
      const engineBrake = 1.15 + speed * 0.035;
      vf -= Math.sign(vf) * Math.min(speed, engineBrake * dt);
    }

    if (hb) {
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), (PH.heavy ? 3.2 : 5.5) * dt);
      P.brake = true;
    }

    // Aerodynamischer Widerstand und Rollwiderstand wirken in beide Richtungen.
    const aero = 0.00062 * vf * Math.abs(vf);
    const rolling = speed > 0.05 ? 0.13 + speed * 0.012 : 0;
    vf -= (aero + Math.sign(vf) * rolling) * dt;
    vf -= 9.81 * Math.sin(P.pitch) * dt;
    vf = G.clamp(vf, -reverseMax, vmax);

    // Lenkeinschlag wird weich aufgebaut und bei hohem Tempo deutlich reduziert.
    P.steer += (((rt ? 1 : 0) - (lf ? 1 : 0)) - P.steer) * (1 - Math.exp(-dt * 5.5));
    const steerAngle = P.steer * (PH.steer / (1 + speed / 21));
    const baseGrip = (hb ? PH.hbGrip : PH.grip) * (onRoad ? 1 : (PH.offGrip ?? 0.68));
    const speedGrip = 1 / (1 + Math.max(0, speed - 27) * 0.009);
    const grip = baseGrip * speedGrip;
    const wheelbase = Math.max(2.2, S.wb);
    const yawRate = (vf / wheelbase) * Math.tan(steerAngle) * (PH.yawK ?? 1);

    // Querkräfte bauen sich mit der Geschwindigkeit auf. Bei Überlast rutschen
    // die Reifen progressiv statt dass das Auto abrupt seine Richtung wechselt.
    const lateralDemand = Math.abs(vf * yawRate);
    const lateralLimit = Math.max(2.8, grip * (PH.heavy ? 1.65 : 2.05));
    const tireUse = G.clamp(lateralLimit / Math.max(lateralLimit, lateralDemand), 0.18, 1);
    let yaw = yawRate * tireUse;
    const rearBreakaway = hb ? 0.30 : (tireUse < 0.72 ? (0.72 - tireUse) * 0.42 : 0);
    vr *= Math.exp(-grip * (hb ? 0.18 : 0.82) * dt);
    vr += G.clamp(-yaw * vf * rearBreakaway * 0.75, -8, 8) * dt;
    if (hb) yaw *= 1.18;
    P.h += yaw * dt;
    P.yaw = yaw;

    P.vx = fx * vf + rx * vr;
    P.vz = fz * vf + rz * vr;
    P.slip = Math.abs(vr);
    const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
    const sp = Math.hypot(P.vx, P.vz);
    if (free(nx, nz, P.h)) { P.x = nx; P.z = nz; }
    else if (free(nx, P.z, P.h)) { P.x = nx; P.vz *= -0.16; P.vx *= 0.72; if (sp > 7) impact(sp * 0.48); }
    else if (free(P.x, nz, P.h)) { P.z = nz; P.vx *= -0.16; P.vz *= 0.72; if (sp > 7) impact(sp * 0.48); }
    else { if (sp > 4) impact(sp); P.vx *= -0.24; P.vz *= -0.24; if (!free(P.x, P.z, P.h)) P.h -= yaw * dt; }

    const gy = roadGroundY(P.x, P.z) + 0.13;
    const hf = roadGroundY(P.x + fx * 1.4, P.z + fz * 1.4), hr = roadGroundY(P.x - fx * 1.4, P.z - fz * 1.4);
    const hR = roadGroundY(P.x + rx * 0.8, P.z + rz * 0.8), hL = roadGroundY(P.x - rx * 0.8, P.z - rz * 0.8);
    const suspension = 1 - Math.exp(-dt * 7.5);
    P.y += (Math.max(gy, (hf + hr) / 2 + 0.13) - P.y) * suspension;
    P.pitch += (Math.atan2(hf - hr, 2.8) - P.pitch) * suspension;
    P.roll += (Math.atan2(hR - hL, 1.6) - P.roll) * suspension;

    // Sichtbare Nick- und Wankbewegung durch Beschleunigen, Bremsen und Kurvenfahrt.
    const longitudinalA = (vf - P.vf) / Math.max(dt, 1e-3);
    const lateralA = vf * yaw;
    P.vf = vf;
    const body = PH.roll || 1;
    const targetPitch = G.clamp(-longitudinalA * 0.0032 * body, -0.055 * body, 0.045 * body);
    const targetRoll = G.clamp(-lateralA * 0.0042 * body, -0.065 * body, 0.065 * body);
    P.bp += (targetPitch - P.bp) * Math.min(1, dt * 4.2);
    P.br += (targetRoll - P.br) * Math.min(1, dt * 4.2);

    pc.root.position.set(P.x, P.y, P.z);
    pc.root.rotation.y = -P.h;
    pc.tilt.rotation.set(-P.roll, 0, P.pitch);
    pc.body.rotation.set(P.br, 0, P.bp);
    for (const w of pc.wheels) {
      w.spin.rotation.z -= (vf * dt) / S.R;
      if (w.front) w.pivot.rotation.y = -steerAngle * (w.steerK ?? 1);
      const wx = P.x + Math.cos(P.h) * w.pivot.position.x - Math.sin(P.h) * w.pivot.position.z;
      const wz = P.z + Math.sin(P.h) * w.pivot.position.x + Math.cos(P.h) * w.pivot.position.z;
      const roadDelta = G.clamp(roadGroundY(wx, wz) - roadGroundY(P.x, P.z), -0.19, 0.19);
      const targetSuspension = S.R + roadDelta;
      const springRate = PH.heavy ? 6.5 : 9.5;
      w.suspensionY = (w.suspensionY ?? S.R) + (targetSuspension - (w.suspensionY ?? S.R)) * Math.min(1, dt * springRate);
      w.pivot.position.y = w.suspensionY;
    }
    pc.tailMat.emissiveIntensity = P.brake ? 6 : TIMES[ti].night ? 2.2 : 0.9;
    pc.headMat.emissiveIntensity = TIMES[ti].night ? 5 : 1.8;
  }
  function resetToRoad() {
    let best = null, bd = 1e18;
    for (const r of W.roads || []) {
      if (!r || r.type > 4 || !Array.isArray(r.pts) || r.pts.length < 2) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const p = r.pts[i], q = r.pts[i + 1];
        if (!Array.isArray(p) || !Array.isArray(q) || !Number.isFinite(p[0]) ||
            !Number.isFinite(p[1]) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
        const d = (p[0] - P.x) ** 2 + (p[1] - P.z) ** 2;
        if (d < bd) { bd = d; best = [p, q]; }
      }
    }
    if (!best) { toast('Keine gültige Strasse gefunden'); return; }
    P.x = best[0][0]; P.z = best[0][1];
    P.h = Math.atan2(best[1][1] - best[0][1], best[1][0] - best[0][0]);
    P.vx = P.vz = 0; P.y = roadGroundY(P.x, P.z) + 0.13;
    camYaw = P.h; toast('Zurück auf der Strasse');
  }

  let camMode = 0, camYaw = 0;
  // Mobile camera orbit: drag with the right thumb to look around while driving.
  let camLookYaw = 0, camLookPitch = 0, camDragPointer = null, camDragX = 0, camDragY = 0;
  const gameCanvas = $('gl');
  gameCanvas.addEventListener('pointerdown', (e) => {
    if (!running || e.pointerType !== 'touch') return;
    // Zu Fuss: auf der rechten Bildschirmhälfte wischen, um Figur und Blickrichtung zu drehen.
    // Links bleiben die Lauf-/Sprint-/Sprungbedienungen frei erreichbar.
    if (onFoot && e.clientX < innerWidth * 0.42) return;
    if (!onFoot && e.clientX < innerWidth * 0.5) return;
    camDragPointer = e.pointerId; camDragX = e.clientX; camDragY = e.clientY;
    try { gameCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  gameCanvas.addEventListener('pointermove', (e) => {
    if (camDragPointer !== e.pointerId) return;
    const dx = e.clientX - camDragX, dy = e.clientY - camDragY;
    camDragX = e.clientX; camDragY = e.clientY;
    if (onFoot) {
      // Direktes, fein dosierbares Drehen wie bei modernen Mobile-Open-World-Spielen.
      walker.h += dx * 0.009;
      walker.root.rotation.y = -walker.h;
      return;
    }
    // Horizontal dragging can make a complete 360-degree orbit around the car.
    camLookYaw -= dx * 0.008;
    camLookPitch = G.clamp(camLookPitch + dy * 0.006, -0.38, 0.58);
  });
  const endCameraDrag = (e) => { if (camDragPointer === e.pointerId) camDragPointer = null; };
  gameCanvas.addEventListener('pointerup', endCameraDrag);
  gameCanvas.addEventListener('pointercancel', endCameraDrag);
  const cameraModeNames = ['Verfolgerkamera', 'Cockpitkamera', 'Weite Verfolgerkamera'];
  function cycleCamera() {
    camMode = (camMode + 1) % cameraModeNames.length;
    toast(cameraModeNames[camMode], 'Kameraansicht');
  }
  $('cameraBtn').addEventListener('click', (e) => {
    e.preventDefault();
    cycleCamera();
  });
  function recenterCamera() {
    camMode = 0;
    camLookYaw = 0;
    camLookPitch = 0;
    camYaw = P.h;
    camDragPointer = null;
    const distance = 6.4 + pc.spec.L * 0.1 + (pc.spec.camD || 0);
    const height = 2.0 + (pc.spec.camH || 0);
    camPos.set(P.x - Math.cos(P.h) * distance, P.y + height, P.z - Math.sin(P.h) * distance);
    camera.position.copy(camPos);
    look.set(P.x, P.y + 1.1, P.z);
    camera.lookAt(look);
    camera.fov = 62;
    camera.updateProjectionMatrix();
    toast('Kamera zentriert', 'Ansicht zurückgesetzt');
  }
  $('cameraResetBtn').addEventListener('click', (e) => {
    e.preventDefault();
    recenterCamera();
  });
  const camPos = new T.Vector3(), tmpV = new T.Vector3(), look = new T.Vector3();
  function updateCamera(dt, time) {
    const S = pc.spec, sp = Math.hypot(P.vx, P.vz);
    if (!running) {
      const a = (window.__orbit ?? time * 0.12), r = 7.2;
      camera.position.set(P.x + Math.cos(a) * r, P.y + 1.6, P.z + Math.sin(a) * r);
      camera.lookAt(P.x, P.y + 0.6, P.z); camera.fov = 40;
      if (innerWidth > 800) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2, 0, innerWidth, innerHeight); else camera.clearViewOffset();
      camera.updateProjectionMatrix(); return;
    }
    // The paused/menu camera applies a desktop view offset. Clear it whenever
    // gameplay resumes so the follow camera frames every selected car centrally.
    camera.clearViewOffset();
    if (onFoot) {
      const buildingCam = W && W.buildingInteriors && W.buildingInteriors.cameraFor(walker, camPos, look);
      if (buildingCam) {
        camera.position.lerp(camPos, 1 - Math.exp(-dt * 10)); camera.lookAt(look);
        camera.fov += (62-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); return;
      }
      const towerCam = G.TOWER && G.TOWER.cameraFor(walker, camPos, look);
      if (towerCam) {
        if (towerCam === 'snap') camera.position.copy(camPos);
        else camera.position.lerp(camPos, 1 - Math.exp(-dt * (towerCam === 'clip' ? 16 : 8)));
        camera.lookAt(look); camera.fov += (64-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); return;
      }
      const targetX = walker.x - Math.cos(walker.h) * 5.2;
      const targetZ = walker.z - Math.sin(walker.h) * 5.2;
      camPos.set(targetX, Math.max(walker.y + 2.7, G.groundY(targetX,targetZ) + 1.7), targetZ);
      camera.position.lerp(camPos, 1 - Math.exp(-dt * 7));
      look.set(walker.x + Math.cos(walker.h) * 1.2, walker.y + 1.35, walker.z + Math.sin(walker.h) * 1.2);
      camera.lookAt(look); camera.fov += (62-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); return;
    }
    if (camMode === 1) {
      const eye = S.eye || [0.15, S.cab.roof[3][1] - 0.18, 0];
      pc.root.localToWorld(tmpV.set(eye[0], eye[1], eye[2])); camera.position.copy(tmpV);
      pc.root.localToWorld(look.set(30, eye[1] - 0.6, eye[2])); camera.lookAt(look);
    } else {
      let d = (camMode === 0 ? 6.4 + S.L * 0.1 : 11) + (S.camD || 0), hgt = (camMode === 0 ? 2.0 : 4.2) + (S.camH || 0);
      const cameraHeading = P.h + camLookYaw;
      const diff = Math.atan2(Math.sin(cameraHeading - camYaw), Math.cos(cameraHeading - camYaw));
      camYaw += diff * Math.min(1, dt * 3.5);
      let tx = P.x - Math.cos(camYaw) * d, tz = P.z - Math.sin(camYaw) * d;
      for (let s = 1; s <= 12; s++) { const f = s / 12, x = P.x + (tx - P.x) * f, z = P.z + (tz - P.z) * f; if (G.camBlock(x, z)) { const f2 = Math.max(0.25, (s - 1.5) / 12); tx = P.x + (tx - P.x) * f2 / f; tz = P.z + (tz - P.z) * f2 / f; break; } }
      const ty = Math.max(P.y + hgt + camLookPitch * 5, G.groundY(tx, tz) + 1.0);
      camPos.set(tx, ty, tz);
      camera.position.lerp(camPos, 1 - Math.exp(-dt * 10));
      look.set(P.x + Math.cos(P.h + camLookYaw) * 2.5, P.y + 1.1 - camLookPitch * 3, P.z + Math.sin(P.h + camLookYaw) * 2.5);
      camera.lookAt(look);
    }
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * 0.4; camera.position.y += (Math.random() - 0.5) * shake * 0.3; shake = Math.max(0, shake - dt * 2.5); }
    const fov = 62 + Math.min(16, sp * 0.18); camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
  }
  const lr = new T.Vector3(), lu = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  function updateShadow() {
    lr.crossVectors(Y, lightDir).normalize(); lu.crossVectors(lightDir, lr).normalize();
    const c = onFoot ? tmpV.set(walker.x + Math.cos(walker.h) * 12, walker.y, walker.z + Math.sin(walker.h) * 12) : tmpV.set(P.x + Math.cos(P.h) * 40, P.y, P.z + Math.sin(P.h) * 40);
    const tex = 300 / sun.shadow.mapSize.x;
    const cr = Math.round(c.dot(lr) / tex) * tex, cu = Math.round(c.dot(lu) / tex) * tex, cd = c.dot(lightDir);
    sun.target.position.set(0, 0, 0).addScaledVector(lr, cr).addScaledVector(lu, cu).addScaledVector(lightDir, cd);
    sun.position.copy(sun.target.position).addScaledVector(lightDir, 1200);
    sun.target.updateMatrixWorld();
  }

  let AU = null, muted = false;
  function initAudio() {
    if (AU) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 1200; filt.Q.value = 2;
      const shaper = ctx.createWaveShaper(); const curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = (i / 255.5) - 1; curve[i] = Math.tanh(x * 2.4); } shaper.curve = curve;
      const eg = ctx.createGain(); eg.gain.value = 0;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'triangle';
      const g2 = ctx.createGain(); g2.gain.value = 0.45; const g3 = ctx.createGain(); g3.gain.value = 0.7;
      o1.connect(shaper); o2.connect(g2).connect(shaper); o3.connect(g3).connect(shaper); shaper.connect(filt).connect(eg).connect(master);
      const turbo = ctx.createOscillator(); turbo.type = 'sine'; const tg = ctx.createGain(); tg.gain.value = 0; turbo.connect(tg).connect(master);
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
      const sbp = ctx.createBiquadFilter(); sbp.type = 'bandpass'; sbp.frequency.value = 2300; sbp.Q.value = 4; const sg = ctx.createGain(); sg.gain.value = 0;
      const pbp = ctx.createBiquadFilter(); pbp.type = 'bandpass'; pbp.frequency.value = 700; pbp.Q.value = 1.2; const pg = ctx.createGain(); pg.gain.value = 0;
      const wbp = ctx.createBiquadFilter(); wbp.type = 'lowpass'; wbp.frequency.value = 500; const wg = ctx.createGain(); wg.gain.value = 0;
      noise.connect(sbp).connect(sg).connect(master); noise.connect(pbp).connect(pg).connect(master); noise.connect(wbp).connect(wg).connect(master);
      const h1 = ctx.createOscillator(), h2 = ctx.createOscillator(); h1.type = h2.type = 'square'; h1.frequency.value = 415; h2.frequency.value = 523; const hg = ctx.createGain(); hg.gain.value = 0; h1.connect(hg); h2.connect(hg); hg.connect(master);
      [o1, o2, o3, turbo, noise, h1, h2].forEach((o) => o.start());
      AU = { ctx, master, filt, eg, o1, o2, o3, tg, turbo, sg, pg, wg, hg, popT: 0,
        crash(v) { const t = ctx.currentTime; const g = ctx.createGain(); g.gain.setValueAtTime(0.7 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const s = ctx.createBufferSource(); s.buffer = nb; s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.55); },
        shot() {
          const t = ctx.currentTime;
          const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.7;
          const s = ctx.createBufferSource(); s.buffer = nb; s.playbackRate.value = 0.8 + Math.random() * 0.3;
          s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + 0.18);
          const o = ctx.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
          const og = ctx.createGain(); og.gain.setValueAtTime(0.55, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          o.connect(og).connect(master); o.start(t); o.stop(t + 0.15);
        } };
    } catch (e) { AU = null; }
  }
  let rpm = 900, gear = 1;
  function updateAudioAndGear(dt) {
    const S = pc.spec, kmh = Math.abs(P.vf) * 3.6;
    const tops = S.gears || [0, 62, 102, 142, 182, 222, 260], red = S.redline || 7300;
    if (P.vf < -0.5) gear = -1; else { gear = 1; while (gear < tops.length - 1 && kmh > tops[gear]) gear++; }
    const g = Math.max(1, gear), lo = tops[g - 1], hi = tops[g];
    const tr = kmh < 2 ? (P.throttle ? red * 0.36 : 850) : 1100 + ((kmh - lo) / (hi - lo)) * (red - 1200);
    rpm += (G.clamp(tr, 800, red) - rpm) * Math.min(1, dt * 8);
    if (!AU) return;
    const t = AU.ctx.currentTime, f = (rpm / 60) * S.sound.pulses;
    AU.o1.frequency.setTargetAtTime(f, t, 0.03); AU.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03); AU.o3.frequency.setTargetAtTime(f * 0.25, t, 0.03);
    AU.filt.frequency.setTargetAtTime(S.sound.cut + rpm * (0.18 + P.throttle * 0.22), t, 0.05);
    // Zu Fuss ist der Motor aus; erst beim Einsteigen springt er wieder an.
    const engineOn = !onFoot;
    AU.eg.gain.setTargetAtTime(!engineOn ? 0 : running ? S.sound.gain * (0.55 + P.throttle * 0.65) : S.sound.gain * 0.35, t, engineOn ? 0.06 : 0.12);
    AU.turbo.frequency.setTargetAtTime(1600 + rpm * 0.45, t, 0.1); AU.tg.gain.setTargetAtTime(engineOn ? P.throttle * (rpm / 7000) * 0.01 : 0, t, 0.15);
    AU.sg.gain.setTargetAtTime(engineOn ? Math.min(0.22, Math.max(0, P.slip - 3.5) * 0.03) * (Math.abs(P.vf) > 4 ? 1 : 0) : 0, t, 0.05);
    AU.wg.gain.setTargetAtTime(engineOn ? Math.min(0.08, Math.abs(P.vf) * 0.0012) : 0, t, 0.2);
    AU.hg.gain.setTargetAtTime(engineOn && k('KeyH') ? 0.06 : 0, t, 0.01);
    if (engineOn && !P.throttle && rpm > red * 0.52 && Math.abs(P.vf) > 8 && Math.random() < (S.pops ?? 0.08)) { AU.pg.gain.setValueAtTime(0.35, t); AU.pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); }
  }

  const mini = $('mini'), mctx = mini.getContext('2d');
  function drawMini() {
    const S = mini.width, MS = W.MS, cx = S / 2, px0 = onFoot ? walker.x : P.x, pz0 = onFoot ? walker.z : P.z, ph = onFoot ? walker.h : P.h;
    mctx.save(); mctx.clearRect(0, 0, S, S); mctx.beginPath(); mctx.arc(cx, cx, cx - 2, 0, 7); mctx.clip();
    mctx.fillStyle = '#7fb3d5'; mctx.fillRect(0, 0, S, S);
    mctx.translate(cx, cx); mctx.rotate(-Math.PI / 2 - ph); mctx.scale(0.52, 0.52);
    mctx.drawImage(W.minimap, -(px0 - W.CB.x0) * MS, -(pz0 - W.CB.z0) * MS);
    const dot = (x, z, col, r) => { mctx.fillStyle = col; mctx.beginPath(); mctx.arc((x - px0) * MS, (z - pz0) * MS, r, 0, 7); mctx.fill(); };
    for (const c of traffic) dot(c.x, c.z, '#3d4148', 2.2);
    for (const p of G.poiList) dot(p.x, p.z, p.found ? '#ffffff' : '#1c69d4', 3.2);
    mctx.restore();
    mctx.fillStyle = '#e4002b'; mctx.beginPath(); mctx.moveTo(cx, cx - 8); mctx.lineTo(cx + 5.5, cx + 6); mctx.lineTo(cx, cx + 3); mctx.lineTo(cx - 5.5, cx + 6); mctx.closePath(); mctx.fill();
    mctx.save(); mctx.translate(cx, cx); mctx.rotate(-Math.PI / 2 - ph); mctx.fillStyle = '#fff'; mctx.font = '600 11px Geist, sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.translate(0, -(cx - 13)); mctx.rotate(Math.PI / 2 + ph); mctx.fillText('N', 0, 0); mctx.restore();
  }
  let bigMapZoom = 1, bigMapPinching = false, bigMapStartDistance = 0, bigMapStartZoom = 1, suppressMapClickUntil = 0;
  const bigMapCanvas = $('bigmapCanvas');
  function applyBigMapZoom() { bigMapCanvas.style.transform = `scale(${bigMapZoom})`; }
  function touchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX, dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }
  bigMapCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault(); bigMapPinching = true;
      bigMapStartDistance = touchDistance(e.touches); bigMapStartZoom = bigMapZoom;
    }
  }, { passive: false });
  bigMapCanvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && bigMapPinching) {
      e.preventDefault();
      bigMapZoom = G.clamp(bigMapStartZoom * (touchDistance(e.touches) / Math.max(1, bigMapStartDistance)), 1, 4);
      applyBigMapZoom();
    }
  }, { passive: false });
  bigMapCanvas.addEventListener('touchend', (e) => {
    if (bigMapPinching && e.touches.length < 2) {
      bigMapPinching = false; suppressMapClickUntil = Date.now() + 450;
    }
  }, { passive: true });
  function toggleMap() {
    const el = $('bigmap'); const show = el.hidden; el.hidden = !show; if (!show) return;
    bigMapZoom = 1; bigMapPinching = false; applyBigMapZoom();
    const c = $('bigmapCanvas'), x = c.getContext('2d'), img = W.minimap;
    const s = Math.min((innerWidth * 0.9) / img.width, (innerHeight * 0.85) / img.height);
    c.width = img.width * s; c.height = img.height * s; x.drawImage(img, 0, 0, c.width, c.height);
    const m = (wx, wz) => [(wx - W.CB.x0) * W.MS * s, (wz - W.CB.z0) * W.MS * s];
    x.font = '600 12px Geist, sans-serif';
    for (const p of G.poiList) { const [px, py] = m(p.x, p.z); x.fillStyle = p.found ? '#fff' : '#1c69d4'; x.strokeStyle = '#0b1220'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#0b1220'; x.fillText(p.name, px + 8, py + 4); }
    const [px, py] = m(onFoot ? walker.x : P.x, onFoot ? walker.z : P.z); x.save(); x.translate(px, py); x.rotate((onFoot ? walker.h : P.h) + Math.PI / 2); x.fillStyle = '#e4002b'; x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 8); x.lineTo(0, 4); x.lineTo(-7, 8); x.closePath(); x.fill(); x.restore();
  }
  $('miniWrap').addEventListener('click', toggleMap);
  $('bigmap').addEventListener('click', () => {
    if (Date.now() < suppressMapClickUntil || bigMapPinching) return;
    $('bigmap').hidden = true;
  });

  let toastT = 0;
  function toast(t, label = '') { $('toastLabel').textContent = label; $('toastText').textContent = t; $('toast').classList.add('show'); toastT = 2.6; }
  let lastStreet = -2, hudT = 0;
  function updateHUD(dt) {
    hudT -= dt; if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show'); }
    const kmh = onFoot ? Math.round(Math.abs(walker.speed) * 3.6) : Math.round(Math.abs(P.vf) * 3.6);
    $('kmh').textContent = kmh; $('gear').textContent = gear < 0 ? 'R' : kmh < 1 && !P.throttle ? 'N' : String(gear);
    const red = pc.spec.redline || 7300;
    $('rpmFill').style.transform = `scaleX(${(rpm / red).toFixed(3)})`;
    $('rpmFill').classList.toggle('red', rpm > red - 800);
    if (hudT <= 0) {
      hudT = 0.25;
      let best = -1, bd = 18 * 18;
      const hx = onFoot ? walker.x : P.x, hz = onFoot ? walker.z : P.z;
      const cx = Math.floor(hx / W.SC), cz = Math.floor(hz / W.SC);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const s of W.segs.get(cx + dx + ',' + (cz + dz)) || []) {
        const vx = s[2] - s[0], vz = s[3] - s[1], l2 = vx * vx + vz * vz || 1, t = G.clamp(((hx - s[0]) * vx + (hz - s[1]) * vz) / l2, 0, 1);
        const d = (s[0] + vx * t - hx) ** 2 + (s[1] + vz * t - hz) ** 2; if (d < bd) { bd = d; best = s[4]; }
      }
      if (best !== lastStreet) { lastStreet = best; $('streetName').textContent = best >= 0 ? D.names[best] : 'Luzern'; }
      for (const p of G.poiList) if (!p.found && Math.hypot(p.x - hx, p.z - hz) < 55) { p.found = true; toast(p.name, 'Entdeckt'); }
      $('found').textContent = `Entdeckt: ${G.poiList.filter((p) => p.found).length} / ${G.poiList.length}`;
      drawMini();
    }
  }

  let running = false;
  function buildStartUI() {
    const carsEl = $('cars'), colsEl = $('colors');
    const renderColors = () => {
      colsEl.innerHTML = '';
      const colors = Array.isArray(G.CARS[carIdx].colors) && G.CARS[carIdx].colors.length
        ? G.CARS[carIdx].colors : [['Standard', 0x333333]];
      if (colorIdx >= colors.length) colorIdx = 0;
      colors.forEach(([n, hex, kind], i) => {
        const b = document.createElement('button'); b.className = 'swatch';
        b.style.background = kind === 'camo' ? 'conic-gradient(#4a5636 0 25%, #2f3b25 0 45%, #5b3f2c 0 70%, #1b1d18 0 85%, #4a5636 0)' : '#' + hex.toString(16).padStart(6, '0');
        b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', String(i === colorIdx)); b.title = n;
        b.onclick = () => { colorIdx = i; renderColors(); makePlayer(); $('colorName').textContent = n; };
        colsEl.appendChild(b);
      });
      $('colorName').textContent = colors[colorIdx]?.[0] || 'Standard';
    };
    carsEl.innerHTML = '';
    G.CARS.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'carCard'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === carIdx));
      b.innerHTML = `<span class="carTitle">${c.name}</span><span class="carInfo">${c.info}</span>`;
      b.onclick = () => { carIdx = i; colorIdx = 0; carsEl.querySelectorAll('.carCard').forEach((e, j) => e.setAttribute('aria-checked', String(j === i))); renderColors(); makePlayer(); };
      carsEl.appendChild(b);
    });
    renderColors();
  }

  let garageRenderer = null, garageScene = null, garageCamera = null, garageModel = null;
  let garageFrame = 0, garageChoiceIdx = 0, garageWasRunning = false;
  function ensureGaragePreview() {
    if (garageRenderer) return;
    garageRenderer = new T.WebGLRenderer({ canvas: $('garageCanvas'), antialias: true, alpha: true, powerPreference: 'low-power' });
    garageRenderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    garageRenderer.outputColorSpace = T.SRGBColorSpace;
    garageRenderer.toneMapping = T.ACESFilmicToneMapping;
    garageRenderer.toneMappingExposure = 1.15;
    garageScene = new T.Scene();
    garageCamera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    garageScene.add(new T.HemisphereLight(0xdceaff, 0x263244, 2.0));
    const keyLight = new T.DirectionalLight(0xffffff, 3.2); keyLight.position.set(4, 8, 6); garageScene.add(keyLight);
    const rimLight = new T.DirectionalLight(0x68aaff, 2.0); rimLight.position.set(-5, 3, -4); garageScene.add(rimLight);
    const floor = new T.Mesh(new T.CircleGeometry(8, 64), new T.MeshStandardMaterial({ color: 0x182536, metalness: 0.25, roughness: 0.72 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.025; garageScene.add(floor);
  }
  function renderGarageChoices() {
    const list = $('garageCars');
    if (list.dataset.ready === 'true') return;
    list.innerHTML = '';
    G.CARS.forEach((spec, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'garageCar';
      button.innerHTML = `<strong>${spec.name}</strong><span>${spec.info}</span>`;
      button.addEventListener('click', () => showGarageCar(index));
      list.appendChild(button);
    });
    list.dataset.ready = 'true';
  }
  function showGarageCar(index) {
    renderGarageChoices();
    garageChoiceIdx = index; ensureGaragePreview();
    if (garageModel) { garageScene.remove(garageModel); garageModel = null; }
    const spec = G.CARS[index];
    garageModel = G.buildCar(spec, G.specPaint(spec, 0), true).root;
    garageModel.scale.setScalar(1.35);
    // Center each vehicle by its actual 3D bounds so different models share the same display position.
    const bounds = new T.Box3().setFromObject(garageModel);
    const center = bounds.getCenter(new T.Vector3());
    const modelHeight = bounds.max.y - bounds.min.y;
    garageModel.position.x -= center.x;
    garageModel.position.z -= center.z;
    garageModel.position.y -= bounds.min.y;
    garageScene.add(garageModel);
    garageCamera.position.set(spec.L * 1.02, spec.L * 0.46, spec.L * 1.32);
    garageCamera.lookAt(0, modelHeight * 0.52, 0);
    const stage = $('garageStage'), w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    garageRenderer.setSize(w, h, false); garageCamera.aspect = w / h; garageCamera.updateProjectionMatrix();
    $('garageSelected').textContent = spec.name + ' · ' + spec.info;
    $('garageCounter').textContent = (index + 1) + ' / ' + G.CARS.length;
    $('garageCars').querySelectorAll('.garageCar').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function renderGarage() {
    if ($('garageModal').hidden) { garageFrame = 0; return; }
    if (garageModel) garageModel.rotation.y += 0.006;
    garageRenderer.render(garageScene, garageCamera);
    garageFrame = requestAnimationFrame(renderGarage);
  }
  let garageMode = 'browse';
  function openGarage(mode = (running ? 'select' : 'browse')) {
    if (!$('garageModal').hidden) return;
    garageMode = mode;
    garageWasRunning = running; running = false;
    const selecting = garageMode === 'select';
    $('garageTitle').textContent = selecting ? 'Fahrzeug auswählen' : 'Fahrzeug-Ausstellung';
    $('garageChoose').hidden = !selecting;
    $('garageChoose').textContent = selecting ? 'WEITER ZUR STANDORTWAHL  ›' : '';
    $('garageCars').setAttribute('aria-label', selecting ? 'Fahrzeug auswählen' : 'Fahrzeuge ansehen');
    // Hide the main-menu panels while the garage is open.
    $('menuHome').hidden = true;
    $('menuLocations').hidden = true;
    $('menuSettingsPanel').hidden = true;
    try {
      $('garageModal').hidden = false;
      showGarageCar(carIdx);
      if (!garageFrame) garageFrame = requestAnimationFrame(renderGarage);
    } catch (error) {
      console.error('DRIVE47 Garage-Vorschau:', error);
      $('garageSelected').textContent = 'Fahrzeugvorschau konnte nicht geladen werden';
      $('garageCounter').textContent = 'Bitte Fahrzeug unten auswählen';
      $('garageModal').hidden = false;
    }
  }
  function stepGarage(direction) { showGarageCar((garageChoiceIdx + direction + G.CARS.length) % G.CARS.length); }
  $('garagePrev').addEventListener('click', () => stepGarage(-1));
  $('garageNext').addEventListener('click', () => stepGarage(1));
  let garageTouchX = null;
  $('garageStage').addEventListener('touchstart', (e) => { if (e.touches.length === 1) garageTouchX = e.touches[0].clientX; }, { passive: true });
  $('garageStage').addEventListener('touchend', (e) => {
    if (garageTouchX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - garageTouchX; garageTouchX = null;
    if (Math.abs(dx) > 35) stepGarage(dx < 0 ? 1 : -1);
  }, { passive: true });
  $('garageStage').addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') garageTouchX = e.clientX; });
  $('garageStage').addEventListener('pointerup', (e) => {
    if (garageTouchX === null || e.pointerType !== 'mouse') return;
    const dx = e.clientX - garageTouchX; garageTouchX = null;
    if (Math.abs(dx) > 45) stepGarage(dx < 0 ? 1 : -1);
  });
  function closeGarage(applyChoice) {
    if ($('garageModal').hidden) return;
    if (applyChoice) {
      carIdx = garageChoiceIdx; colorIdx = 0; makePlayer();
      // Reinitialize the gameplay camera exactly like when the game starts.
      // This prevents the previous camera orbit/smoothing state from framing
      // the newly selected vehicle off-center.
      if (running) {
        camMode = 0;
        camYaw = P.h;
        camera.clearViewOffset();
        camera.position.set(P.x - Math.cos(P.h) * 8, P.y + 3, P.z - Math.sin(P.h) * 8);
        camera.lookAt(P.x, P.y + 1.1, P.z);
        camera.fov = 62;
        camera.updateProjectionMatrix();
        camPos.set(P.x - Math.cos(P.h) * (6.4 + G.CARS[carIdx].L * 0.1), P.y + 2, P.z - Math.sin(P.h) * (6.4 + G.CARS[carIdx].L * 0.1));
        toast(G.CARS[carIdx].name, 'Fahrzeug gewechselt');
      }
    }
    $('garageModal').hidden = true;
    if (garageFrame) cancelAnimationFrame(garageFrame);
    garageFrame = 0; running = garageWasRunning;

    // Menü-Navigation eindeutig anhand des Garage-Modus setzen:
    // Spiel starten -> Fahrzeug bestätigen -> Standortwahl.
    // Garage nur ansehen oder abbrechen -> zurück zum Hauptmenü.
    if (!garageWasRunning) {
      const goToLocations = applyChoice && garageMode === 'select';
      const home = $('menuHome');
      const locations = $('menuLocations');
      const settings = $('menuSettingsPanel');
      $('start').hidden = false;
      // Sichtbarkeit nur über `hidden` steuern; Inline-display würde spätere
      // Menüwechsel (Einstellungen, Zurück) blockieren.
      [home, locations, settings].forEach((panel) => panel.style.removeProperty('display'));
      settings.hidden = true;
      home.hidden = goToLocations;
      locations.hidden = !goToLocations;
      if (goToLocations) {
        // Sicherstellen, dass der Startpunkt-Dialog sichtbar und bedienbar ist.
        locations.setAttribute('aria-live', 'polite');
        const selected = document.querySelector('[data-start-location].selected') || document.querySelector('[data-start-location="luzern"]');
        if (selected) selected.focus({ preventScroll: true });
      }
    }
  }
  $('garageClose').addEventListener('click', () => closeGarage(false));
  $('garageChoose').addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeGarage(true);
  });
  $('garageModal').addEventListener('click', (e) => { if (e.target === $('garageModal')) closeGarage(false); });
  // API für die bereits vor dem Engine-Load gebundenen Startmenü-Buttons bereitstellen.
  window.DRIVE47_OPEN_GARAGE = openGarage;
  if (window.__drive47PendingMenu) {
    const pendingMode = window.__drive47PendingMenu;
    window.__drive47PendingMenu = null;
    openGarage(pendingMode);
  }
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !$('garageModal').hidden) closeGarage(false);
    else if (!$('garageModal').hidden && e.code === 'ArrowLeft') stepGarage(-1);
    else if (!$('garageModal').hidden && e.code === 'ArrowRight') stepGarage(1);
  });

  const clock = new T.Clock(); let time = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); time += dt;
    if (pc) {
      if (running) {
        if (onFoot) updateWalker(dt);
        else { physics(dt); updateGun(dt); }
        if (G.TOWER) G.TOWER.update(dt, onFoot ? walker : null);
        if (W && W.buildingInteriors) W.buildingInteriors.update(dt, onFoot ? walker : null);
        updateBuildingPrompt();
        for (const c of traffic) updateAI(c, dt);
        updateHUD(dt);
      } else { pc.root.position.set(P.x, P.y, P.z); pc.root.rotation.y = -P.h; }
      updateAudioAndGear(dt);
      updateCamera(dt, time); updateShadow();
    }
    if (W) W.water.material.uniforms.time.value += dt * 0.82;
    grade.uniforms.uTime.value = time % 10;
    G.wind.value = (G.wind.value + dt) % 10000;
    renderer.shadowMap.needsUpdate = true;
    composer.render();
  }

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

  status('Baue Luzern aus OpenStreetMap- und Höhendaten …');
  setTimeout(() => {
    try {
      W = G.buildWorld(scene, renderer); bridgeRoads = W.roads.filter((road) => road.bridge);
    } catch (e) { console.error(e); status('Fehler beim Aufbau: ' + e.message); return; }
    P.x = W.spawn.x; P.z = W.spawn.z; P.h = W.spawn.h; P.y = G.groundY(P.x, P.z) + 0.13; camYaw = P.h;
    makePlayer(); buildTraffic(); applyQuality(); applyTime(); buildStartUI();
    if (G.TOWER) { try { G.TOWER.init(scene, { toast }); } catch (e) { console.error('Lakeside Tower:', e); } }
    let ready = false;
    const finish = () => { if (ready) return; ready = true; status(`${W.stats.roads} Strassen · ${W.stats.buildings} Gebäude · echtes Gelände`); $('go').disabled = false; $('go').textContent = 'IN LUZERN STARTEN'; };
    G.manager.onLoad = finish; setTimeout(finish, 6000);
    frame();
  }, 40);

  let selectedStart = 'luzern';
  document.querySelectorAll('[data-start-location]').forEach((choice) => {
    choice.addEventListener('click', () => {
      selectedStart = choice.dataset.startLocation;
      document.querySelectorAll('[data-start-location]').forEach((item) => {
        const selected = item === choice;
        item.classList.toggle('selected', selected);
        item.setAttribute('aria-pressed', String(selected));
        const mark = item.querySelector('b');
        if (mark) mark.textContent = selected ? '✓' : 'AUSWÄHLEN';
      });
      const spawn = W.spawns[selectedStart] || W.spawn;
      P.x = spawn.x; P.z = spawn.z; P.h = spawn.h;
      P.y = G.groundY(P.x, P.z) + 0.13; camYaw = P.h;
      if (pc) pc.root.position.set(P.x, P.y, P.z);
      $('go').textContent = 'IN ' + (selectedStart === 'luzern' ? 'LUZERN' : selectedStart === 'littau' ? 'LITTAU' : 'EMMEN') + ' STARTEN';
    });
  });
  $('menuSettings').addEventListener('click', () => { $('menuHome').hidden = true; $('menuSettingsPanel').hidden = false; });
  $('locationBack').addEventListener('click', () => { $('menuLocations').hidden = true; $('menuHome').hidden = false; });
  $('settingsBack').addEventListener('click', () => { $('menuSettingsPanel').hidden = true; $('menuHome').hidden = false; });
  let pauseWasRunning = false;
  function openPause() {
    if (!running || !$('pauseModal').hidden || !$('garageModal').hidden) return;
    pauseWasRunning = true; running = false; releaseAllTouchKeys();
    $('pauseModal').hidden = false;
  }
  function closePause() {
    if ($('pauseModal').hidden) return;
    $('pauseModal').hidden = true; running = pauseWasRunning; pauseWasRunning = false;
  }
  function backToMainMenu() {
    $('pauseModal').hidden = true; pauseWasRunning = false; running = false;
    onFoot = false; walker.root.visible = false; document.body.classList.remove('on-foot'); updateInteractUI();
    if (G.TOWER) G.TOWER.reset();
    if (W && W.buildingInteriors) W.buildingInteriors.reset(walker);
    updateBuildingPrompt(true);
    for (const code in keys) keys[code] = false;
    releaseAllTouchKeys();
    if (!$('bigmap').hidden) toggleMap();
    P.vx = 0; P.vz = 0; P.vf = 0; P.throttle = 0; P.brake = false;
    const spawn = W.spawns[selectedStart] || W.spawn;
    P.x = spawn.x; P.z = spawn.z; P.h = spawn.h; P.y = G.groundY(P.x, P.z) + 0.13; camYaw = P.h;
    if (pc) { pc.root.position.set(P.x, P.y, P.z); pc.root.rotation.y = -P.h; }
    document.body.classList.remove('game-active');
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    $('hud').hidden = true; $('start').hidden = false;
    $('menuHome').hidden = true; $('menuSettingsPanel').hidden = true; $('menuLocations').hidden = false;
  }
  $('menuBtn').addEventListener('click', openPause);
  document.querySelectorAll('.pauseTimeBtn').forEach((button) => button.addEventListener('click', () => { ti = Number(button.dataset.time); applyTime(); toast('Tageszeit: ' + TIMES[ti].name); }));
  $('pauseResume').addEventListener('click', closePause);
  $('pauseGarage').addEventListener('click', () => { closePause(); openGarage(); });
  $('pauseMain').addEventListener('click', backToMainMenu);
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || !$('garageModal').hidden) return;
    if (!$('pauseModal').hidden) closePause(); else openPause();
  });
  $('go').addEventListener('click', async () => {
    initAudio(); if (AU && AU.ctx.state === 'suspended') AU.ctx.resume();
    const isMobile = matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (isMobile) {
      // Request fullscreen directly from the user's tap, independently of orientation-lock support.
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        } catch (_) {
          try { await document.documentElement.requestFullscreen(); } catch (_) { /* Browser may not allow webpage fullscreen. */ }
        }
      }
      // Lock landscape where the browser and device permit it.
      if (screen.orientation && screen.orientation.lock) {
        try { await screen.orientation.lock('landscape'); } catch (_) { /* User can rotate manually. */ }
      }
    }
    // Always leave the showroom/menu state cleanly before entering gameplay.
    // This also covers starting after visiting the garage from the main menu.
    if (!$('garageModal').hidden) closeGarage(true);
    if (garageFrame) cancelAnimationFrame(garageFrame);
    garageFrame = 0;
    $('garageModal').hidden = true;
    $('menuHome').hidden = true;
    $('menuLocations').hidden = true;
    $('menuSettingsPanel').hidden = true;

    // Reset any stale showcase/paused movement and camera state.
    onFoot = false; walker.root.visible = false; document.body.classList.remove('on-foot');
    if (W && W.buildingInteriors) W.buildingInteriors.reset(walker);
    updateBuildingPrompt(true);
    P.vx = 0; P.vz = 0; P.vf = 0; P.prevVf = 0;
    P.steer = 0; P.pitch = 0; P.roll = 0; P.yaw = 0; P.slip = 0;
    P.throttle = 0; P.brake = false;
    camMode = 0; camYaw = P.h;
    if (pc) { pc.root.position.set(P.x, P.y, P.z); pc.root.rotation.y = -P.h; }

    document.body.classList.add('game-active');
    $('start').hidden = true; $('hud').hidden = false;
    camera.clearViewOffset(); camera.fov = 62; camera.updateProjectionMatrix();
    camera.position.set(P.x - Math.cos(P.h) * 8, P.y + 3, P.z - Math.sin(P.h) * 8);
    camera.lookAt(P.x, P.y + 1.1, P.z);
    camPos.set(P.x - Math.cos(P.h) * (6.4 + G.CARS[carIdx].L * 0.1), P.y + 2, P.z - Math.sin(P.h) * (6.4 + G.CARS[carIdx].L * 0.1));
    running = true;
    toast('Willkommen in Luzern', G.CARS[carIdx].name);
  });
});
