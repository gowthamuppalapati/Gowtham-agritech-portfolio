/* ============================================================
   DAIRYOS-FARM-3D.JS — Stylized low-poly 3D farm scene
   Zone 1: Barn — free-stall barn (~55 cows), ceiling antennas,
           RFID readers, feed stations, monitoring cameras.
           2 featured cows each carry a live floating dashboard
           (rumination, temperature, feed, camera status).
   Zone 2: Milking Parlour — 1 featured cow waiting at the RFID
           gate (past sessions, trend, yield) + 1 featured cow
           actively being milked (live session progress) — each
           with its own floating dashboard.
   Zone 3: Pasture — 6 featured cows grazing inside a virtual
           fence, sharing one combined group dashboard panel
           (location + distance-to-fence per cow).
   Camera auto-cuts between the Farm (barn+parlour) and Pasture.
   ============================================================ */
(function () {
  const canvas = document.getElementById('canvas-startup');
  if (!canvas) return;
  const label = document.querySelector('.sp-canvas-label');

  const ACCENT      = 0xc8e64a;
  const COW_BODY    = 0xd8c6a8;
  const COW_DARK    = 0x8a7256;
  const TAG_YELLOW  = 0xe6c84a;
  const DIRT        = 0x1a1610;
  const DIRT_GRID   = 0x3a2f1a;
  const DIRT_GRID2  = 0x241d10;
  const GRASS       = 0x0d1f03;
  const GRASS_GRID  = 0x2d5010;
  const GRASS_GRID2 = 0x1a3a08;

  const lerp = (a, b, t) => a + (b - a) * t;
  function smoothstep(e0, e1, x) {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function distToRect(x, z, r) {
    return Math.min(x - r.xmin, r.xmax - x, z - r.zmin, r.zmax - z);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  // ══════════════════════════════════════════════════
  //  GROUND — barn/yard (dirt) + pasture (grass)
  // ══════════════════════════════════════════════════
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(80, 46), new THREE.MeshBasicMaterial({ color: DIRT }));
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(-15, -0.01, 0);
  scene.add(yard);
  const yardGrid = new THREE.GridHelper(80, 26, DIRT_GRID, DIRT_GRID2);
  yardGrid.position.set(-15, 0, 0);
  scene.add(yardGrid);

  const pasture = new THREE.Mesh(new THREE.PlaneGeometry(90, 68), new THREE.MeshBasicMaterial({ color: GRASS }));
  pasture.rotation.x = -Math.PI / 2;
  pasture.position.set(58, -0.01, 0);
  scene.add(pasture);
  const pastureGrid = new THREE.GridHelper(90, 24, GRASS_GRID, GRASS_GRID2);
  pastureGrid.position.set(58, 0, 0);
  scene.add(pastureGrid);

  const tuftMat = new THREE.MeshBasicMaterial({ color: 0x3d6a1a });
  for (let i = 0; i < 26; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 5), tuftMat);
    tuft.position.set(20 + Math.random() * 74, 0.18, (Math.random() - 0.5) * 60);
    tuft.rotation.y = Math.random() * Math.PI;
    scene.add(tuft);
  }

  // ══════════════════════════════════════════════════
  //  SHARED LABEL/PANEL HELPERS
  // ══════════════════════════════════════════════════
  function labelSprite(text, w, h, fontPx) {
    const cnv = document.createElement('canvas');
    cnv.width = w; cnv.height = h;
    const c = cnv.getContext('2d');
    c.fillStyle = 'rgba(5,8,3,0.65)'; c.fillRect(2, 2, w - 4, h - 4);
    c.strokeStyle = 'rgba(200,230,74,0.85)'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = '#c8e64a'; c.beginPath(); c.arc(h / 2, h / 2, h * 0.14, 0, Math.PI * 2); c.fill();
    c.font = `bold ${fontPx}px JetBrains Mono, monospace`; c.fillStyle = '#eaf5c0'; c.textAlign = 'left';
    c.fillText(text, h * 0.85, h * 0.64);
    const tex = new THREE.CanvasTexture(cnv);
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  }

  function labelSpriteAdd(parent, x, y, z, text) {
    const cnv = document.createElement('canvas');
    cnv.width = 256; cnv.height = 48;
    const c = cnv.getContext('2d');
    c.font = '20px JetBrains Mono, monospace';
    c.fillStyle = 'rgba(200,230,74,0.85)';
    c.textAlign = 'center';
    c.fillText(text, 128, 30);
    const tex = new THREE.CanvasTexture(cnv);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.scale.set(4.2, 0.8, 1);
    sprite.position.set(x, y, z);
    (parent.isGroup ? parent : scene).add(sprite);
  }

  // Live floating dashboard panels — a canvas texture + sprite whose
  // content is refreshed a few times a second by `draw(ctx, w, h)`.
  const livePanels = [];
  function createLivePanel(w, h, scaleW, scaleH, draw) {
    const cnv = document.createElement('canvas');
    cnv.width = w; cnv.height = h;
    const ctx = cnv.getContext('2d');
    const tex = new THREE.CanvasTexture(cnv);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.scale.set(scaleW, scaleH, 1);
    livePanels.push({ ctx, w, h, tex, draw });
    return sprite;
  }
  function panelFrame(ctx, w, h, accent) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(4,6,3,0.82)'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent || 'rgba(200,230,74,0.9)'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, w - 4, h - 4);
  }

  // ══════════════════════════════════════════════════
  //  COW BUILDER — full detail on every cow: IoT collar,
  //  RFID ear tag, floating live tracker badge
  // ══════════════════════════════════════════════════
  const bodyMat   = new THREE.MeshBasicMaterial({ color: COW_BODY });
  const darkMat   = new THREE.MeshBasicMaterial({ color: COW_DARK });
  const accentMat = new THREE.MeshBasicMaterial({ color: ACCENT });
  const podMat    = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const tagMat    = new THREE.MeshBasicMaterial({ color: TAG_YELLOW });

  const NECK_TILT  = 0.95;
  const HEAD_PIVOT = new THREE.Vector3(0, 1.28, 1.3);

  function createCow(idNum) {
    const cow = new THREE.Group();

    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), bodyMat);
    torso.scale.set(0.55, 0.48, 1.55);
    torso.position.y = 1.1;
    cow.add(torso);

    const legDefs = [[-0.28, -1.0], [0.28, -1.0], [-0.28, 0.75], [0.28, 0.75]];
    const legs = legDefs.map(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.95, 6), darkMat);
      leg.position.set(x, 0.47, z);
      cow.add(leg);
      return leg;
    });

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 4), darkMat);
    tail.position.set(0, 1.0, -1.5);
    tail.rotation.x = 0.5;
    cow.add(tail);

    for (let i = 0; i < 2; i++) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), darkMat);
      patch.scale.set(1, 0.4, 0.7);
      patch.position.set((Math.random() - 0.5) * 0.7, 1.32, (Math.random() - 0.5) * 1.9);
      cow.add(patch);
    }

    const headGroup = new THREE.Group();
    headGroup.position.copy(HEAD_PIVOT);
    cow.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.6, 8), bodyMat);
    neck.position.set(0, 0.10, 0.25);
    neck.rotation.x = NECK_TILT;
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 9, 7), bodyMat);
    head.scale.set(1, 0.92, 1.05);
    head.position.set(0, 0.38, 0.75);
    headGroup.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), darkMat);
    snout.scale.set(1, 0.7, 0.85);
    snout.position.set(0, 0.22, 1.06);
    headGroup.add(snout);

    [-1, 1].forEach(side => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.07, 6), bodyMat);
      ear.rotation.z = side * Math.PI / 2.2;
      ear.position.set(side * 0.33, 0.50, 0.68);
      headGroup.add(ear);
    });

    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.02), tagMat);
    tag.position.set(0.38, 0.28, 0.65);
    headGroup.add(tag);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 16), accentMat);
    collar.position.set(0, 0.14, 0.32);
    collar.rotation.x = Math.PI / 2 - NECK_TILT;
    headGroup.add(collar);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.09), podMat);
    pod.position.set(0, 0.0, 0.55);
    pod.rotation.x = Math.PI / 2 - NECK_TILT;
    headGroup.add(pod);

    const podLight = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), accentMat);
    podLight.position.set(0, 0.0, 0.63);
    headGroup.add(podLight);

    const tracker = labelSprite('#' + idNum, 176, 56, 22);
    tracker.scale.set(1.9, 0.6, 1);
    tracker.position.set(0, 2.65, 0.4);
    cow.add(tracker);

    cow.userData = {
      id: idNum, legs, tail, podLight, headGroup,
      walkPhase: Math.random() * Math.PI * 2,
      idlePhase: Math.random() * Math.PI * 2,
      grazePhase: Math.random() * Math.PI * 2,
      role: 'idle', featured: false, seed: Math.random() * 1000,
    };
    return cow;
  }

  // ══════════════════════════════════════════════════
  //  BARN — free-stall structure: two rows facing a
  //  central service aisle (antennas, feed, cameras)
  // ══════════════════════════════════════════════════
  const barnMat = new THREE.MeshBasicMaterial({ color: 0x2e2e2e, transparent: true, opacity: 0.9 });
  const postMat = new THREE.MeshBasicMaterial({ color: 0x555555 });
  const feedMat = new THREE.MeshBasicMaterial({ color: 0x9a7a2e });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(44, 0.25, 22), barnMat);
  roof.position.set(-25, 6.6, 0);
  scene.add(roof);

  for (let x = -44; x <= -6; x += 6) {
    [-9.8, 9.8].forEach(z => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.5, 6), postMat);
      post.position.set(x, 3.3, z);
      scene.add(post);
    });
  }
  labelSpriteAdd(scene, -25, 7.6, 0, 'FREE-STALL BARN — ~55 COWS');

  [-38, -26, -14].forEach(x => {
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), postMat);
    mount.position.set(x, 6.0, 0);
    scene.add(mount);
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), accentMat);
    node.position.set(x, 5.4, 0);
    scene.add(node);
  });

  [-36, -24, -12].forEach(x => {
    const trough = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1), feedMat);
    trough.position.set(x, 0.25, 0.3);
    scene.add(trough);
    const feed = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.35, 8), new THREE.MeshBasicMaterial({ color: 0xc9a94a }));
    feed.position.set(x, 0.55, 0.3);
    scene.add(feed);
  });

  function createCameraProp(x, z, rotY) {
    const grp = new THREE.Group();
    grp.position.set(x, 5.6, z);
    grp.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.42), new THREE.MeshBasicMaterial({ color: 0x1c1c1c }));
    grp.add(body);
    const lens = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), accentMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.3);
    grp.add(lens);
    scene.add(grp);
    return lens;
  }
  const cameraLenses = [createCameraProp(-40, 9.6, Math.PI), createCameraProp(-10, -9.6, 0)];

  // ── Barn dashboard panel: rumination / temperature / feed / camera ──
  function drawBarnPanel(ctx, w, h, cow, t) {
    panelFrame(ctx, w, h);
    const seed = cow.userData.seed;
    ctx.fillStyle = '#c8e64a'; ctx.font = 'bold 20px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('#' + cow.userData.id + ' · BARN', 12, 26);
    ctx.strokeStyle = 'rgba(200,230,74,0.2)'; ctx.beginPath(); ctx.moveTo(8, 34); ctx.lineTo(w - 8, 34); ctx.stroke();
    const rumination = (42 + Math.sin(t * 0.2 + seed) * 5).toFixed(0);
    const temp = (38.4 + Math.sin(t * 0.15 + seed) * 0.3).toFixed(1);
    ctx.font = '16px JetBrains Mono, monospace'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Rumination: ' + rumination + ' min/hr', 12, 58);
    ctx.fillText('Temperature: ' + temp + '°C', 12, 82);
    ctx.fillText('Feed activity: Normal', 12, 106);
    ctx.fillStyle = 'rgba(200,230,74,0.75)';
    ctx.fillText('Camera: behavior nominal', 12, 130);
  }

  // ── Barn cow rows ──
  const cows = [];
  const cowGroup = new THREE.Group();
  scene.add(cowGroup);
  let cowId = 700;

  function placeCow(x, z, faceY, opts) {
    opts = opts || {};
    const cow = createCow(opts.id || ++cowId);
    cow.position.set(x, 0, z);
    cow.rotation.y = faceY;
    cow.userData.role = opts.role || 'idle';
    if (opts.resting) { cow.scale.y = 0.6; cow.userData.resting = true; }
    if (opts.featured) {
      cow.userData.featured = true;
      const panel = createLivePanel(340, 150, 3.1, 1.35, (ctx, w, h, t) => drawBarnPanel(ctx, w, h, cow, t));
      panel.position.set(0, 3.7, 0.4);
      cow.add(panel);
    }
    cowGroup.add(cow);
    cows.push(cow);
    return cow;
  }

  const ROW_STEP = 1.8;
  for (let i = 0, x = -43; x <= -7; x += ROW_STEP, i++) {
    placeCow(x, 8.6, 0, { role: 'idle', resting: i % 3 === 1, featured: i === 8, id: i === 8 ? 841 : undefined });
  }
  for (let i = 0, x = -43; x <= -7; x += ROW_STEP, i++) {
    placeCow(x, -8.6, Math.PI, { role: 'idle', resting: i % 3 === 2, featured: i === 10, id: i === 10 ? 842 : undefined });
  }

  // ══════════════════════════════════════════════════
  //  MILKING PARLOUR — sits where the barn ends
  // ══════════════════════════════════════════════════
  const parlourGroup = new THREE.Group();
  parlourGroup.position.set(4, 0, 0);
  scene.add(parlourGroup);

  const parlourMat = new THREE.MeshBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.85 });
  const parlourLineMat = new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.5 });

  const pRoof = new THREE.Mesh(new THREE.BoxGeometry(11, 0.15, 5), parlourMat);
  pRoof.position.set(0, 3.2, 0);
  parlourGroup.add(pRoof);

  for (let i = -2; i <= 2; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), postMat);
    post.position.set(i * 2, 1.6, -2.2);
    parlourGroup.add(post);
    if (i < 2) {
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 3.5), new THREE.MeshBasicMaterial({ color: 0x2a2a2a }));
      divider.position.set(i * 2 + 1, 0.9, 0);
      parlourGroup.add(divider);
    }
  }

  const controlBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.4), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
  controlBox.position.set(-6.2, 0.9, -2.4);
  parlourGroup.add(controlBox);
  const controlLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), accentMat);
  controlLight.position.set(-6.2, 1.25, -2.2);
  parlourGroup.add(controlLight);

  const pipePts = [];
  for (let i = -5; i <= 5; i += 0.5) pipePts.push(new THREE.Vector3(i, 2.3, -2.3));
  parlourGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pipePts), parlourLineMat));

  labelSpriteAdd(parlourGroup, 0, 2.4, 0, 'MILKING PARLOUR');

  // ── Parlour cows: 1 waiting at the gate, 1 actively being milked ──
  const SESSION_DURATION = 40;

  function drawWaitPanel(ctx, w, h, cow) {
    panelFrame(ctx, w, h);
    const seed = cow.userData.seed;
    ctx.fillStyle = '#c8e64a'; ctx.font = 'bold 20px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('#' + cow.userData.id + ' · WAITING', 12, 26);
    ctx.strokeStyle = 'rgba(200,230,74,0.2)'; ctx.beginPath(); ctx.moveTo(8, 34); ctx.lineTo(w - 8, 34); ctx.stroke();
    const avg = (23.2 + Math.cos(seed) * 2).toFixed(1);
    const up = Math.sin(seed) > 0;
    const lastHour = 5 + (Math.floor(seed) % 3);
    ctx.font = '16px JetBrains Mono, monospace'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Past sessions: 214', 12, 58);
    ctx.fillText('Last session: 0' + lastHour + ':12 AM', 12, 82);
    ctx.fillStyle = up ? '#4ae64a' : '#ffb340';
    ctx.fillText('Trend: ' + (up ? '↑ above avg' : '↓ below avg'), 12, 106);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('7-day yield avg: ' + avg + ' L', 12, 130);
  }

  function drawMilkingPanel(ctx, w, h, cow, t) {
    panelFrame(ctx, w, h, 'rgba(255,179,64,0.9)');
    const sessionT = (t % SESSION_DURATION) / SESSION_DURATION;
    const liters = (sessionT * 24).toFixed(1);
    const flow = (1.8 + Math.sin(t * 2) * 0.3).toFixed(1);
    const elapsed = Math.floor(t % SESSION_DURATION);
    ctx.fillStyle = '#ffb340'; ctx.font = 'bold 20px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('#' + cow.userData.id + ' · MILKING', 12, 26);
    ctx.strokeStyle = 'rgba(255,179,64,0.25)'; ctx.beginPath(); ctx.moveTo(8, 34); ctx.lineTo(w - 8, 34); ctx.stroke();
    ctx.font = '16px JetBrains Mono, monospace'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('● Live: ' + liters + ' L this session', 12, 58);
    ctx.fillText('Flow rate: ' + flow + ' L/min', 12, 82);
    ctx.fillText('Elapsed: ' + elapsed + 's', 12, 106);
    ctx.fillStyle = 'rgba(255,179,64,0.85)';
    ctx.fillText('Session in progress…', 12, 130);
  }

  const waitCow = createCow(845);
  waitCow.position.set(-2.5, 0, 1.2);
  waitCow.rotation.y = Math.PI / 2;
  waitCow.userData.role = 'waiting';
  waitCow.userData.featured = true;
  const waitPanel = createLivePanel(340, 150, 3.1, 1.35, (ctx, w, h) => drawWaitPanel(ctx, w, h, waitCow));
  waitPanel.position.set(0, 3.7, 0.4);
  waitCow.add(waitPanel);
  cowGroup.add(waitCow);
  cows.push(waitCow);

  const milkCow = createCow(846);
  milkCow.position.set(4, 0, -0.4);
  milkCow.rotation.y = Math.PI;
  milkCow.userData.role = 'milking';
  milkCow.userData.featured = true;
  const milkPanel = createLivePanel(340, 150, 3.1, 1.35, (ctx, w, h, t) => drawMilkingPanel(ctx, w, h, milkCow, t));
  milkPanel.position.set(0, 3.7, 0.4);
  milkCow.add(milkPanel);
  cowGroup.add(milkCow);
  cows.push(milkCow);

  // ══════════════════════════════════════════════════
  //  RFID READERS — barn entry, parlour entry/exit,
  //  pasture gate
  // ══════════════════════════════════════════════════
  const readerGroup = new THREE.Group();
  scene.add(readerGroup);
  const pulseRings = [];

  const READER_POINTS = [
    { pos: [-45, 0], label: 'BARN ENTRY · RFID' },
    { pos: [-4, 0],  label: 'PARLOUR ENTRY · RFID' },
    { pos: [10, 2],  label: 'PARLOUR EXIT · RFID' },
    { pos: [16, 1],  label: 'PASTURE GATE · RFID' },
  ];

  READER_POINTS.forEach(({ pos, label: lbl }, idx) => {
    const [x, z] = pos;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), postMat);
    pole.position.set(x, 1.5, z);
    readerGroup.add(pole);

    const antenna = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), accentMat);
    antenna.position.set(x, 3.1, z);
    readerGroup.add(antenna);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    tip.position.set(x, 3.45, z);
    readerGroup.add(tip);

    [[0.4, 0.6, 0.5], [0.9, 1.1, 0.22]].forEach(([ri, ro, op]) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(ri, ro, 20),
        new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: op, side: THREE.DoubleSide })
      );
      ring.position.set(x, 0.02, z);
      ring.rotation.x = -Math.PI / 2;
      readerGroup.add(ring);
      pulseRings.push({ mesh: ring, phase: (idx / READER_POINTS.length) * Math.PI * 2 });
    });

    labelSpriteAdd(readerGroup, x, 3.9, z, lbl);
  });

  // ══════════════════════════════════════════════════
  //  PASTURE — 6 featured grazing cows + virtual fence
  // ══════════════════════════════════════════════════
  const FENCE = { xmin: 22, xmax: 86, zmin: -26, zmax: 26 };
  const grazeSpots = [
    [30, 10], [40, -14], [50, 16], [58, -6], [66, 12],
    [74, -16], [34, -4], [46, 6], [62, 2], [78, 4],
  ];
  const pastureFeatured = [];
  grazeSpots.forEach((pos, i) => {
    const featured = i < 6;
    const cow = createCow(featured ? 848 + i : ++cowId);
    cow.position.set(pos[0], 0, pos[1]);
    cow.rotation.y = Math.random() * Math.PI * 2;
    cow.userData.role = 'grazing';
    cow.userData.driftBase = new THREE.Vector3(pos[0], 0, pos[1]);
    cow.userData.featured = featured;
    if (featured) pastureFeatured.push(cow);
    if (i === 4) cow.userData.wanders = true; // demos a boundary alert
    cowGroup.add(cow);
    cows.push(cow);
  });

  // Fence line — perimeter points, revealed + animated once pasture is active
  const fencePts = [];
  const corners = [[FENCE.xmin, FENCE.zmin], [FENCE.xmax, FENCE.zmin], [FENCE.xmax, FENCE.zmax], [FENCE.xmin, FENCE.zmax], [FENCE.xmin, FENCE.zmin]];
  for (let i = 0; i < corners.length - 1; i++) {
    const [x1, z1] = corners[i], [x2, z2] = corners[i + 1];
    const steps = 24;
    for (let s = 0; s <= steps; s++) fencePts.push(new THREE.Vector3(lerp(x1, x2, s / steps), 1.1, lerp(z1, z2, s / steps)));
  }
  const fenceGeo = new THREE.BufferGeometry().setFromPoints(fencePts);
  const fenceMat = new THREE.LineDashedMaterial({ color: ACCENT, dashSize: 1.2, gapSize: 0.7, transparent: true, opacity: 0 });
  const fenceLine = new THREE.Line(fenceGeo, fenceMat);
  fenceLine.computeLineDistances();
  scene.add(fenceLine);

  corners.slice(0, 4).forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), accentMat);
    post.position.set(x, 0.6, z);
    scene.add(post);
  });
  labelSpriteAdd(scene, 54, 27.5, 0, 'VIRTUAL FENCE — GRAZING BOUNDARY');

  const fenceAlert = labelSprite('⚠ NEAR BOUNDARY', 240, 56, 20);
  fenceAlert.scale.set(2.6, 0.6, 1);
  fenceAlert.visible = false;
  scene.add(fenceAlert);

  // ── Pasture group dashboard — ONE shared panel for all 6 ──
  function drawPastureGroupPanel(ctx, w, h) {
    panelFrame(ctx, w, h);
    ctx.fillStyle = '#c8e64a'; ctx.font = 'bold 18px JetBrains Mono, monospace'; ctx.textAlign = 'left';
    ctx.fillText('PASTURE GROUP — 6 TRACKED', 12, 24);
    ctx.strokeStyle = 'rgba(200,230,74,0.2)'; ctx.beginPath(); ctx.moveTo(8, 32); ctx.lineTo(w - 8, 32); ctx.stroke();
    const cols = 2, colW = (w - 24) / cols, rowH = 30;
    pastureFeatured.forEach((cow, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = 14 + col * colW, y = 56 + row * rowH;
      const dist = Math.max(0, distToRect(cow.position.x, cow.position.z, FENCE));
      const warn = cow.userData.nearFence;
      ctx.fillStyle = warn ? '#ffb340' : '#4ae64a';
      ctx.beginPath(); ctx.arc(x, y - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '14px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('#' + cow.userData.id + '  ' + dist.toFixed(0) + 'm to fence', x + 10, y);
    });
    ctx.fillStyle = 'rgba(200,230,74,0.55)'; ctx.font = '12px JetBrains Mono, monospace';
    ctx.fillText('All within virtual fence unless flagged', 12, h - 14);
  }
  const groupCenter = pastureFeatured.reduce((acc, c) => acc.add(c.position), new THREE.Vector3()).multiplyScalar(1 / pastureFeatured.length);
  const groupPanel = createLivePanel(360, 200, 4.6, 2.6, (ctx, w, h) => drawPastureGroupPanel(ctx, w, h));
  groupPanel.position.set(groupCenter.x, 5.0, groupCenter.z);
  scene.add(groupPanel);

  // ══════════════════════════════════════════════════
  //  CAMERA — auto-cuts between Farm (barn+parlour) and Pasture
  // ══════════════════════════════════════════════════
  const SHOTS = [
    { name: 'farm',    focus: [-16, 3, 0], radius: 28, height: 11, mode: 'orbit' },
    { name: 'pasture', focus: [54, 3, 0],  radius: 32, height: 12, mode: 'orbit' },
  ];
  const LABELS = {
    farm:    'FARM ZONE — BARN + MILKING PARLOUR · LIVE PER-COW DASHBOARDS',
    pasture: 'PASTURE ZONE — VIRTUAL FENCE ACTIVE · 6-COW GROUP DASHBOARD',
  };
  const HOLD  = [26, 26];
  const TRANS = 5;
  const SEGMENTS = (() => {
    let t0 = 0;
    return SHOTS.map((_, i) => {
      const holdEnd = t0 + HOLD[i];
      const transEnd = holdEnd + TRANS;
      const seg = { shot: i, holdEnd, transEnd, next: (i + 1) % SHOTS.length };
      t0 = transEnd;
      return seg;
    });
  })();
  const CYCLE = SEGMENTS[SEGMENTS.length - 1].transEnd;

  function angleFor(t) { return t * 0.06; }

  let currentZone = 'farm';
  let pastureEnteredAt = null;
  let lastPanelUpdate = 0;
  if (label) label.textContent = LABELS.farm;

  // ══════════════════════════════════════════════════
  //  ANIMATION LOOP
  // ══════════════════════════════════════════════════
  const clock = new THREE.Clock();
  let raf = null;

  function animate() {
    raf = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    cows.forEach(cow => {
      const { tail, podLight, headGroup, idlePhase, grazePhase, role } = cow.userData;
      tail.rotation.z = Math.sin(t * 1.2 + idlePhase) * 0.15;
      const blink = Math.sin(t * 2 + idlePhase) > 0.85;
      podLight.material.color.setHex(blink ? 0xffffff : ACCENT);

      if (role === 'grazing') {
        cow.position.y = Math.sin(t * 0.5 + idlePhase) * 0.01;
        headGroup.rotation.x = 0.26 + 0.16 * Math.sin(t * 0.35 + grazePhase);
        if (cow.userData.wanders && pastureEnteredAt != null) {
          const dt = Math.min(1, (t - pastureEnteredAt) / 20);
          const base = cow.userData.driftBase;
          cow.position.x = lerp(base.x, FENCE.xmax - 1.5, dt);
          cow.position.z = lerp(base.z, base.z + 4, dt);
        }
        cow.userData.nearFence = distToRect(cow.position.x, cow.position.z, FENCE) < 5;
      } else if (role === 'milking') {
        headGroup.rotation.x = 0.08 + 0.03 * Math.sin(t * 3);
      } else {
        cow.position.y = (cow.userData.resting ? 0 : Math.sin(t * 0.6 + idlePhase) * 0.015);
        headGroup.rotation.x = cow.userData.resting ? 0.15 : 0.04 * Math.sin(t * 0.8 + idlePhase);
      }
    });

    pulseRings.forEach(({ mesh, phase }) => {
      const p = (t * 0.5 + phase / (Math.PI * 2)) % 1;
      mesh.scale.set(1 + p * 2.2, 1 + p * 2.2, 1);
      mesh.material.opacity = 0.5 * (1 - p);
    });
    controlLight.material.color.setHex(Math.sin(t * 3) > 0 ? 0xffffff : ACCENT);
    cameraLenses.forEach((lens, i) => { lens.material.color.setHex(Math.sin(t * 1.5 + i) > 0.6 ? 0xffffff : ACCENT); });

    // Fence: fade/flow in once pasture zone is active
    if (currentZone === 'pasture') {
      if (pastureEnteredAt == null) pastureEnteredAt = t;
      const revealT = Math.min(1, (t - pastureEnteredAt) / 3);
      const anyWarn = pastureFeatured.some(c => c.userData.nearFence);
      fenceMat.opacity = 0.75 * revealT * (anyWarn ? (0.6 + 0.4 * Math.sin(t * 6)) : 1);
      fenceMat.dashOffset = -t * 0.6;
      const wanderer = cows.find(c => c.userData.wanders);
      if (wanderer && wanderer.userData.nearFence) {
        fenceAlert.visible = true;
        fenceAlert.position.set(wanderer.position.x, 3.4, wanderer.position.z);
      } else {
        fenceAlert.visible = false;
      }
    } else {
      pastureEnteredAt = null;
      fenceMat.opacity = 0;
      fenceAlert.visible = false;
    }

    if (t - lastPanelUpdate > 0.4) {
      lastPanelUpdate = t;
      livePanels.forEach(p => { p.draw(p.ctx, p.w, p.h, t); p.tex.needsUpdate = true; });
    }

    // ── Camera: cut between Farm and Pasture zones ──
    const cyclePos = t % CYCLE;
    const seg = SEGMENTS.find(s => cyclePos < s.transEnd) || SEGMENTS[0];
    const shotA = SHOTS[seg.shot];
    const shotB = SHOTS[seg.next];
    const blend = cyclePos > seg.holdEnd ? smoothstep(seg.holdEnd, seg.transEnd, cyclePos) : 0;

    const focusX = lerp(shotA.focus[0], shotB.focus[0], blend);
    const focusY = lerp(shotA.focus[1], shotB.focus[1], blend);
    const focusZ = lerp(shotA.focus[2], shotB.focus[2], blend);
    const radius = lerp(shotA.radius, shotB.radius, blend);
    const height = lerp(shotA.height, shotB.height, blend);
    const angle  = angleFor(t);

    camera.position.x = focusX + Math.sin(angle) * radius;
    camera.position.z = focusZ + Math.cos(angle) * radius;
    camera.position.y = height + Math.sin(t * 0.15) * 1.5;
    camera.lookAt(focusX, focusY, focusZ);

    const zoneNow = blend > 0.5 ? shotB.name : shotA.name;
    if (zoneNow !== currentZone) {
      currentZone = zoneNow;
      if (label) label.textContent = LABELS[zoneNow];
    }

    renderer.render(scene, camera);
  }

  let running = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !running) {
        running = true;
        resize();
        clock.start();
        animate();
      } else if (!entry.isIntersecting && running) {
        running = false;
        if (raf) cancelAnimationFrame(raf);
      }
    });
  }, { threshold: 0.15 });
  observer.observe(canvas);

  window.addEventListener('resize', resize);
  resize();
})();
