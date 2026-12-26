const MSGS = [
  "Арина, эта роза никогда не завянет 💙",
  "Ты делаешь каждый мой день особенным ✨",
  "Безумно сильно люблю тебя, Максим 💙"
];

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio("music.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.8;
let started = false;

const cv = document.getElementById("c");
const ctx = cv.getContext("2d");
const COLS = 52, ROWS = 86;
const B_TXT = "для•тебя•", L_TXT = "я•люблю•тебя•";
const lRows = new Set([21, 22, 32, 33, 52, 53, 63, 64]);
let W = 440, H = 956, dpr = 2;

function resize() {
  W = Math.min(window.innerWidth || 440, 440);
  H = window.innerHeight || 956;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
}
window.addEventListener("resize", resize);
resize();

const mix = (a, b, t) => a + (b - a) * t;
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function buzz(style) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) {
    app.HapticFeedback.impactOccurred(style);
  }
}

let beatPulse = 0, tapGlow = 0;
function startHeartbeat() {
  const beat = () => {
    if (document.hidden) return;
    buzz("heavy");
    beatPulse = 1.0;
    setTimeout(() => {
      buzz("medium");
      beatPulse = 0.7;
    }, 170);
  };
  beat();
  setInterval(beat, 1050);
}

const petalsFX = [], ringsFX = [];
let mIdx = -1, tChars = 0, lType = 0, lastMove = 0;

function spawnFX(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.8 + Math.random() * 5.2;
    petalsFX.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.1,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.15,
      sz: 5 + Math.random() * 5,
      life: 1,
      dec: 0.01 + Math.random() * 0.008,
      light: Math.random() > 0.4,
      heart: Math.random() > 0.72
    });
  }
}

cv.addEventListener("pointerdown", (e) => {
  const r = cv.getBoundingClientRect();
  const tx = e.clientX - r.left, ty = e.clientY - r.top;
  if (!started) {
    started = true;
    bgMusic.play().catch(() => {});
    startHeartbeat();
  }
  buzz("heavy");
  tapGlow = 1;
  spawnFX(tx, ty, 28);
  ringsFX.push({ x: tx, y: ty, t: 0 });
  if (mIdx === -1) { mIdx = 0; tChars = 0; }
  else if (tChars >= MSGS[mIdx].length) { mIdx = (mIdx + 1) % MSGS.length; tChars = 0; }
});

cv.addEventListener("pointermove", (e) => {
  if (e.buttons === 0 && e.pointerType === "mouse") return;
  const now = performance.now();
  if (now - lastMove < 45) return;
  lastMove = now;
  const r = cv.getBoundingClientRect();
  buzz("light");
  spawnFX(e.clientX - r.left, e.clientY - r.top, 3);
});

function rosePoint(rI, i, k, u, v, bl, t) {
  const ln = rI / 3;
  const phi = (2 * Math.PI * i) / k + rI * 2.39996 + t * (0.06 - ln * 0.08) + Math.sin(t * 1.4 + rI + i) * 0.015 * bl;
  const tilt = mix(0.22 + ln * 0.08, 0.44 + ln * 0.80, bl);
  const a = tilt - Math.sin(u * Math.PI * 0.88) * (0.20 - ln * 0.05) + Math.pow(Math.max(0, u - 0.65) / 0.35, 2) * (0.16 + 0.22 * bl) * (0.4 + 0.6 * ln);
  const len = (0.50 + ln * 0.54) * mix(0.55, 1, bl);
  const wid = (0.30 + ln * 0.24) * Math.sin(Math.pow(u, 0.68) * Math.PI) * mix(0.55, 1, bl);
  const bowl = (1 - v * v) * 0.06 * (1 - ln * 0.25);
  const rad = u * len;
  const x0 = rad * Math.sin(a) + bowl * Math.cos(a);
  const z0 = rad * Math.cos(a) + (1 - ln) * 0.20 - bowl * Math.sin(a);
  const y0 = v * wid;
  const tw = v * 0.12 * (1 - ln * 0.35);
  const c = Math.cos(phi + tw), s = Math.sin(phi + tw);
  return [x0 * c - y0 * s, x0 * s + y0 * c, z0];
}

