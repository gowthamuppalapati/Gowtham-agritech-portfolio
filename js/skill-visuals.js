/* ============================================================
   SKILL-VISUALS.JS — Six canvas animations for skill domains
   1. Agronomy      — field health map
   2. Programming   — Python terminal / code stream
   3. Geospatial    — satellite + NDVI QGIS layers
   4. Dev Tools     — Git commit graph
   5. Cloud         — AWS server cluster
   6. OS & Tools    — Linux terminal with commands
   ============================================================ */

(function () {

  const ACCENT   = '#c8e64a';
  const DIM      = 'rgba(255,255,255,0.28)';
  const MID      = 'rgba(255,255,255,0.6)';

  function dpr(canvas) {
    const r = window.devicePixelRatio || 1;
    canvas.width  = canvas.offsetWidth  * r;
    canvas.height = canvas.offsetHeight * r;
    const ctx = canvas.getContext('2d');
    ctx.scale(r, r);
    return { ctx, w: canvas.offsetWidth, h: canvas.offsetHeight };
  }

  function dots(ctx, w, h) {
    for (let x = 0; x < w; x += 28) for (let y = 0; y < h; y += 28) {
      ctx.fillStyle = 'rgba(200,230,74,0.04)'; ctx.fillRect(x, y, 1, 1);
    }
  }

  /* ─────────────────────────────────────────────────────
     SK-1  Agronomy — Field health map with weed zones
  ───────────────────────────────────────────────────── */
  function initSk1(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;
    const R = 10, C = 14;
    const cw = (w * 0.78) / C, ch = (h * 0.65) / R;
    const fx = w * 0.10, fy = h * 0.20;

    const field = Array.from({length: R}, (_, r) =>
      Array.from({length: C}, (_, c) => {
        const v = Math.sin(c*0.85+r*0.65)*0.28 + Math.cos(c*0.55-r*0.75)*0.22 + 0.58;
        return Math.max(0.08, Math.min(0.98, v));
      })
    );

    function fCol(v, a=0.72) {
      if (v < 0.35) return `rgba(170,75,18,${a})`;
      if (v < 0.55) return `rgba(135,155,25,${a})`;
      return `rgba(35,115,28,${a})`;
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#020402'; ctx.fillRect(0, 0, w, h);
      dots(ctx, w, h);

      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          const x = fx + c*cw, y = fy + r*ch, v = field[r][c];
          ctx.fillStyle = fCol(v); ctx.fillRect(x+1, y+1, cw-2, ch-2);

          if (v > 0.55) {
            ctx.strokeStyle = 'rgba(40,200,40,0.18)'; ctx.lineWidth = 0.5;
            for (let i = 1; i < 4; i++) {
              ctx.beginPath(); ctx.moveTo(x+2, y+ch/4*i); ctx.lineTo(x+cw-2, y+ch/4*i); ctx.stroke();
            }
          }
          if (v < 0.38) {
            const p = Math.sin(t*0.05+c+r)*0.4+0.6;
            ctx.strokeStyle = `rgba(255,100,30,${p*0.65})`; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(x+cw/2, y+ch/2, Math.min(cw,ch)*0.38, 0, Math.PI*2); ctx.stroke();
          }
        }
      }

      const scanY = fy + ((t*0.007)%1)*R*ch;
      ctx.strokeStyle = 'rgba(200,230,74,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, scanY); ctx.lineTo(fx+C*cw, scanY); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,230,74,0.25)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(fx, fy, C*cw, R*ch);

      const lgX = fx + C*cw + 14, lgY = fy + 10;
      [['Healthy Crop','rgba(35,115,28,0.8)'],['Moderate','rgba(135,155,25,0.8)'],['Weed Zone','rgba(170,75,18,0.8)']].forEach(([lbl,col],i) => {
        ctx.fillStyle = col; ctx.fillRect(lgX, lgY+i*22, 9, 9);
        ctx.fillStyle = DIM; ctx.font = '7px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(lbl, lgX+13, lgY+i*22+8);
      });

      ctx.fillStyle = ACCENT; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('FIELD HEALTH MAP', 10, 18);
      ctx.fillStyle = DIM; ctx.font = '7px JetBrains Mono, monospace';
      ctx.fillText('WEED PRESSURE · CROP DENSITY · BIOMASS', 10, 30);
      ctx.fillStyle = 'rgba(200,230,74,0.5)'; ctx.textAlign = 'right';
      ctx.fillText(`SCAN ${Math.floor(((t*0.007)%1)*100)}%`, w-10, 18);

      t++; raf = requestAnimationFrame(draw);
    }
    draw(); return () => cancelAnimationFrame(raf);
  }

  /* ─────────────────────────────────────────────────────
     SK-2  Programming — Python terminal / code stream
  ───────────────────────────────────────────────────── */
  function initSk2(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;

    const lines = [
      { t: '# Geospatial analysis pipeline',    c: 'rgba(100,210,100,0.7)' },
      { t: 'import rasterio, numpy as np',       c: ACCENT },
      { t: 'import geopandas as gpd',            c: ACCENT },
      { t: '',                                    c: '' },
      { t: 'def compute_ndvi(red, nir):',        c: 'rgba(100,180,255,0.9)' },
      { t: '    return (nir-red)/(nir+red)',      c: MID },
      { t: '',                                    c: '' },
      { t: 'src = rasterio.open("field.tif")',   c: MID },
      { t: 'red = src.read(4).astype(float)',     c: MID },
      { t: 'nir = src.read(8).astype(float)',     c: MID },
      { t: 'ndvi = compute_ndvi(red, nir)',       c: MID },
      { t: '',                                    c: '' },
      { t: 'weed_mask = ndvi < 0.35',            c: MID },
      { t: 'print(f"Zones: {weed_mask.sum()}")', c: MID },
      { t: '>>> Weed zones: 23 parcels',          c: 'rgba(40,220,40,0.8)' },
    ];

    const CYCLE = 500, SPEED = 1.8;
    const fs = Math.min(11, w / 38);

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#080c08'; ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(30,35,30,0.95)'; ctx.fillRect(0, 0, w, 26);
      ctx.strokeStyle = 'rgba(200,230,74,0.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0,26); ctx.lineTo(w,26); ctx.stroke();
      [['rgba(255,90,90,0.7)',14],['rgba(255,200,50,0.7)',30],['rgba(50,210,80,0.7)',46]].forEach(([col,x]) => {
        ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,13,5,0,Math.PI*2); ctx.fill();
      });
      ctx.fillStyle = DIM; ctx.font = '8px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('Python 3.11  —  ndvi_pipeline.py', w/2, 17);

      const frame = t % CYCLE;
      const total = SPEED * frame;
      let charCount = 0, lineY = 42;

      lines.forEach(({ t: text, c }) => {
        if (lineY > h - 50) return;
        const start = charCount, end = charCount + text.length + 1;
        if (total > start) {
          const shown = text.slice(0, Math.max(0, Math.floor(total - start)));
          ctx.fillStyle = c || 'transparent';
          ctx.font = `${fs}px JetBrains Mono, monospace`; ctx.textAlign = 'left';
          if (shown) ctx.fillText(shown, 14, lineY);
          if (total >= start && total < end && Math.floor(t/15)%2===0) {
            const cx2 = 14 + ctx.measureText(shown).width;
            ctx.fillStyle = ACCENT; ctx.fillRect(cx2, lineY-fs+2, 2, fs+1);
          }
        }
        charCount = end; lineY += fs + 5;
      });

      // Mini bar chart
      const barY = h - 46;
      ctx.fillStyle = 'rgba(200,230,74,0.25)'; ctx.font = '6px JetBrains Mono, monospace'; ctx.textAlign = 'left';
      ctx.fillText('NDVI DISTRIBUTION', 14, barY - 4);
      [0.12,0.28,0.45,0.63,0.78,0.55,0.34,0.19,0.42,0.68].forEach((v,i) => {
        const bx = 14+i*26, bh = v*32;
        ctx.fillStyle = v<0.35 ? 'rgba(170,75,18,0.7)' : v<0.55 ? 'rgba(200,180,20,0.7)' : 'rgba(35,140,35,0.7)';
        ctx.fillRect(bx, barY+32-bh, 20, bh);
      });

      t++; raf = requestAnimationFrame(draw);
    }
    draw(); return () => cancelAnimationFrame(raf);
  }

  /* ─────────────────────────────────────────────────────
     SK-3  Geospatial — QGIS layers + NDVI map + satellite
  ───────────────────────────────────────────────────── */
  function initSk3(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;
    const R = 8, C = 11;
    const cw = (w*0.58)/C, ch = (h*0.60)/R;
    const mx = w*0.08, my = h*0.25;

    const ndviMap = Array.from({length:R},(_,r)=>Array.from({length:C},(_,c)=>{
      const v=Math.sin(c*0.8+r*0.6)*0.25+Math.cos(c*0.5-r*0.7)*0.2+0.55;
      return Math.max(0.05,Math.min(0.95,v));
    }));

    function nCol(v,a=0.78) {
      if(v<0.25) return `rgba(170,28,28,${a})`;
      if(v<0.45) return `rgba(200,120,18,${a})`;
      if(v<0.65) return `rgba(175,175,18,${a})`;
      return `rgba(28,125,28,${a})`;
    }

    function draw() {
      ctx.clearRect(0,0,w,h); ctx.fillStyle='#030405'; ctx.fillRect(0,0,w,h); dots(ctx,w,h);

      const satCX=w*0.36, satCY=h*0.10, ang=t*0.016;
      const sx=satCX+Math.cos(ang)*w*0.20, sy=satCY+Math.sin(ang)*h*0.065;

      ctx.strokeStyle='rgba(200,230,74,0.1)'; ctx.lineWidth=1; ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.ellipse(satCX,satCY,w*0.20,h*0.065,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);

      ctx.save(); ctx.translate(sx,sy); ctx.rotate(ang);
      ctx.strokeStyle=ACCENT; ctx.lineWidth=1.5;
      ctx.strokeRect(-8,-3,16,6); ctx.strokeRect(-16,-2,6,4); ctx.strokeRect(10,-2,6,4);
      ctx.restore();

      ctx.strokeStyle='rgba(200,230,74,0.1)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(sx,sy+5); ctx.lineTo(mx,my); ctx.lineTo(mx+C*cw,my); ctx.closePath(); ctx.stroke();
      ctx.fillStyle='rgba(200,230,74,0.02)'; ctx.fill();

      const scanX = mx+((t*0.009)%1)*C*cw;
      for(let r=0;r<R;r++) for(let c=0;c<C;c++) {
        const x=mx+c*cw,y=my+r*ch,v=ndviMap[r][c];
        ctx.fillStyle=nCol(v,0.72); ctx.fillRect(x+1,y+1,cw-2,ch-2);
        const d=Math.abs(x+cw/2-scanX);
        if(d<cw*1.5){ctx.fillStyle=`rgba(200,230,74,${(1-d/(cw*1.5))*0.28})`;ctx.fillRect(x+1,y+1,cw-2,ch-2);}
      }
      ctx.strokeStyle='rgba(200,230,74,0.45)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(scanX,my); ctx.lineTo(scanX,my+R*ch); ctx.stroke();
      ctx.strokeStyle='rgba(200,230,74,0.22)'; ctx.lineWidth=1; ctx.strokeRect(mx,my,C*cw,R*ch);

      // QGIS panel
      const px=mx+C*cw+14, pw=w-px-8;
      ctx.fillStyle='rgba(200,230,74,0.02)'; ctx.strokeStyle='rgba(200,230,74,0.1)'; ctx.lineWidth=1;
      ctx.fillRect(px,my,pw,R*ch); ctx.strokeRect(px,my,pw,R*ch);
      ctx.fillStyle='rgba(200,230,74,0.6)'; ctx.font='bold 6px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('QGIS LAYERS',px+5,my+11);
      ctx.strokeStyle='rgba(200,230,74,0.1)'; ctx.beginPath(); ctx.moveTo(px,my+15); ctx.lineTo(px+pw,my+15); ctx.stroke();
      [
        {n:'NDVI_2024.tif',        col:'rgba(35,140,35,0.8)',   on:true },
        {n:'Sentinel2_B8.tif',     col:'rgba(80,150,220,0.8)',  on:true },
        {n:'field_boundary.shp',   col:ACCENT,                  on:true },
        {n:'NDWI_drought.tif',     col:'rgba(50,90,220,0.7)',   on:false},
        {n:'weed_zones.shp',       col:'rgba(200,80,28,0.8)',   on:false},
      ].forEach(({n,col,on},i)=>{
        const ly=my+23+i*18;
        ctx.fillStyle=on?col:'rgba(255,255,255,0.2)'; ctx.fillRect(px+5,ly-7,8,8);
        ctx.fillStyle=on?MID:DIM; ctx.font='6px JetBrains Mono, monospace'; ctx.textAlign='left';
        ctx.fillText(n,px+17,ly);
      });

      ctx.fillStyle=ACCENT; ctx.font='bold 9px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('REMOTE SENSING — NDVI', 10, 18);
      ctx.fillStyle=DIM; ctx.font='7px JetBrains Mono, monospace';
      ctx.fillText('SENTINEL-2 · QGIS · RASTERIO · RIOXARRAY', 10, 30);
      ctx.fillStyle='rgba(200,230,74,0.35)'; ctx.textAlign='center';
      ctx.fillText('NDVI CLASSIFICATION MAP', mx+C*cw/2, my-6);

      t++; raf=requestAnimationFrame(draw);
    }
    draw(); return ()=>cancelAnimationFrame(raf);
  }

  /* ─────────────────────────────────────────────────────
     SK-4  Dev Tools — Git commit graph
  ───────────────────────────────────────────────────── */
  function initSk4(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;

    const mainC = ACCENT, devC = 'rgba(100,185,255,0.9)', featC = 'rgba(200,100,255,0.9)', fixC = 'rgba(255,100,100,0.9)';

    const commits = [
      {x:0.50,y:0.90,b:'main',  msg:'Initial commit',          sha:'a1b2c3',col:mainC},
      {x:0.50,y:0.78,b:'main',  msg:'Add config parser',       sha:'e4f5a6',col:mainC},
      {x:0.28,y:0.70,b:'dev',   msg:'Feature branch',          sha:'c7d8e9',col:devC },
      {x:0.50,y:0.66,b:'main',  msg:'RFID decode impl',        sha:'0a1b2c',col:mainC},
      {x:0.28,y:0.58,b:'dev',   msg:'RS crash recovery',       sha:'d4e5f6',col:devC },
      {x:0.72,y:0.62,b:'hotfix',msg:'Fix keepalive timeout',   sha:'b7c8d9',col:fixC },
      {x:0.50,y:0.50,b:'main',  msg:'Merge dev → main',        sha:'f0a1b2',col:mainC},
      {x:0.28,y:0.42,b:'dev',   msg:'Guard functions',         sha:'3d4e5f',col:devC },
      {x:0.50,y:0.34,b:'main',  msg:'Config-driven params',    sha:'a7b8c9',col:mainC},
      {x:0.50,y:0.22,b:'main',  msg:'Merge Dev4 → main',       sha:'e0f1a2',col:mainC},
      {x:0.50,y:0.11,b:'main',  msg:'Pre-deployment fixes',    sha:'c3d4e5',col:mainC},
    ];
    const edges=[[0,1],[1,2],[1,3],[2,4],[3,5],[3,6],[4,6],[5,6],[6,7],[6,8],[7,8],[8,9],[9,10]];

    function draw() {
      ctx.clearRect(0,0,w,h); ctx.fillStyle='#080808'; ctx.fillRect(0,0,w,h); dots(ctx,w,h);

      const vis=Math.min(commits.length, Math.floor(t*0.025)+1);

      edges.forEach(([a,b])=>{
        if(a>=vis||b>=vis) return;
        const ca=commits[a],cb=commits[b];
        ctx.strokeStyle=ca.b===cb.b?ca.col.replace('0.9','0.25'):'rgba(255,255,255,0.08)';
        ctx.lineWidth=1.5;
        ctx.beginPath(); ctx.moveTo(ca.x*w,ca.y*h);
        ctx.bezierCurveTo(ca.x*w,(ca.y+cb.y)/2*h,cb.x*w,(ca.y+cb.y)/2*h,cb.x*w,cb.y*h);
        ctx.stroke();
      });

      commits.slice(0,vis).forEach(({x,y,col,msg,sha},i)=>{
        const cx2=x*w,cy=y*h,isNew=i===vis-1;
        ctx.fillStyle=col; ctx.beginPath(); ctx.arc(cx2,cy,isNew?7:5,0,Math.PI*2); ctx.fill();
        if(isNew){ctx.strokeStyle=col.replace('0.9','0.35');ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx2,cy,11,0,Math.PI*2);ctx.stroke();}
        const tx=x>0.5?cx2-14:cx2+14, al=x>0.5?'right':'left';
        ctx.fillStyle=DIM; ctx.font='6px JetBrains Mono, monospace'; ctx.textAlign=al; ctx.fillText(sha,tx,cy-7);
        ctx.fillStyle=col.replace('0.9','0.8'); ctx.font='7px JetBrains Mono, monospace';
        ctx.fillText(msg.length>22?msg.slice(0,22)+'…':msg,tx,cy+7);
      });

      [[0.50,0.06,'main',mainC],[0.28,0.38,'dev',devC],[0.72,0.58,'hotfix',fixC]].forEach(([x,y,n,col])=>{
        ctx.fillStyle=col; ctx.font='bold 7px JetBrains Mono, monospace'; ctx.textAlign='center';
        ctx.fillText(n,x*w,y*h);
      });

      ctx.fillStyle=ACCENT; ctx.font='bold 9px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('GIT COMMIT GRAPH', 10, 18);
      ctx.fillStyle=DIM; ctx.font='7px JetBrains Mono, monospace';
      ctx.fillText('GITLAB · VERSION CONTROL · CI/CD', 10, 30);

      t++; raf=requestAnimationFrame(draw);
    }
    draw(); return ()=>cancelAnimationFrame(raf);
  }

  /* ─────────────────────────────────────────────────────
     SK-5  Cloud — AWS server cluster
  ───────────────────────────────────────────────────── */
  function initSk5(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;

    const nodes = [
      {x:0.50,y:0.14,lbl:'Internet\nGateway', icon:'☁',col:'rgba(255,165,30,0.9)'},
      {x:0.50,y:0.30,lbl:'Load\nBalancer',    icon:'⚖',col:ACCENT},
      {x:0.22,y:0.52,lbl:'EC2\nInstance A',   icon:'▣',col:'rgba(100,180,255,0.9)'},
      {x:0.50,y:0.52,lbl:'EC2\nInstance B',   icon:'▣',col:'rgba(100,180,255,0.9)'},
      {x:0.78,y:0.52,lbl:'EC2\nInstance C',   icon:'▣',col:'rgba(100,180,255,0.9)'},
      {x:0.33,y:0.75,lbl:'RDS\nDatabase',     icon:'⬡',col:'rgba(180,100,255,0.9)'},
      {x:0.67,y:0.75,lbl:'S3\nBucket',        icon:'◈',col:'rgba(255,180,30,0.9)'},
    ];
    const edges=[[0,1],[1,2],[1,3],[1,4],[2,5],[3,5],[4,6]];
    const pkts=edges.map(([a,b])=>({a,b,phase:Math.random()}));

    function draw() {
      ctx.clearRect(0,0,w,h); ctx.fillStyle='#020308'; ctx.fillRect(0,0,w,h); dots(ctx,w,h);

      ctx.strokeStyle='rgba(255,165,30,0.12)'; ctx.lineWidth=1; ctx.setLineDash([6,4]);
      ctx.strokeRect(w*0.06,h*0.07,w*0.88,h*0.84); ctx.setLineDash([]);
      ctx.fillStyle='rgba(255,165,30,0.22)'; ctx.font='6px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('AWS REGION — eu-central-1', w*0.08, h*0.06);

      edges.forEach(([a,b])=>{
        const na=nodes[a],nb=nodes[b];
        ctx.strokeStyle='rgba(200,230,74,0.1)'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(na.x*w,na.y*h); ctx.lineTo(nb.x*w,nb.y*h); ctx.stroke();
      });

      pkts.forEach(p=>{
        p.phase=(p.phase+0.007)%1;
        const na=nodes[p.a],nb=nodes[p.b];
        ctx.fillStyle=ACCENT;
        ctx.beginPath();
        ctx.arc(na.x*w+(nb.x-na.x)*w*p.phase, na.y*h+(nb.y-na.y)*h*p.phase, 3, 0, Math.PI*2);
        ctx.fill();
      });

      nodes.forEach(({x,y,lbl,icon,col})=>{
        const nx=x*w,ny=y*h;
        ctx.fillStyle=col.replace('0.9','0.1'); ctx.strokeStyle=col; ctx.lineWidth=1.5;
        ctx.fillRect(nx-22,ny-15,44,30); ctx.strokeRect(nx-22,ny-15,44,30);
        ctx.fillStyle=col; ctx.font='bold 11px JetBrains Mono, monospace'; ctx.textAlign='center';
        ctx.fillText(icon,nx,ny+3);
        ctx.fillStyle='rgba(255,255,255,0.38)'; ctx.font='5px JetBrains Mono, monospace';
        lbl.split('\n').forEach((l,i)=>ctx.fillText(l,nx,ny+21+i*8));
      });

      const stats=[['UPTIME','99.9%'],['LATENCY','12ms'],['RPS','1.2k']];
      const bw=(w*0.86)/3;
      stats.forEach(([k,v],i)=>{
        const bx=w*0.07+i*bw;
        ctx.fillStyle='rgba(200,230,74,0.05)'; ctx.strokeStyle='rgba(200,230,74,0.14)'; ctx.lineWidth=1;
        ctx.fillRect(bx,h*0.88,bw-4,22); ctx.strokeRect(bx,h*0.88,bw-4,22);
        ctx.fillStyle=ACCENT; ctx.font='bold 9px JetBrains Mono, monospace'; ctx.textAlign='left';
        ctx.fillText(v,bx+7,h*0.88+14);
        ctx.fillStyle=DIM; ctx.font='5px JetBrains Mono, monospace'; ctx.fillText(k,bx+7,h*0.88+22);
      });

      ctx.fillStyle=ACCENT; ctx.font='bold 9px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('CLOUD INFRASTRUCTURE — AWS', 10, 18);
      ctx.fillStyle=DIM; ctx.font='7px JetBrains Mono, monospace';
      ctx.fillText('EC2 · RDS · S3 · LOAD BALANCER', 10, 30);

      t++; raf=requestAnimationFrame(draw);
    }
    draw(); return ()=>cancelAnimationFrame(raf);
  }

  /* ─────────────────────────────────────────────────────
     SK-6  OS & Tools — Linux terminal with commands
  ───────────────────────────────────────────────────── */
  function initSk6(canvas) {
    let { ctx, w, h } = dpr(canvas);
    let t = 0, raf;

    const sessions=[
      {p:'gowth@ubuntu:~$', cmd:'python3 ndvi_pipeline.py --input field.tif', d:0},
      {p:'',                 cmd:'Processing Sentinel-2 bands...', d:55, c:DIM},
      {p:'',                 cmd:'[████████████████] 100%  Done.', d:90, c:'rgba(40,210,40,0.8)'},
      {p:'',                 cmd:'Weed zones detected: 23 parcels',d:115,c:DIM},
      {p:'gowth@ubuntu:~$', cmd:'qgis --project field_analysis.qgz',d:145},
      {p:'',                 cmd:'QGIS 3.28 — loading 5 layers...',d:185,c:DIM},
      {p:'gowth@ubuntu:~$', cmd:'git commit -m "Add drought stress analysis"',d:220},
      {p:'',                 cmd:'[main c3d4e5f] Add drought stress analysis',d:255,c:'rgba(200,230,74,0.65)'},
      {p:'',                 cmd:'2 files changed, 48 insertions(+)',d:270,c:DIM},
      {p:'gowth@ubuntu:~$', cmd:'docker build -t agri-pipeline:v2 .',d:300},
      {p:'',                 cmd:'Successfully built a7b3c2d1',d:350,c:'rgba(40,210,40,0.8)'},
      {p:'gowth@ubuntu:~$', cmd:'',d:375},
    ];

    const CYCLE=450, fs=Math.min(10,w/46);

    function draw() {
      ctx.clearRect(0,0,w,h); ctx.fillStyle='#080c08'; ctx.fillRect(0,0,w,h);

      ctx.fillStyle='rgba(32,36,32,0.95)'; ctx.fillRect(0,0,w,26);
      ctx.strokeStyle='rgba(200,230,74,0.12)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(0,26); ctx.lineTo(w,26); ctx.stroke();
      [['rgba(255,90,90,0.7)',13],['rgba(255,200,50,0.7)',29],['rgba(50,210,80,0.7)',45]].forEach(([col,x])=>{
        ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,13,5,0,Math.PI*2); ctx.fill();
      });
      ctx.fillStyle=DIM; ctx.font='7px JetBrains Mono, monospace'; ctx.textAlign='center';
      ctx.fillText('bash — ubuntu 22.04 LTS', w/2, 17);

      const frame=t%CYCLE;
      let lineY=40;
      sessions.forEach(({p,cmd,d,c})=>{
        if(frame<d||lineY>h-20) return;
        const full=p?`${p} ${cmd}`:cmd;
        const shown=full.slice(0,Math.min(full.length,Math.floor((frame-d)*2.4)));
        if(p){
          ctx.fillStyle=ACCENT; ctx.font=`${fs}px JetBrains Mono, monospace`; ctx.textAlign='left';
          ctx.fillText(p+' ', 10, lineY);
          const pw=ctx.measureText(p+' ').width;
          ctx.fillStyle=MID; ctx.fillText(shown.slice(p.length+1),10+pw,lineY);
        } else {
          ctx.fillStyle=c||DIM; ctx.font=`${fs}px JetBrains Mono, monospace`; ctx.textAlign='left';
          ctx.fillText(shown,10,lineY);
        }
        lineY+=fs+6;
      });

      if(Math.floor(t/15)%2===0){
        ctx.fillStyle=ACCENT; ctx.fillRect(10,lineY-fs+2,6,fs+1);
      }

      // VS Code-style status bar
      ctx.fillStyle='rgba(0,100,200,0.55)'; ctx.fillRect(0,h-16,w,16);
      ctx.fillStyle='rgba(255,255,255,0.65)'; ctx.font='6px JetBrains Mono, monospace'; ctx.textAlign='left';
      ctx.fillText('  ⎇ main    Python 3.11    UTF-8    Linux    VS Code', 4, h-5);

      t++; raf=requestAnimationFrame(draw);
    }
    draw(); return ()=>cancelAnimationFrame(raf);
  }

  /* ── Bootstrap via IntersectionObserver ── */
  function initAll() {
    [
      {id:'canvas-sk-1', fn:initSk1},
      {id:'canvas-sk-2', fn:initSk2},
      {id:'canvas-sk-3', fn:initSk3},
      {id:'canvas-sk-4', fn:initSk4},
      {id:'canvas-sk-5', fn:initSk5},
      {id:'canvas-sk-6', fn:initSk6},
    ].forEach(({id,fn})=>{
      const canvas=document.getElementById(id);
      if(!canvas) return;
      const obs=new IntersectionObserver(items=>{
        if(items[0].isIntersecting){ fn(canvas); obs.disconnect(); }
      },{threshold:0.1});
      obs.observe(canvas);
    });
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initAll);
  else initAll();

})();
