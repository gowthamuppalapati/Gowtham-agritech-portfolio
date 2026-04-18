/* ============================================================
   THREE-BG.JS — Precision Agriculture 3D Background
   Camera: Ground-level horizon view (fills full screen)
   ============================================================ */
(function () {
  const canvas = document.getElementById('three-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();

  // ── Camera: ground-level, looking toward the horizon ──
  // This makes the grid fill the ENTIRE screen (bottom=near, top=horizon)
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 3.5, 28);
  camera.lookAt(0, 1.5, -80);

  // ══════════════════════════════════════════════════
  //  1. FARM FIELD GRID  (y = 0, fills full viewport)
  // ══════════════════════════════════════════════════
  const fieldGroup = new THREE.Group();
  scene.add(fieldGroup);

  // Wide grid so edges are off-screen — deep perspective effect
  const grid1 = new THREE.GridHelper(280, 55, 0x1a3a08, 0x0d1f03);
  grid1.material.transparent = true;
  grid1.material.opacity = 0.75;
  grid1.position.y = 0;
  fieldGroup.add(grid1);

  // Secondary grid (field sub-divisions)
  const grid2 = new THREE.GridHelper(280, 14, 0x2d5010, 0x162808);
  grid2.material.transparent = true;
  grid2.material.opacity = 0.45;
  grid2.position.y = 0.01;
  fieldGroup.add(grid2);

  // ══════════════════════════════════════════════════
  //  2. CROP ROW PARTICLES (lanes extending into scene)
  // ══════════════════════════════════════════════════
  const CROP_COUNT  = 5000;
  const LANES       = 30;
  const LANE_SPACE  = 4.5;
  const DEPTH_START = -90;   // far end (toward horizon)
  const DEPTH_END   = 22;    // near end (toward camera)

  const cropGeo   = new THREE.BufferGeometry();
  const cropPos   = new Float32Array(CROP_COUNT * 3);
  const cropCol   = new Float32Array(CROP_COUNT * 3);
  const cropSizes = new Float32Array(CROP_COUNT);

  for (let i = 0; i < CROP_COUNT; i++) {
    const lane  = (i % LANES) - LANES / 2;
    const depth = DEPTH_START + Math.random() * (DEPTH_END - DEPTH_START);

    cropPos[i * 3]     = lane * LANE_SPACE + (Math.random() - 0.5) * 0.8;
    cropPos[i * 3 + 1] = 0.1 + Math.random() * 1.8;   // plant height
    cropPos[i * 3 + 2] = depth;

    const g = 0.3 + Math.random() * 0.5;
    cropCol[i * 3]     = g * 0.15;
    cropCol[i * 3 + 1] = g;
    cropCol[i * 3 + 2] = g * 0.05;

    // Distant crops appear smaller (manual LOD)
    const distFactor = 1 - Math.abs(depth) / 100;
    cropSizes[i] = Math.max(0.15, (0.3 + Math.random() * 0.5) * distFactor);
  }

  cropGeo.setAttribute('position', new THREE.BufferAttribute(cropPos, 3));
  cropGeo.setAttribute('color',    new THREE.BufferAttribute(cropCol, 3));
  cropGeo.setAttribute('size',     new THREE.BufferAttribute(cropSizes, 1));

  const cropMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float size;
      varying vec3 vColor;
      uniform float uTime;
      void main() {
        vColor = color;
        vec3 pos = position;
        float sway = sin(uTime * 0.7 + pos.x * 0.3 + pos.z * 0.1) * 0.15;
        pos.x += sway;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * (180.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, d) * 0.9);
      }
    `,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  scene.add(new THREE.Points(cropGeo, cropMat));

  // ══════════════════════════════════════════════════
  //  3. IoT SENSOR NODES  (sides of field, varying depth)
  // ══════════════════════════════════════════════════
  const SENSORS = [
    { pos: [-18,  0,   0] },
    { pos: [ 22,  0,  -8] },
    { pos: [-24,  0, -20] },
    { pos: [ 16,  0, -30] },
    { pos: [-14,  0, -45] },
    { pos: [ 28,  0, -18] },
    { pos: [ -9,  0, -60] },
    { pos: [ 20,  0, -55] },
  ];

  const sensorGroup = new THREE.Group();
  scene.add(sensorGroup);
  const pulseRings = [];

  SENSORS.forEach(({ pos }, idx) => {
    const [x, y, z] = pos;

    // Node sphere
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a })
    );
    node.position.set(x, y, z);
    sensorGroup.add(node);

    // Antenna pole
    const antGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x, y + 4, z)
    ]);
    sensorGroup.add(new THREE.Line(antGeo,
      new THREE.LineBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.55 })
    ));

    // Antenna tip
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    tip.position.set(x, y + 4, z);
    sensorGroup.add(tip);

    // Ground pulse ring
    const ringA = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.6, 18),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ringA.position.set(x, y + 0.02, z);
    ringA.rotation.x = -Math.PI / 2;
    sensorGroup.add(ringA);
    pulseRings.push({ mesh: ringA, phase: (idx / SENSORS.length) * Math.PI * 2 });

    const ringB = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.1, 18),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
    );
    ringB.position.set(x, y + 0.03, z);
    ringB.rotation.x = -Math.PI / 2;
    sensorGroup.add(ringB);
    pulseRings.push({ mesh: ringB, phase: (idx / SENSORS.length) * Math.PI * 2 + 1 });
  });

  // ══════════════════════════════════════════════════
  //  4. DATA NETWORK — connection lines + moving packets
  // ══════════════════════════════════════════════════
  const HUB = new THREE.Vector3(0, 5, -10); // relay hub floats in air
  const lineGroup = new THREE.Group();
  scene.add(lineGroup);
  const pulseDots = [];

  SENSORS.forEach(({ pos }) => {
    const from = new THREE.Vector3(pos[0], pos[1] + 4, pos[2]); // antenna tip
    lineGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([from, HUB]),
      new THREE.LineBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.1 })
    ));
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true })
    );
    scene.add(dot);
    pulseDots.push({ mesh: dot, from: from.clone(), to: HUB.clone(), phase: Math.random() * Math.PI * 2 });
  });

  // Hub node
  const hubMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0xc8e64a, wireframe: true, transparent: true, opacity: 0.8 })
  );
  hubMesh.position.copy(HUB);
  scene.add(hubMesh);

  // ══════════════════════════════════════════════════
  //  5. AGRICULTURAL DRONE  (flies overhead)
  // ══════════════════════════════════════════════════
  const droneGroup = new THREE.Group();
  scene.add(droneGroup);

  droneGroup.add(new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.25, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xdddddd, wireframe: true, transparent: true, opacity: 0.5 })
  ));

  const ARM_OFFSETS = [[-1.3,0,-1.3],[1.3,0,-1.3],[-1.3,0,1.3],[1.3,0,1.3]];
  const propellers  = [];
  const droneLineMat = new THREE.LineBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.65 });
  const propMat      = new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.75 });

  ARM_OFFSETS.forEach(([ax, ay, az]) => {
    droneGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0), new THREE.Vector3(ax,ay,az)]),
      droneLineMat
    ));
    const prop = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 16), propMat.clone());
    prop.position.set(ax, ay, az);
    droneGroup.add(prop);
    propellers.push(prop);
  });

  // Camera pod + scan cone
  const pod = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xc8e64a }));
  pod.position.y = -0.3;
  droneGroup.add(pod);

  droneGroup.add(Object.assign(
    new THREE.Mesh(
      new THREE.ConeGeometry(2, 5, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.03, wireframe: true, side: THREE.DoubleSide })
    ),
    { position: new THREE.Vector3(0, -2.8, 0), rotation: { x: Math.PI } }
  ));

  droneGroup.position.set(6, 10, 0);

  // ══════════════════════════════════════════════════
  //  6. SATELLITE  (orbit in the sky / upper screen)
  // ══════════════════════════════════════════════════
  const ORBIT_R    = 45;
  const ORBIT_TILT = Math.PI / 5;

  const orbitPts = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    orbitPts.push(new THREE.Vector3(
      ORBIT_R * Math.cos(a),
      ORBIT_R * Math.sin(a) * Math.sin(ORBIT_TILT) + 10,
      ORBIT_R * Math.sin(a) * Math.cos(ORBIT_TILT) - 30
    ));
  }
  scene.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(orbitPts),
    new THREE.LineBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.07 })
  ));

  const satGroup = new THREE.Group();
  satGroup.add(new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.38, 0.38),
    new THREE.MeshBasicMaterial({ color: 0xc8e64a, wireframe: true, transparent: true, opacity: 0.75 })
  ));
  [-1.4, 1.4].forEach(px => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xc8e64a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    p.position.x = px;
    satGroup.add(p);
  });
  scene.add(satGroup);

  // ══════════════════════════════════════════════════
  //  7. ATMOSPHERIC PARTICLES  (fills upper screen)
  // ══════════════════════════════════════════════════
  const ATM = 800;
  const atmPos = new Float32Array(ATM * 3);
  for (let i = 0; i < ATM; i++) {
    atmPos[i*3]   = (Math.random() - 0.5) * 120;
    atmPos[i*3+1] = Math.random() * 25;          // sky particles
    atmPos[i*3+2] = (Math.random() - 0.5) * 120;
  }
  const atmGeo = new THREE.BufferGeometry();
  atmGeo.setAttribute('position', new THREE.BufferAttribute(atmPos, 3));
  scene.add(new THREE.Points(atmGeo,
    new THREE.PointsMaterial({ color: 0xc8e64a, size: 0.06, transparent: true, opacity: 0.22 })
  ));

  // ══════════════════════════════════════════════════
  //  MOUSE & SCROLL
  // ══════════════════════════════════════════════════
  const mouse = { x: 0, y: 0 };
  document.addEventListener('mousemove', e => {
    mouse.x = (e.clientX / window.innerWidth)  * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });
  let scrollY = 0;
  window.addEventListener('scroll', () => { scrollY = window.scrollY; });

  // ══════════════════════════════════════════════════
  //  ANIMATION LOOP
  // ══════════════════════════════════════════════════
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    cropMat.uniforms.uTime.value = t;

    // Drone figure-8 overhead
    const dt = t * 0.1;
    droneGroup.position.x = Math.sin(dt) * 24;
    droneGroup.position.z = Math.sin(dt * 2) * 14 - 10;
    droneGroup.position.y = 9 + Math.sin(dt * 1.6) * 1.2;
    droneGroup.rotation.y = -Math.atan2(Math.cos(dt) * 24, Math.cos(dt*2) * 28);
    propellers.forEach((p, i) => { p.rotation.y = t * 14 + i * 1.5; });

    // Pulse rings expand & fade
    pulseRings.forEach(({ mesh, phase }) => {
      const p = Math.sin(t * 1.6 + phase) * 0.5 + 0.5;
      mesh.scale.set(1 + p * 1.4, 1 + p * 1.4, 1);
      mesh.material.opacity = 0.5 * (1 - p * 0.9);
    });

    // Hub spin
    hubMesh.rotation.y = t * 0.6;
    hubMesh.rotation.x = t * 0.35;

    // Data packets travel sensor → hub
    pulseDots.forEach(({ mesh, from, to, phase }) => {
      const prog = Math.sin(t * 1.3 + phase) * 0.5 + 0.5;
      mesh.position.lerpVectors(from, to, prog);
      mesh.material.opacity = Math.sin(prog * Math.PI) * 0.9;
    });

    // Satellite orbit
    const st = t * 0.06;
    satGroup.position.x = ORBIT_R * Math.cos(st);
    satGroup.position.y = ORBIT_R * Math.sin(st) * Math.sin(ORBIT_TILT) + 10;
    satGroup.position.z = ORBIT_R * Math.sin(st) * Math.cos(ORBIT_TILT) - 30;
    satGroup.rotation.y = st + Math.PI / 2;

    // Subtle scroll parallax (field moves slightly as user scrolls)
    fieldGroup.position.z = scrollY * 0.018;
    sensorGroup.position.z = scrollY * 0.01;
    lineGroup.position.z   = scrollY * 0.01;

    // Camera gentle mouse parallax (keeps looking at horizon)
    camera.position.x += (mouse.x * 4 - camera.position.x) * 0.01;
    camera.position.y += (mouse.y * 1.2 + 3.5 - camera.position.y) * 0.01;
    camera.lookAt(0, 1.5, -80);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
