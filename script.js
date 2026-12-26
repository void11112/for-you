const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const B_TXT = 'для•тебя•', L_TXT = 'я•люблю•тебя•';
const COLS = 52, ROWS = 86;
const lRows = new Set(Array.of(60, 61, 67, 68, 74, 75));
let W = 440, H = 956, dpr = 2;

function getMsg(idx) {
  if (idx === 0) return 'Арина, эта бабочка летит только к тебе 🧡';
  if (idx === 1) return 'Ты делаешь каждый мой день светлее и теплее ✨';
  return 'Безумно сильно люблю тебя, с любовью Максим 🧡';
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

function spawn(x, y, n, isDust) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = isDust ? (0.5 + Math.random() * 1.8) : (1.8 + Math.random() * 5);
    fx.push({
      x: x, y: y,
      vx: Math.cos(a) * sp,
      vy: isDust ? (0.4 + Math.random() * 1.2) : (Math.sin(a) * sp - 1.1),
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.16,
      sz: isDust ? (2.0 + Math.random() * 2.0) : (5 + Math.random() * 5),
      lf: 1, dc: isDust ? 0.016 : 0.011,
      lt: Math.random() > 0.45,
      ht: !isDust && Math.random() > 0.72,
      dust: isDust
    });
  }
}

cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), tx = e.clientX - r.left, ty = e.clientY - r.top;
  initAudio();
  buzz('heavy'); tapGlow = 1; spawn(tx, ty, 28, false); rings.push({ x: tx, y: ty, t: 0 });
  mIdx = (mIdx + 1) % 3;
  tChars = 0;
  lType = 0;
});

cv.addEventListener('pointermove', e => {
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  const now = performance.now(); if (now - lastMv < 45) return; lastMv = now;
  const r = cv.getBoundingClientRect(); buzz('light'); spawn(e.clientX - r.left, e.clientY - r.top, 3, false);
});

function wingPt(side, isUpper, u, v, flap, t) {
  const r = u;
  const ang = v * (isUpper ? 0.68 : 0.58) + (isUpper ? 0.42 : -0.52);
  const shape = isUpper
    ? (1.08 * Math.pow(Math.sin(Math.min(1, u * 1.05) * 1.57), 0.75) * (1 - 0.18 * v))
    : (0.76 * Math.pow(Math.sin(Math.min(1, u * 1.1) * 1.57), 0.8) * (1 + 0.15 * v));

  const lx = r * Math.cos(ang) * shape;
  const ly = -r * Math.sin(ang) * shape;
  const arch = Math.sin(u * 3.14159) * 0.09;

  const wingAngle = flap * (isUpper ? 1.0 : 0.82) + Math.sin(t * 2.2) * 0.06;
  const wx = side * lx * Math.cos(wingAngle);
  const wz = lx * Math.sin(wingAngle) + arch;
  const wy = ly;

  const yaw = Math.sin(t * 0.9) * 0.28;
  const pitch = 0.48;
  const x1 = wx * Math.cos(yaw) + wz * Math.sin(yaw);
  const z1 = -wx * Math.sin(yaw) + wz * Math.cos(yaw);
  const y2 = wy * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = wy * Math.sin(pitch) + z1 * Math.cos(pitch);
  return { x: x1, y: y2, z: z2 };
}

const wings = Array.of(
  { side: -1, up: true },
  { side: 1, up: true },
  { side: -1, up: false },
  { side: 1, up: false }
);
let t0 = null, lastDust = 0;

