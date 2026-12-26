const bgImg = new Image();
bgImg.src = 'bg.jpg';

const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
const BG_COLS = 64, BG_ROWS = 104;
bgCanvas.width = BG_COLS;
bgCanvas.height = BG_ROWS;

let bgReady = false;
let bgLuma = new Float32Array(BG_COLS * BG_ROWS);
let bgEdge = new Float32Array(BG_COLS * BG_ROWS);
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

  // Вычисляем внешний контур силуэта Макса (граница с пустым фоном + резкие перепады)
  for (let y = 1; y < BG_ROWS - 1; y++) {
    for (let x = 1; x < BG_COLS - 1; x++) {
      const idx = y * BG_COLS + x;
      const c = bgLuma.at(idx);
      if (c < 0.05) continue;

      const l = bgLuma.at(idx - 1);
      const r = bgLuma.at(idx + 1);
      const u = bgLuma.at(idx - BG_COLS);
      const d = bgLuma.at(idx + BG_COLS);

      // Если соседняя клетка пустая — это внешний край силуэта (голова, уши, куртка)
      const isOuter = (l < 0.05 || r < 0.05 || u < 0.05 || d < 0.05);
      const diff = Math.abs(c - l) + Math.abs(c - r) + Math.abs(c - u) + Math.abs(c - d);
      const edgeVal = isOuter ? 1.0 : (diff > 0.55 ? Math.min(0.85, diff * 0.85) : 0);
      bgEdge.fill(edgeVal, idx, idx + 1);
    }
  }
  bgReady = true;
};

function drawAsciiBg(ctx, W, H, el, beat) {
  if (!bgReady) return;
  const cW = W / BG_COLS, cH = H / BG_ROWS;
  const kick = beat || 0;

  ctx.save();
  ctx.font = Math.max(8, Math.min(cW * 1.32, cH * 0.88)) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const shift = Math.floor(el * 6);
  const shakeX = kick > 0.2 ? (Math.sin(el * 65) * kick * 4.5) : 0;
  const shakeY = -kick * 6.5;
  const zoom = 1 + kick * 0.035;

  ctx.translate(W * 0.5 + shakeX, H * 0.35 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -H * 0.35);

  const edgeList = Array.of();

  // 1-й проход: внутренний портрет (чёткий, без мыла и блума)
  for (let y = 0; y < BG_ROWS; y++) {
    const ny = (y / BG_ROWS - 0.72) * 1.8;
    for (let x = 0; x < BG_COLS; x++) {
      const idx = y * BG_COLS + x;
      const lum = bgLuma.at(idx);
      if (lum < 0.05) continue;

      const nx = (x / BG_COLS - 0.5) * 1.8;
      const roseMask = Math.min(1, 0.20 + Math.pow(Math.hypot(nx, ny), 1.5) * 0.92);
      const contrast = lum < 0.25 ? (lum * 1.5) : Math.pow(lum, 1.15);
      const alpha = Math.min(0.75, contrast * 0.52 * roseMask);
      if (alpha < 0.03) continue;

      const ch = BIN_CHARS.charAt((x * 7 + y * 13 + shift) % BIN_CHARS.length);
      const px = (x + 0.5) * cW;
      const py = (y + 0.5) * cH;

      ctx.fillStyle = ((x + y) % 3 !== 0)
        ? 'rgba(245, 190, 105, ' + alpha.toFixed(3) + ')'
        : 'rgba(220, 125, 50, ' + alpha.toFixed(3) + ')';
      ctx.fillText(ch, px, py);

      const ed = bgEdge.at(idx);
      if (ed > 0.2) {
        edgeList.push({ ch: ch, px: px, py: py, ed: ed * roseMask });
      }
    }
  }

  // 2-й проход: неоновый золотой блум строго по контуру силуэта Макса
  if (edgeList.length) {
    ctx.save();
    ctx.shadowColor = 'rgba(255, 185, 55, 1)';
    ctx.shadowBlur = 10 + kick * 18;
    const edgeAlpha = Math.min(1, 0.45 + kick * 0.55);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < edgeList.length; i++) {
        const g = edgeList.at(i);
        const a = Math.min(1, g.ed * edgeAlpha);
        if (a < 0.05) continue;
        ctx.fillStyle = 'rgba(255, 225, 145, ' + a.toFixed(3) + ')';
        ctx.fillText(g.ch, g.px, g.py);
      }
    }
    ctx.restore();
  }

  ctx.restore();
}