const layers = [{ rI: 3, k: 8 }, { rI: 2, k: 7 }, { rI: 1, k: 6 }, { rI: 0, k: 4 }];
let t0 = null;

function render(ts) {
  if (!t0) t0 = ts;
  const el = (ts - t0) / 1000;
  tapGlow *= 0.92;
  beatPulse *= 0.88;

  const bl = sm(0, 1, el < 2.4 ? el / 2.4 : 1) * (el < 2.4 ? 1 : 0.96 + 0.03 * Math.sin((el - 2.4) * 1.8) + beatPulse * 0.045 + tapGlow * 0.05);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  const cW = W / COLS, cH = H / ROWS;
  ctx.font = `bold ${Math.max(9, Math.min(cW * 1.56, cH * 0.93))}px monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const ct = Math.cos(0.38), st = Math.sin(0.38);
  const sX = COLS * 0.47, sY = ROWS * 0.31, cx = COLS * 0.5, cy = ROWS * 0.48;
  const list = [];

  for (let l = 0; l < layers.length; l++) {
    const { rI, k } = layers[l];
    for (let i = 0; i < k; i++) {
      const cp = rosePoint(rI, i, k, 0.55, 0, bl, el);
      list.push({ rI, k, i, zr: cp[1] * st + cp[2] * ct });
    }
  }
  list.sort((a, b) => a.zr - b.zr);

  const tot = COLS * ROWS;
  const lG = new Float32Array(tot).fill(-1);
  const rG = new Float32Array(tot);
  const mk = new Uint8Array(tot);
  const cl = [];

  for (let p = 0; p < list.length; p++) {
    const { rI, k, i } = list[p];
    const ln = rI / 3;
    mk.fill(0);
    cl.length = 0;

    for (let iu = 0; iu <= 105; iu++) {
      const u = iu / 105;
      for (let iv = -40; iv <= 40; iv++) {
        const v = iv / 40;
        const ell = u * u * 0.88 + v * v * 0.96;
        if (ell > 1) continue;
        const pt = rosePoint(rI, i, k, u, v, bl, el);
        const sx = Math.round(cx + pt[0] * sX);
        const sy = Math.round(cy + (pt[1] * ct - pt[2] * st) * sY);
        if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
        const idx = sy * COLS + sx;
        if (mk[idx]) continue;
        mk[idx] = 1;
        const rim = sm(0.72, 0.95, ell) * sm(0.14, 0.38, u);
        const l = 0.12 + Math.pow(sm(0.10, 0.90, u), 1.4) * (1 - 0.26 * Math.pow(Math.abs(v), 1.6)) * 0.58 + rim * 0.82 + (1 - ln) * 0.08;
        cl.push({ sx, sy, idx, l, rim });
      }
    }

    for (let c = 0; c < cl.length; c++) {
      const { sx, sy } = cl[c];
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const nx = sx + dx, ny = sy + dy;
          if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
          const ni = ny * COLS + nx;
          if (!mk[ni] && lG[ni] > 0) {
            const d = Math.hypot(dx, dy);
            if (d <= 3.5) {
              const sh = sm(0.5, 3.5, d);
              lG[ni] *= (0.02 + 0.98 * sh);
              rG[ni] *= sh * 0.4;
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

  const pls = 0.88 + 0.12 * Math.sin(el * 2.4) + beatPulse * 0.35 + tapGlow * 0.3;
  const cR = 4.8 * bl * pls, cY = cy - 0.8;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.hypot(x - cx, (y - cY) / 0.72);
      if (d <= cR) {
        const idx = y * COLS + x;
        const gb = Math.pow(1 - d / Math.max(0.1, cR), 1.8);
        if (lG[idx] < 0) lG[idx] = 0.06;
        lG[idx] = Math.min(1, lG[idx] + gb * 0.82);
        rG[idx] = Math.max(rG[idx], gb * 0.9);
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
      if (il && l > 0.15) l = Math.min(1, l + 0.14);
      const ch = ph[(x + off) % ph.length];
      const px = (x + 0.5) * cW, py = (y + 0.5) * cH;
      ctx.fillStyle = `rgb(${Math.floor(mix(4, 195, Math.pow(l, 2.2)))},${Math.floor(mix(18, 242, Math.pow(l, 1.3)))},${Math.floor(mix(48, 255, Math.pow(l, 0.72)))})`;
      ctx.fillText(ch, px, py);
      if (rG[idx] > 0.22) gl.push({ ch, px, py, rim: rG[idx] });
    }
  }

  if (gl.length) {
    ctx.save();
    ctx.shadowColor = "rgba(30, 165, 255, 1)";
    ctx.shadowBlur = 13 + beatPulse * 6 + tapGlow * 8;
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < gl.length; i++) {
        const g = gl[i];
        ctx.fillStyle = `rgb(${Math.floor(mix(165, 245, g.rim))},${Math.floor(mix(228, 252, g.rim))},255)`;
        ctx.fillText(g.ch, g.px, g.py);
      }
    }
    ctx.restore();
  }

  const cPx = cx * cW, cPy = cY * cH;
  const rg = ctx.createRadialGradient(cPx, cPy, 1, cPx, cPy, cR * cW * 1.2);
  rg.addColorStop(0, `rgba(180,235,255,${0.35 + beatPulse * 0.3 + tapGlow * 0.35})`);
  rg.addColorStop(0.55, "rgba(35,145,255,0.16)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  for (let i = ringsFX.length - 1; i >= 0; i--) {
    const rn = ringsFX[i];
    rn.t += 0.03;
    if (rn.t >= 1) { ringsFX.splice(i, 1); continue; }
    ctx.save();
    ctx.beginPath();
    ctx.arc(rn.x, rn.y, rn.t * 85, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(110,205,255,${(1 - rn.t) * 0.85})`;
    ctx.shadowColor = "rgba(35,155,255,1)";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2 * (1 - rn.t);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = petalsFX.length - 1; i >= 0; i--) {
    const fp = petalsFX[i];
    fp.x += fp.vx; fp.y += fp.vy;
    fp.vx *= 0.95; fp.vy = fp.vy * 0.95 + 0.05;
    fp.r += fp.vr; fp.life -= fp.dec;
    if (fp.life <= 0) { petalsFX.splice(i, 1); continue; }
    ctx.save();
    ctx.translate(fp.x, fp.y);
    ctx.rotate(fp.rot);
    ctx.globalAlpha = fp.life;
    ctx.shadowColor = "rgba(40,165,255,0.95)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = fp.light ? "#bfeaff" : "#38a8ff";
    if (fp.heart) {
      ctx.font = `${Math.round(fp.sz * 2)}px monospace`;
      ctx.fillText("♥", 0, 0);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -fp.sz);
      ctx.quadraticCurveTo(fp.sz * 0.7, 0, 0, fp.sz);
      ctx.quadraticCurveTo(-fp.sz * 0.7, 0, 0, -fp.sz);
      ctx.fill();
Используйте код с осторожностью.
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
ctx.shadowColor = "rgba(35,155,255,0.95)";
ctx.shadowBlur = 10;
ctx.fillStyle = "#e0f4ff";
ctx.fillText(ft.slice(0, tChars) + (Math.floor(el * 2.5) % 2 === 0 ? "▍" : ""), W * 0.5, H - 56);
} else {
ctx.font = "12px monospace";
ctx.fillStyle = rgba(165,220,255,${0.4 + 0.25 * Math.sin(el * 2.5)});
ctx.fillText("нажми в любое место ✨", W * 0.5, H - 48);
}
ctx.restore();
requestAnimationFrame(render);
}
requestAnimationFrame(render);