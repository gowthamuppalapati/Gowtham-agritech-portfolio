/* ============================================================
   PROJECT-VISUALS.JS
   Three unique animated canvas visualizations:
   1. Cattle RFID & Audio Detection System
   2. Precision Weed Detection (Sentinel-2 / NDVI)
   3. Satellite Drought Stress & Irrigation Mapping
   ============================================================ */

(function () {

  const ACCENT   = '#c8e64a';
  const GREEN    = '#4a7a1e';
  const DIM      = '#2d4a0e';
  const DARK     = '#050505';
  const WHITE    = 'rgba(255,255,255,0.85)';
  const DIM_TEXT = 'rgba(255,255,255,0.3)';

  function dpr(canvas) {
    const r = window.devicePixelRatio || 1;
    canvas.width  = canvas.offsetWidth  * r;
    canvas.height = canvas.offsetHeight * r;
    const ctx = canvas.getContext('2d');
    ctx.scale(r, r);
    return { ctx, w: canvas.offsetWidth, h: canvas.offsetHeight };
  }

  /* ────────────────────────────────────────────────────
     VISUAL 0 — Field Intelligence Crop Monitoring Platform
     Shows: live data-freshness badges, platform stat tiles,
     and an animated seasonal NDVI curve with a growing
     uncertainty band and Sentinel-2 / Landsat day markers
  ──────────────────────────────────────────────────── */
  function initVisual0(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0;
    let raf;

    const LANDSAT = 'rgba(80,150,255,0.9)';
    const CYCLE = 640; // frames for one full seasonal sweep

    // Stylized seasonal NDVI knots (Jan..Dec) — illustrative, not a specific field
    const knots = [0.42, 0.48, 0.55, 0.72, 0.88, 0.93, 0.78, 0.28, 0.20, 0.22, 0.55, 0.68];
    function ndviAt(frac) {
      const pos = ((frac % 1) + 1) % 1 * 12;
      const i0 = Math.floor(pos) % 12, i1 = (i0 + 1) % 12;
      const f = pos - Math.floor(pos);
      const ease = (1 - Math.cos(f * Math.PI)) / 2;
      return knots[i0] * (1 - ease) + knots[i1] * ease;
    }
    function bandAt(frac) {
      const pos = ((frac % 1) + 1) % 1 * 12;
      const i0 = Math.floor(pos) % 12;
      return (i0 <= 1 || i0 >= 10) ? 0.1 : 0.04;
    }

    // Deterministic scatter of satellite-day markers along the season
    const markers = Array.from({ length: 42 }, (_, i) => {
      const frac = (i / 42 + (i * 0.618) % (1 / 42)) % 1;
      return {
        frac,
        landsat: i % 3 === 0,
        jitter: (Math.sin(i * 12.9) * 0.5) * 0.04,
      };
    }).sort((a, b) => a.frac - b.frac);

    const MONTHS = ['J','F','M','A','M','J','J','A','S','O','N','D'];

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#040804';
      ctx.fillRect(0, 0, w, h);

      // ── Header ──
      ctx.fillStyle = ACCENT; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('FIELD INTELLIGENCE', 10, 16);
      ctx.fillStyle = DIM_TEXT; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('SENTINEL-1/2 + LANDSAT · 10M GRID · DAILY REFRESH', 10, 28);
      const blinkOn = Math.floor(t / 30) % 2 === 0;
      ctx.fillStyle = blinkOn ? 'rgba(60,210,60,0.9)' : 'rgba(60,210,60,0.2)';
      ctx.beginPath(); ctx.arc(w - 34, 13, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(60,210,60,0.85)'; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText('LIVE', w - 16, 16);

      // ── Data-freshness badges ──
      const badges = [
        { name: 'SENTINEL-2', per: 70 },
        { name: 'SENTINEL-1', per: 85 },
        { name: 'LANDSAT',    per: 220 },
        { name: 'WEATHER',    per: 55 },
      ];
      const bY = 46;
      const bW = (w - 20) / badges.length;
      badges.forEach((b, i) => {
        const bx = 10 + i * bW;
        const daysAgo = Math.floor((t + i * 37) % b.per / (b.per / 4));
        const fresh = daysAgo === 0;
        ctx.fillStyle = fresh ? ACCENT : 'rgba(200,230,74,0.35)';
        ctx.beginPath(); ctx.arc(bx + 4, bY, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fresh ? 'rgba(200,230,74,0.8)' : DIM_TEXT;
        ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(b.name, bx + 9, bY + 2);
        ctx.fillStyle = fresh ? ACCENT : 'rgba(255,255,255,0.3)';
        ctx.font = 'bold 6px JetBrains Mono, monospace';
        ctx.fillText(fresh ? 'today' : `${daysAgo}d ago`, bx + 9, bY + 11);
      });

      // ── Stat tiles ──
      const stats = [
        { v: '28', l: 'REF. FIELDS' },
        { v: '10m', l: 'GRID RES.' },
        { v: '3', l: 'ML MODELS' },
        { v: '100+', l: 'AUTO TESTS' },
      ];
      const sY = 68, sH = 30;
      const sW = (w - 20) / stats.length;
      stats.forEach((s, i) => {
        const sx = 10 + i * sW;
        ctx.fillStyle = 'rgba(200,230,74,0.05)'; ctx.strokeStyle = 'rgba(200,230,74,0.14)'; ctx.lineWidth = 1;
        ctx.fillRect(sx + 2, sY, sW - 6, sH); ctx.strokeRect(sx + 2, sY, sW - 6, sH);
        ctx.fillStyle = WHITE; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(s.v, sx + sW / 2 - 1, sY + 15);
        ctx.fillStyle = 'rgba(200,230,74,0.4)'; ctx.font = '5px JetBrains Mono, monospace';
        ctx.fillText(s.l, sx + sW / 2 - 1, sY + 25);
      });

      // ── Seasonal NDVI chart ──
      const chX = 14, chY = 112, chW = w - 28, chH = h - chY - 22;
      const sweep = (t % CYCLE) / CYCLE;

      ctx.strokeStyle = 'rgba(200,230,74,0.4)'; ctx.fillStyle = 'rgba(200,230,74,0.5)';
      ctx.font = '7px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('CROP GROWTH — NDVI', chX, chY - 6);

      // gridlines
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
      [0, 0.25, 0.5, 0.75, 1].forEach(g => {
        const gy = chY + chH * (1 - g);
        ctx.beginPath(); ctx.moveTo(chX, gy); ctx.lineTo(chX + chW, gy); ctx.stroke();
      });

      // month ticks
      ctx.fillStyle = DIM_TEXT; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      MONTHS.forEach((m, i) => ctx.fillText(m, chX + (i + 0.5) / 12 * chW, chY + chH + 10));

      // uncertainty band + curve, drawn up to the sweep position
      const steps = Math.max(2, Math.floor(sweep * 200));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const f = (i / 200);
        const v = ndviAt(f), band = bandAt(f);
        const x = chX + f * chW, y = chY + chH * (1 - (v + band));
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const f = (i / 200);
        const v = ndviAt(f), band = bandAt(f);
        const x = chX + f * chW, y = chY + chH * (1 - (v - band));
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(200,230,74,0.08)'; ctx.fill();

      ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const f = (i / 200);
        const x = chX + f * chW, y = chY + chH * (1 - ndviAt(f));
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      // satellite-day markers revealed by the sweep
      markers.forEach(m => {
        if (m.frac > sweep) return;
        const x = chX + m.frac * chW;
        const y = chY + chH * (1 - (ndviAt(m.frac) + m.jitter));
        if (m.landsat) {
          ctx.strokeStyle = LANDSAT; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
        }
      });

      // sweep line
      const sx = chX + sweep * chW;
      ctx.strokeStyle = 'rgba(200,230,74,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx, chY); ctx.lineTo(sx, chY + chH); ctx.stroke();

      // legend
      ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(200,230,74,0.08)'; ctx.fillRect(chX, h - 10, 10, 4);
      ctx.fillStyle = DIM_TEXT; ctx.fillText('likely range', chX + 14, h - 5);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(chX + 92, h - 7, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = DIM_TEXT; ctx.fillText('Sentinel-2 day', chX + 98, h - 5);
      ctx.strokeStyle = LANDSAT; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(chX + 180, h - 7, 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = DIM_TEXT; ctx.fillText('Landsat day', chX + 186, h - 5);

      t++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ────────────────────────────────────────────────────
     VISUAL 1 — SoundHooves Cattle Lameness Detection
     Real system: RFID gate → light gates → bait → audio
     → NAS → Random Forest / Deep Learning → DigiPlus
  ──────────────────────────────────────────────────── */
  function initVisual1(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0;
    let raf;
    let lastCyc = -1;
    let ev = {};

    const CYCLE = 420;

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#030503';
      ctx.fillRect(0, 0, w, h);

      // Dot grid
      for (let gx = 0; gx < w; gx += 30) for (let gy = 0; gy < h; gy += 30) {
        ctx.fillStyle = 'rgba(200,230,74,0.04)'; ctx.fillRect(gx, gy, 1, 1);
      }

      // Cycle management
      const cyc = Math.floor(t / CYCLE);
      if (cyc !== lastCyc) { ev = {}; lastCyc = cyc; }
      const phase = (t % CYCLE) / CYCLE;

      // Layout
      const corrY  = h * 0.50;
      const corrH  = h * 0.20;
      const corrX1 = w * 0.03;
      const corrX2 = w * 0.63;
      const corrW  = corrX2 - corrX1;
      const panX   = w * 0.67;
      const panW   = w - panX - 6;

      // Device X positions
      const rfidX = corrX1 + corrW * 0.08;
      const og01X = corrX1 + corrW * 0.24;
      const lg01X = corrX1 + corrW * 0.40;
      const baitX = corrX1 + corrW * 0.52;
      const lg02X = corrX1 + corrW * 0.65;
      const og02X = corrX1 + corrW * 0.80;
      const og03X = corrX1 + corrW * 0.94;

      // Cow X
      const cowX = corrX1 - 60 + phase * (corrW + 120);
      const cowY = corrY + corrH / 2 - 16;

      // Trigger events
      if (cowX > rfidX && !ev.rfid) ev.rfid = t;
      if (cowX > og01X && !ev.og01) ev.og01 = t;
      if (cowX > lg01X && !ev.lg01) ev.lg01 = t;
      if (cowX > lg02X && !ev.lg02) ev.lg02 = t;
      if (cowX > og02X && !ev.og02) ev.og02 = t;
      if (cowX > og03X && !ev.og03) ev.og03 = t;

      // ── CORRIDOR ──
      const floorGrad = ctx.createLinearGradient(0, corrY + corrH/2 - 10, 0, corrY + corrH/2 + 4);
      floorGrad.addColorStop(0, 'rgba(30,55,20,0.8)');
      floorGrad.addColorStop(1, 'rgba(8,15,5,0.4)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(corrX1, corrY + corrH/2 - 10, corrW, 12);

      ctx.strokeStyle = 'rgba(200,230,74,0.18)';
      ctx.lineWidth = 1; ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(corrX1, corrY - corrH/2); ctx.lineTo(corrX2, corrY - corrH/2);
      ctx.moveTo(corrX1, corrY + corrH/2); ctx.lineTo(corrX2, corrY + corrH/2);
      ctx.stroke(); ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(200,230,74,0.22)';
      ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('EXPERIMENTAL BENCH · UNI. KASSEL WITZENHAUSEN', corrX1, corrY - corrH/2 - 8);

      // Direction arrows
      for (let ax = corrX1 + 20; ax < corrX2 - 30; ax += 45) {
        ctx.strokeStyle = 'rgba(200,230,74,0.09)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, corrY + corrH/2 + 20); ctx.lineTo(ax + 18, corrY + corrH/2 + 20);
        ctx.moveTo(ax + 14, corrY + corrH/2 + 16); ctx.lineTo(ax + 18, corrY + corrH/2 + 20); ctx.lineTo(ax + 14, corrY + corrH/2 + 24);
        ctx.stroke();
      }

      // ── RFID GATE ──
      const rfidFlash = ev.rfid && (t - ev.rfid) < 70;
      const rfidTop = corrY - corrH/2 - 18, rfidBot = corrY + corrH/2 + 4;
      ctx.strokeStyle = rfidFlash ? ACCENT : 'rgba(200,230,74,0.45)';
      ctx.lineWidth = rfidFlash ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(rfidX - 10, rfidBot); ctx.lineTo(rfidX - 10, rfidTop + 10);
      ctx.arcTo(rfidX - 10, rfidTop, rfidX, rfidTop, 10);
      ctx.arcTo(rfidX + 10, rfidTop, rfidX + 10, rfidTop + 10, 10);
      ctx.lineTo(rfidX + 10, rfidBot);
      ctx.stroke();
      ctx.strokeStyle = rfidFlash ? ACCENT : 'rgba(200,230,74,0.28)';
      ctx.lineWidth = 1; ctx.strokeRect(rfidX - 16, corrY - 14, 5, 28);
      if (rfidFlash) {
        for (let i = 0; i < 3; i++) {
          const rp = ((t - ev.rfid) / 70 + i * 0.33) % 1;
          ctx.strokeStyle = `rgba(200,230,74,${(1-rp)*0.7})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(rfidX, corrY, rp*45, rp*14, 0, 0, Math.PI*2); ctx.stroke();
        }
        ctx.fillStyle = ACCENT; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText('♦ ID: DE3A·0847', rfidX, rfidTop - 6);
      }

      // ── ONEWAY GATES ──
      [[og01X, !!ev.og01], [og02X, !!ev.og02], [og03X, false]].forEach(([gx, open]) => {
        ctx.save(); ctx.translate(gx, corrY - corrH/2); ctx.rotate(open ? -Math.PI/2.8 : 0);
        ctx.strokeStyle = open ? 'rgba(200,230,74,0.2)' : 'rgba(200,230,74,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, corrH); ctx.stroke();
        ctx.strokeStyle = open ? 'rgba(200,230,74,0.12)' : 'rgba(200,230,74,0.3)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(5, corrH*0.4); ctx.lineTo(9, corrH*0.5); ctx.lineTo(5, corrH*0.6); ctx.stroke();
        ctx.restore();
      });

      // ── LIGHT GATES ──
      [[lg01X, 'lg01'], [lg02X, 'lg02']].forEach(([lgX, id]) => {
        const lgFlash = ev[id] && (t - ev[id]) < 35;
        const beamBroken = Math.abs(cowX - lgX) < 30 && cowX > corrX1;
        const sTop = corrY - corrH/2 + 6, sBot = corrY + corrH/2 - 6;
        ctx.fillStyle = lgFlash ? 'rgba(255,60,60,0.35)' : 'rgba(255,60,60,0.1)';
        ctx.strokeStyle = lgFlash ? 'rgba(255,100,100,0.9)' : 'rgba(255,80,80,0.35)'; ctx.lineWidth = 1;
        ctx.fillRect(lgX-5, sTop-8, 10, 9); ctx.strokeRect(lgX-5, sTop-8, 10, 9);
        ctx.fillRect(lgX-5, sBot-1, 10, 9); ctx.strokeRect(lgX-5, sBot-1, 10, 9);
        if (!beamBroken) {
          ctx.strokeStyle = `rgba(255,60,60,${lgFlash ? 0.08 : 0.4})`; ctx.lineWidth = 1; ctx.setLineDash([3, 2]);
          ctx.beginPath(); ctx.moveTo(lgX, sTop); ctx.lineTo(lgX, sBot); ctx.stroke(); ctx.setLineDash([]);
        } else if (lgFlash) {
          ctx.strokeStyle = 'rgba(255,120,120,0.7)'; ctx.lineWidth = 1;
          for (let k = 0; k < 6; k++) {
            const a = (k/6)*Math.PI*2 + t*0.25;
            ctx.beginPath(); ctx.moveTo(lgX, corrY); ctx.lineTo(lgX + Math.cos(a)*10, corrY + Math.sin(a)*10); ctx.stroke();
          }
        }
        if (lgFlash) {
          ctx.fillStyle = ACCENT; ctx.font = 'bold 6px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(id === 'lg01' ? '08:42:21' : '08:42:24', lgX, sTop - 14);
        }
      });

      // ── BAIT DISPENSER ──
      const baitActive = ev.lg01 && !ev.lg02;
      ctx.fillStyle = baitActive ? 'rgba(255,200,50,0.2)' : 'rgba(255,200,50,0.06)';
      ctx.strokeStyle = baitActive ? 'rgba(255,200,50,0.65)' : 'rgba(255,200,50,0.18)'; ctx.lineWidth = 1;
      ctx.fillRect(baitX-9, corrY-corrH/2-22, 18, 18); ctx.strokeRect(baitX-9, corrY-corrH/2-22, 18, 18);
      ctx.fillStyle = baitActive ? 'rgba(255,200,50,0.9)' : 'rgba(255,200,50,0.3)';
      ctx.font = 'bold 5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('BAIT', baitX, corrY - corrH/2 - 10);
      if (baitActive) { ctx.fillStyle = 'rgba(255,200,50,0.7)'; ctx.fillText('▼▼', baitX, corrY - corrH/2 - 2); }

      // Device labels
      [[rfidX,'RFID'],[og01X,'OG01'],[lg01X,'LG01'],[lg02X,'LG02'],[og02X,'OG02'],[og03X,'OG03']].forEach(([dx,lbl]) => {
        ctx.fillStyle = 'rgba(200,230,74,0.3)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(lbl, dx, corrY + corrH/2 + 16);
      });

      // ── ANIMATED COW ──
      if (cowX > corrX1 - 50 && cowX < corrX2 + 50) {
        const walking = Math.abs(cowX - baitX) > 20;
        ctx.fillStyle = 'rgba(215,195,165,0.88)';
        ctx.beginPath(); ctx.ellipse(cowX, cowY - 3, 22, 10, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cowX + 26, cowY - 7, 9, 7, 0.25, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(175,130,108,0.85)';
        ctx.beginPath(); ctx.ellipse(cowX + 33, cowY - 5, 4, 3, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(175,155,125,0.8)';
        [[-14,0],[-5,1],[6,-1],[15,0]].forEach(([lx, flip], i) => {
          const swing = walking ? Math.sin(t * 0.2 + i * 1.1) * 5 * flip : 0;
          ctx.fillRect(cowX + lx - 1.5, cowY + 7, 3, 11 + swing);
        });
        ctx.fillStyle = 'rgba(70,48,28,0.45)';
        ctx.beginPath(); ctx.ellipse(cowX - 4, cowY - 5, 6, 4, 0.5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cowX + 9, cowY + 1, 4, 3, -0.3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(195,155,125,0.7)';
        ctx.beginPath(); ctx.ellipse(cowX + 22, cowY - 15, 5, 3, -0.4, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = ACCENT; ctx.fillRect(cowX + 18, cowY - 17, 9, 4);
        ctx.fillStyle = '#000'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('847', cowX + 22, cowY - 14);
        ctx.strokeStyle = 'rgba(190,165,130,0.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cowX-22, cowY-2);
        ctx.quadraticCurveTo(cowX-33, cowY-8+Math.sin(t*0.08)*3, cowX-29, cowY-14); ctx.stroke();
      }

      // ── AUDIO WAVEFORM ──
      const waveY = h * 0.78;
      const inRec = ev.lg01 && !ev.lg02;
      ctx.strokeStyle = 'rgba(200,230,74,0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(corrX1, waveY); ctx.lineTo(corrX2, waveY); ctx.stroke();
      ctx.fillStyle = inRec ? 'rgba(200,230,74,0.5)' : 'rgba(200,230,74,0.2)';
      ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('AUDIO — HOOF SOUND CAPTURE', corrX1, waveY - 6);
      ctx.strokeStyle = inRec ? ACCENT : 'rgba(200,230,74,0.18)'; ctx.lineWidth = inRec ? 1.5 : 1;
      ctx.beginPath();
      for (let wx = corrX1; wx < corrX2; wx += 2) {
        const amp = inRec ? 9 + Math.sin(wx * 0.25 + t * 0.07) * 5 : 2;
        const wy = waveY + amp * Math.sin(wx * 0.18 + t * 0.15) * Math.sin(wx * 0.06 + t * 0.04);
        wx === corrX1 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      if (inRec) {
        ctx.fillStyle = 'rgba(255,60,60,0.85)'; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'right';
        ctx.fillText('● REC', corrX2, waveY - 6);
      }

      // NAS arrow
      if (ev.og02) {
        ctx.strokeStyle = 'rgba(200,230,74,0.3)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(corrX2 + 4, corrY); ctx.lineTo(panX - 6, corrY); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(200,230,74,0.3)';
        ctx.beginPath(); ctx.moveTo(panX-6, corrY-4); ctx.lineTo(panX-1, corrY); ctx.lineTo(panX-6, corrY+4); ctx.closePath(); ctx.fill();
      }

      // ── RIGHT DATA PANEL ──
      ctx.fillStyle = 'rgba(200,230,74,0.02)'; ctx.strokeStyle = 'rgba(200,230,74,0.1)'; ctx.lineWidth = 1;
      ctx.fillRect(panX-2, h*0.05, panW+2, h*0.90); ctx.strokeRect(panX-2, h*0.05, panW+2, h*0.90);

      let py = h * 0.09;
      const lh = 13;

      ctx.fillStyle = ACCENT; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('DATA PIPELINE', panX+4, py); py += lh;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(panX-2, py-3); ctx.lineTo(panX+panW, py-3); ctx.stroke(); py += 3;

      // trigger.file
      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('SoundHooves.trigger:', panX+4, py); py += lh-2;
      ctx.fillStyle = ev.rfid ? ACCENT : 'rgba(255,255,255,0.22)';
      ctx.fillText(`  ${ev.rfid ? 'AnimalID: DE3A·0847' : 'idle'}`, panX+4, py); py += lh-2;
      if (ev.lg01) { ctx.fillStyle = ACCENT; ctx.fillText(`  RecCount: ${46+cyc+1}`, panX+4, py); py += lh-2; }
      py += 3;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)'; ctx.beginPath(); ctx.moveTo(panX-2,py-2); ctx.lineTo(panX+panW,py-2); ctx.stroke(); py += 3;

      // CSV
      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('Tiererkennung.csv:', panX+4, py); py += lh-2;
      [
        ['RFID_T',  ev.rfid ? '08:42:17' : '—'],
        ['RFID',    ev.rfid ? 'DE3A7F82' : '—'],
        ['AnimalID',ev.rfid ? '0847' : '—'],
        ['LG01_T',  ev.lg01 ? '08:42:21' : '—'],
        ['LG02_T',  ev.lg02 ? '08:42:24' : '—'],
        ['OG02_T',  ev.og02 ? '08:42:25' : '—'],
        ['Good',    ev.og02 && (t-ev.og02)>25 ? '1' : '—'],
      ].forEach(([col,val]) => {
        const has = val !== '—';
        ctx.fillStyle = has ? 'rgba(200,230,74,0.6)' : 'rgba(255,255,255,0.15)';
        ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left'; ctx.fillText(`  ${col}`, panX+4, py);
        ctx.fillStyle = has ? ACCENT : 'rgba(255,255,255,0.18)'; ctx.textAlign = 'right'; ctx.fillText(val, panX+panW-4, py);
        ctx.textAlign = 'left'; py += lh-2;
      });
      py += 3;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)'; ctx.beginPath(); ctx.moveTo(panX-2,py-2); ctx.lineTo(panX+panW,py-2); ctx.stroke(); py += 3;

      // ML Models
      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('Predictive Modeling:', panX+4, py); py += lh-2;
      [['Random Forest',0],['Deep Learning',18],['QCC Analysis',34],['Ensemble',50]].forEach(([name,delay]) => {
        const active = ev.og02 && (t-ev.og02) > delay;
        ctx.fillStyle = active ? 'rgba(200,230,74,0.12)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(panX+2, py-9, panW-4, 12);
        ctx.fillStyle = active ? ACCENT : 'rgba(255,255,255,0.18)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(`→ ${name}`, panX+6, py);
        if (active) {
          const dots = '.'.repeat(1+(Math.floor(t/10)%3));
          ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.fillText(dots, panX+panW-4, py);
        }
        py += lh-2;
      });
      py += 4;

      // Prediction output
      const hasOut = ev.og02 && (t-ev.og02) > 65;
      ctx.fillStyle = hasOut ? 'rgba(40,180,40,0.12)' : 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = hasOut ? 'rgba(60,200,60,0.55)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.5;
      ctx.fillRect(panX+2, py, panW-4, 36); ctx.strokeRect(panX+2, py, panW-4, 36);
      ctx.fillStyle = hasOut ? 'rgba(60,230,60,0.95)' : 'rgba(255,255,255,0.14)';
      ctx.font = `bold ${hasOut?10:8}px JetBrains Mono, monospace`; ctx.textAlign = 'center';
      ctx.fillText(hasOut ? '✓ GOOD' : 'AWAITING...', panX+panW/2, py+16);
      if (hasOut) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '5px JetBrains Mono, monospace';
        ctx.fillText('SCORE 0.12 · CONF 94.3%', panX+panW/2, py+28);
      }
      py += 42;
      if (hasOut) {
        ctx.fillStyle = 'rgba(200,230,74,0.4)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText('→ DigiPlus Herd Mgmt', panX+panW/2, py);
      }

      // ── TOP HEADER ──
      ctx.fillStyle = ACCENT; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('SOUNDHOOVES — LAMENESS DETECTION', 10, 16);
      ctx.fillStyle = 'rgba(200,230,74,0.4)'; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('DAIRY COW PRECLINICAL MONITORING SYSTEM', 10, 28);
      const blinkOn = Math.floor(t/30) % 2 === 0;
      ctx.fillStyle = blinkOn ? 'rgba(60,210,60,0.9)' : 'rgba(60,210,60,0.2)';
      ctx.beginPath(); ctx.arc(w-28, 13, 4, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(60,210,60,0.85)'; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText('LIVE', w-10, 16);
      ctx.fillStyle = 'rgba(200,230,74,0.35)'; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('RPI4B · KASSEL', w-10, 28);

      t++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ────────────────────────────────────────────────────
     VISUAL 2 — Precision Weed Detection (NDVI/Sentinel-2)
     Shows: Satellite scanning, color-coded NDVI field,
            weed zone targeting, spray markers
  ──────────────────────────────────────────────────── */
  function initVisual2(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0;
    let raf;

    // Pre-generate the NDVI field map
    const COLS = 14, ROWS = 10;
    const cellW = (w * 0.72) / COLS;
    const cellH = (h * 0.5) / ROWS;
    const fieldX = w * 0.14, fieldY = h * 0.34;

    // Seed random NDVI values
    const ndviMap = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        // Create spatial pattern — weed zones cluster in certain areas
        const n = Math.sin(c * 0.8 + r * 0.6) * 0.3 +
                  Math.cos(c * 1.2 - r * 0.4) * 0.2 + 0.5;
        return Math.max(0.05, Math.min(0.95, n));
      })
    );

    function ndviColor(v, alpha = 1) {
      if (v < 0.2) return `rgba(180,30,30,${alpha})`;   // bare soil — red
      if (v < 0.4) return `rgba(210,120,20,${alpha})`;  // weak vegetation — orange
      if (v < 0.6) return `rgba(200,180,20,${alpha})`;  // moderate vegetation — yellow
      return            `rgba(40,130,40,${alpha})`;      // healthy vegetation — green
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#040804';
      ctx.fillRect(0, 0, w, h);

      // ── Satellite icon (top center, orbiting slowly) ──
      const satX = w * 0.5 + Math.sin(t * 0.01) * w * 0.2;
      const satY = h * 0.1;

      ctx.save();
      ctx.translate(satX, satY);
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -5, 24, 10);  // body
      ctx.lineWidth = 1;
      ctx.strokeRect(-24, -3, 10, 6);   // left panel
      ctx.strokeRect(14,  -3, 10, 6);   // right panel
      ctx.restore();

      // Satellite scan beam down to field
      const scanTargetX = fieldX + (COLS/2) * cellW;
      const scanTargetY = fieldY;
      ctx.strokeStyle = 'rgba(200,230,74,0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(satX, satY + 8);
      ctx.lineTo(scanTargetX - w * 0.15, scanTargetY);
      ctx.lineTo(scanTargetX + w * 0.15, scanTargetY);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,230,74,0.03)';
      ctx.fill();

      // ── Moving scan line across field ──
      const scanX = fieldX + ((t * 0.012) % 1) * (COLS * cellW);

      // ── NDVI Field Grid ──
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = fieldX + c * cellW;
          const y = fieldY + r * cellH;
          const v = ndviMap[r][c];

          // Cell fill
          ctx.fillStyle = ndviColor(v, 0.75);
          ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);

          // Scan brightness
          const distFromScan = Math.abs(x + cellW/2 - scanX);
          if (distFromScan < cellW * 1.5) {
            const glow = (1 - distFromScan / (cellW * 1.5)) * 0.35;
            ctx.fillStyle = `rgba(200,230,74,${glow})`;
            ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
          }

          // NDVI value in cell
          if (cellW > 30) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.font = '6px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(v.toFixed(2), x + cellW/2, y + cellH/2 + 2);
          }

          // ── Weed zone targeting circle ──
          if (v < 0.4) {
            const pulse = Math.sin(t * 0.06 + c + r) * 0.5 + 0.5;
            ctx.strokeStyle = `rgba(255,60,60,${0.4 + pulse * 0.4})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x + cellW/2, y + cellH/2, cellW * 0.45, 0, Math.PI * 2);
            ctx.stroke();

            // Spray icon (cross)
            ctx.strokeStyle = `rgba(255,60,60,${0.5 + pulse * 0.3})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + cellW/2 - 4, y + 5);
            ctx.lineTo(x + cellW/2 + 4, y + 5);
            ctx.moveTo(x + cellW/2, y + 2);
            ctx.lineTo(x + cellW/2, y + 8);
            ctx.stroke();
          }
        }
      }

      // Scan line glow
      ctx.strokeStyle = 'rgba(200,230,74,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scanX, fieldY);
      ctx.lineTo(scanX, fieldY + ROWS * cellH);
      ctx.stroke();

      // ── NDVI Legend (right side) ──
      const lgX = fieldX + COLS * cellW + 20, lgY = fieldY + 10;
      const lgBands = [
        { label: '< 0.2',   color: 'rgba(180,30,30,0.8)',  text: 'Bare Soil' },
        { label: '0.2–0.4', color: 'rgba(210,120,20,0.8)', text: 'Weak · Weed Zone' },
        { label: '0.4–0.6', color: 'rgba(200,180,20,0.8)', text: 'Moderate' },
        { label: '> 0.6',   color: 'rgba(40,130,40,0.8)',  text: 'Healthy' },
      ];
      lgBands.forEach(({ label, color, text }, i) => {
        const ly = lgY + i * 24;
        ctx.fillStyle = color;
        ctx.fillRect(lgX, ly, 10, 10);
        ctx.fillStyle = DIM_TEXT;
        ctx.font = '7px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(text, lgX + 14, ly + 8);
      });

      // ── Labels ──
      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SENTINEL-2 NDVI ANALYSIS', 16, 22);
      ctx.fillStyle = DIM_TEXT;
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.fillText('10m SPATIAL RESOLUTION · BAND 4 + 8', 16, 36);

      ctx.textAlign = 'right';
      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.fillText('WEED DETECTION', w - 16, 22);
      ctx.fillStyle = 'rgba(255,80,80,0.8)';
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.fillText('⬤ SPRAY TARGETS IDENTIFIED', w - 16, 36);

      // Field label
      ctx.fillStyle = 'rgba(200,230,74,0.4)';
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NDVI FIELD MAP — SPRAY PRIORITY ZONES', fieldX + COLS * cellW / 2, fieldY - 10);

      t++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ────────────────────────────────────────────────────
     VISUAL 3 — Drought Stress & Irrigation Priority Map
     Shows: Moisture gradient zones, NDWI/NDVI readouts,
            water drop animations, irrigation priority badges
  ──────────────────────────────────────────────────── */
  function initVisual3(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0;
    let raf;

    const COLS = 10, ROWS = 7;
    const cellW = (w * 0.55) / COLS;
    const cellH = (h * 0.55) / ROWS;
    const fieldX = w * 0.08, fieldY = h * 0.22;

    // Drought stress map (0 = fully irrigated, 1 = severe drought)
    const stressMap = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => {
        const v = Math.sin(c * 0.9 - r * 0.7 + 0.5) * 0.4 +
                  Math.cos(c * 0.4 + r * 0.8) * 0.35 + 0.5;
        return Math.max(0, Math.min(1, v));
      })
    );

    function stressColor(s, alpha = 0.8) {
      // 0=blue(irrigated), 0.5=yellow(moderate), 1=red(drought)
      const r = Math.round(s * 200 + 20);
      const g = Math.round((1 - Math.abs(s - 0.5) * 2) * 120 + 30);
      const b = Math.round((1 - s) * 200 + 20);
      return `rgba(${r},${g},${b},${alpha})`;
    }

    function priorityLabel(s) {
      if (s > 0.65) return { text: 'HIGH', col: 'rgba(220,50,50,0.9)' };
      if (s > 0.35) return { text: 'MED',  col: 'rgba(220,160,30,0.9)' };
      return              { text: 'LOW',  col: 'rgba(60,160,60,0.9)' };
    }

    // Water drop positions (falling in irrigated zones)
    const drops = Array.from({ length: 16 }, (_, i) => ({
      x: fieldX + Math.random() * COLS * cellW,
      y: Math.random() * h,
      speed: 0.5 + Math.random() * 1.2,
      col: Math.floor(Math.random() * COLS),
      row: Math.floor(Math.random() * ROWS),
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#020408';
      ctx.fillRect(0, 0, w, h);

      // ── Drought Field Grid ──
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = fieldX + c * cellW;
          const y = fieldY + r * cellH;
          const s = stressMap[r][c];

          ctx.fillStyle = stressColor(s, 0.7);
          ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);

          // Cracked texture on drought cells (high stress)
          if (s > 0.65) {
            ctx.strokeStyle = 'rgba(0,0,0,0.4)';
            ctx.lineWidth = 0.5;
            for (let cr = 0; cr < 3; cr++) {
              ctx.beginPath();
              ctx.moveTo(x + cellW * 0.2 + cr * cellW * 0.2, y + cellH * 0.2);
              ctx.lineTo(x + cellW * 0.4 + cr * cellW * 0.15, y + cellH * 0.8);
              ctx.stroke();
            }
          }

          // Priority badge
          const { text, col } = priorityLabel(s);
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(x + 3, y + 3, 22, 11);
          ctx.fillStyle = col;
          ctx.font = 'bold 6px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(text, x + 14, y + 11);

          // NDWI value
          const ndwi = (1 - s * 0.8 - 0.1).toFixed(2);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = '5px JetBrains Mono, monospace';
          ctx.fillText(ndwi, x + cellW/2, y + cellH - 4);
        }
      }

      // ── Animated water drops (only over low-stress zones) ──
      drops.forEach(drop => {
        const s = stressMap[drop.row]?.[drop.col] ?? 0.5;
        if (s < 0.45) {
          // Draw teardrop
          const alpha = 0.5 + Math.sin(t * 0.05 + drop.x) * 0.3;
          ctx.fillStyle = `rgba(60,140,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(drop.x, drop.y % h, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Splash ring when hitting ground
          if ((drop.y % h) > fieldY + ROWS * cellH - 10) {
            ctx.strokeStyle = `rgba(60,140,255,0.3)`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.arc(drop.x, fieldY + ROWS * cellH - 5, 6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        drop.y = (drop.y + drop.speed) % (h + 20);
      });

      // ── Satellite icon (top right) ──
      const satX = w * 0.82, satY = h * 0.1;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.translate(satX, satY);
      ctx.rotate(t * 0.008);
      ctx.strokeRect(-10, -4, 20, 8);
      ctx.strokeRect(-20, -2.5, 8, 5);
      ctx.strokeRect(12, -2.5, 8, 5);
      ctx.restore();

      // Satellite beam to field
      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.beginPath();
      ctx.moveTo(satX, satY + 6);
      ctx.lineTo(fieldX, fieldY);
      ctx.lineTo(fieldX + COLS * cellW, fieldY);
      ctx.closePath();
      ctx.stroke();

      // ── Right panel: stats ──
      const panX = fieldX + COLS * cellW + 24;
      const panY = fieldY;

      // NDVI bar
      const metrics = [
        { label: 'AVG NDVI',  val: 0.48, unit: '' },
        { label: 'AVG NDWI',  val: 0.31, unit: '' },
        { label: 'STRESS IDX',val: 0.62, unit: '' },
        { label: 'IRRIG NEED', val: 0.74, unit: '' },
      ];
      metrics.forEach(({ label, val }, i) => {
        const my = panY + i * 42;
        ctx.fillStyle = DIM_TEXT;
        ctx.font = '7px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, panX, my + 10);

        // Track
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(panX, my + 16, w * 0.28, 4);
        // Fill
        const fillW = val * w * 0.28;
        const barCol = val > 0.6 ? 'rgba(220,60,60,0.8)' : val > 0.35 ? 'rgba(220,160,30,0.8)' : ACCENT;
        ctx.fillStyle = barCol;
        ctx.fillRect(panX, my + 16, fillW, 4);

        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(val.toFixed(2), panX + w * 0.28, my + 23);
      });

      // ── Labels ──
      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('DROUGHT STRESS MONITOR', 16, 22);
      ctx.fillStyle = DIM_TEXT;
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.fillText('NDVI + NDWI · SENTINEL-2 L2A', 16, 36);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(60,140,255,0.9)';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.fillText('IRRIGATION PRIORITY MAP', w - 16, 22);
      ctx.fillStyle = DIM_TEXT;
      ctx.font = '8px JetBrains Mono, monospace';
      ctx.fillText('HIGH · MED · LOW ZONES', w - 16, 36);

      // Legend
      const lgItems = [
        { col: 'rgba(20,80,200,0.8)',  text: 'Irrigated' },
        { col: 'rgba(180,160,20,0.8)', text: 'Moderate' },
        { col: 'rgba(200,40,40,0.8)',  text: 'Drought' },
      ];
      lgItems.forEach(({ col, text }, i) => {
        const lx = 16 + i * 80;
        ctx.fillStyle = col;
        ctx.fillRect(lx, h - 22, 8, 8);
        ctx.fillStyle = DIM_TEXT;
        ctx.font = '7px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(text, lx + 12, h - 15);
      });

      t++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ────────────────────────────────────────────────────
     VISUAL 4 — Virtual Fencing GPS Cue Simulation
     Shows: pasture boundary, animals with correlated
     random walk, audio/stimulus cue escalation, live
     per-animal training bars + herd stats
  ──────────────────────────────────────────────────── */
  function initVisual4(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let raf;

    // Real fence shape (0,0)-(200,20)-(180,150)-(60,140)-(0,90), scaled to canvas
    const marginX = w * 0.06, marginY = h * 0.14;
    const fenceW = w * 0.58, fenceH = h * 0.72;
    const rawPts = [[0, 0], [200, 20], [180, 150], [60, 140], [0, 90]];
    const maxX = 200, maxY = 150;
    const fencePts = rawPts.map(([x, y]) => [
      marginX + (x / maxX) * fenceW,
      marginY + (1 - y / maxY) * fenceH,
    ]);
    const centroid = [
      fencePts.reduce((s, p) => s + p[0], 0) / fencePts.length,
      fencePts.reduce((s, p) => s + p[1], 0) / fencePts.length,
    ];

    const animals = Array.from({ length: 5 }, () => ({
      x: marginX + fenceW * (0.3 + Math.random() * 0.4),
      y: marginY + fenceH * (0.3 + Math.random() * 0.4),
      heading: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 0.3,
      training: 0.1 + Math.random() * 0.1,
      cues: 0, stimuli: 0,
      cueFlash: 0, cueType: 'none',
      trail: [],
    }));

    function pointInPolygon(x, y, pts) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    }

    function distToEdge(x, y, pts) {
      let min = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        let tt = len2 ? ((x - x1) * dx + (y - y1) * dy) / len2 : 0;
        tt = Math.max(0, Math.min(1, tt));
        const d = Math.hypot(x - (x1 + tt * dx), y - (y1 + tt * dy));
        if (d < min) min = d;
      }
      return min;
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#040804';
      ctx.fillRect(0, 0, w, h);

      // Fence polygon
      ctx.strokeStyle = 'rgba(200,230,74,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      fencePts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,230,74,0.03)';
      ctx.fill();

      animals.forEach(a => {
        a.heading += (Math.random() - 0.5) * 0.25;
        const inside = pointInPolygon(a.x, a.y, fencePts);
        const dist = distToEdge(a.x, a.y, fencePts);
        const nearBoundary = !inside || dist < 14;

        if (nearBoundary) {
          a.heading = Math.atan2(centroid[1] - a.y, centroid[0] - a.x);
          if (a.cueFlash <= 0) {
            if (!inside || dist < 5) {
              a.cueType = 'stimulus'; a.stimuli++;
              a.training = Math.min(1, a.training + 0.06);
            } else {
              a.cueType = 'audio'; a.cues++;
              if (Math.random() < a.training + 0.3) a.training = Math.min(1, a.training + 0.02);
            }
            a.cueFlash = 25;
          }
        } else {
          a.training = Math.max(0, a.training - 0.0003);
        }
        if (a.cueFlash > 0) a.cueFlash--;

        a.x += Math.cos(a.heading) * a.speed;
        a.y += Math.sin(a.heading) * a.speed;
        a.trail.push([a.x, a.y]);
        if (a.trail.length > 40) a.trail.shift();
      });

      animals.forEach(a => {
        ctx.strokeStyle = 'rgba(200,230,74,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        a.trail.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
        ctx.stroke();
      });

      animals.forEach(a => {
        if (a.cueFlash > 0) {
          const isStim = a.cueType === 'stimulus';
          const p = a.cueFlash / 25;
          ctx.strokeStyle = (isStim ? 'rgba(255,60,60,' : 'rgba(255,200,50,') + (p * 0.8) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 6 + (1 - p) * 14, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = ACCENT;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Right data panel — herd registry
      const panX = marginX + fenceW + 14, panW = w - panX - 8;
      ctx.fillStyle = 'rgba(200,230,74,0.02)';
      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.lineWidth = 1;
      ctx.fillRect(panX, h * 0.14, panW, h * 0.72);
      ctx.strokeRect(panX, h * 0.14, panW, h * 0.72);

      let py = h * 0.14 + 16;
      ctx.fillStyle = ACCENT; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('HERD REGISTRY', panX + 6, py); py += 12;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.beginPath(); ctx.moveTo(panX, py - 4); ctx.lineTo(panX + panW, py - 4); ctx.stroke();
      py += 4;

      let totalAudio = 0, totalStim = 0;
      animals.forEach((a, i) => {
        ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace';
        ctx.fillText(`animal_${i}`, panX + 6, py);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(panX + 6, py + 3, panW - 20, 4);
        ctx.fillStyle = a.cueFlash > 0 && a.cueType === 'stimulus' ? 'rgba(255,60,60,0.8)' : ACCENT;
        ctx.fillRect(panX + 6, py + 3, (panW - 20) * a.training, 4);
        py += 14;
        totalAudio += a.cues; totalStim += a.stimuli;
      });

      py += 4;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.beginPath(); ctx.moveTo(panX, py - 6); ctx.lineTo(panX + panW, py - 6); ctx.stroke();

      const resolvedPct = (totalAudio + totalStim) ? (totalAudio / (totalAudio + totalStim) * 100) : 0;
      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace';
      ctx.fillText(`AUDIO CUES: ${totalAudio}`, panX + 6, py); py += 12;
      ctx.fillText(`STIMULUS: ${totalStim}`, panX + 6, py); py += 12;
      ctx.fillStyle = 'rgba(40,180,40,0.85)'; ctx.font = 'bold 7px JetBrains Mono, monospace';
      ctx.fillText(`RESOLVED BY AUDIO: ${resolvedPct.toFixed(0)}%`, panX + 6, py);

      // Header
      ctx.fillStyle = ACCENT; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('VIRTUAL FENCING', 10, 16);
      ctx.fillStyle = DIM_TEXT; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('GPS CUE SIMULATION · AUDIO → STIMULUS', 10, 28);
      ctx.fillStyle = 'rgba(200,230,74,0.4)'; ctx.font = '7px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText('5-POINT PASTURE BOUNDARY', w - 10, 16);

      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ────────────────────────────────────────────────────
     VISUAL 5 — BeetleBot Dataset Capture & Annotation
     Shows: crop row scanned under cycling multi-light
     illumination (white/red/blue/green), insect capture
     + LabelMe-style annotation boxes, live dataset stats
  ──────────────────────────────────────────────────── */
  function initVisual5(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0;
    let raf;

    const sceneX = w * 0.04, sceneY = h * 0.10;
    const sceneW = w * 0.62, sceneH = h * 0.8;
    const panX = sceneX + sceneW + 14, panW = w - panX - 10;

    const LIGHTS = [
      { name: 'WHITE', col: 'rgba(255,255,255,0.9)', glow: 'rgba(255,255,255,0.05)' },
      { name: 'RED',   col: 'rgba(255,60,60,0.9)',   glow: 'rgba(255,60,60,0.07)' },
      { name: 'BLUE',  col: 'rgba(70,130,255,0.9)',  glow: 'rgba(70,130,255,0.07)' },
      { name: 'GREEN', col: 'rgba(90,220,90,0.9)',   glow: 'rgba(90,220,90,0.07)' },
    ];
    const CYCLE = 130; // frames per light channel

    const leaves = Array.from({ length: 24 }, () => ({
      x: sceneX + Math.random() * sceneW,
      y: sceneY + sceneH * 0.35 + Math.random() * sceneH * 0.55,
      r: 8 + Math.random() * 10,
      rot: Math.random() * Math.PI,
    }));

    const insects = [
      { x: sceneX + sceneW * 0.28, y: sceneY + sceneH * 0.55, pest: true,  label: 'A-CPB' },
      { x: sceneX + sceneW * 0.52, y: sceneY + sceneH * 0.68, pest: false, label: 'A-Ladybird' },
      { x: sceneX + sceneW * 0.74, y: sceneY + sceneH * 0.5,  pest: true,  label: 'L-CPB' },
    ];

    let imagesCaptured = 0, instancesLabeled = 0, lastCaptureCycle = -1;

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#040804';
      ctx.fillRect(0, 0, w, h);

      const lightIdx = Math.floor(t / CYCLE) % LIGHTS.length;
      const light = LIGHTS[lightIdx];

      ctx.fillStyle = light.glow;
      ctx.fillRect(sceneX, sceneY, sceneW, sceneH);
      ctx.strokeStyle = 'rgba(200,230,74,0.15)'; ctx.lineWidth = 1;
      ctx.strokeRect(sceneX, sceneY, sceneW, sceneH);

      // Robot chassis rail + light strip along the top
      ctx.fillStyle = 'rgba(220,215,190,0.12)';
      ctx.fillRect(sceneX, sceneY, sceneW, sceneH * 0.14);
      ctx.fillStyle = light.col;
      ctx.fillRect(sceneX + 6, sceneY + sceneH * 0.12, sceneW - 12, 3);

      leaves.forEach(l => {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.fillStyle = lightIdx === 3 ? 'rgba(120,230,120,0.5)' : 'rgba(60,140,60,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 0, l.r, l.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Capture flash — once per light-channel cycle
      const framesIntoChannel = t % CYCLE;
      const capturing = framesIntoChannel < 14;
      const cycleIdx = Math.floor(t / CYCLE);
      if (capturing && cycleIdx !== lastCaptureCycle) {
        lastCaptureCycle = cycleIdx;
        imagesCaptured++;
      }
      if (capturing) {
        const flashP = 1 - framesIntoChannel / 14;
        ctx.strokeStyle = `rgba(255,255,255,${flashP * 0.8})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(sceneX + 3, sceneY + 3, sceneW - 6, sceneH - 6);
      }

      // Insects + LabelMe-style annotation boxes
      insects.forEach((ins, i) => {
        ctx.fillStyle = ins.pest ? 'rgba(255,80,60,0.9)' : 'rgba(120,220,255,0.9)';
        ctx.beginPath();
        ctx.ellipse(ins.x, ins.y, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        const period = 220;
        const localT = (t + i * 70) % period;
        if (localT < 50) {
          const p = localT / 50;
          const bw = 22, bh = 18;
          ctx.strokeStyle = 'rgba(200,230,74,0.9)'; ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(ins.x - bw / 2, ins.y - bh / 2, bw * Math.min(1, p * 2), bh * Math.min(1, p * 2));
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(200,230,74,0.8)'; ctx.font = 'bold 6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText(ins.label, ins.x - bw / 2, ins.y - bh / 2 - 3);
          if (Math.floor(localT) === 49 && !ins._counted) { ins._counted = true; instancesLabeled++; }
        } else {
          ins._counted = false;
        }
      });

      ctx.fillStyle = ACCENT; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('BEETLEBOT — DATASET CAPTURE', 10, 16);
      ctx.fillStyle = DIM_TEXT; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('MULTI-LIGHT IMAGING · LABELME ANNOTATION', 10, 28);

      // Right data panel
      ctx.fillStyle = 'rgba(200,230,74,0.02)';
      ctx.strokeStyle = 'rgba(200,230,74,0.1)'; ctx.lineWidth = 1;
      ctx.fillRect(panX, sceneY, panW, sceneH);
      ctx.strokeRect(panX, sceneY, panW, sceneH);

      let py = sceneY + 16;
      ctx.fillStyle = ACCENT; ctx.font = 'bold 7px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('DATASET BUILDER', panX + 6, py); py += 14;
      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.beginPath(); ctx.moveTo(panX, py - 4); ctx.lineTo(panX + panW, py - 4); ctx.stroke();
      py += 6;

      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace';
      ctx.fillText('LIGHT CHANNEL', panX + 6, py); py += 12;
      ctx.fillStyle = light.col; ctx.font = 'bold 8px JetBrains Mono, monospace';
      ctx.fillText('● ' + light.name, panX + 6, py); py += 18;

      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace';
      ctx.fillText('IMAGES CAPTURED', panX + 6, py); py += 12;
      ctx.fillStyle = WHITE; ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText(String(imagesCaptured), panX + 6, py); py += 18;

      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.font = '6px JetBrains Mono, monospace';
      ctx.fillText('INSTANCES LABELED', panX + 6, py); py += 12;
      ctx.fillStyle = ACCENT; ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText(String(instancesLabeled), panX + 6, py); py += 22;

      ctx.strokeStyle = 'rgba(200,230,74,0.1)';
      ctx.beginPath(); ctx.moveTo(panX, py - 8); ctx.lineTo(panX + panW, py - 8); ctx.stroke();

      ctx.fillStyle = 'rgba(200,230,74,0.45)'; ctx.font = '6px JetBrains Mono, monospace';
      ctx.fillText('TOOL: LabelMe', panX + 6, py); py += 12;
      ctx.fillText('CLASSES: 8 · life-stage aware', panX + 6, py); py += 12;
      ctx.fillText('CPB · Ladybird · Aphid', panX + 6, py);

      t++;
      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }

  /* ── Init all visuals when canvas is in viewport ── */
  function initAll() {
    const entries = [
      { id: 'canvas-proj-0', fn: initVisual0 },
      { id: 'canvas-proj-1', fn: initVisual1 },
      { id: 'canvas-proj-2', fn: initVisual2 },
      { id: 'canvas-proj-3', fn: initVisual3 },
      { id: 'canvas-proj-4', fn: initVisual4 },
      { id: 'canvas-proj-5', fn: initVisual5 },
    ];

    entries.forEach(({ id, fn }) => {
      const canvas = document.getElementById(id);
      if (!canvas) return;

      const obs = new IntersectionObserver((items) => {
        if (items[0].isIntersecting) {
          fn(canvas);
          obs.disconnect();
        }
      }, { threshold: 0.1 });

      obs.observe(canvas);
    });
  }

  // Run after DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

})();
