const MSGS = [
  "Арина, этот цветок никогда не завянет ♥",
  "Ты делаешь каждый мой день особенным ✨",
  "Безумно сильно люблю тебя, Максим ♥"
];

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const cv = document.getElementById("c");
const ctx = cv.getContext("2d");
const COLS = 52, ROWS = 86;
const B_TXT = "для•тебя•", L_TXT = "я•люблю•тебя•";
const lRows = new Set([20, 21, 31, 32, 53, 54, 64, 65]);
let W, H, dpr;

function sz() {
  W = Math.min(window.innerWidth || 440, 440);
  H = window.innerHeight || 956;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
}
window.addEventListener("resize", sz);
sz();

const mix = (a, b, t) => a + (b - a) * t;
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function p3d(rI, i, u, v, bl, t) {
  const top = rI === 1;
  const phi = (2 * Math.PI * i) / 7 + (top ? 0 : Math.PI / 7) + t * (top ? 0.08 : -0.05) + Math.sin(t * 1.5 + rI * 1.3 + i * 0.9) * 0.022 * bl;
  const a = mix(0.22 + rI * 0.04, top ? 0.68 : 1.15, bl) - Math.sin(u * Math.PI) * 0.16 + Math.pow(u, 2.1) * (0.2 + 0.12 * bl);
  const len = (top ? 0.82 : 1.04) * mix(0.45, 1, bl);
  const wid = (top ? 0.36 : 0.44) * Math.pow(Math.sin(u * Math.PI), 0.72) * mix(0.45, 1, bl);
  const bt = (1 - v * v) * 0.075 * Math.sin(u * Math.PI);
  const r = u * len;
  const x0 = r * Math.sin(a) + bt * Math.cos(a);
  const z0 = r * Math.cos(a) + (top ? 0.16 : 0) - bt * Math.sin(a);
  const y0 = v * wid;
  const c = Math.cos(phi), s = Math.sin(phi);
  return [x0 * c - y0 * s, x0 * s + y0 * c, z0];
}

const fPetals = [], rings = [];
let tapGlow = 0, mIdx = -1, tChars = 0, lType = 0, lastTrail = 0;

function buzz(heavy) {
  if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
    window.Telegram.WebApp.HapticFeedback.impactOccurred(heavy ? "heavy" : "light");
  }
}

function burstAt(x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 1.8 + Math.random() * 5.8;
    fPetals.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.16,
      sz: 5 + Math.random() * 5.5, lf: 1, dc: 0.009 + Math.random() * 0.008,
      br: Math.random() > 0.38, heart: Math.random() > 0.75
    });
  }
}

cv.addEventListener("pointerdown", e => {
  const rect = cv.getBoundingClientRect();
  const tx = e.clientX - rect.left, ty = e.clientY - rect.top;
  buzz(true);
  tapGlow = 1;
  burstAt(tx, ty, 30);
  rings.push({ x: tx, y: ty, t: 0 });
  if (mIdx === -1) { mIdx = 0; tChars = 0; }
  else if (tChars >= MSGS[mIdx].length) { mIdx = (mIdx + 1) % MSGS.length; tChars = 0; }
});

cv.addEventListener("pointermove", e => {
  if (e.buttons === 0 && e.pointerType === "mouse") return;
  const now = performance.now();
  if (now - lastTrail < 40) return;
  lastTrail = now;
  const rect = cv.getBoundingClientRect();
  buzz(false);
  burstAt(e.clientX - rect.left, e.clientY - rect.top, 3);
});

