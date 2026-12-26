window.onerror = function(m, u, l) {
  document.body.innerHTML = '<div style="color:#ff5588;font-family:monospace;padding:20px">' + m + ' (' + l + ')</div>';
};

const MSGS = new Array(
  'Арина, эта роза никогда не завянет 💙',
  'Ты делаешь каждый мой день особенным ✨',
  'Безумно сильно люблю тебя, Максим 💙'
);

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio('music.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.75;
let musicStarted = false, hbActive = false;

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const COLS = 54, ROWS = 88, B_TXT = 'для•тебя•', L_TXT = 'я•люблю•тебя•';
const lRows = new Set(new Array(22, 23, 33, 34, 53, 54, 64, 65));
let W, H, dpr;

function sz() {
  W = Math.min(window.innerWidth || 440, 440);
  H = window.innerHeight || 956;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
}
window.addEventListener('resize', sz);
sz();

const mix = (a, b, t) => a + (b - a) * t;
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function rose3D(rI, i, k, u, v, bl, t) {
  const lNorm = rI / 3;
  const wave = Math.sin(t * 1.4 + rI * 1.2 + i * 0.85) * 0.015 * bl;
  const phi = (2 * Math.PI * i) / k + rI * 2.39996 + t * (0.06 - lNorm * 0.09) + wave;
  const a = mix(0.22 + lNorm * 0.08, 0.44 + lNorm * 0.82, bl) - Math.sin(u * Math.PI * 0.88) * (0.20 - lNorm * 0.05) + Math.pow(Math.max(0, u - 0.65) / 0.35, 2) * (0.16 + 0.22 * bl) * (0.4 + 0.6 * lNorm);
  const len = (0.50 + lNorm * 0.54) * mix(0.55, 1, bl);
  const wid = (0.30 + lNorm * 0.24) * Math.sin(Math.pow(u, 0.68) * Math.PI) * mix(0.55, 1, bl);
  const bowl = (1 - v * v) * 0.06 * (1 - lNorm * 0.25);
  const r = u * len;
  const x0 = r * Math.sin(a) + bowl * Math.cos(a);
  const z0 = r * Math.cos(a) + (1 - lNorm) * 0.20 - bowl * Math.sin(a);
  const y0 = v * wid;
  const tw = v * 0.12 * (1 - lNorm * 0.35);
  const c = Math.cos(phi + tw), s = Math.sin(phi + tw);
  return { x: x0 * c - y0 * s, y: x0 * s + y0 * c, z: z0 };
}

const fPetals = new Array(), rings = new Array();
let tapGlow = 0, beatPulse = 0, mIdx = -1, tChars = 0, lType = 0, lastTrail = 0;

function buzz(style) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) app.HapticFeedback.impactOccurred(style);
}

function startHeartbeat() {
  if (hbActive) return;
  hbActive = true;
  const beat = () => {
    if (!document.hidden) {
      buzz('heavy');
      beatPulse = 1.0;
      setTimeout(() => {
        buzz('medium');
        beatPulse = 0.75;
      }, 170);
    }
  };
  beat();
  setInterval(beat, 1050);
}

function burstAt(x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 1.8 + Math.random() * 5.8;
    fPetals.push({
      x: x, y: y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.16,
      sz: 5 + Math.random() * 5.5, lf: 1, dc: 0.009 + Math.random() * 0.008,
      br: Math.random() > 0.38, heart: Math.random() > 0.75
    });
  }
}

cv.addEventListener('pointerdown', e => {
  const rect = cv.getBoundingClientRect();
  const tx = e.clientX - rect.left, ty = e.clientY - rect.top;
  if (!musicStarted) {
    musicStarted = true;
    bgMusic.play().catch(() => {});
    startHeartbeat();
  }
  buzz('heavy');
  tapGlow = 1;
  burstAt(tx, ty, 30);
  rings.push({ x: tx, y: ty, t: 0 });
  if (mIdx === -1) { mIdx = 0; tChars = 0; }
  else if (tChars >= MSGS.at(mIdx).length) { mIdx = (mIdx + 1) % MSGS.length; tChars = 0; }
});

cv.addEventListener('pointermove', e => {
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  const now = performance.now();
  if (now - lastTrail < 45) return;
  lastTrail = now;
  const rect = cv.getBoundingClientRect();
  buzz('light');
  burstAt(e.clientX - rect.left, e.clientY - rect.top, 3);
});

