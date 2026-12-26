const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const COLS = 50, ROWS = 84, B_TXT = 'для•тебя•', L_TXT = 'я•люблю•тебя•';
const lRows = new Set(Array.of(58, 59, 64, 65, 71, 72));
let W = 440, H = 956, dpr = 2;

function getMsg(idx) {
  if (idx === 0) return 'Арина, эта роза никогда не завянет 💙';
  if (idx === 1) return 'Ты делаешь каждый мой день особенным ✨';
  return 'Безумно сильно люблю тебя, Максим 💙';
}

function resize() {
  W = Math.min(window.innerWidth || 440, 440);
  H = window.innerHeight || 956;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();

const mix = (a, b, t) => a + (b - a) * t;
const sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

const fx = Array.of(), rings = Array.of();
let mIdx = -1, tChars = 0, lType = 0, lastMv = 0;

function spawn(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = 1.8 + Math.random() * 5;
    fx.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.15, sz: 5 + Math.random() * 5, lf: 1, dc: 0.011, lt: Math.random() > 0.45, ht: Math.random() > 0.72 });
  }
}

cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), tx = e.clientX - r.left, ty = e.clientY - r.top;
  initAudio();
  buzz('heavy'); tapGlow = 1; spawn(tx, ty, 26); rings.push({ x: tx, y: ty, t: 0 });
  mIdx = (mIdx + 1) % 3;
  tChars = 0;
  lType = 0;
});

cv.addEventListener('pointermove', e => {
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  const now = performance.now(); if (now - lastMv < 45) return; lastMv = now;
  const r = cv.getBoundingClientRect(); buzz('light'); spawn(e.clientX - r.left, e.clientY - r.top, 3);
});

function rosePt(rI, i, k, u, v, bl, t, kick) {
  const ln = rI / 3;
  const phi = (6.28318 * i) / k + rI * 2.39996 + t * (0.06 - ln * 0.08) + Math.sin(t * 1.4 + rI + i) * 0.015 * bl + kick * 0.055 * (ln - 0.4);
  const a = mix(0.22 + ln * 0.08, 0.44 + ln * 0.80, bl) - Math.sin(u * 2.76) * (0.20 - ln * 0.05) + Math.pow(Math.max(0, u - 0.65) / 0.35, 2) * (0.16 + 0.22 * bl) * (0.4 + 0.6 * ln);
  const len = (0.50 + ln * 0.54) * mix(0.55, 1, bl), wid = (0.30 + ln * 0.24) * Math.sin(Math.pow(u, 0.68) * 3.14159) * mix(0.55, 1, bl);
  const bowl = (1 - v * v) * 0.06 * (1 - ln * 0.25), rad = u * len;
  const x0 = rad * Math.sin(a) + bowl * Math.cos(a), z0 = rad * Math.cos(a) + (1 - ln) * 0.20 - bowl * Math.sin(a), y0 = v * wid;
  const tw = v * 0.12 * (1 - ln * 0.35), c = Math.cos(phi + tw), s = Math.sin(phi + tw);
  return { x: x0 * c - y0 * s, y: x0 * s + y0 * c, z: z0 };
}

const layers = Array.of({ rI: 3, k: 8 }, { rI: 2, k: 7 }, { rI: 1, k: 6 }, { rI: 0, k: 4 });
let t0 = null;