let sT = null;
function loop(ts) {
  if (!sT) sT = ts;
  const el = (ts - sT) / 1000;
  tapGlow *= 0.92;
  const bl = sm(0, 1, el < 2.4 ? el / 2.4 : 1) * (el < 2.4 ? 1 : 0.96 + 0.04 * Math.sin((el - 2.4) * 1.8) + tapGlow * 0.06);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  const cW = W / COLS, cH = H / ROWS;
  const fs = Math.max(9, Math.min(cW * 1.56, cH * 0.93));
  ctx.font = `bold ${fs}px monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const ct = Math.cos(0.56), st = Math.sin(0.56);
  const sX = COLS * 0.47, sY = ROWS * 0.33, cx = COLS * 0.5, cy = ROWS * 0.48;
  const ptl = [];
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 7; i++) {
      const cp = p3d(r, i, 0.55, 0, bl, el);
      ptl.push({ r, i, zr: cp[1] * st + cp[2] * ct });
    }
  }
  ptl.sort((a, b) => a.zr - b.zr);

  const tot = COLS * ROWS;
  const lG = new Float32Array(tot).fill(-1);
  const rG = new Float32Array(tot);
  const mk = new Uint8Array(tot);
  const cl = [];

  for (let p = 0; p < ptl.length; p++) {
    const { r, i } = ptl[p];
    mk.fill(0);
    cl.length = 0;
    for (let iu = 0; iu <= 110; iu++) {
      const u = iu / 110;
      for (let iv = -42; iv <= 42; iv++) {
        const v = iv / 42;
        const pt = p3d(r, i, u, v, bl, el);
        const sx = Math.round(cx + pt[0] * sX);
        const sy = Math.round(cy + (pt[1] * ct - pt[2] * st) * sY);
        if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
        const idx = sy * COLS + sx;
        if (mk[idx]) continue;
        mk[idx] = 1;
        const rim = sm(0.75, 0.96, Math.max(Math.abs(v), Math.pow(u, 2.7))) * sm(0.14, 0.36, u);
        const l = 0.08 + Math.pow(sm(0.1, 0.9, u), 1.45) * (1 - 0.28 * Math.pow(Math.abs(v), 1.55)) * 0.58 + rim * 0.72 + (r === 1 ? 0.08 : -0.04);
        cl.push({ sx, sy, idx, l, rim });
      }
    }
    for (let c = 0; c < cl.length; c++) {
      const { sx, sy } = cl[c];
      for (let dy = -2; dy <= 3; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = sx + dx, ny = sy + dy;
          if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
          const ni = ny * COLS + nx;
          if (!mk[ni] && lG[ni] > 0) {
            const d = Math.hypot(dx, dy);
            if (d <= 2.8) {
              const sh = sm(0.5, 2.8, d);
              lG[ni] *= (0.14 + 0.86 * sh);
              rG[ni] *= sh;
            }
          }
        }
      }
    }
    for (let c = 0; c < cl.length; c++) {
      const o = cl[c];
      lG[o.idx] = Math.max(0.04, Math.min(1, o.l));
      rG[o.idx] = o.rim;
    }
  }

  const pls = 0.88 + 0.12 * Math.sin(el * 2.4) + tapGlow * 0.35;
  const cR = 5.4 * bl * pls, cY = cy - 1.1;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.hypot(x - cx, (y - cY) / 0.72);
      if (d <= cR) {
        const idx = y * COLS + x;
        const gb = Math.pow(1 - d / Math.max(0.1, cR), 1.8);
        if (lG[idx] < 0) lG[idx] = 0.05;
        lG[idx] = Math.min(1, lG[idx] + gb * 0.85);
        rG[idx] = Math.max(rG[idx], gb * 0.92);
      }
    }
  }

  const gl = [];
  for (let y = 0; y < ROWS; y++) {
    const il = lRows.has(y), ph = il ? L_TXT : B_TXT, off = (y * 3) % ph.length;
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x;
      let l = lG[idx];
      if (l < 0) continue;
      if (il) l = Math.min(1, l + 0.14);
      const ch = ph[(x + off) % ph.length];
      const px = (x + 0.5) * cW, py = (y + 0.5) * cH;
      ctx.fillStyle = `rgb(${Math.floor(mix(32, 255, Math.pow(l, 0.75)))},${Math.floor(mix(1, 218, Math.pow(l, 2.3)))},${Math.floor(mix(12, 240, Math.pow(l, 1.5)))})`;
      ctx.fillText(ch, px, py);
      if (rG[idx] > 0.3) gl.push({ ch, px, py, rim: rG[idx] });
    }
  }

  if (gl.length) {
    ctx.save();
    ctx.shadowColor = "rgba(255,75,160,.95)";
    ctx.shadowBlur = 7 + tapGlow * 6;
    for (let i = 0; i < gl.length; i++) {
      const g = gl[i];
      ctx.fillStyle = `rgb(255,${Math.floor(mix(175, 242, g.rim))},${Math.floor(mix(210, 254, g.rim))})`;
      ctx.fillText(g.ch, g.px, g.py);
    }
    ctx.restore();
  }

  const cPx = cx * cW, cPy = cY * cH;
  const rg = ctx.createRadialGradient(cPx, cPy, 1, cPx, cPy, cR * cW * 1.2);
  rg.addColorStop(0, `rgba(255,200,230,${0.35 + tapGlow * 0.35})`);
  rg.addColorStop(0.55, "rgba(255,75,155,.15)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  for (let i = rings.length - 1; i >= 0; i--) {
    const rn = rings[i];
    rn.t += 0.03;
    if (rn.t >= 1) { rings.splice(i, 1); continue; }
    ctx.save();
    ctx.beginPath();
    ctx.arc(rn.x, rn.y, rn.t * 85, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,140,200,${(1 - rn.t) * 0.85})`;
    ctx.shadowColor = "rgba(255,65,155,1)";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2 * (1 - rn.t);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = fPetals.length - 1; i >= 0; i--) {
    const fp = fPetals[i];
    fp.x += fp.vx; fp.y += fp.vy;
    fp.vx *= 0.95; fp.vy = fp.vy * 0.95 + 0.05;
    fp.r += fp.vr; fp.lf -= fp.dc;
    if (fp.lf <= 0) { fPetals.splice(i, 1); continue; }
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fp.r);
    ctx.globalAlpha = fp.lf;
    ctx.shadowColor = "rgba(255,65,155,.95)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = fp.br ? "#ffd1e8" : "#ff5ca3";
    if (fp.heart) {
      ctx.font = `${Math.round(fp.sz * 2)}px monospace`;
      ctx.fillText("♥", 0, 0);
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
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (mIdx >= 0) {
    const ft = MSGS[mIdx];
    if (tChars < ft.length && ts - lType > 45) { tChars++; lType = ts; }
    ctx.font = "bold 14px monospace";
    ctx.shadowColor = "rgba(255,55,145,.95)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffe6f2";
    ctx.fillText(ft.slice(0, tChars) + (Math.floor(el * 2.5) % 2 === 0 ? "▍" : ""), W * 0.5, H - 56);
  } else {
    ctx.font = "12px monospace";
    ctx.fillStyle = `rgba(255,185,220,${0.4 + 0.25 * Math.sin(el * 2.5)})`;
    ctx.fillText("нажми в любое место ✨", W * 0.5, H - 48);
  }
  ctx.restore();

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
