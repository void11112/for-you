const bgImg = new Image();
bgImg.src = 'bg.jpg';

const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
const BG_COLS = 64, BG_ROWS = 104;
bgCanvas.width = BG_COLS;
bgCanvas.height = BG_ROWS;

let bgReady = false;
let bgLuma = new Float32Array(BG_COLS * BG_ROWS);
const BIN_CHARS = '010124701•01';

bgImg.onload = () => {
  if (!bgImg.naturalWidth) return;
  const sc = Math.max(BG_COLS / bgImg.naturalWidth, (BG_ROWS * 0.72) / bgImg.naturalHeight);
  const iw = bgImg.naturalWidth * sc;
  const ih = bgImg.naturalHeight * sc;
  bgCtx.fillStyle = '#000';
  bgCtx.fillRect(0, 0, BG_COLS, BG_ROWS);
  // Размещаем портрет в верхней части экрана над розой
  bgCtx.drawImage(bgImg, (BG_COLS - iw) * 0.5, 2, iw, ih);

  const imgData = bgCtx.getImageData(0, 0, BG_COLS, BG_ROWS).data;
  for (let i = 0; i < BG_COLS * BG_ROWS; i++) {
    const p = i * 4;
    const lum = (0.299 * imgData.at(p) + 0.587 * imgData.at(p + 1) + 0.114 * imgData.at(p + 2)) / 255;
    bgLuma.fill(lum, i, i + 1);
  }
  bgReady = true;
};

function drawAsciiBg(ctx, W, H, el, beat) {
  if (!bgReady) return;
  const cW = W / BG_COLS, cH = H / BG_ROWS;
  ctx.save();
  ctx.font = Math.max(8, Math.min(cW * 1.32, cH * 0.88)) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const shift = Math.floor(el * 6);
  const pulse = 1 + (beat || 0) * 0.3;

  for (let y = 0; y < BG_ROWS; y++) {
    // Затемняем только нижнюю зону (где стоит роза), а верхнее лицо оставляем открытым и ярким
    const ny = (y / BG_ROWS - 0.70) * 1.8;
    for (let x = 0; x < BG_COLS; x++) {
      const idx = y * BG_COLS + x;
      let lum = bgLuma.at(idx);
      if (lum < 0.08) continue;

      const nx = (x / BG_COLS - 0.5) * 1.8;
      const roseMask = Math.min(1, 0.22 + Math.pow(Math.hypot(nx, ny), 1.5) * 0.9);
      const alpha = Math.min(0.68, Math.pow(lum, 1.25) * 0.52 * roseMask * pulse);
      if (alpha < 0.03) continue;

      const ch = BIN_CHARS.charAt((x * 7 + y * 13 + shift) % BIN_CHARS.length);
      ctx.fillStyle = ((x + y) % 3 !== 0)
        ? 'rgba(55, 220, 215, ' + alpha.toFixed(3) + ')'
        : 'rgba(145, 120, 250, ' + alpha.toFixed(3) + ')';
      ctx.fillText(ch, (x + 0.5) * cW, (y + 0.5) * cH);
    }
  }
  ctx.restore();
}
