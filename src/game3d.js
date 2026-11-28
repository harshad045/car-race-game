// =============================================
// game3d.js — Three.js 3D Car Racing Engine
// =============================================

(function () {
  'use strict';

  // ---- UNLOCKABLE 3D CAR MODELS ----
  const CAR_MODELS = [
    { id: 'coupe',    name: 'Street Coupe',  speedBonus: 0,  steerBonus: 0,   defaultColor: 0xd91e2a, style: 'coupe'    },
    { id: 'gt',       name: 'Turbo GT',      speedBonus: 4,  steerBonus: 1.5, defaultColor: 0x1e88e5, style: 'gt'       },
    { id: 'supercar', name: 'Apex Supercar', speedBonus: 8,  steerBonus: 3.0, defaultColor: 0xf39c12, style: 'supercar' },
    { id: 'muscle',   name: 'Titan Muscle',  speedBonus: 12, steerBonus: 4.5, defaultColor: 0x8e44ad, style: 'muscle'   }
  ];

  // ---- GARAGE ACCESSORIES ----
  const ACCESSORIES = [
    { id: 'engine_v1',   name: 'Engine V1',   basePrice: 30, ability: 'Top Speed +12%',   type: 'engine' },
    { id: 'tyre_sport',  name: 'Sport Tyre',  basePrice: 30, ability: 'Steering +15%',    type: 'tyre'   },
    { id: 'colour_red',  name: 'Red Paint',   basePrice: 30, ability: 'Metallic Crimson', type: 'paint', color: 0xd91e2a },
    { id: 'colour_blue', name: 'Blue Paint',  basePrice: 30, ability: 'Metallic Cobalt',  type: 'paint', color: 0x1e6fd9 },
    { id: 'boost_turbo', name: 'Turbo Boost', basePrice: 45, ability: 'Boost Power +25%', type: 'boost'  }
  ];

  // ---- MAP THEMES ----
  const MAP_THEMES = {
    city: {
      label: 'CITY ROAD',
      skyColor: 0x0d1526,
      fogColor: 0x121d33,
      fogNear: 35,
      fogFar: 130,
      groundColor: 0x222730,
      roadColor: 0x1a1d22,
      lineColor: 0xffffff,
      ambientColor: 0x667799,
      sunColor: 0xffe4b5,
      sunIntensity: 1.3
    },
    beach: {
      label: 'BEACH ROAD',
      skyColor: 0xff8c5a,
      fogColor: 0xf4a261,
      fogNear: 40,
      fogFar: 145,
      groundColor: 0xe6c88a,
      roadColor: 0x2f343a,
      lineColor: 0xf9e79f,
      ambientColor: 0xffe0b2,
      sunColor: 0xfff3d6,
      sunIntensity: 1.6
    },
    underwater: {
      label: 'UNDERWATER ROAD',
      skyColor: 0x031830,
      fogColor: 0x05284d,
      fogNear: 25,
      fogFar: 110,
      groundColor: 0x07345c,
      roadColor: 0x102a43,
      lineColor: 0x00e5ff,
      ambientColor: 0x2288bb,
      sunColor: 0x66e0ff,
      sunIntensity: 1.25
    },
    sky: {
      label: 'SKY ROAD',
      skyColor: 0x5dade2,
      fogColor: 0x85c1e9,
      fogNear: 45,
      fogFar: 155,
      groundColor: 0xd6eaf8,
      roadColor: 0x34495e,
      lineColor: 0xf1c40f,
      ambientColor: 0xdbf0ff,
      sunColor: 0xffffff,
      sunIntensity: 1.7
    }
  };

  // ---- STATE ----
  let scene, camera, renderer;
  let sunLight, ambientLight;
  let roadMesh, groundMesh, oceanMesh, roadTexture;
  let playerCar, driverMesh, bossCar;
  let enemyCars = [];
  let obstacles = [];
  let boosts = [];
  let trackCoins = [];
  let bullets = [];
  let bossShots = [];
  let particles = [];
  let sceneryItems = [];

  let gameMode = 'menu'; // 'menu' | 'race' | 'boss' | 'garage' | 'settings' | 'ended'
  let purchaseCounts = {};
  let playerPaintColor = null;
  let unlockedCars = 1;
  let unlockProgress = 0; // 0..100
  let selectedCarIndex = 0;
  let shadowsHigh = true;

  // Physics / Gameplay vars
  const ROAD_HALF_WIDTH = 5.4;
  const LANES = [-3.8, -1.9, 0, 1.9, 3.8];
  let playerX = 0;
  let playerZ = 0;
  let playerHP = 3;
  let invulnTimer = 0;
  let currentSpeed = 28;
  let baseSpeed = 28;
  let boostTimer = 0;
  let cameraShake = 0;
  let levelTimer = 0;
  const LEVEL_DURATION = 30;

  // Boss vars
  let bossHP = 5;
  let bossMaxHP = 5;
  let bossDir = 1;
  let bossAttackTimer = 1.6;
  let lastShotTime = 0;

  // Input
  const keys = {};
  let pointerDown = false;
  let pointerNormX = 0;
  let touchSteer = 0; // -1, 0, +1

  // Clock
  let lastTime = performance.now();
  let showcaseAngle = 0;

  // ---- DOM ELEMENTS ----
  const screens = {
    menu:          document.getElementById('screen-menu'),
    hud:           document.getElementById('screen-hud'),
    levelComplete: document.getElementById('screen-level-complete'),
    surprise:      document.getElementById('screen-surprise'),
    bossHud:       document.getElementById('screen-boss-hud'),
    bossDefeated:  document.getElementById('screen-boss-defeated'),
    gameover:      document.getElementById('screen-gameover'),
    garage:        document.getElementById('screen-garage'),
    settings:      document.getElementById('screen-settings')
  };

  // ---- INIT ----
  function init() {
    Currency.load();
    LevelManager.load();
    AudioManager.init();
    loadSaveData();

    initThree();
    initInput();
    initUI();

    applyMapTheme(LevelManager.getCurrentMap());
    spawnPlayerCar();
    spawnDriverCharacter();
    showScreen('menu');
    updateMenuUI();

    requestAnimationFrame(animate);
  }

  function loadSaveData() {
    purchaseCounts   = JSON.parse(localStorage.getItem('carrace_purchases') || '{}');
    unlockedCars     = parseInt(localStorage.getItem('carrace_unlocked_cars') || '1', 10);
    unlockProgress   = parseInt(localStorage.getItem('carrace_unlock_pct') || '0', 10);
    selectedCarIndex = parseInt(localStorage.getItem('carrace_selected_car') || '0', 10);
    if (selectedCarIndex >= unlockedCars) selectedCarIndex = 0;
    const savedPaint = localStorage.getItem('carrace_paint');
    playerPaintColor = savedPaint ? parseInt(savedPaint, 10) : null;
  }

  function getActiveCarModel() {
    return CAR_MODELS[selectedCarIndex] || CAR_MODELS[0];
  }

  function getUpgradeStats() {
    const carModel  = getActiveCarModel();
    const engineLvl = purchaseCounts['engine_v1'] || 0;
    const tyreLvl   = purchaseCounts['tyre_sport'] || 0;
    const boostLvl  = purchaseCounts['boost_turbo'] || 0;
    return {
      speedBonus: carModel.speedBonus + engineLvl * 3.5,
      steerSpeed: 11 + carModel.steerBonus + tyreLvl * 1.6,
      boostMult:  1.65 + boostLvl * 0.15,
      boostDur:   3.0 + boostLvl * 0.5
    };
  }

  // ---- THREE.JS SETUP ----
  function initThree() {
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d1526);
    scene.fog = new THREE.Fog(0x121d33, 35, 130);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
    camera.position.set(0, 4.5, 9.5);

    ambientLight = new THREE.HemisphereLight(0x88aaff, 0x222233, 0.9);
    scene.add(ambientLight);

    sunLight = new THREE.DirectionalLight(0xffe4b5, 1.4);
    sunLight.position.set(18, 32, 15);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 100;
    const d = 25;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const groundGeo = new THREE.PlaneGeometry(300, 300);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.95 });
    groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.05;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Ocean plane for Beach map
    const oceanGeo = new THREE.PlaneGeometry(140, 260);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x00acc1,
      metalness: 0.4,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88
    });
    oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(82, -0.01, -90);
    oceanMesh.visible = false;
    scene.add(oceanMesh);

    roadTexture = createRoadTexture(0x1a1d22, 0xffffff);
    const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2 + 1.2, 260);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTexture,
      roughness: 0.75,
      metalness: 0.05
    });
    roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -90);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    window.addEventListener('resize', onResize);
  }

  function createRoadTexture(roadHex, lineHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#' + roadHex.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4500; i++) {
      const v = Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgba(${v + 20},${v + 22},${v + 26},0.35)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    ctx.fillStyle = '#e74c3c';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(0, y, 16, 32);
      ctx.fillRect(496, y, 16, 32);
    }
    ctx.fillStyle = '#ecf0f1';
    for (let y = 32; y < 512; y += 64) {
      ctx.fillRect(0, y, 16, 32);
      ctx.fillRect(496, y, 16, 32);
    }

    ctx.fillStyle = '#' + lineHex.toString(16).padStart(6, '0');
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(484, 0, 6, 512);

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const laneXs = [115, 208, 304, 397];
    for (const lx of laneXs) {
      for (let y = 16; y < 512; y += 64) {
        ctx.fillRect(lx - 3, y, 6, 34);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 22);
    tex.anisotropy = 8;
    return tex;
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // ---- 3D CAR & DRIVER BUILDERS ----
  function buildCarMesh(options = {}) {
    const {
      color = 0xd91e2a,
      isBoss = false,
      isPlayer = false,
      style = 'coupe'
    } = options;

    const group = new THREE.Group();
    const scale = isBoss ? 1.38 : 1.0;

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.6, metalness: 0.4 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x111a26,
      metalness: 0.2,
      roughness: 0.05,
      clearcoat: 1.0,
      opacity: 0.88,
      transparent: true
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.85 });
    const rimMat  = new THREE.MeshStandardMaterial({ color: 0xd0d5dd, metalness: 0.9, roughness: 0.2 });

    const bodyWidth = style === 'supercar' ? 1.82 : 1.68;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth, 0.46, 3.85), bodyMat);
    chassis.position.y = 0.44;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth + 0.06, 0.14, 0.38), darkMat);
    splitter.position.set(0, 0.22, -1.9);
    splitter.castShadow = true;
    group.add(splitter);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth - 0.16, 0.18, 1.3), bodyMat);
    hood.position.set(0, 0.66, -1.08);
    hood.rotation.x = 0.09;
    hood.castShadow = true;
    group.add(hood);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.46, 1.62), glassMat);
    cabin.position.set(0, 0.88, 0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.18), bodyMat);
    roof.position.set(0, 1.12, 0.2);
    roof.castShadow = true;
    group.add(roof);

    // Spoiler (larger on GT & Supercar)
    const wingW = (style === 'gt' || style === 'supercar' || isBoss) ? 1.82 : 1.56;
    const wingPostL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.18), darkMat);
    wingPostL.position.set(-0.55, 0.78, 1.72);
    const wingPostR = wingPostL.clone();
    wingPostR.position.x = 0.55;
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.07, 0.36), isBoss ? bodyMat : darkMat);
    wingBlade.position.set(0, 0.94, 1.75);
    wingBlade.castShadow = true;
    group.add(wingPostL, wingPostR, wingBlade);

    // Supercharger blower on Muscle & Boss
    if (isBoss || style === 'muscle') {
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.65), rimMat);
      blower.position.set(0, 0.82, -1.05);
      group.add(blower);
    }

    // Headlights
    const headColor = isBoss ? 0xff1e1e : 0xfff6d6;
    const headMat = new THREE.MeshStandardMaterial({
      color: headColor,
      emissive: headColor,
      emissiveIntensity: 2.2
    });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), headMat);
    hlL.position.set(-0.58, 0.48, -1.94);
    const hlR = hlL.clone();
    hlR.position.x = 0.58;
    group.add(hlL, hlR);

    // Taillights
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1111,
      emissiveIntensity: isPlayer ? 1.8 : 1.2
    });
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), tailMat);
    tlL.position.set(-0.56, 0.50, 1.94);
    const tlR = tlL.clone();
    tlR.position.x = 0.56;
    group.add(tlL, tlR);

    // Exhaust pipes + Nitro flames
    const exL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12), rimMat);
    exL.rotation.x = Math.PI / 2;
    exL.position.set(-0.42, 0.24, 1.96);
    const exR = exL.clone();
    exR.position.x = 0.42;
    group.add(exL, exR);

    if (isPlayer) {
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00b0ff,
        emissiveIntensity: 3.0,
        transparent: true,
        opacity: 0.9
      });
      const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 10), flameMat);
      flameL.rotation.x = Math.PI / 2;
      flameL.position.set(-0.42, 0.24, 2.45);
      flameL.visible = false;
      const flameR = flameL.clone();
      flameR.position.x = 0.42;
      group.add(flameL, flameR);
      group.userData.flames = [flameL, flameR];
    }

    // 4 Wheels
    const wheelPositions = [
      [-bodyWidth * 0.51, 0.34, -1.18],
      [ bodyWidth * 0.51, 0.34, -1.18],
      [-bodyWidth * 0.51, 0.34,  1.22],
      [ bodyWidth * 0.51, 0.34,  1.22]
    ];
    const wheels = [];
    for (const [wx, wy, wz] of wheelPositions) {
      const wheelGroup = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.28, 12), rimMat);
      rim.rotation.z = Math.PI / 2;

      wheelGroup.add(tire, rim);
      wheelGroup.position.set(wx, wy, wz);
      group.add(wheelGroup);
      wheels.push(wheelGroup);
    }

    group.userData.wheels = wheels;
    group.scale.setScalar(scale);
    return group;
  }

  function spawnPlayerCar() {
    if (playerCar) scene.remove(playerCar);
    const model = getActiveCarModel();
    const color = playerPaintColor !== null ? playerPaintColor : model.defaultColor;
    playerCar = buildCarMesh({ color, isPlayer: true, style: model.style });
    playerCar.position.set(0, 0, 0);
    scene.add(playerCar);
  }

  function spawnDriverCharacter() {
    if (driverMesh) scene.remove(driverMesh);
    const g = new THREE.Group();
    const suitMat   = new THREE.MeshStandardMaterial({ color: 0xecf0f1, roughness: 0.6 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.5 });
    const visorMat  = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 });

    // Legs
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.72, 8), suitMat);
    legL.position.set(-0.14, 0.36, 0);
    const legR = legL.clone();
    legR.position.x = 0.14;

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.26), suitMat);
    torso.position.y = 1.02;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), stripeMat);
    sash.position.y = 1.05;

    // Arms
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 8), suitMat);
    armL.position.set(-0.32, 1.0, 0);
    armL.rotation.z = 0.2;
    const armR = armL.clone();
    armR.position.x = 0.32;
    armR.rotation.z = -0.2;

    // Helmet + Visor
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), stripeMat);
    helmet.position.y = 1.52;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.18), visorMat);
    visor.position.set(0, 1.52, 0.14);

    g.add(legL, legR, torso, sash, armL, armR, helmet, visor);
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    g.position.set(-1.7, 0, 0.6);
    g.rotation.y = 0.4;
    driverMesh = g;
    scene.add(driverMesh);
  }

  // ---- SCENERY & MAP THEMES ----
  function clearScenery() {
    for (const s of sceneryItems) scene.remove(s);
    sceneryItems = [];
  }

  function applyMapTheme(mapName) {
    const theme = MAP_THEMES[mapName] || MAP_THEMES.city;
    scene.background.setHex(theme.skyColor);
    scene.fog.color.setHex(theme.fogColor);
    scene.fog.near = theme.fogNear;
    scene.fog.far = theme.fogFar;

    groundMesh.material.color.setHex(theme.groundColor);
    ambientLight.color.setHex(theme.ambientColor);
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;

    oceanMesh.visible = (mapName === 'beach');

    if (roadTexture) roadTexture.dispose();
    roadTexture = createRoadTexture(theme.roadColor, theme.lineColor);
    roadMesh.material.map = roadTexture;
    roadMesh.material.needsUpdate = true;

    buildSceneryForMap(mapName);
  }

  function buildSceneryForMap(mapName) {
    clearScenery();

    const count = 24;
    for (let i = 0; i < count; i++) {
      const z = -140 + i * 7;

      // Underwater glowing tunnel arches
      if (mapName === 'underwater' && i % 3 === 0) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(ROAD_HALF_WIDTH + 1.5, 0.18, 8, 24, Math.PI),
          new THREE.MeshStandardMaterial({
            color: 0x00e5ff,
            emissive: 0x00acc1,
            emissiveIntensity: 0.7
          })
        );
        arch.position.set(0, 0, z);
        scene.add(arch);
        sceneryItems.push(arch);
      }

      for (const side of [-1, 1]) {
        const x = side * (ROAD_HALF_WIDTH + 3.2 + Math.random() * 5);
        let obj;

        if (mapName === 'city') {
          obj = new THREE.Group();
          const h = 6 + Math.random() * 14;
          const w = 3 + Math.random() * 3;
          const bMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.6, 0.15, 0.14 + Math.random() * 0.1),
            roughness: 0.7
          });
          const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMat);
          bldg.position.y = h / 2;
          bldg.castShadow = true;
          obj.add(bldg);

          // Lit window strip
          const win = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.05, h * 0.6, w * 0.3),
            new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffca28, emissiveIntensity: 0.7 })
          );
          win.position.y = h * 0.55;
          obj.add(win);

          // Streetlamp near curb every 2nd block
          if (i % 2 === 0) {
            const pole = new THREE.Mesh(
              new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6),
              new THREE.MeshStandardMaterial({ color: 0x7f8c8d })
            );
            pole.position.set(side * -(ROAD_HALF_WIDTH + 2.2) + x * 0.15, 1.8, 0);
            const bulb = new THREE.Mesh(
              new THREE.SphereGeometry(0.18, 8, 8),
              new THREE.MeshStandardMaterial({ color: 0xfff59d, emissive: 0xffee58, emissiveIntensity: 2.0 })
            );
            bulb.position.set(pole.position.x, 3.6, 0);
            obj.add(pole, bulb);
          }

          obj.position.set(x, 0, z);
        } else if (mapName === 'beach') {
          obj = new THREE.Group();
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.28, 4.5, 8),
            new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.9 })
          );
          trunk.position.y = 2.2;
          trunk.rotation.z = side * -0.15;
          obj.add(trunk);

          const leafMat = new THREE.MeshStandardMaterial({ color: 0x27ae60, roughness: 0.7 });
          for (let f = 0; f < 5; f++) {
            const frond = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 5), leafMat);
            frond.position.set(side * 0.3, 4.4, 0);
            frond.rotation.z = Math.PI / 2.5;
            frond.rotation.y = (f / 5) * Math.PI * 2;
            obj.add(frond);
          }
          obj.position.set(x, 0, z);
        } else if (mapName === 'underwater') {
          const coralColor = [0x00e5ff, 0xff4081, 0x7c4dff, 0x00e676][i % 4];
          obj = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.9 + Math.random() * 1.1, 0),
            new THREE.MeshStandardMaterial({
              color: coralColor,
              emissive: coralColor,
              emissiveIntensity: 0.45,
              roughness: 0.4
            })
          );
          obj.position.set(x, 0.8, z);
        } else {
          obj = new THREE.Group();
          const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
          for (let c = 0; c < 3; c++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + Math.random() * 0.8, 10, 10), cloudMat);
            puff.position.set((c - 1) * 1.1, Math.random() * 0.5, (Math.random() - 0.5) * 0.8);
            obj.add(puff);
          }
          // Sky guardrail post
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.8, 4.5),
            new THREE.MeshStandardMaterial({ color: 0xf1c40f, metalness: 0.5 })
          );
          post.position.set(side * (ROAD_HALF_WIDTH + 0.8) - x, 0.4, 0);
          obj.add(post);
          obj.position.set(x, 0.4 + Math.random() * 2.0, z);
        }

        scene.add(obj);
        sceneryItems.push(obj);
      }
    }
  }

  // ---- CLEANUP ENTITIES ----
  function clearEntities() {
    for (const e of enemyCars) scene.remove(e.mesh);
    for (const o of obstacles) scene.remove(o);
    for (const b of boosts) scene.remove(b);
    for (const c of trackCoins) scene.remove(c);
    for (const bl of bullets) scene.remove(bl);
    for (const bs of bossShots) scene.remove(bs);
    for (const p of particles) scene.remove(p.mesh);
    if (bossCar) { scene.remove(bossCar); bossCar = null; }

    enemyCars = [];
    obstacles = [];
    boosts = [];
    trackCoins = [];
    bullets = [];
    bossShots = [];
    particles = [];
  }

  function updateHPUI() {
    const hearts = '❤️'.repeat(Math.max(0, playerHP)) + '🖤'.repeat(Math.max(0, 3 - playerHP));
    document.getElementById('hud-hp').textContent = hearts;
    document.getElementById('boss-player-hp').textContent = hearts;
  }

  function takePlayerDamage(msg) {
    if (invulnTimer > 0) return;
    playerHP--;
    invulnTimer = 1.2;
    cameraShake = 0.55;
    AudioManager.playCrash();
    updateHPUI();
    showToast(msg);

    if (playerHP <= 0) {
      triggerGameOver();
    }
  }

  function triggerGameOver() {
    gameMode = 'ended';
    AudioManager.stopEngine();
    spawnExplosion(playerCar.position, 0xe74c3c, 22);
    showScreen('gameover');
  }

  // ---- START NORMAL RACE ----
  function startRace() {
    clearEntities();
    AudioManager.resume();

    const map = LevelManager.getCurrentMap();
    applyMapTheme(map);
    spawnPlayerCar();
    if (driverMesh) driverMesh.visible = false;

    const stats = getUpgradeStats();
    baseSpeed = 28 + stats.speedBonus + (LevelManager.currentLevel - 1) * 0.8;
    currentSpeed = baseSpeed;
    playerX = 0;
    playerZ = 0;
    playerHP = 3;
    invulnTimer = 0;
    boostTimer = 0;
    levelTimer = 0;
    cameraShake = 0;
    gameMode = 'race';

    const enemyColors = [0x2980b9, 0xecf0f1, 0xf39c12, 0x27ae60, 0x8e44ad];
    const shuffledLanes = [...LANES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < LevelManager.carsPerLevel; i++) {
      const mesh = buildCarMesh({ color: enemyColors[i % enemyColors.length] });
      const laneX = shuffledLanes[i % shuffledLanes.length];
      const z = -28 - i * 24;
      mesh.position.set(laneX, 0, z);
      scene.add(mesh);
      enemyCars.push({ mesh, speed: 12 + Math.random() * 9 });
    }

    for (let i = 0; i < 3; i++) {
      const obs = buildObstacleMesh();
      obs.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0, -45 - i * 38);
      scene.add(obs);
      obstacles.push(obs);
    }

    for (let i = 0; i < 2; i++) {
      const bst = buildBoostMesh();
      bst.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0.8, -35 - i * 55);
      scene.add(bst);
      boosts.push(bst);
    }

    for (let i = 0; i < 5; i++) {
      const cn = buildCoinMesh();
      cn.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0.7, -20 - i * 22);
      scene.add(cn);
      trackCoins.push(cn);
    }

    document.getElementById('hud-coins').textContent = `💰 ${Currency.getCoins()}`;
    document.getElementById('hud-level').textContent = `Level ${LevelManager.currentLevel}`;
    document.getElementById('hud-map-label').textContent = MAP_THEMES[map].label;
    document.getElementById('boost-indicator').style.display = 'none';
    document.getElementById('timer-bar').style.width = '100%';
    document.getElementById('timer-bar').style.background = 'linear-gradient(to right, #2ecc71, #27ae60)';
    updateHPUI();

    showScreen('hud');
    AudioManager.startEngine(0.5);
  }

  function buildObstacleMesh() {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.65, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.5 })
    );
    base.position.y = 0.35;
    base.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.18, 0.57),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })
    );
    stripe.position.y = 0.45;
    group.add(base, stripe);
    return group;
  }

  function buildBoostMesh() {
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf1c40f,
        emissive: 0xf39c12,
        emissiveIntensity: 1.5,
        metalness: 0.6,
        roughness: 0.2
      })
    );
    group.add(core);
    return group;
  }

  function buildCoinMesh() {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.12, 18),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xb8860b,
        emissiveIntensity: 0.4,
        metalness: 0.9,
        roughness: 0.2
      })
    );
    coin.rotation.x = Math.PI / 2;
    return coin;
  }

  // ---- START BOSS LEVEL ----
  function startBossLevel() {
    clearEntities();
    AudioManager.resume();

    applyMapTheme('city');
    scene.background.setHex(0x16040a);
    scene.fog.color.setHex(0x1a050d);

    spawnPlayerCar();
    if (driverMesh) driverMesh.visible = false;

    playerX = 0;
    playerZ = 0;
    playerHP = 3;
    invulnTimer = 0;
    bossHP = 5 + Math.floor(LevelManager.currentLevel / 5);
    bossMaxHP = bossHP;
    bossDir = 1;
    bossAttackTimer = 1.6;
    cameraShake = 0;
    gameMode = 'boss';

    bossCar = buildCarMesh({ color: 0x1a1a1f, isBoss: true });
    bossCar.position.set(0, 0, -24);
    scene.add(bossCar);

    updateBossHPUI();
    updateHPUI();
    showScreen('bossHud');
    AudioManager.startEngine(0.65);
  }

  function updateBossHPUI() {
    const pct = Math.max(0, (bossHP / bossMaxHP) * 100);
    document.getElementById('boss-hp-bar').style.width = `${pct}%`;
    document.getElementById('boss-hp-text').textContent = `${bossHP}/${bossMaxHP}`;
  }

  function shootBullet() {
    if (gameMode !== 'boss') return;
    const now = performance.now();
    if (now - lastShotTime < 260) return;
    lastShotTime = now;

    AudioManager.playShoot();

    const bullet = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffeb3b,
        emissive: 0xff9800,
        emissiveIntensity: 2.5
      })
    );
    bullet.position.set(playerX, 0.6, playerCar.position.z - 2.2);
    scene.add(bullet);
    bullets.push(bullet);
  }

  function spawnBossAttack() {
    if (!bossCar) return;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xff1744,
        emissive: 0xd50000,
        emissiveIntensity: 2.4
      })
    );
    orb.position.set(bossCar.position.x, 0.65, bossCar.position.z + 2.5);
    scene.add(orb);
    bossShots.push(orb);
  }

  function spawnExplosion(pos, color = 0xf39c12, count = 14) {
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.32, 0.32),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.5
        })
      );
      p.position.copy(pos);
      scene.add(p);
      particles.push({
        mesh: p,
        vx: (Math.random() - 0.5) * 14,
        vy: Math.random() * 8 + 2,
        vz: (Math.random() - 0.5) * 14,
        life: 0.7 + Math.random() * 0.4
      });
    }
  }

  // ---- CAR UNLOCK PROGRESSION ----
  function advanceUnlockProgress(amount) {
    if (unlockedCars >= CAR_MODELS.length) {
      unlockProgress = 100;
      return { unlockedNew: false, pct: 100 };
    }
    unlockProgress += amount;
    let unlockedNew = false;
    if (unlockProgress >= 100) {
      unlockProgress -= 100;
      unlockedCars++;
      selectedCarIndex = unlockedCars - 1;
      playerPaintColor = null;
      localStorage.removeItem('carrace_paint');
      localStorage.setItem('carrace_unlocked_cars', String(unlockedCars));
      localStorage.setItem('carrace_selected_car', String(selectedCarIndex));
      unlockedNew = true;
    }
    localStorage.setItem('carrace_unlock_pct', String(unlockProgress));
    return { unlockedNew, pct: unlockedNew ? 100 : unlockProgress };
  }

  // ---- FINISH / WIN ----
  function finishLevel() {
    gameMode = 'ended';
    AudioManager.stopEngine();
    AudioManager.playLevelComplete();

    const reward = LevelManager.getCoinsReward();
    Currency.add(reward);
    const prevLvl = LevelManager.currentLevel;
    const wasSurprise = LevelManager.isSurpriseBoxLevel();
    LevelManager.nextLevel();

    const prog = advanceUnlockProgress(25);

    document.getElementById('lc-reward').textContent = `+${reward} 💰 Coins`;
    document.getElementById('lc-level').textContent = `Level ${prevLvl} → ${LevelManager.currentLevel}`;

    const unlockLabel = document.getElementById('lc-unlock-label');
    const unlockBar   = document.getElementById('lc-unlock-bar');
    if (prog.unlockedNew) {
      unlockLabel.textContent = `🎉 NEW CAR UNLOCKED: ${getActiveCarModel().name}!`;
    } else if (unlockedCars >= CAR_MODELS.length) {
      unlockLabel.textContent = '🏆 All Cars Unlocked!';
    } else {
      unlockLabel.textContent = `Next Car (${CAR_MODELS[unlockedCars].name}): ${prog.pct}%`;
    }
    unlockBar.style.width = `${prog.pct}%`;

    const surpriseBtn = document.getElementById('btn-open-surprise');
    surpriseBtn.style.display = wasSurprise ? 'block' : 'none';

    showScreen('levelComplete');
  }

  function finishBoss() {
    gameMode = 'ended';
    AudioManager.stopEngine();
    AudioManager.playBossDefeated();

    spawnExplosion(bossCar.position, 0xff5722, 28);
    scene.remove(bossCar);
    bossCar = null;
    cameraShake = 0.8;

    const reward = 200;
    Currency.add(reward);
    LevelManager.nextLevel();
    const prog = advanceUnlockProgress(50);

    document.getElementById('bd-reward').textContent = `+${reward} 💰 Bonus`;
    document.getElementById('bd-unlock-msg').textContent = prog.unlockedNew
      ? `🎉 NEW CAR UNLOCKED: ${getActiveCarModel().name}!`
      : `🚗 +50% Car Unlock Progress (${prog.pct}%)`;

    setTimeout(() => {
      showScreen('bossDefeated');
    }, 850);
  }

  // ---- MAIN LOOP ----
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (gameMode === 'menu' || gameMode === 'garage' || gameMode === 'settings' || gameMode === 'ended') {
      showcaseAngle += dt * 0.45;
      const offsetX = window.innerWidth > 700 ? -1.8 : 0;
      camera.position.set(
        Math.sin(showcaseAngle) * 5.6 + offsetX,
        2.3,
        Math.cos(showcaseAngle) * 5.6
      );
      camera.lookAt(offsetX * 0.8, 0.5, 0);
      if (roadTexture) roadTexture.offset.y -= dt * 0.4;
      if (driverMesh) driverMesh.visible = (gameMode === 'menu');
    } else if (gameMode === 'race') {
      updateRace(dt);
    } else if (gameMode === 'boss') {
      updateBoss(dt);
    }

    updateParticles(dt);
    renderer.render(scene, camera);
  }

  function updateRace(dt) {
    const stats = getUpgradeStats();

    if (invulnTimer > 0) {
      invulnTimer -= dt;
      playerCar.visible = Math.floor(invulnTimer * 16) % 2 === 0;
      if (invulnTimer <= 0) playerCar.visible = true;
    }

    if (boostTimer > 0) {
      boostTimer -= dt;
      if (boostTimer <= 0) {
        document.getElementById('boost-indicator').style.display = 'none';
      }
    }

    if (playerCar.userData.flames) {
      const showFlame = boostTimer > 0;
      for (const f of playerCar.userData.flames) {
        f.visible = showFlame;
        if (showFlame) f.scale.y = 0.8 + Math.random() * 0.5;
      }
    }

    let targetSpeed = baseSpeed;
    if (keys['ArrowUp'] || keys['KeyW']) targetSpeed *= 1.25;
    if (keys['ArrowDown'] || keys['KeyS']) targetSpeed *= 0.65;
    if (boostTimer > 0) targetSpeed *= stats.boostMult;

    currentSpeed += (targetSpeed - currentSpeed) * Math.min(dt * 5, 1);

    let steerInput = touchSteer;
    if (keys['ArrowLeft'] || keys['KeyA']) steerInput -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) steerInput += 1;

    if (pointerDown && touchSteer === 0) {
      const targetX = pointerNormX * (ROAD_HALF_WIDTH - 1.0);
      const diff = targetX - playerX;
      playerX += Math.sign(diff) * Math.min(Math.abs(diff), stats.steerSpeed * dt);
    } else {
      playerX += steerInput * stats.steerSpeed * dt;
    }
    playerX = Math.max(-ROAD_HALF_WIDTH + 1.0, Math.min(ROAD_HALF_WIDTH - 1.0, playerX));

    const targetTilt = (pointerDown && touchSteer === 0) ? 0 : -steerInput * 0.14;
    playerCar.position.x = playerX;
    playerCar.rotation.z += (targetTilt - playerCar.rotation.z) * 10 * dt;
    playerCar.rotation.y = -playerCar.rotation.z * 0.4;

    spinWheels(playerCar, currentSpeed * dt);

    roadTexture.offset.y -= (currentSpeed * dt) * 0.085;
    for (const sc of sceneryItems) {
      sc.position.z += currentSpeed * dt;
      if (sc.position.z > 20) sc.position.z -= 168;
    }

    for (const enemy of enemyCars) {
      const relSpeed = currentSpeed - enemy.speed;
      enemy.mesh.position.z += relSpeed * dt;
      spinWheels(enemy.mesh, enemy.speed * dt);

      if (enemy.mesh.position.z > 14) {
        enemy.mesh.position.z = -120 - Math.random() * 30;
        enemy.mesh.position.x = LANES[Math.floor(Math.random() * LANES.length)];
      }

      if (
        Math.abs(enemy.mesh.position.x - playerX) < 1.55 &&
        Math.abs(enemy.mesh.position.z - playerZ) < 3.4
      ) {
        currentSpeed *= 0.6;
        enemy.mesh.position.z = -130;
        enemy.mesh.position.x = LANES[Math.floor(Math.random() * LANES.length)];
        takePlayerDamage('💥 Crash! -1 ❤️');
        if (gameMode !== 'race') return;
      }
    }

    for (const obs of obstacles) {
      obs.position.z += currentSpeed * dt;
      if (obs.position.z > 14) {
        obs.position.z = -110 - Math.random() * 35;
        obs.position.x = LANES[Math.floor(Math.random() * LANES.length)];
      }
      if (
        Math.abs(obs.position.x - playerX) < 1.4 &&
        Math.abs(obs.position.z - playerZ) < 1.9
      ) {
        currentSpeed *= 0.55;
        obs.position.z = -120;
        takePlayerDamage('🚧 Obstacle hit! -1 ❤️');
        if (gameMode !== 'race') return;
      }
    }

    for (const bst of boosts) {
      bst.position.z += currentSpeed * dt;
      bst.rotation.y += dt * 3.0;
      if (bst.position.z > 14) {
        bst.position.z = -100 - Math.random() * 50;
        bst.position.x = LANES[Math.floor(Math.random() * LANES.length)];
      }
      if (
        Math.abs(bst.position.x - playerX) < 1.4 &&
        Math.abs(bst.position.z - playerZ) < 2.2
      ) {
        boostTimer = stats.boostDur;
        AudioManager.playBoost();
        document.getElementById('boost-indicator').style.display = 'block';
        bst.position.z = -120;
        showToast('⚡ NITRO BOOST!');
      }
    }

    for (const cn of trackCoins) {
      cn.position.z += currentSpeed * dt;
      cn.rotation.z += dt * 4.0;
      if (cn.position.z > 14) {
        cn.position.z = -95 - Math.random() * 40;
        cn.position.x = LANES[Math.floor(Math.random() * LANES.length)];
      }
      if (
        Math.abs(cn.position.x - playerX) < 1.3 &&
        Math.abs(cn.position.z - playerZ) < 2.1
      ) {
        Currency.add(5);
        AudioManager.playCoin();
        document.getElementById('hud-coins').textContent = `💰 ${Currency.getCoins()}`;
        cn.position.z = -110;
      }
    }

    const targetFOV = boostTimer > 0 ? 74 : 62;
    camera.fov += (targetFOV - camera.fov) * 6 * dt;
    camera.updateProjectionMatrix();

    let shakeX = 0, shakeY = 0;
    if (cameraShake > 0) {
      shakeX = (Math.random() - 0.5) * cameraShake;
      shakeY = (Math.random() - 0.5) * cameraShake;
      cameraShake = Math.max(0, cameraShake - dt * 1.8);
    }

    camera.position.set(playerX * 0.65 + shakeX, 3.6 + shakeY, 7.2);
    camera.lookAt(playerX * 0.4, 0.8, -10);

    const kmh = Math.round(currentSpeed * 4.2);
    document.getElementById('hud-speed').textContent = `${kmh} km/h`;
    AudioManager.updateEngineSpeed(currentSpeed / 40);

    levelTimer += dt;
    const pct = Math.max(0, 1 - levelTimer / LEVEL_DURATION);
    const bar = document.getElementById('timer-bar');
    bar.style.width = `${pct * 100}%`;
    if (pct < 0.3) bar.style.background = '#e74c3c';
    else if (pct < 0.6) bar.style.background = '#f39c12';

    if (levelTimer >= LEVEL_DURATION) {
      finishLevel();
    }
  }

  function updateBoss(dt) {
    const stats = getUpgradeStats();

    if (invulnTimer > 0) {
      invulnTimer -= dt;
      playerCar.visible = Math.floor(invulnTimer * 16) % 2 === 0;
      if (invulnTimer <= 0) playerCar.visible = true;
    }

    let steerInput = touchSteer;
    if (keys['ArrowLeft'] || keys['KeyA']) steerInput -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) steerInput += 1;

    if (pointerDown && touchSteer === 0) {
      const targetX = pointerNormX * (ROAD_HALF_WIDTH - 1.0);
      const diff = targetX - playerX;
      playerX += Math.sign(diff) * Math.min(Math.abs(diff), stats.steerSpeed * dt);
    } else {
      playerX += steerInput * stats.steerSpeed * dt;
    }
    playerX = Math.max(-ROAD_HALF_WIDTH + 1.0, Math.min(ROAD_HALF_WIDTH - 1.0, playerX));

    playerCar.position.x = playerX;
    playerCar.rotation.z += (-steerInput * 0.14 - playerCar.rotation.z) * 10 * dt;
    spinWheels(playerCar, 30 * dt);

    roadTexture.offset.y -= 2.2 * dt;
    for (const sc of sceneryItems) {
      sc.position.z += 28 * dt;
      if (sc.position.z > 20) sc.position.z -= 168;
    }

    if (keys['Space']) shootBullet();

    // Boss movement & attacks
    if (bossCar) {
      bossCar.position.x += bossDir * 6.5 * dt;
      if (bossCar.position.x > ROAD_HALF_WIDTH - 1.5) bossDir = -1;
      if (bossCar.position.x < -ROAD_HALF_WIDTH + 1.5) bossDir = 1;
      spinWheels(bossCar, 30 * dt);

      bossAttackTimer -= dt;
      if (bossAttackTimer <= 0) {
        spawnBossAttack();
        bossAttackTimer = Math.max(0.75, 1.7 - LevelManager.currentLevel * 0.04);
      }
    }

    // Boss plasma shots
    for (let i = bossShots.length - 1; i >= 0; i--) {
      const bs = bossShots[i];
      bs.position.z += 24 * dt;
      if (
        Math.abs(bs.position.x - playerX) < 1.3 &&
        Math.abs(bs.position.z - playerZ) < 2.2
      ) {
        scene.remove(bs);
        bossShots.splice(i, 1);
        takePlayerDamage('🔥 Boss hit! -1 ❤️');
        if (gameMode !== 'boss') return;
        continue;
      }
      if (bs.position.z > 14) {
        scene.remove(bs);
        bossShots.splice(i, 1);
      }
    }

    // Player bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.position.z -= 48 * dt;
      if (bossCar && b.position.distanceTo(bossCar.position) < 2.3) {
        spawnExplosion(b.position, 0xffeb3b, 8);
        scene.remove(b);
        bullets.splice(i, 1);

        bossHP--;
        AudioManager.playBossHit();
        cameraShake = 0.3;
        updateBossHPUI();

        if (bossHP <= 0) {
          finishBoss();
          return;
        }
        continue;
      }
      if (b.position.z < -60) {
        scene.remove(b);
        bullets.splice(i, 1);
      }
    }

    let shakeX = 0, shakeY = 0;
    if (cameraShake > 0) {
      shakeX = (Math.random() - 0.5) * cameraShake;
      shakeY = (Math.random() - 0.5) * cameraShake;
      cameraShake = Math.max(0, cameraShake - dt * 2.0);
    }

    camera.position.set(playerX * 0.55 + shakeX, 4.2 + shakeY, 8.2);
    camera.lookAt(0, 0.8, -14);
  }

  function spinWheels(carMesh, amount) {
    const wheels = carMesh.userData.wheels;
    if (!wheels) return;
    for (const w of wheels) {
      w.rotation.x -= amount * 1.4;
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 18 * dt;
      p.life -= dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }
  }

  // ---- INPUT ----
  function initInput() {
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      if (e.code === 'Space' && gameMode === 'boss') {
        e.preventDefault();
        shootBullet();
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    const canvas = document.getElementById('game-canvas');
    canvas.addEventListener('pointerdown', (e) => {
      pointerDown = true;
      pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
      if (gameMode === 'boss') shootBullet();
    });
    window.addEventListener('pointermove', (e) => {
      if (pointerDown) {
        pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
      }
    });
    window.addEventListener('pointerup', () => { pointerDown = false; });

    // Mobile Touch Buttons
    const bindHold = (id, dir) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); touchSteer = dir; });
      btn.addEventListener('pointerup', () => { touchSteer = 0; });
      btn.addEventListener('pointerleave', () => { touchSteer = 0; });
    };
    bindHold('touch-left', -1);
    bindHold('touch-right', 1);
    bindHold('boss-touch-left', -1);
    bindHold('boss-touch-right', 1);

    const bossShootBtn = document.getElementById('boss-touch-shoot');
    if (bossShootBtn) {
      bossShootBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        shootBullet();
      });
    }
  }

  // ---- UI & SCREENS ----
  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    if (screens[name]) screens[name].classList.add('active');
  }

  function updateMenuUI() {
    document.getElementById('menu-coins').textContent = `💰 ${Currency.getCoins()} Coins`;
    document.getElementById('menu-level').textContent = `Level ${LevelManager.currentLevel}`;
    document.getElementById('menu-car-name').textContent = `Car: ${getActiveCarModel().name}`;
  }

  function renderGarage() {
    document.getElementById('garage-coins').textContent = `💰 ${Currency.getCoins()} Coins`;

    // Car Selector Cards
    const carsEl = document.getElementById('garage-cars');
    carsEl.innerHTML = '';
    CAR_MODELS.forEach((car, idx) => {
      const isUnlocked = idx < unlockedCars;
      const isSelected = idx === selectedCarIndex;
      const card = document.createElement('div');
      card.className = `car-card ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`;
      card.innerHTML = `
        <div class="car-card-title">${isUnlocked ? '🏎️' : '🔒'} ${car.name}</div>
        <div class="car-card-sub">${isUnlocked ? `Spd +${car.speedBonus} | Str +${car.steerBonus}` : 'Unlock via levels'}</div>
      `;
      if (isUnlocked) {
        card.addEventListener('click', () => {
          selectedCarIndex = idx;
          playerPaintColor = null;
          localStorage.setItem('carrace_selected_car', String(idx));
          localStorage.removeItem('carrace_paint');
          spawnPlayerCar();
          AudioManager.playCoin();
          renderGarage();
        });
      }
      carsEl.appendChild(card);
    });

    // Accessories
    const list = document.getElementById('garage-items');
    list.innerHTML = '';
    ACCESSORIES.forEach((item) => {
      const count = purchaseCounts[item.id] || 0;
      const price = item.basePrice + count * 15;

      const row = document.createElement('div');
      row.className = 'garage-item';
      row.innerHTML = `
        <div class="garage-item-info">
          <div class="garage-item-name">${item.name} ${count > 0 ? `(Lv.${count})` : ''}</div>
          <div class="garage-item-ability">${item.ability}</div>
          <div class="garage-item-price">Price: ${price} Coins</div>
        </div>
        <button class="garage-buy-btn">BUY</button>
      `;

      row.querySelector('.garage-buy-btn').addEventListener('click', () => {
        const curCount = purchaseCounts[item.id] || 0;
        const curPrice = item.basePrice + curCount * 15;
        if (Currency.spend(curPrice)) {
          purchaseCounts[item.id] = curCount + 1;
          localStorage.setItem('carrace_purchases', JSON.stringify(purchaseCounts));
          if (item.type === 'paint') {
            playerPaintColor = item.color;
            localStorage.setItem('carrace_paint', String(item.color));
            spawnPlayerCar();
          }
          AudioManager.playCoin();
          showToast(`✅ ${item.name} equipped!`);
          renderGarage();
        } else {
          showToast('❌ Not enough coins!');
        }
      });

      list.appendChild(row);
    });
  }

  function openSurpriseBox() {
    document.getElementById('surprise-icon').textContent = '🎁';
    document.getElementById('surprise-result').textContent = 'Tap to open your reward!';
    document.getElementById('btn-claim-surprise').style.display = 'block';
    document.getElementById('btn-close-surprise').style.display = 'none';
    showScreen('surprise');
  }

  function claimSurpriseReward() {
    const rewards = [
      { label: '+75 💰 Bonus Coins!', fn: () => Currency.add(75) },
      { label: '+120 💰 Jackpot Coins!', fn: () => Currency.add(120) },
      {
        label: '🛞 Free Sport Tyre Upgrade!',
        fn: () => {
          purchaseCounts['tyre_sport'] = (purchaseCounts['tyre_sport'] || 0) + 1;
          localStorage.setItem('carrace_purchases', JSON.stringify(purchaseCounts));
        }
      },
      {
        label: '⚡ Free Engine V1 Upgrade!',
        fn: () => {
          purchaseCounts['engine_v1'] = (purchaseCounts['engine_v1'] || 0) + 1;
          localStorage.setItem('carrace_purchases', JSON.stringify(purchaseCounts));
        }
      }
    ];
    const picked = rewards[Math.floor(Math.random() * rewards.length)];
    picked.fn();
    AudioManager.playSurpriseBox();
    document.getElementById('surprise-icon').textContent = '🎉';
    document.getElementById('surprise-result').textContent = picked.label;
    document.getElementById('btn-claim-surprise').style.display = 'none';
    document.getElementById('btn-close-surprise').style.display = 'block';
  }

  function initUI() {
    document.getElementById('btn-start').addEventListener('click', () => {
      if (LevelManager.isBossLevel()) startBossLevel();
      else startRace();
    });

    document.getElementById('btn-garage').addEventListener('click', () => {
      gameMode = 'garage';
      renderGarage();
      showScreen('garage');
    });

    document.getElementById('btn-garage-back').addEventListener('click', () => {
      gameMode = 'menu';
      updateMenuUI();
      showScreen('menu');
    });

    // Settings Modal
    document.getElementById('btn-settings').addEventListener('click', () => {
      gameMode = 'settings';
      document.getElementById('btn-set-sound').textContent = AudioManager.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
      document.getElementById('btn-set-shadows').textContent = shadowsHigh ? '✨ Shadows: HIGH' : '✨ Shadows: LOW';
      showScreen('settings');
    });

    document.getElementById('btn-set-sound').addEventListener('click', () => {
      const muted = AudioManager.toggleMute();
      document.getElementById('btn-set-sound').textContent = muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
    });

    document.getElementById('btn-set-shadows').addEventListener('click', () => {
      shadowsHigh = !shadowsHigh;
      renderer.shadowMap.enabled = shadowsHigh;
      sunLight.castShadow = shadowsHigh;
      document.getElementById('btn-set-shadows').textContent = shadowsHigh ? '✨ Shadows: HIGH' : '✨ Shadows: LOW';
    });

    document.getElementById('btn-set-reset').addEventListener('click', () => {
      localStorage.clear();
      Currency.coins = 0;
      LevelManager.currentLevel = 1;
      purchaseCounts = {};
      unlockedCars = 1;
      unlockProgress = 0;
      selectedCarIndex = 0;
      playerPaintColor = null;
      applyMapTheme(LevelManager.getCurrentMap());
      spawnPlayerCar();
      showToast('🔄 Progress Reset!');
      gameMode = 'menu';
      updateMenuUI();
      showScreen('menu');
    });

    document.getElementById('btn-set-back').addEventListener('click', () => {
      gameMode = 'menu';
      updateMenuUI();
      showScreen('menu');
    });

    // Surprise Box
    document.getElementById('btn-open-surprise').addEventListener('click', openSurpriseBox);
    document.getElementById('btn-claim-surprise').addEventListener('click', claimSurpriseReward);
    document.getElementById('btn-close-surprise').addEventListener('click', () => {
      document.getElementById('btn-open-surprise').style.display = 'none';
      showScreen('levelComplete');
    });

    // Mute buttons
    const toggleMuteHandler = (btn) => {
      const muted = AudioManager.toggleMute();
      btn.textContent = muted ? '🔇' : '🔊';
      if (!muted && (gameMode === 'race' || gameMode === 'boss')) {
        AudioManager.startEngine(0.5);
      }
    };
    const btnMute = document.getElementById('btn-mute');
    btnMute.addEventListener('click', () => toggleMuteHandler(btnMute));
    const btnBossMute = document.getElementById('btn-boss-mute');
    btnBossMute.addEventListener('click', () => toggleMuteHandler(btnBossMute));

    // Level Complete & Boss & Game Over navigation
    document.getElementById('btn-next-level').addEventListener('click', () => {
      if (LevelManager.isBossLevel()) startBossLevel();
      else startRace();
    });

    const backToMenu = () => {
      gameMode = 'menu';
      clearEntities();
      applyMapTheme(LevelManager.getCurrentMap());
      spawnPlayerCar();
      updateMenuUI();
      showScreen('menu');
    };

    document.getElementById('btn-menu-from-lc').addEventListener('click', backToMenu);
    document.getElementById('btn-boss-continue').addEventListener('click', backToMenu);
    document.getElementById('btn-menu-from-go').addEventListener('click', backToMenu);

    document.getElementById('btn-retry').addEventListener('click', () => {
      if (LevelManager.isBossLevel()) startBossLevel();
      else startRace();
    });
  }

  function showToast(msg) {
    document.querySelectorAll('.toast').forEach((el) => el.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; }, 1200);
    setTimeout(() => { t.remove(); }, 2200);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
