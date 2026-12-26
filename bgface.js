const bgImg = new Image();
bgImg.src = 'bg.jpg';

const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
const BG_COLS = 64, BG_ROWS = 104;
bgCanvas.width = BG_COLS;
bgCanvas.height = BG_ROWS;

let bgReady = false;
let bgLuma = new Float32Array(BG_COLS * BG_ROWS);
const BIN_CHARS = '011701•01';

bgImg.onload = () => {
  if (!bgImg.naturalWidth) return;
  const sc = Math.max(BG_COLS / bgImg.naturalWidth, (BG_ROWS * 0.74) / bgImg.naturalHeight);
  const iw = bgImg.naturalWidth * sc;
  const ih = bgImg.naturalHeight * sc;
  bgCtx.fillStyle = '#000';
  bgCtx.fillRect(0, 0, BG_COLS, BG_ROWS);
  bgCtx.drawImage(bgImg, (BG_COLS - iw) * 0.5, 2, iw, ih);

  const imgData = bgCtx.getImageData(0, 0, BG_COLS, BG_ROWS).data;
  for (let i = 0; i < BG_COLS * BG_ROWS; i++) {
    const p = i * 4;
    const r = imgData.at(p);
    const g = imgData.at(p + 1);
    const b = imgData.at(p + 2);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const isGrayBg = (sat < 14 && lum > 0.36 && lum < 0.56);
    bgLuma.fill(isGrayBg ? 0 : lum, i, i + 1);
  }
  bgReady = true;
};

function drawAsciiBg(ctx, W, H, el, beat) {
  if (!bgReady) return;
  const cW = W / BG_COLS, cH = H / BG_ROWS;
  const kick = beat || 0;

  if (kick > 0.04) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const bloomR = Math.max(W, H) * (0.42 + kick * 0.14);
    const bgGlow = ctx.createRadialGradient(W * 0.5, H * 0.33, 15, W * 0.5, H * 0.33, bloomR);
    bgGlow.addColorStop(0, 'rgba(255, 195, 95, ' + (kick * 0.38).toFixed(3) + ')');
    bgGlow.addColorStop(0.55, 'rgba(235, 115, 35, ' + (kick * 0.16).toFixed(3) + ')');
    bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  ctx.save();
  ctx.font = Math.max(8, Math.min(cW * 1.32, cH * 0.88)) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const shift = Math.floor(el * 6);
  const pulse = 1 + kick * 0.65;

  if (kick > 0.15) {
    ctx.shadowColor = 'rgba(255, 175, 55, ' + Math.min(1, kick * 0.95).toFixed(2) + ')';
    ctx.shadowBlur = Math.round(kick * 16);
  }

  const shakeX = kick > 0.2 ? (Math.sin(el * 65) * kick * 4.5) : 0;
  const shakeY = -kick * 6.5;
  const zoom = 1 + kick * 0.035;

  ctx.translate(W * 0.5 + shakeX, H * 0.35 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -H * 0.35);

  for (let y = 0; y < BG_ROWS; y++) {
    const ny = (y / BG_ROWS - 0.72) * 1.8;
    for (let x = 0; x < BG_COLS; x++) {
      const idx = y * BG_COLS + x;
      let lum = bgLuma.at(idx);
      if (lum < 0.05) continue;

      const nx = (x / BG_COLS - 0.5) * 1.8;
      const roseMask = Math.min(1, 0.20 + Math.pow(Math.hypot(nx, ny), 1.5) * 0.92);
      const contrast = lum < 0.25 ? (lum * 1.6) : Math.pow(lum, 1.15);
      const alpha = Math.min(0.88, contrast * 0.58 * roseMask * pulse);
      if (alpha < 0.03) continue;

      const ch = BIN_CHARS.charAt((x * 7 + y * 13 + shift) % BIN_CHARS.length);
      ctx.fillStyle = ((x + y) % 3 !== 0)
        ? 'rgba(255, 200, 115, ' + alpha.toFixed(3) + ')'
        : 'rgba(245, 140, 60, ' + alpha.toFixed(3) + ')';
      ctx.fillText(ch, (x + 0.5) * cW, (y + 0.5) * cH);
    }
  }
  ctx.restore();
}