function render(ts) {
  if (!t0) t0 = ts;
  const el = (ts - t0) / 1000;
  updateBeat(ts);

  const bl = sm(0, 1, el < 2.4 ? el / 2.4 : 1) * (el < 2.4 ? 1 : 0.94 + 0.03 * Math.sin((el - 2.4) * 1.8) + beatPulse * 0.13 + tapGlow * 0.07);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#03040a'; ctx.fillRect(0, 0, W, H);

  if (typeof drawAsciiBg === 'function') drawAsciiBg(ctx, W, H, el, beatPulse);

  ctx.font = 'bold ' + Math.max(8, Math.min((W / COLS) * 1.48, (H / ROWS) * 0.88)) + 'px monospace';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';

  // Маленькая роза в самом низу экрана (cy = 0.77, масштаб 0.25 / 0.16)
  const cW = W / COLS, cH = H / ROWS, ct = Math.cos(0.38 - beatPulse * 0.05), st = Math.sin(0.38 - beatPulse * 0.05);
  const sX = COLS * (0.25 + beatPulse * 0.015), sY = ROWS * (0.16 + beatPulse * 0.01), cx = COLS * 0.5, cy = ROWS * 0.77;
  const list = Array.of();
  for (let l = 0; l < layers.length; l++) {
    const lr = layers.at(l);
    for (let i = 0; i < lr.k; i++) { const cp = rosePt(lr.rI, i, lr.k, 0.55, 0, bl, el, beatPulse); list.push({ rI: lr.rI, k: lr.k, i: i, zr: cp.y * st + cp.z * ct }); }
  }
  list.sort((a, b) => a.zr - b.zr);

  const tot = COLS * ROWS, lG = new Float32Array(tot).fill(-1), rG = new Float32Array(tot), mk = new Uint8Array(tot), cl = Array.of();
  for (let p = 0; p < list.length; p++) {
    const item = list.at(p), ln = item.rI / 3; mk.fill(0); cl.length = 0;
    for (let iu = 0; iu <= 95; iu++) {
      const u = iu / 95;
      for (let iv = -36; iv <= 36; iv++) {
        const v = iv / 36, ell = u * u * 0.88 + v * v * 0.96; if (ell > 1) continue;
        const pt = rosePt(item.rI, item.i, item.k, u, v, bl, el, beatPulse);
        const sx = Math.round(cx + pt.x * sX), sy = Math.round(cy + (pt.y * ct - pt.z * st) * sY);
        if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
        const idx = sy * COLS + sx; if (mk.at(idx)) continue; mk.fill(1, idx, idx + 1);
        const rim = sm(0.70, 0.95, ell) * sm(0.14, 0.38, u);
        const l = 0.14 + Math.pow(sm(0.10, 0.90, u), 1.4) * (1 - 0.26 * Math.pow(Math.abs(v), 1.6)) * 0.58 + rim * (0.85 + beatPulse * 0.25) + (1 - ln) * 0.08;
        cl.push({ sx: sx, sy: sy, idx: idx, l: l, rim: rim });
      }
    }
    for (let c = 0; c < cl.length; c++) {
      const cell = cl.at(c);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = cell.sx + dx, ny = cell.sy + dy; if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
        const ni = ny * COLS + nx;
        if (!mk.at(ni) && lG.at(ni) > 0) { const d = Math.hypot(dx, dy); if (d <= 2.5) { const sh = sm(0.4, 2.5, d); lG.fill(lG.at(ni) * (0.02 + 0.98 * sh), ni, ni + 1); rG.fill(rG.at(ni) * sh * 0.4, ni, ni + 1); } }
      }
    }
    for (let c = 0; c < cl.length; c++) { const o = cl.at(c); lG.fill(Math.max(0.04, Math.min(1, o.l)), o.idx, o.idx + 1); rG.fill(o.rim, o.idx, o.idx + 1); }
  }

  const pls = 0.88 + 0.12 * Math.sin(el * 2.4) + beatPulse * 0.5 + tapGlow * 0.3, cR = 2.5 * bl * pls, cY = cy - 0.4;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.hypot(x - cx, (y - cY) / 0.72);
    if (d <= cR) { const idx = y * COLS + x, gb = Math.pow(1 - d / Math.max(0.1, cR), 1.8), curL = lG.at(idx) < 0 ? 0.06 : lG.at(idx); lG.fill(Math.min(1, curL + gb * 0.85), idx, idx + 1); rG.fill(Math.max(rG.at(idx), gb * 0.92), idx, idx + 1); }
  }

  const gl = Array.of();
  for (let y = 0; y < ROWS; y++) {
    const il = lRows.has(y), ph = il ? L_TXT : B_TXT, off = (y * 3) % ph.length;
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x; let l = lG.at(idx); if (l < 0) continue; if (il && l > 0.15) l = Math.min(1, l + 0.14);
      const ch = ph.charAt((x + off) % ph.length), px = (x + 0.5) * cW, py = (y + 0.5) * cH;
      const rC = Math.floor(mix(28, 155, Math.pow(l, 2.0)));
      const gC = Math.floor(mix(16, 250, Math.pow(l, 1.15)));
      const bC = Math.floor(mix(68, 240, Math.pow(l, 0.72)));
      ctx.fillStyle = 'rgb(' + rC + ',' + gC + ',' + bC + ')';
      ctx.fillText(ch, px, py); if (rG.at(idx) > 0.22) gl.push({ ch: ch, px: px, py: py, rim: rG.at(idx) });
    }
  }
  if (gl.length) {
    ctx.save(); ctx.shadowColor = 'rgba(65, 235, 220, 1)'; ctx.shadowBlur = 12 + beatPulse * 10 + tapGlow * 8;
    for (let p = 0; p < 2; p++) for (let i = 0; i < gl.length; i++) { const g = gl.at(i); ctx.fillStyle = 'rgb(' + Math.floor(mix(145, 235, g.rim)) + ',255,' + Math.floor(mix(235, 255, g.rim)) + ')'; ctx.fillText(g.ch, g.px, g.py); }
    ctx.restore();
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const rn = rings.at(i); rn.t += 0.03; if (rn.t >= 1) { rings.splice(i, 1); continue; }
    ctx.save(); ctx.beginPath(); ctx.arc(rn.x, rn.y, rn.t * 85, 0, 6.283); ctx.strokeStyle = 'rgba(120,245,230,' + ((1 - rn.t) * 0.85) + ')'; ctx.shadowColor = 'rgba(135,110,255,1)'; ctx.shadowBlur = 11; ctx.lineWidth = 2 * (1 - rn.t); ctx.stroke(); ctx.restore();
  }

  for (let i = fx.length - 1; i >= 0; i--) {
    const fp = fx.at(i); fp.x += fp.vx; fp.y += fp.vy; fp.vx *= 0.95; fp.vy = fp.vy * 0.95 + 0.05; fp.r += fp.vr; fp.lf -= fp.dc;
    if (fp.lf <= 0) { fx.splice(i, 1); continue; }
    ctx.save(); ctx.translate(fp.x, fp.y); ctx.rotate(fp.r); ctx.globalAlpha = fp.lf; ctx.shadowColor = fp.lt ? 'rgba(65,235,220,0.95)' : 'rgba(145,115,255,0.95)'; ctx.shadowBlur = 8; ctx.fillStyle = fp.lt ? '#8cf5ea' : '#9c82ff';
    if (fp.ht) { ctx.font = Math.round(fp.sz * 2) + 'px monospace'; ctx.fillText('♥', 0, 0); }
    else { ctx.beginPath(); ctx.moveTo(0, -fp.sz); ctx.quadraticCurveTo(fp.sz * 0.7, 0, 0, fp.sz); ctx.quadraticCurveTo(-fp.sz * 0.7, 0, 0, -fp.sz); ctx.fill(); }
    ctx.restore();
  }

  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (mIdx >= 0) {
    const ft = getMsg(mIdx); if (tChars < ft.length && ts - lType > 40) { tChars++; lType = ts; }
    ctx.font = 'bold 14px monospace'; ctx.shadowColor = 'rgba(65,235,220,0.95)'; ctx.shadowBlur = 10; ctx.fillStyle = '#e4fffc';
    ctx.fillText(ft.slice(0, tChars) + (Math.floor(el * 2.5) % 2 === 0 ? '▍' : ''), W * 0.5, H - 36);
  } else {
    ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(155,235,230,' + (0.4 + 0.25 * Math.sin(el * 2.5)) + ')';
    ctx.fillText('нажми в любое место ✨', W * 0.5, H - 32);
  }
  ctx.restore();

  if (typeof drawRain === 'function') drawRain(ctx, W, H, beatPulse);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