const rLayers = new Array({ rI: 3, k: 8 }, { rI: 2, k: 7 }, { rI: 1, k: 6 }, { rI: 0, k: 4 });
let sT = null;

function loop(ts) {
  if (!sT) sT = ts;
  const el = (ts - sT) / 1000;
  tapGlow *= 0.92;
  beatPulse *= 0.88;
  const bl = sm(0, 1, el < 2.5 ? el / 2.5 : 1) * (el < 2.5 ? 1 : 0.96 + 0.03 * Math.sin((el - 2.5) * 1.8) + beatPulse * 0.045 + tapGlow * 0.05);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  const cW = W / COLS, cH = H / ROWS;
  const fs = Math.max(9, Math.min(cW * 1.56, cH * 0.93));
  ctx.font = 'bold ' + fs + 'px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const ct = Math.cos(0.38), st = Math.sin(0.38);
  const sX = COLS * 0.47, sY = ROWS * 0.31, cx = COLS * 0.5, cy = ROWS * 0.48;
  const ptl = new Array();
  for (let l = 0; l < rLayers.length; l++) {
    const lr = rLayers.at(l);
    for (let i = 0; i < lr.k; i++) {
      const cp = rose3D(lr.rI, i, lr.k, 0.55, 0, bl, el);
      ptl.push({ rI: lr.rI, k: lr.k, i: i, zr: cp.y * st + cp.z * ct });
    }
  }
  ptl.sort((a, b) => a.zr - b.zr);

  const tot = COLS * ROWS;
  const lG = new Float32Array(tot).fill(-1);
  const rG = new Float32Array(tot);
  const mk = new Uint8Array(tot);
  const cl = new Array();

  for (let p = 0; p < ptl.length; p++) {
    const item = ptl.at(p), lNorm = item.rI / 3;
    mk.fill(0);
    cl.length = 0;
    for (let iu = 0; iu <= 110; iu++) {
      const u = iu / 110;
      for (let iv = -42; iv <= 42; iv++) {
        const v = iv / 42, ell = u * u * 0.88 + v * v * 0.96;
        if (ell > 1) continue;
        const pt = rose3D(item.rI, item.i, item.k, u, v, bl, el);
        const sx = Math.round(cx + pt.x * sX);
        const sy = Math.round(cy + (pt.y * ct - pt.z * st) * sY);
        if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
        const idx = sy * COLS + sx;
        if (mk.at(idx)) continue;
        mk.set(new Array(1), idx);
        const rim = sm(0.72, 0.95, ell) * sm(0.14, 0.38, u);
        const l = 0.12 + Math.pow(sm(0.10, 0.90, u), 1.4) * (1 - 0.26 * Math.pow(Math.abs(v), 1.6)) * 0.58 + rim * 0.82 + (1 - lNorm) * 0.08;
        cl.push({ sx: sx, sy: sy, idx: idx, l: l, rim: rim });
      }
    }
    for (let c = 0; c < cl.length; c++) {
      const cell = cl.at(c);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const nx = cell.sx + dx, ny = cell.sy + dy;
          if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
          const ni = ny * COLS + nx;
          if (!mk.at(ni) && lG.at(ni) > 0) {
            const d = Math.hypot(dx, dy);
            if (d <= 3.5) {
              const sh = sm(0.5, 3.5, d);
              lG.set(new Array(lG.at(ni) * (0.02 + 0.98 * sh)), ni);
              rG.set(new Array(rG.at(ni) * sh * 0.4), ni);
            }
          }
        }
      }
    }
    for (let c = 0; c < cl.length; c++) {
      const o = cl.at(c);
      lG.set(new Array(Math.max(0.04, Math.min(1, o.l))), o.idx);
      rG.set(new Array(o.rim), o.idx);
    }
  }

  const pls = 0.88 + 0.12 * Math.sin(el * 2.4) + beatPulse * 0.35 + tapGlow * 0.3;
  const cR = 4.8 * bl * pls, cY = cy - 0.8;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.hypot(x - cx, (y - cY) / 0.72);
      if (d <= cR) {
        const idx = y * COLS + x, gb = Math.pow(1 - d / Math.max(0.1, cR), 1.8);
        const curL = lG.at(idx) < 0 ? 0.06 : lG.at(idx);
        lG.set(new Array(Math.min(1, curL + gb * 0.82)), idx);
        rG.set(new Array(Math.max(rG.at(idx), gb * 0.9)), idx);
      }
    }
  }

  const gl = new Array();
  for (let y = 0; y < ROWS; y++) {
    const il = lRows.has(y), ph = il ? L_TXT : B_TXT, off = (y * 3) % ph.length;
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x;
      let l = lG.at(idx);
      if (l < 0) continue;
      if (il && l > 0.15) l = Math.min(1, l + 0.14);
      const ch = ph.charAt((x + off) % ph.length);
      const px = (x + 0.5) * cW, py = (y + 0.5) * cH;
      const rC = Math.floor(mix(4, 195, Math.pow(l, 2.2)));
      const gC = Math.floor(mix(18, 242, Math.pow(l, 1.3)));
      const bC = Math.floor(mix(48, 255, Math.pow(l, 0.72)));
      ctx.fillStyle = 'rgb(' + rC + ',' + gC + ',' + bC + ')';
      ctx.fillText(ch, px, py);
      if (rG.at(idx) > 0.22) gl.push({ ch: ch, px: px, py: py, rim: rG.at(idx) });
    }
  }

  if (gl.length) {
    ctx.save();
    ctx.shadowColor = 'rgba(30, 165, 255, 1)';
    ctx.shadowBlur = 13 + beatPulse * 6 + tapGlow * 8;
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < gl.length; i++) {
        const g = gl.at(i);
        const rGCol = Math.floor(mix(165, 245, g.rim));
        const gGCol = Math.floor(mix(228, 252, g.rim));
        ctx.fillStyle = 'rgb(' + rGCol + ',' + gGCol + ',255)';
        ctx.fillText(g.ch, g.px, g.py);
      }
    }
    ctx.restore();
  }

  const cPx = cx * cW, cPy = cY * cH;
  const rg = ctx.createRadialGradient(cPx, cPy, 1, cPx, cPy, cR * cW * 1.2);
  rg.addColorStop(0, 'rgba(180,235,255,' + (0.35 + beatPulse * 0.3 + tapGlow * 0.35) + ')');
  rg.addColorStop(0.55, 'rgba(35,145,255,0.16)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  for (let i = rings.length - 1; i >= 0; i--) {
    const rn = rings.at(i);
    rn.t += 0.03;
    if (rn.t >= 1) { rings.splice(i, 1); continue; }
    ctx.save();
    ctx.beginPath();
    ctx.arc(rn.x, rn.y, rn.t * 85, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(110,205,255,' + ((1 - rn.t) * 0.85) + ')';
    ctx.shadowColor = 'rgba(35,155,255,1)';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2 * (1 - rn.t);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = fPetals.length - 1; i >= 0; i--) {
    const fp = fPetals.at(i);
    fp.x += fp.vx; fp.y += fp.vy;
    fp.vx *= 0.95; fp.vy = fp.vy * 0.95 + 0.05;
    fp.r += fp.vr; fp.lf -= fp.dc;
    if (fp.lf <= 0) { fPetals.splice(i, 1); continue; }
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fp.r);
    ctx.globalAlpha = fp.lf;
    ctx.shadowColor = 'rgba(40,165,255,0.95)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = fp.br ? '#bfeaff' : '#38a8ff';
    if (fp.heart) {
      ctx.font = Math.round(fp.sz * 2) + 'px monospace';
      ctx.fillText('♥', 0, 0);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -fp.sz);
      ctx.quadraticCurveTo(fp.sz * 0.7, 0, 0, fp.sz);
      ctx.quadraticCurveTo(-fp.sz * 0.7, 0, 0, -fp.sz);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (mIdx >= 0) {
    const ft = MSGS.at(mIdx);
    if (tChars < ft.length && ts - lType > 45) { tChars++; lType = ts; }
    ctx.font = 'bold 14px monospace';
    ctx.shadowColor = 'rgba(35,155,255,0.95)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#e0f4ff';
    const cur = Math.floor(el * 2.5) % 2 === 0 ? '▍' : '';
    ctx.fillText(ft.slice(0, tChars) + cur, W * 0.5, H - 56);
  } else {
    const ha = 0.4 + 0.25 * Math.sin(el * 2.5);
    ctx.font = '12px monospace';
    ctx.fillStyle = 'rgba(165,220,255,' + ha + ')';
    ctx.fillText('нажми в любое место ✨', W * 0.5, H - 48);
  }
  ctx.restore();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
