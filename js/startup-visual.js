(function () {
  const canvas = document.getElementById('canvas-startup');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const G = '#c8e64a', R = '#ff4040', O = '#ffb340', B = '#4ab4e6', P = '#9b6cf7';
  const T = 'rgba(255,255,255,0.85)', D = 'rgba(255,255,255,0.28)';

  let W, H, frame = 0;
  const CYCLE = 620;

  const SCENES = [
    { s:0,   e:100, n:'01', label:'IDENTIFICATION',    sub:'RFID ear tag — zero human input' },
    { s:100, e:200, n:'02', label:'SENSOR STREAMS',    sub:'IoT collar transmitting vitals every 5 minutes' },
    { s:200, e:290, n:'03', label:'DATA PROCESSING',   sub:'MQTT → Python processor → TimescaleDB' },
    { s:290, e:440, n:'04', label:'ANOMALY DETECTION', sub:'Three signals. One diagnosis. Day 1 detection.' },
    { s:440, e:530, n:'05', label:'ALERT DELIVERY',    sub:'Dashboard + WhatsApp — farmer notified instantly' },
    { s:530, e:620, n:'06', label:'DASHBOARD VIEW',    sub:'Zero effort. Complete visibility.' },
  ];

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    W = rect.width; H = rect.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  /* ── helpers ── */
  function mono(txt, x, y, sz, col, al) {
    ctx.save(); ctx.font = sz + "px 'JetBrains Mono',monospace";
    ctx.fillStyle = col; ctx.textAlign = al || 'left'; ctx.fillText(txt, x, y); ctx.restore();
  }
  function bx(x, y, w2, h2, fill, stroke, sw) {
    ctx.save();
    if (fill)   { ctx.fillStyle = fill; ctx.fillRect(x, y, w2, h2); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw || 1; ctx.strokeRect(x, y, w2, h2); }
    ctx.restore();
  }
  function ln(x1, y1, x2, y2, col, w, dash) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w || 1;
    ctx.setLineDash(dash || []); ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function dot(x, y, r, col, glow) {
    ctx.save();
    if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 10; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function arr(x1, y1, x2, y2, col, w) {
    ln(x1, y1, x2, y2, col, w || 1.5);
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.save(); ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4));
    ctx.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function scT(si) {
    const sc = SCENES[si];
    if (frame < sc.s || frame >= sc.e) return -1;
    return (frame - sc.s) / (sc.e - sc.s);
  }
  function scA(si) {
    const t = scT(si); if (t < 0) return 0;
    if (t < 0.07) return t / 0.07;
    if (t > 0.93) return (1 - t) / 0.07;
    return 1;
  }
  function rrect(x, y, w2, h2, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w2 - r, y);
    ctx.arcTo(x + w2, y, x + w2, y + r, r);
    ctx.lineTo(x + w2, y + h2 - r);
    ctx.arcTo(x + w2, y + h2, x + w2 - r, y + h2, r);
    ctx.lineTo(x + r, y + h2);
    ctx.arcTo(x, y + h2, x, y + h2 - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  /* ── cow ── */
  function drawCow(cx, cy, sc, wf) {
    sc = sc || 1; wf = wf || 0;
    const w = Math.sin(wf * 0.2) * 3;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath();
    ctx.ellipse(0, 2, 36, 5, 0, 0, Math.PI * 2); ctx.fill();
    [{x:-19,p:0},{x:-7,p:Math.PI},{x:7,p:Math.PI*.5},{x:19,p:Math.PI*1.5}].forEach(function(l) {
      const s = Math.sin(wf * 0.22 + l.p) * 7;
      ctx.fillStyle = '#888'; ctx.fillRect(l.x - 3, -1, 6, 22 + s);
    });
    ctx.fillStyle = '#d4cdc0'; ctx.beginPath();
    ctx.ellipse(0, -20 + w * 0.3, 38, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(60,50,40,.4)';
    [[11,-18,8,6],[-14,-12,6,4.5]].forEach(function(v) {
      ctx.beginPath(); ctx.ellipse(v[0],v[1],v[2],v[3],.3,0,Math.PI*2); ctx.fill();
    });
    ctx.fillStyle = '#d4cdc0'; ctx.beginPath();
    ctx.ellipse(42, -26 + w * 0.2, 13, 10, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = G; ctx.beginPath();
    ctx.ellipse(48, -35, 4, 2.5, -0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath();
    ctx.arc(49, -28, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ════════════════ SCENE 1 — IDENTIFICATION ════════════════ */
  function scene1() {
    const a = scA(0), t = scT(0); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const floor = H * 0.66, ceil = H * 0.2;
    const gx = W * 0.44;
    const cowX = lerp(W * 0.06, W * 0.46, t);
    const passed = cowX > gx - 26;

    /* corridor */
    const grad = ctx.createLinearGradient(0, ceil, 0, floor);
    grad.addColorStop(0, 'rgba(200,230,74,.01)'); grad.addColorStop(1, 'rgba(200,230,74,.04)');
    ctx.fillStyle = grad; ctx.fillRect(0, ceil, W * 0.78, floor - ceil);
    ln(0, ceil, W * 0.78, ceil, 'rgba(255,255,255,.06)', 1);
    ln(0, floor, W * 0.78, floor, 'rgba(255,255,255,.1)', 1);
    mono('FARM ENTRANCE', 12, ceil - 10, 7.5, 'rgba(200,230,74,.35)');

    /* RFID gate */
    ctx.save();
    ctx.strokeStyle = passed ? G : 'rgba(255,255,255,.18)';
    ctx.lineWidth = 2;
    if (passed) { ctx.shadowColor = G; ctx.shadowBlur = 14; }
    ctx.beginPath();
    ctx.moveTo(gx - 26, floor); ctx.lineTo(gx - 26, ceil + 12);
    ctx.arcTo(gx - 26, ceil, gx, ceil, 12);
    ctx.arcTo(gx + 26, ceil, gx + 26, ceil + 12, 12);
    ctx.lineTo(gx + 26, floor); ctx.stroke();
    ctx.shadowBlur = 0; ctx.restore();
    mono('RFID GATE', gx, ceil - 10, 7.5, 'rgba(200,230,74,.45)', 'center');

    /* scan rings */
    if (passed) {
      const age = cowX - gx + 26;
      for (var r = 1; r <= 3; r++) {
        const ra = Math.max(0, 0.38 - r * 0.09 - age * 0.003);
        ctx.save(); ctx.strokeStyle = 'rgba(200,230,74,' + ra + ')'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(gx, (ceil + floor) / 2, 26 + r * 16, (floor - ceil) / 2 - r * 10, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
    }

    /* cow */
    drawCow(cowX, floor, 0.88, frame * 1.4);

    /* tag popup */
    if (passed) {
      const pa = Math.min(1, (cowX - gx - 8) / 28);
      ctx.save(); ctx.globalAlpha = a * pa;
      bx(gx + 38, ceil + 8, 196, 76, '#0d0d0d', G, 1.5);
      mono('♦ TAG READ', gx + 50, ceil + 24, 7.5, G);
      mono('ID: DE_0812_4471', gx + 50, ceil + 40, 9, T);
      mono('Bella · Friesian · 4yr', gx + 50, ceil + 55, 8, D);
      mono('● PROFILE LOADED', gx + 50, ceil + 70, 8, '#4ae64a');
      ctx.restore();
    }

    /* profile panel */
    const rx = W * 0.79, ry = H * 0.1, rw = W * 0.19, rh = H * 0.78;
    bx(rx, ry, rw, rh, '#0a0a0a', 'rgba(200,230,74,.2)', 1);
    mono('ANIMAL PROFILE', rx + 12, ry + 20, 7.5, G);
    ln(rx, ry + 28, rx + rw, ry + 28, 'rgba(200,230,74,.1)', 1);
    var fields = [
      ['TAG ID','DE_0812_4471'],['NAME','Bella'],['BREED','Friesian'],
      ['AGE','4 years'],['STATUS','● HEALTHY'],['LAC. DAY','142'],
      ['LOCATION','Milking parlour'],['WEIGHT','612 kg'],
    ];
    fields.forEach(function(f, i) {
      mono(f[0], rx + 12, ry + 50 + i * 40, 6.5, 'rgba(200,230,74,.5)');
      mono(f[1], rx + 12, ry + 63 + i * 40, 9, i === 4 ? '#4ae64a' : T);
    });

    ctx.restore();
  }

  /* ════════════════ SCENE 2 — SENSOR STREAMS ════════════════ */
  function scene2() {
    const a = scA(1), t = scT(1); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const cowCX = W * 0.2, cowCY = H * 0.6;
    drawCow(cowCX, cowCY, 1.1, 0);

    /* collar ring */
    ctx.save(); ctx.strokeStyle = G; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.ellipse(cowCX + 16, cowCY - 24, 17, 10, -0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    mono('IoT COLLAR', cowCX + 36, cowCY - 22, 7.5, G);

    const gx = W * 0.6;

    var streams = [
      { label:'TEMPERATURE', val:'39.8°C',       col:R, y:H*0.22, warn:true },
      { label:'MOVEMENT',    val:'12 steps/5min', col:O, y:H*0.48, warn:true },
      { label:'RUMINATION',  val:'2.1 min/5min',  col:B, y:H*0.74, warn:false },
    ];

    streams.forEach(function(s, i) {
      const prog = Math.min(1, t * 3.5 - i * 0.3);
      if (prog <= 0) return;
      ctx.save(); ctx.globalAlpha = a * prog;
      ctx.strokeStyle = s.col; ctx.lineWidth = 1.5; ctx.beginPath();
      const N = 50;
      for (var p = 0; p <= Math.floor(N * prog); p++) {
        const px = cowCX + 55 + (gx - cowCX - 55) * (p / N);
        const py = s.y + Math.sin(p * 0.4 + frame * 0.12) * 7;
        p === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      if (prog > 0.4) {
        bx(gx - 148, s.y - 18, 146, 36, '#0d0d0d', s.col + '66', 1);
        mono(s.label, gx - 140, s.y - 4, 7.5, s.col);
        mono(s.val, gx - 140, s.y + 12, 9, s.warn ? s.col : T);
        if (s.warn) mono('⚠', gx - 14, s.y + 12, 9, O, 'right');
      }
      ctx.restore();
    });

    /* gateway */
    if (t > 0.25) {
      bx(gx, H * 0.32, 78, H * 0.34, '#0a0a0a', 'rgba(200,230,74,.35)', 1.5);
      mono('FARM', gx + 39, H * 0.46, 8, G, 'center');
      mono('GATEWAY', gx + 39, H * 0.46 + 14, 8, G, 'center');
      const bl = Math.sin(frame * 0.2) > 0;
      dot(gx + 66, H * 0.34, 4, bl ? G : 'rgba(200,230,74,.2)', bl ? G : null);
      mono('TX', gx + 50, H * 0.34 + 4, 6.5, G);
    }

    /* MQTT arrow */
    if (t > 0.55) {
      arr(gx + 78, H * 0.49, W * 0.87, H * 0.42, 'rgba(200,230,74,.6)', 1.5);
      bx(W * 0.87, H * 0.36, W * 0.11, 44, '#0d0d0d', P + '88', 1);
      mono('MQTT BROKER', W * 0.925, H * 0.36 + 16, 7.5, P, 'center');
      mono('Mosquitto', W * 0.925, H * 0.36 + 32, 7, D, 'center');
    }

    ctx.restore();
  }

  /* ════════════════ SCENE 3 — DATA PROCESSING ════════════════ */
  function scene3() {
    const a = scA(2), t = scT(2); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const nH = 46, row1 = H * 0.3, row2 = H * 0.66;
    var chain = [
      { x:W*0.03, w:W*0.2,  label:'MQTT BROKER',       sub:'Mosquitto',           col:P },
      { x:W*0.26, w:W*0.22, label:'PYTHON PROCESSOR',   sub:'FastAPI · asyncio',   col:G },
      { x:W*0.51, w:W*0.22, label:'TIMESCALEDB',        sub:'Time-series store',   col:B },
      { x:W*0.76, w:W*0.21, label:'ANOMALY ENGINE',     sub:'Baseline comparison', col:R },
    ];
    chain.forEach(function(n, i) {
      const p = Math.min(1, t * 5 - i * 0.4); if (p <= 0) return;
      ctx.save(); ctx.globalAlpha = a * p;
      bx(n.x, row1, n.w, nH, '#0a0a0a', n.col + '88', 1.5);
      mono(n.label, n.x + n.w / 2, row1 + 15, 7.5, n.col, 'center');
      mono(n.sub,   n.x + n.w / 2, row1 + 31, 7,   D,     'center');
      if (i < chain.length - 1) {
        const nx = chain[i + 1];
        ln(n.x + n.w, row1 + nH / 2, nx.x, row1 + nH / 2, 'rgba(200,230,74,.4)', 1.5);
        const pkt = (frame % 38) / 38;
        dot(n.x + n.w + (nx.x - n.x - n.w) * pkt, row1 + nH / 2, 3.5, G, G);
      }
      ctx.restore();
    });

    var mods = [
      { x:W*0.08, w:W*0.26, label:'HERD MANAGEMENT', sub:'Health · vaccines · breeding',  col:'#4ae64a' },
      { x:W*0.37, w:W*0.26, label:'MILK ANALYTICS',  sub:'Yield · trends · revenue',      col:B },
      { x:W*0.66, w:W*0.26, label:'IoT MONITORING',  sub:'Vitals · anomaly detection',    col:O },
    ];
    const db = chain[2];
    mods.forEach(function(m2, i) {
      const p = Math.min(1, (t - 0.5) * 4 - i * 0.3); if (p <= 0) return;
      ctx.save(); ctx.globalAlpha = a * p;
      ln(db.x + db.w / 2, row1 + nH, m2.x + m2.w / 2, row2, m2.col + '44', 1, [3, 5]);
      bx(m2.x, row2, m2.w, nH, '#0a0a0a', m2.col + '88', 1.5);
      mono(m2.label, m2.x + m2.w / 2, row2 + 15, 8, m2.col, 'center');
      mono(m2.sub,   m2.x + m2.w / 2, row2 + 31, 7, D,      'center');
      ctx.restore();
    });

    ctx.restore();
  }

  /* ════════════════ SCENE 4 — ANOMALY DETECTION (HERO) ════════════════ */
  function scene4() {
    const a = scA(3), t = scT(3); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const pw = W / 3, pTop = H * 0.08, pBot = H * 0.72;
    var sigs = [
      { label:'TEMPERATURE', cur:'39.8°C', base:'38.5°C', col:R, dir:'up',   warn:'FEVER — +1.3° above baseline' },
      { label:'MILK YIELD',  cur:'16.2 L', base:'24.0 L', col:O, dir:'down', warn:'DROP — 32% below 7-day avg' },
      { label:'MOVEMENT',    cur:'42/hr',  base:'110/hr', col:B, dir:'down', warn:'LOW — 62% below daily avg' },
    ];

    const convX = W * 0.5, convY = H * 0.88;

    /* three panels */
    sigs.forEach(function(s, i) {
      const px = i * pw + pw * 0.05, pw2 = pw * 0.9;
      const prog = Math.min(1, t * 5 - i * 0.12); if (prog <= 0) return;
      ctx.save(); ctx.globalAlpha = a * prog;

      const rgb = i === 0 ? '255,64,64' : i === 1 ? '255,179,64' : '74,180,230';
      ctx.fillStyle = 'rgba(' + rgb + ',.04)'; ctx.fillRect(px, pTop, pw2, pBot - pTop);
      ctx.strokeStyle = s.col + '44'; ctx.lineWidth = 1; ctx.strokeRect(px, pTop, pw2, pBot - pTop);
      mono(s.label, px + pw2 / 2, pTop + 20, 9, s.col, 'center');

      const cy2 = pTop + 36, ch = H * 0.3, cw = pw2 - 20, cx2 = px + 10;
      bx(cx2, cy2, cw, ch, 'rgba(0,0,0,.25)', 'rgba(255,255,255,.06)', 1);

      /* baseline */
      const blY = s.dir === 'up' ? cy2 + ch * 0.6 : cy2 + ch * 0.35;
      ln(cx2, blY, cx2 + cw, blY, 'rgba(255,255,255,.14)', 1, [3, 4]);
      mono('baseline', cx2 + cw - 52, blY - 6, 6, D);

      /* animated line */
      const lp = Math.min(1, (t - 0.08 - i * 0.04) * 2.8);
      if (lp > 0) {
        ctx.strokeStyle = s.col; ctx.lineWidth = 2;
        ctx.shadowColor = s.col; ctx.shadowBlur = 6; ctx.beginPath();
        const N = 24;
        for (var p = 0; p <= Math.floor(N * lp); p++) {
          const lpx = cx2 + cw * (p / N);
          const bv = s.dir === 'up' ? 0.38 : 0.64;
          const gv = s.dir === 'up' ? 0.88 : 0.14;
          const lpy = cy2 + ch * (1 - (bv + (gv - bv) * (p / N)));
          p === 0 ? ctx.moveTo(lpx, lpy) : ctx.lineTo(lpx, lpy);
        }
        ctx.stroke(); ctx.shadowBlur = 0;
      }

      /* values */
      mono('CURRENT', cx2, cy2 + ch + 18, 6.5, s.col);
      mono(s.cur,     cx2, cy2 + ch + 34, 13,  s.col);
      mono('BASELINE', cx2, cy2 + ch + 52, 6.5, D);
      mono(s.base,    cx2, cy2 + ch + 66, 10,  T);

      /* warning badge */
      const wp = Math.min(1, (t - 0.35 - i * 0.04) * 4);
      if (wp > 0) {
        ctx.globalAlpha = a * prog * wp;
        const wy = cy2 + ch + 76;
        ctx.fillStyle = s.col + '22'; ctx.strokeStyle = s.col; ctx.lineWidth = 1;
        ctx.fillRect(px + 6, wy, pw2 - 12, 22); ctx.strokeRect(px + 6, wy, pw2 - 12, 22);
        mono('⚠ ' + s.warn, px + pw2 / 2, wy + 15, 7.5, s.col, 'center');
      }
      ctx.restore();
    });

    /* converging threads */
    if (t > 0.56) {
      const thP = Math.min(1, (t - 0.56) / 0.26);
      sigs.forEach(function(s, i) {
        const startX = (i + 0.5) * pw, startY = pBot;
        ctx.save(); ctx.globalAlpha = a * thP;
        ctx.strokeStyle = s.col; ctx.lineWidth = 2.5;
        ctx.shadowColor = s.col; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(startX, startY);
        const cx2 = lerp(startX, convX, thP);
        const cy2 = lerp(startY, convY, thP);
        const cpx = lerp(startX, convX, thP * 0.5);
        const cpy = startY + (convY - startY) * thP * 0.5;
        ctx.quadraticCurveTo(cpx, cpy, cx2, cy2);
        ctx.stroke(); ctx.shadowBlur = 0;
        dot(cx2, cy2, 5, s.col, s.col);
        ctx.restore();
      });
    }

    /* correlation engine node */
    if (t > 0.79) {
      const ep = Math.min(1, (t - 0.79) / 0.14);
      const pulse = 0.5 + 0.5 * Math.sin(frame * 0.18);
      ctx.save(); ctx.globalAlpha = a * ep;

      /* glow */
      const grad = ctx.createRadialGradient(convX, convY, 0, convX, convY, 95);
      grad.addColorStop(0, 'rgba(255,60,60,' + (0.32 * pulse) + ')');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad; ctx.beginPath();
      ctx.arc(convX, convY, 95, 0, Math.PI * 2); ctx.fill();

      /* rings */
      for (var r = 1; r <= 3; r++) {
        const ra = Math.max(0, ep - 0.1 * (r - 1)) * 0.45;
        ctx.strokeStyle = 'rgba(255,60,60,' + ra + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(convX, convY, 32 + r * 20, 0, Math.PI * 2); ctx.stroke();
      }

      /* box */
      const ew = 290, eh = 56;
      ctx.shadowColor = R; ctx.shadowBlur = 22;
      bx(convX - ew / 2, convY - eh / 2, ew, eh, '#0d0d0d', R, 2);
      ctx.shadowBlur = 0;
      mono('CORRELATION ENGINE', convX, convY - 10, 9.5, R, 'center');
      mono('MASTITIS RISK · 87% CONFIDENCE', convX, convY + 10, 9, T, 'center');
      ctx.restore();
    }

    ctx.restore();
  }

  /* ════════════════ SCENE 5 — ALERT DELIVERY ════════════════ */
  function scene5() {
    const a = scA(4), t = scT(4); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const cp = Math.min(1, t * 3);
    const cw = Math.min(300, W * 0.32), ch = H * 0.44;
    const cx2 = W / 2 - cw / 2, cy2 = H * 0.08;

    /* alert card */
    ctx.save(); ctx.globalAlpha = a * cp;
    ctx.shadowColor = R; ctx.shadowBlur = 20;
    bx(cx2, cy2, cw, ch, '#0d0d0d', R, 2); ctx.shadowBlur = 0;
    bx(cx2, cy2, cw, 32, R + '22');
    mono('🚨  RED ALERT — MASTITIS', W / 2, cy2 + 21, 9, R, 'center');
    ln(cx2, cy2 + 32, cx2 + cw, cy2 + 32, R + '44', 1);
    mono('DE_0812_4471 — Bella', W / 2, cy2 + 50, 9, T, 'center');
    mono('Friesian · 4yr · Lac. Day 142', W / 2, cy2 + 65, 7.5, D, 'center');
    ln(cx2 + 12, cy2 + 74, cx2 + cw - 12, cy2 + 74, 'rgba(255,255,255,.08)', 1);
    mono('● FEVER: 39.8°C  (+1.3° above baseline)',  cx2 + 14, cy2 + 92,  7.5, R);
    mono('● MILK DROP: −32%  (16.2L vs 24.0L avg)', cx2 + 14, cy2 + 108, 7.5, O);
    mono('● LOW MOVEMENT: 42/hr  (−62% daily avg)', cx2 + 14, cy2 + 124, 7.5, B);
    ln(cx2 + 12, cy2 + 134, cx2 + cw - 12, cy2 + 134, 'rgba(255,255,255,.08)', 1);
    mono('→ CHECK RIGHT FRONT QUARTER', cx2 + 14, cy2 + 150, 8, T);
    mono('SEVERITY: HIGH', cx2 + 14, cy2 + ch - 14, 7.5, R);
    mono('CONFIDENCE: 87%', cx2 + cw - 14, cy2 + ch - 14, 7.5, D, 'right');
    ctx.restore();

    if (t > 0.36) {
      const sp = Math.min(1, (t - 0.36) / 0.38);

      /* dashboard (left) */
      const dx = W * 0.03, dy = H * 0.08, dw = W * 0.24, dh = H * 0.5;
      ctx.save(); ctx.globalAlpha = a * sp;
      ln(cx2, cy2 + ch / 2, dx + dw, dy + dh / 2, 'rgba(200,230,74,.2)', 1, [4, 5]);
      bx(dx, dy, dw, dh, '#0a0a0a', 'rgba(200,230,74,.3)', 2);
      mono('LIVE DASHBOARD', dx + dw / 2, dy + 18, 7.5, G, 'center');
      ln(dx, dy + 28, dx + dw, dy + 28, G + '22', 1);
      var mini = [{id:'847',c:R},{id:'203',c:'#4ae64a'},{id:'091',c:'#4ae64a'},
                   {id:'445',c:O},{id:'312',c:'#4ae64a'},{id:'178',c:'#4ae64a'}];
      mini.forEach(function(mc, i) {
        const mcx = dx + 6 + (i % 3) * ((dw - 12) / 3);
        const mcy = dy + 36 + Math.floor(i / 3) * 54;
        const mcw = (dw - 12) / 3 - 4, mch = 48;
        if (mc.c === R) { ctx.shadowColor = R; ctx.shadowBlur = 8; }
        bx(mcx, mcy, mcw, mch, mc.c + '0d', mc.c, 1); ctx.shadowBlur = 0;
        mono('#' + mc.id, mcx + mcw / 2, mcy + 16, 7.5, mc.c, 'center');
        mono(mc.c === R ? 'ALERT' : mc.c === O ? 'WATCH' : 'OK', mcx + mcw / 2, mcy + 31, 6.5, mc.c, 'center');
      });
      dot(dx + dw - 16, dy + 14, 9, R, R);
      mono('1', dx + dw - 16, dy + 18, 8.5, '#fff', 'center');
      ctx.restore();

      /* phone (right) */
      const phx = W * 0.74, phy = H * 0.06, phW = Math.min(150, W * 0.18), phH = H * 0.72;
      ctx.save(); ctx.globalAlpha = a * sp;
      ln(cx2 + cw, cy2 + ch / 2, phx, phy + phH * 0.4, 'rgba(255,64,64,.2)', 1, [4, 5]);
      ctx.fillStyle = '#111'; rrect(phx, phy, phW, phH, 12); ctx.fill();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2; rrect(phx, phy, phW, phH, 12); ctx.stroke();
      bx(phx + 5, phy + 16, phW - 10, phH - 28, '#1a2a08');
      bx(phx + 5, phy + 16, phW - 10, 24, '#128C7E');
      mono('DairyOS', phx + phW / 2, phy + 32, 8, '#fff', 'center');
      ctx.fillStyle = '#25D366'; rrect(phx + 8, phy + 48, phW - 16, 116, 8); ctx.fill();
      mono('🚨 ALERT', phx + phW / 2, phy + 66, 8.5, '#fff', 'center');
      mono('Bella #847', phx + phW / 2, phy + 82, 8, '#fff', 'center');
      mono('Possible mastitis.', phx + phW / 2, phy + 97, 7.5, '#fff', 'center');
      mono('Fever + milk drop', phx + phW / 2, phy + 111, 7, '#fff', 'center');
      mono('+ low movement.', phx + phW / 2, phy + 124, 7, '#fff', 'center');
      mono('Check RF quarter.', phx + phW / 2, phy + 138, 7, 'rgba(255,255,255,.8)', 'center');
      mono('Reply SEEN ✓', phx + phW / 2, phy + 153, 7, 'rgba(255,255,255,.55)', 'center');
      if (sp > 0.6) {
        ctx.fillStyle = '#075E54'; rrect(phx + 18, phy + 170, phW - 36, 24, 6); ctx.fill();
        mono('SEEN ✓✓', phx + phW / 2, phy + 186, 8, '#4ae64a', 'center');
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ════════════════ SCENE 6 — DASHBOARD ════════════════ */
  function scene6() {
    const a = scA(5), t = scT(5); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;

    const dx = W * 0.02, dy = H * 0.06, dw = W * 0.96, dh = H * 0.88;
    bx(dx, dy, dw, dh, '#080808', 'rgba(200,230,74,.12)', 1);

    /* nav bar */
    bx(dx, dy, dw, 36, '#0e0e0e');
    mono('DairyOS', dx + 16, dy + 23, 11, G);
    mono('Live Herd Overview', dx + 78, dy + 23, 8.5, D);
    dot(dx + dw - 34, dy + 18, 9, R, R);
    mono('1', dx + dw - 34, dy + 22, 8.5, '#fff', 'center');
    mono('🔔', dx + dw - 58, dy + 23, 10, D, 'center');
    mono('● CONNECTED', dx + dw - 90, dy + 23, 7, G + '88', 'right');

    /* stat bar */
    var stats = [
      ['TOTAL COWS','247',T], ['HEALTHY','239','#4ae64a'],
      ['ON WATCH','7',O],     ['RED ALERT','1',R],
      ['TODAY YIELD','2,847L',B], ['REVENUE EST.','€3,415',G],
    ];
    const sw = dw / stats.length;
    stats.forEach(function(s, i) {
      bx(dx + i * sw, dy + 36, sw, 42, i % 2 ? '#0a0a0a' : '#0c0c0c');
      mono(s[0], dx + i * sw + sw / 2, dy + 50, 6.5, D, 'center');
      mono(s[1], dx + i * sw + sw / 2, dy + 68, 11.5, s[2], 'center');
    });

    /* cow grid */
    const gy = dy + 86, gcols = 8, grows = 4;
    const gcw = (dw - 12) / gcols, gch = (dh - 94) / grows;
    var cows = [
      {id:'847',n:'Bella', s:'red',   t2:'39.8',ml:'16.2L'},
      {id:'203',n:'Daisy', s:'green', t2:'38.7',ml:'24.1L'},
      {id:'091',n:'Rosie', s:'green', t2:'38.5',ml:'22.8L'},
      {id:'445',n:'Flora', s:'amber', t2:'39.1',ml:'19.4L'},
      {id:'312',n:'Molly', s:'green', t2:'38.9',ml:'23.7L'},
      {id:'178',n:'Betty', s:'green', t2:'38.6',ml:'21.9L'},
      {id:'534',n:'Heidi', s:'green', t2:'38.4',ml:'25.2L'},
      {id:'221',n:'Lucy',  s:'green', t2:'38.8',ml:'22.0L'},
      {id:'067',n:'Grace', s:'green', t2:'38.7',ml:'24.5L'},
      {id:'389',n:'Pearl', s:'amber', t2:'38.9',ml:'20.1L'},
      {id:'156',n:'Ruby',  s:'green', t2:'38.5',ml:'23.3L'},
      {id:'499',n:'Mabel', s:'green', t2:'38.6',ml:'22.7L'},
      {id:'078',n:'Tilly', s:'green', t2:'38.4',ml:'24.8L'},
      {id:'263',n:'Nell',  s:'green', t2:'38.9',ml:'21.5L'},
      {id:'417',n:'Clover',s:'green', t2:'38.7',ml:'23.1L'},
      {id:'509',n:'Star',  s:'green', t2:'38.5',ml:'24.3L'},
      {id:'133',n:'Joy',   s:'green', t2:'38.6',ml:'22.9L'},
      {id:'344',n:'Iris',  s:'green', t2:'38.8',ml:'23.4L'},
      {id:'290',n:'Hazel', s:'green', t2:'38.5',ml:'21.7L'},
      {id:'711',n:'Dawn',  s:'green', t2:'38.7',ml:'24.0L'},
      {id:'503',n:'Eve',   s:'green', t2:'38.6',ml:'23.6L'},
      {id:'198',n:'Fern',  s:'green', t2:'38.4',ml:'22.4L'},
      {id:'422',n:'Ivy',   s:'green', t2:'38.9',ml:'25.0L'},
      {id:'615',n:'Lark',  s:'green', t2:'38.7',ml:'23.8L'},
      {id:'007',n:'Bess',  s:'green', t2:'38.5',ml:'22.1L'},
      {id:'839',n:'Coco',  s:'green', t2:'38.8',ml:'24.2L'},
      {id:'451',n:'Flo',   s:'green', t2:'38.6',ml:'23.0L'},
      {id:'174',n:'Meg',   s:'green', t2:'38.4',ml:'24.7L'},
      {id:'666',n:'Pip',   s:'green', t2:'38.7',ml:'22.5L'},
      {id:'332',n:'Rue',   s:'green', t2:'38.5',ml:'23.9L'},
      {id:'811',n:'Sal',   s:'green', t2:'38.9',ml:'21.3L'},
      {id:'123',n:'Wren',  s:'green', t2:'38.6',ml:'24.4L'},
    ];

    for (var i = 0; i < gcols * grows && i < cows.length; i++) {
      const p = Math.min(1, t * 6 - i * 0.06); if (p <= 0) continue;
      const c = cows[i];
      const col = i % gcols, row = Math.floor(i / gcols);
      const cx2 = dx + 6 + col * gcw, cy2 = gy + row * gch;
      const color = c.s === 'red' ? R : c.s === 'amber' ? O : '#4ae64a';
      ctx.save(); ctx.globalAlpha = a * p;
      if (c.s === 'red') { ctx.shadowColor = R; ctx.shadowBlur = 10; }
      bx(cx2 + 1, cy2 + 2, gcw - 2, gch - 4, c.s === 'red' ? 'rgba(255,40,40,.06)' : '#0a0a0a', color, c.s === 'red' ? 1.5 : 1);
      ctx.shadowBlur = 0;
      dot(cx2 + 10, cy2 + 13, 4, color, c.s === 'red' ? R : null);
      mono('#' + c.id, cx2 + 20, cy2 + 17, 7.5, color);
      mono(c.n,        cx2 + 8,  cy2 + 31, 9,   T);
      mono(c.t2 + '°', cx2 + 8,  cy2 + 46, 7.5, c.s === 'red' ? R : D);
      mono(c.ml,        cx2 + 8,  cy2 + 58, 7.5, D);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ── scene label bar ── */
  function sceneLabel() {
    const si = SCENES.findIndex(function(s) { return frame >= s.s && frame < s.e; });
    if (si < 0) return;
    const sc = SCENES[si], a = scA(si);
    ctx.save(); ctx.globalAlpha = a * 0.92;
    bx(0, H - 48, W, 48, 'rgba(5,5,5,.9)');
    ln(0, H - 48, W, H - 48, 'rgba(200,230,74,.12)', 1);
    mono('SCENE ' + sc.n + ' · ' + sc.label, 20, H - 22, 9, G);
    mono(sc.sub, W - 20, H - 22, 8.5, D, 'right');
    SCENES.forEach(function(_, i) {
      dot(W / 2 - 55 + i * 22, H - 10, i === si ? 4 : 2.5, i === si ? G : 'rgba(255,255,255,.18)');
    });
    ctx.restore();
  }

  /* ── header ── */
  function header() {
    bx(0, 0, W, 36, '#080808');
    ln(0, 36, W, 36, 'rgba(200,230,74,.1)', 1);
    mono('DairyOS — SMART HERD INTELLIGENCE PLATFORM', 16, 22, 8, 'rgba(200,230,74,.5)');
    const bl = Math.sin(frame * 0.09) > 0;
    dot(W - 88, 18, 4, bl ? G : 'rgba(200,230,74,.2)', bl ? G : null);
    mono('LIVE SIMULATION', W - 76, 22, 7.5, G);
  }

  /* ── waiting screen ── */
  let waitId = null;
  let animating = false;
  let animId = null;

  function drawWaiting() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, W, H);
    header();
    const cx = W / 2, cy = H / 2;
    mono('DairyOS — LIVE SIMULATION', cx, cy - 28, 10, 'rgba(200,230,74,0.3)', 'center');
    mono('Scroll into view to begin', cx, cy, 9, 'rgba(255,255,255,0.18)', 'center');
    const pulse = 0.3 + 0.25 * Math.sin(Date.now() * 0.002);
    ctx.save();
    ctx.strokeStyle = 'rgba(200,230,74,' + pulse + ')';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy + 32, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,74,' + pulse + ')';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 43); ctx.lineTo(cx - 5, cy + 37); ctx.lineTo(cx + 5, cy + 37);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    waitId = requestAnimationFrame(drawWaiting);
  }

  /* ── main loop — 0.30 increment ≈ 34 seconds per full cycle at 60fps ── */
  function tick() {
    if (!animating) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, W, H);
    header();
    scene1(); scene2(); scene3(); scene4(); scene5(); scene6();
    sceneLabel();
    frame = (frame + 0.30) % CYCLE;
    animId = requestAnimationFrame(tick);
  }

  /* ── start on scroll into view, pause on scroll away ── */
  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting && !animating) {
        /* kill waiting loop first so only one RAF loop runs */
        if (waitId) { cancelAnimationFrame(waitId); waitId = null; }
        animating = true;
        frame = 0;
        tick();
      } else if (!entry.isIntersecting && animating) {
        animating = false;
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        drawWaiting();
      }
    });
  }, { threshold: 0.25 });

  observer.observe(canvas);
  drawWaiting();
})();
