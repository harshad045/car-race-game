// =============================================
// game3d.js — Three.js 3D Car Racing Engine
// =============================================

(function () {
  'use strict';

  // ---- GARAGE ITEMS ----
  const ACCESSORIES = [
    { id: 'engine_v1',   name: 'Engine V1',   basePrice: 30, ability: 'Top Speed +12%', type: 'engine' },
    { id: 'tyre_sport',  name: 'Sport Tyre',  basePrice: 30, ability: 'Steering +15%',  type: 'tyre'   },
    { id: 'colour_red',  name: 'Red Paint',   basePrice: 30, ability: 'Metallic Crimson', type: 'paint', color: 0xd91e2a },
    { id: 'colour_blue', name: 'Blue Paint',  basePrice: 30, ability: 'Metallic Cobalt',  type: 'paint', color: 0x1e6fd9 },
    { id: 'boost_turbo', name: 'Turbo Boost', basePrice: 45, ability: 'Boost Power +25%', type: 'boost'  }
  ];

  // ---- MAP THEMES ----
  const MAP_THEMES = {
    city: {
      label: 'CITY ROAD',
      skyColor: 0x101829,
      fogColor: 0x141e33,
      fogNear: 35,
      fogFar: 130,
      groundColor: 0x262b34,
      roadColor: 0x1c1f24,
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
      skyColor: 0x041e3a,
      fogColor: 0x062c54,
      fogNear: 25,
      fogFar: 110,
      groundColor: 0x083b66,
      roadColor: 0x102a43,
      lineColor: 0x00e5ff,
      ambientColor: 0x2288bb,
      sunColor: 0x66e0ff,
      sunIntensity: 1.2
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
  let roadMesh, groundMesh, roadTexture;
  let playerCar, bossCar;
  let enemyCars = [];
  let obstacles = [];
  let boosts = [];
  let trackCoins = [];
  let bullets = [];
  let particles = [];
  let sceneryItems = [];

  let gameMode = 'menu'; // 'menu' | 'race' | 'boss' | 'garage' | 'ended'
  let purchaseCounts = {};
  let playerPaintColor = 0xd91e2a;

  // Physics / Gameplay vars
  const ROAD_HALF_WIDTH = 5.4;
  const LANES = [-3.8, -1.9, 0, 1.9, 3.8];
  let playerX = 0;
  let playerZ = 0;
  let currentSpeed = 28;
  let baseSpeed = 28;
  let boostTimer = 0;
  let cameraShake = 0;
  let levelTimer = 0;
  const LEVEL_DURATION = 30; // seconds

  // Boss vars
  let bossHP = 5;
  let bossMaxHP = 5;
  let bossDir = 1;
  let lastShotTime = 0;

  // Input
  const keys = {};
  let pointerDown = false;
  let pointerNormX = 0;

  // Clock
  let lastTime = performance.now();
  let showcaseAngle = 0;

  // ---- DOM ELEMENTS ----
  const screens = {
    menu:          document.getElementById('screen-menu'),
    hud:           document.getElementById('screen-hud'),
    levelComplete: document.getElementById('screen-level-complete'),
    bossHud:       document.getElementById('screen-boss-hud'),
    bossDefeated:  document.getElementById('screen-boss-defeated'),
    garage:        document.getElementById('screen-garage')
  };

  // ---- INIT ----
  function init() {
    Currency.load();
    LevelManager.load();
    AudioManager.init();
    loadPurchases();

    initThree();
    initInput();
    initUI();

    applyMapTheme(LevelManager.getCurrentMap());
    spawnPlayerCar();
    showScreen('menu');
    updateMenuUI();

    requestAnimationFrame(animate);
  }

  function loadPurchases() {
    purchaseCounts = JSON.parse(localStorage.getItem('carrace_purchases') || '{}');
    const savedPaint = localStorage.getItem('carrace_paint');
    if (savedPaint) {
      playerPaintColor = parseInt(savedPaint, 10);
    }
  }

  function getUpgradeStats() {
    const engineLvl = purchaseCounts['engine_v1'] || 0;
    const tyreLvl   = purchaseCounts['tyre_sport'] || 0;
    const boostLvl  = purchaseCounts['boost_turbo'] || 0;
    return {
      speedBonus: engineLvl * 3.5,
      steerSpeed: 11 + tyreLvl * 1.6,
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
    scene.background = new THREE.Color(0x101829);
    scene.fog = new THREE.Fog(0x141e33, 35, 130);

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
    camera.position.set(0, 4.5, 9.5);

    // Lights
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

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(300, 300);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.95 });
    groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.05;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Procedural asphalt road texture
    roadTexture = createRoadTexture(0x1c1f24, 0xffffff);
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

    // Asphalt base
    ctx.fillStyle = '#' + roadHex.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, 512, 512);

    // Subtle asphalt grain
    for (let i = 0; i < 4500; i++) {
      const v = Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgba(${v + 20},${v + 22},${v + 26},0.35)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Curb/shoulder stripes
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

    // Edge lines
    ctx.fillStyle = '#' + lineHex.toString(16).padStart(6, '0');
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(484, 0, 6, 512);

    // Dashed lane dividers (4 dividers for 5 lanes)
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

  // ---- 3D CAR BUILDER ----
  function buildCarMesh(options = {}) {
    const {
      color = 0xd91e2a,
      isBoss = false,
      isPlayer = false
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

    // Lower chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.48, 3.85), bodyMat);
    chassis.position.y = 0.44;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Front bumper / splitter
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.38), darkMat);
    splitter.position.set(0, 0.22, -1.9);
    splitter.castShadow = true;
    group.add(splitter);

    // Hood slope
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 1.3), bodyMat);
    hood.position.set(0, 0.66, -1.08);
    hood.rotation.x = 0.09;
    hood.castShadow = true;
    group.add(hood);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 1.65), glassMat);
    cabin.position.set(0, 0.88, 0.15);
    cabin.castShadow = true;
    group.add(cabin);

    // Roof panel
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.08, 1.2), bodyMat);
    roof.position.set(0, 1.13, 0.2);
    roof.castShadow = true;
    group.add(roof);

    // Rear spoiler
    const wingPostL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.18), darkMat);
    wingPostL.position.set(-0.55, 0.78, 1.72);
    const wingPostR = wingPostL.clone();
    wingPostR.position.x = 0.55;
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.07, 0.34), isBoss ? bodyMat : darkMat);
    wingBlade.position.set(0, 0.93, 1.75);
    wingBlade.castShadow = true;
    group.add(wingPostL, wingPostR, wingBlade);

    // Boss supercharger / racing stripes
    if (isBoss) {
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

    // Exhaust pipes
    const exL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12), rimMat);
    exL.rotation.x = Math.PI / 2;
    exL.position.set(-0.42, 0.24, 1.96);
    const exR = exL.clone();
    exR.position.x = 0.42;
    group.add(exL, exR);

    // 4 Wheels
    const wheelPositions = [
      [-0.86, 0.34, -1.18],
      [ 0.86, 0.34, -1.18],
      [-0.86, 0.34,  1.22],
      [ 0.86, 0.34,  1.22]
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
    playerCar = buildCarMesh({ color: playerPaintColor, isPlayer: true });
    playerCar.position.set(0, 0, 0);
    scene.add(playerCar);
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

    // Update road texture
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
      for (const side of [-1, 1]) {
        const x = side * (ROAD_HALF_WIDTH + 3.2 + Math.random() * 5);
        let obj;

        if (mapName === 'city') {
          const h = 5 + Math.random() * 14;
          const w = 3 + Math.random() * 3;
          const bMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.6, 0.15, 0.14 + Math.random() * 0.12),
            roughness: 0.7
          });
          obj = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMat);
          obj.position.set(x, h / 2, z);
          obj.castShadow = true;
          obj.receiveShadow = true;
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
          // Sky clouds
          obj = new THREE.Group();
          const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
          for (let c = 0; c < 3; c++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + Math.random() * 0.8, 10, 10), cloudMat);
            puff.position.set((c - 1) * 1.1, Math.random() * 0.5, (Math.random() - 0.5) * 0.8);
            obj.add(puff);
          }
          obj.position.set(x, 0.4 + Math.random() * 2.5, z);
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
    for (const p of particles) scene.remove(p.mesh);
    if (bossCar) { scene.remove(bossCar); bossCar = null; }

    enemyCars = [];
    obstacles = [];
    boosts = [];
    trackCoins = [];
    bullets = [];
    particles = [];
  }

  // ---- START NORMAL RACE ----
  function startRace() {
    clearEntities();
    AudioManager.resume();

    const map = LevelManager.getCurrentMap();
    applyMapTheme(map);
    spawnPlayerCar();

    const stats = getUpgradeStats();
    baseSpeed = 28 + stats.speedBonus + (LevelManager.currentLevel - 1) * 0.8;
    currentSpeed = baseSpeed;
    playerX = 0;
    playerZ = 0;
    boostTimer = 0;
    levelTimer = 0;
    cameraShake = 0;
    gameMode = 'race';

    // Spawn 5 enemy cars in spread lanes
    const enemyColors = [0x2980b9, 0xecf0f1, 0xf39c12, 0x27ae60, 0x8e44ad];
    const shuffledLanes = [...LANES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < LevelManager.carsPerLevel; i++) {
      const mesh = buildCarMesh({ color: enemyColors[i % enemyColors.length] });
      const laneX = shuffledLanes[i % shuffledLanes.length];
      const z = -28 - i * 24;
      mesh.position.set(laneX, 0, z);
      scene.add(mesh);
      enemyCars.push({
        mesh,
        speed: 12 + Math.random() * 9
      });
    }

    // Spawn obstacles (traffic barriers)
    for (let i = 0; i < 3; i++) {
      const obs = buildObstacleMesh();
      obs.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0, -45 - i * 38);
      scene.add(obs);
      obstacles.push(obs);
    }

    // Spawn boost pickups
    for (let i = 0; i < 2; i++) {
      const bst = buildBoostMesh();
      bst.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0.8, -35 - i * 55);
      scene.add(bst);
      boosts.push(bst);
    }

    // Spawn 3D coins on track
    for (let i = 0; i < 5; i++) {
      const cn = buildCoinMesh();
      cn.position.set(LANES[Math.floor(Math.random() * LANES.length)], 0.7, -20 - i * 22);
      scene.add(cn);
      trackCoins.push(cn);
    }

    // HUD setup
    document.getElementById('hud-coins').textContent = `💰 ${Currency.getCoins()}`;
    document.getElementById('hud-level').textContent = `Level ${LevelManager.currentLevel}`;
    document.getElementById('hud-map-label').textContent = MAP_THEMES[map].label;
    document.getElementById('boost-indicator').style.display = 'none';
    document.getElementById('timer-bar').style.width = '100%';
    document.getElementById('timer-bar').style.background = 'linear-gradient(to right, #2ecc71, #27ae60)';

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
    playerX = 0;
    playerZ = 0;
    bossHP = 5 + Math.floor(LevelManager.currentLevel / 5);
    bossMaxHP = bossHP;
    bossDir = 1;
    cameraShake = 0;
    gameMode = 'boss';

    bossCar = buildCarMesh({ color: 0x1a1a1f, isBoss: true });
    bossCar.position.set(0, 0, -24);
    scene.add(bossCar);

    updateBossHPUI();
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

  // ---- FINISH / WIN ----
  function finishLevel() {
    gameMode = 'ended';
    AudioManager.stopEngine();
    AudioManager.playLevelComplete();

    const reward = LevelManager.getCoinsReward();
    Currency.add(reward);
    const prevLvl = LevelManager.currentLevel;
    LevelManager.nextLevel();

    document.getElementById('lc-reward').textContent = `+${reward} 💰 Coins`;
    document.getElementById('lc-level').textContent = `Level ${prevLvl} → ${LevelManager.currentLevel}`;
    const surpriseEl = document.getElementById('lc-surprise');
    if (LevelManager.isSurpriseBoxLevel()) {
      surpriseEl.style.display = 'block';
      AudioManager.playSurpriseBox();
    } else {
      surpriseEl.style.display = 'none';
    }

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

    document.getElementById('bd-reward').textContent = `+${reward} 💰 Bonus`;
    setTimeout(() => {
      showScreen('bossDefeated');
    }, 850);
  }

  // ---- MAIN LOOP ----
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (gameMode === 'menu' || gameMode === 'garage' || gameMode === 'ended') {
      // Showcase orbit around player car (offset so car is visible beside UI)
      showcaseAngle += dt * 0.45;
      const offsetX = window.innerWidth > 700 ? -1.8 : 0;
      camera.position.set(
        Math.sin(showcaseAngle) * 5.6 + offsetX,
        2.3,
        Math.cos(showcaseAngle) * 5.6
      );
      camera.lookAt(offsetX * 0.8, 0.5, 0);
      if (roadTexture) roadTexture.offset.y -= dt * 0.4;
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

    // Boost timer
    if (boostTimer > 0) {
      boostTimer -= dt;
      if (boostTimer <= 0) {
        document.getElementById('boost-indicator').style.display = 'none';
      }
    }

    // Speed control (W / Up = accelerate, S / Down = brake)
    let targetSpeed = baseSpeed;
    if (keys['ArrowUp'] || keys['KeyW']) targetSpeed *= 1.25;
    if (keys['ArrowDown'] || keys['KeyS']) targetSpeed *= 0.65;
    if (boostTimer > 0) targetSpeed *= stats.boostMult;

    currentSpeed += (targetSpeed - currentSpeed) * Math.min(dt * 5, 1);

    // Steering
    let steerInput = 0;
    if (keys['ArrowLeft'] || keys['KeyA']) steerInput -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) steerInput += 1;

    if (pointerDown) {
      const targetX = pointerNormX * (ROAD_HALF_WIDTH - 1.0);
      const diff = targetX - playerX;
      playerX += Math.sign(diff) * Math.min(Math.abs(diff), stats.steerSpeed * dt);
    } else {
      playerX += steerInput * stats.steerSpeed * dt;
    }
    playerX = Math.max(-ROAD_HALF_WIDTH + 1.0, Math.min(ROAD_HALF_WIDTH - 1.0, playerX));

    // Tilt car slightly when steering
    const targetTilt = pointerDown ? 0 : -steerInput * 0.14;
    playerCar.position.x = playerX;
    playerCar.rotation.z += (targetTilt - playerCar.rotation.z) * 10 * dt;
    playerCar.rotation.y = -playerCar.rotation.z * 0.4;

    // Spin player wheels
    spinWheels(playerCar, currentSpeed * dt);

    // Scroll road & scenery
    roadTexture.offset.y -= (currentSpeed * dt) * 0.085;
    for (const sc of sceneryItems) {
      sc.position.z += currentSpeed * dt;
      if (sc.position.z > 20) sc.position.z -= 168;
    }

    // Update enemy cars
    for (const enemy of enemyCars) {
      const relSpeed = currentSpeed - enemy.speed;
      enemy.mesh.position.z += relSpeed * dt;
      spinWheels(enemy.mesh, enemy.speed * dt);

      if (enemy.mesh.position.z > 14) {
        enemy.mesh.position.z = -120 - Math.random() * 30;
        enemy.mesh.position.x = LANES[Math.floor(Math.random() * LANES.length)];
      }

      // Collision check
      if (
        Math.abs(enemy.mesh.position.x - playerX) < 1.55 &&
        Math.abs(enemy.mesh.position.z - playerZ) < 3.4
      ) {
        cameraShake = 0.45;
        currentSpeed *= 0.6;
        AudioManager.playCrash();
        enemy.mesh.position.z = -130;
        enemy.mesh.position.x = LANES[Math.floor(Math.random() * LANES.length)];
        showToast('💥 Crash!');
      }
    }

    // Update obstacles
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
        cameraShake = 0.5;
        currentSpeed *= 0.55;
        AudioManager.playCrash();
        obs.position.z = -120;
        showToast('🚧 Obstacle hit!');
      }
    }

    // Update boost pickups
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

    // Update 3D coins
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

    // Camera follow + FOV boost + shake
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

    // HUD & Audio
    const kmh = Math.round(currentSpeed * 4.2);
    document.getElementById('hud-speed').textContent = `${kmh} km/h`;
    AudioManager.updateEngineSpeed(currentSpeed / 40);

    // Level timer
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

    // Steering
    let steerInput = 0;
    if (keys['ArrowLeft'] || keys['KeyA']) steerInput -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) steerInput += 1;

    if (pointerDown) {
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

    // Boss movement
    if (bossCar) {
      bossCar.position.x += bossDir * 6.5 * dt;
      if (bossCar.position.x > ROAD_HALF_WIDTH - 1.5) bossDir = -1;
      if (bossCar.position.x < -ROAD_HALF_WIDTH + 1.5) bossDir = 1;
      spinWheels(bossCar, 30 * dt);
    }

    // Bullets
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
  }

  // ---- UI & SCREENS ----
  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    if (screens[name]) screens[name].classList.add('active');
  }

  function updateMenuUI() {
    document.getElementById('menu-coins').textContent = `💰 ${Currency.getCoins()} Coins`;
    document.getElementById('menu-level').textContent = `Level ${LevelManager.currentLevel}`;
  }

  function renderGarage() {
    document.getElementById('garage-coins').textContent = `💰 ${Currency.getCoins()} Coins`;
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

    document.getElementById('btn-settings').addEventListener('click', () => {
      const muted = AudioManager.toggleMute();
      showToast(muted ? '🔇 Sound Muted' : '🔊 Sound Enabled');
    });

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

    document.getElementById('btn-next-level').addEventListener('click', () => {
      if (LevelManager.isBossLevel()) startBossLevel();
      else startRace();
    });

    document.getElementById('btn-menu-from-lc').addEventListener('click', () => {
      gameMode = 'menu';
      clearEntities();
      applyMapTheme(LevelManager.getCurrentMap());
      spawnPlayerCar();
      updateMenuUI();
      showScreen('menu');
    });

    document.getElementById('btn-boss-continue').addEventListener('click', () => {
      gameMode = 'menu';
      clearEntities();
      applyMapTheme(LevelManager.getCurrentMap());
      spawnPlayerCar();
      updateMenuUI();
      showScreen('menu');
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

  // Boot
  window.addEventListener('DOMContentLoaded', init);
})();