function render(ts) {
  if (!t0) t0 = ts;
  const el = (ts - t0) / 1000;
  updateBeat(ts);

  const flap = Math.min(1.12, 0.36 + 0.36 * Math.sin(el * 3.4) + tapGlow * 0.32);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#070504'; ctx.fillRect(0, 0, W, H);
  if (typeof drawAsciiBg === 'function') drawAsciiBg(ctx, W, H, el, beatPulse);

  ctx.font = 'bold ' + Math.max(8, Math.min((W / COLS) * 1.48, (H / ROWS) * 0.88)) + 'px monospace';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';

  const cW = W / COLS, cH = H / ROWS;
  const hoverY = Math.sin(el * 2.2) * 1.1;
  const sX = COLS * (0.29 + tapGlow * 0.015), sY = ROWS * (0.18 + tapGlow * 0.01);
  const cx = COLS * 0.5, cy = ROWS * 0.77 + hoverY;

  if (ts - lastDust > 220) {
    lastDust = ts;
    spawn(cx * cW + (Math.random() - 0.5) * 65, cy * cH, 2, true);
  }

  const list = Array.of();
  for (let w = 0; w < wings.length; w++) {
    const wg = wings.at(w);
    const cp = wingPt(wg.side, wg.up, 0.55, 0, flap, el);
    list.push({ side: wg.side, up: wg.up, zr: cp.z });
  }
  list.sort((a, b) => a.zr - b.zr);

  const tot = COLS * ROWS, lG = new Float32Array(tot).fill(-1), rG = new Float32Array(tot), mk = new Uint8Array(tot);

  for (let w = 0; w < list.length; w++) {
    const wg = list.at(w);
    mk.fill(0);
    for (let iu = 0; iu <= 85; iu++) {
      const u = iu / 85;
      for (let iv = -36; iv <= 36; iv++) {
        const v = iv / 36;
        const ell = Math.pow(u, 1.5) * 0.85 + v * v * 0.95;
        if (ell > 1) continue;
        const pt = wingPt(wg.side, wg.up, u, v, flap, el);
        const sx = Math.round(cx + pt.x * sX);
        const sy = Math.round(cy + pt.y * sY);
        if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
        const idx = sy * COLS + sx;
        if (mk.at(idx)) continue;
        mk.fill(1, idx, idx + 1);

        const rim = sm(0.72, 0.96, ell) * sm(0.12, 0.35, u);
        const vein = Math.pow(Math.abs(Math.sin(v * 9.5 + u * 2.5)), 8) * 0.25 * sm(0.2, 0.85, u);
        const spot = (Math.hypot(u - 0.68, v - 0.1) < 0.14) ? 0.35 : 0;
        const l = 0.18 + u * 0.45 + vein + spot + rim * (0.85 + tapGlow * 0.25);

        lG.fill(Math.max(0.05, Math.min(1, l)), idx, idx + 1);
        rG.fill(Math.max(rim, spot * 0.8), idx, idx + 1);
      }
    }
  }

  for (let by = -4; by <= 5; by++) {
    const sx = Math.round(cx), sy = Math.round(cy + by * 0.7);
    if (sx >= 0 && sx < COLS && sy >= 0 && sy < ROWS) {
      const idx = sy * COLS + sx;
      lG.fill(1.0, idx, idx + 1);
      rG.fill(0.95, idx, idx + 1);
    }
  }

  const gl = Array.of();
  for (let y = 0; y < ROWS; y++) {
    const il = lRows.has(y), ph = il ? L_TXT : B_TXT, off = (y * 3) % ph.length;
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x; let l = lG.at(idx); if (l < 0) continue; if (il && l > 0.15) l = Math.min(1, l + 0.14);
      const ch = ph.charAt((x + off) % ph.length), px = (x + 0.5) * cW, py = (y + 0.5) * cH;
      const rC = Math.floor(mix(95, 255, Math.pow(l, 0.72)));
      const gC = Math.floor(mix(42, 215, Math.pow(l, 1.15)));
      const bC = Math.floor(mix(12, 125, Math.pow(l, 2.0)));
      ctx.fillStyle = 'rgb(' + rC + ',' + gC + ',' + bC + ')';
      ctx.fillText(ch, px, py); if (rG.at(idx) > 0.22) gl.push({ ch: ch, px: px, py: py, rim: rG.at(idx) });
    }
  }
  if (gl.length) {
    ctx.save(); ctx.shadowColor = 'rgba(255, 175, 55, 1)'; ctx.shadowBlur = 12 + tapGlow * 8;
    for (let p = 0; p < 2; p++) for (let i = 0; i < gl.length; i++) { const g = gl.at(i); ctx.fillStyle = 'rgb(255,' + Math.floor(mix(205, 248, g.rim)) + ',' + Math.floor(mix(125, 215, g.rim)) + ')'; ctx.fillText(g.ch, g.px, g.py); }
    ctx.restore();
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const rn = rings.at(i); rn.t += 0.03; if (rn.t >= 1) { rings.splice(i, 1); continue; }
    ctx.save(); ctx.beginPath(); ctx.arc(rn.x, rn.y, rn.t * 85, 0, 6.283); ctx.strokeStyle = 'rgba(255, 200, 105, ' + ((1 - rn.t) * 0.85) + ')'; ctx.shadowColor = 'rgba(255, 145, 45, 1)'; ctx.shadowBlur = 11; ctx.lineWidth = 2 * (1 - rn.t); ctx.stroke(); ctx.restore();
  }

  for (let i = fx.length - 1; i >= 0; i--) {
    const fp = fx.at(i); fp.x += fp.vx; fp.y += fp.vy; fp.vx *= 0.95; fp.vy = fp.vy * 0.95 + (fp.dust ? 0.02 : 0.05); fp.r += fp.vr; fp.lf -= fp.dc;
    if (fp.lf <= 0) { fx.splice(i, 1); continue; }
    ctx.save(); ctx.translate(fp.x, fp.y); ctx.rotate(fp.r); ctx.globalAlpha = fp.lf; ctx.shadowColor = fp.lt ? 'rgba(255,195,85,0.95)' : 'rgba(245,130,45,0.95)'; ctx.shadowBlur = 8; ctx.fillStyle = fp.lt ? '#ffd88a' : '#ff9848';
    if (fp.dust) { ctx.beginPath(); ctx.arc(0, 0, fp.sz * 0.6, 0, 6.283); ctx.fill(); }
    else if (fp.ht) { ctx.font = Math.round(fp.sz * 2) + 'px monospace'; ctx.fillText('🧡', 0, 0); }
    else { ctx.font = Math.round(fp.sz * 2.1) + 'px monospace'; ctx.fillText('🦋', 0, 0); }
    ctx.restore();
  }

  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (mIdx >= 0) {
    const ft = getMsg(mIdx); if (tChars < ft.length && ts - lType > 40) { tChars++; lType = ts; }
    ctx.font = 'bold 14px monospace'; ctx.shadowColor = 'rgba(255,175,65,0.95)'; ctx.shadowBlur = 10; ctx.fillStyle = '#fff3db';
    ctx.fillText(ft.slice(0, tChars) + (Math.floor(el * 2.5) % 2 === 0 ? '▍' : ''), W * 0.5, H - 38);
  } else {
    ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(255,215,150,' + (0.45 + 0.25 * Math.sin(el * 2.5)) + ')';
    ctx.fillText('нажми в любое место ✨', W * 0.5, H - 34);
  }
  ctx.restore();

  if (typeof drawRain === 'function') drawRain(ctx, W, H, 0);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
