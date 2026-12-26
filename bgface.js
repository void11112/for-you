var bgImg = new Image();
bgImg.src = 'bg.jpg';

var bgCanvas = document.createElement('canvas');
var bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
var BG_COLS = 64, BG_ROWS = 104;
bgCanvas.width = BG_COLS;
bgCanvas.height = BG_ROWS;

var bgReady = false;
var bgLuma = new Float32Array(BG_COLS * BG_ROWS);
var bgEdge = new Float32Array(BG_COLS * BG_ROWS);
var BIN_CHARS = '011701•01';

bgImg.onload = function() {
  if (!bgImg.naturalWidth) return;
  var sc = Math.max(BG_COLS / bgImg.naturalWidth, (BG_ROWS * 0.74) / bgImg.naturalHeight);
  var iw = bgImg.naturalWidth * sc;
  var ih = bgImg.naturalHeight * sc;
  bgCtx.fillStyle = '#000';
  bgCtx.fillRect(0, 0, BG_COLS, BG_ROWS);
  bgCtx.drawImage(bgImg, (BG_COLS - iw) * 0.5, 2, iw, ih);

  var imgData = bgCtx.getImageData(0, 0, BG_COLS, BG_ROWS).data;
  for (var i = 0; i < BG_COLS * BG_ROWS; i++) {
    var p = i * 4;
    var r = imgData.at(p);
    var g = imgData.at(p + 1);
    var b = imgData.at(p + 2);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    var sat = Math.max(r, g, b) - Math.min(r, g, b);
    var isGrayBg = (sat < 14 && lum > 0.36 && lum < 0.56);
    bgLuma.fill(isGrayBg ? 0 : lum, i, i + 1);
  }

  for (var y = 1; y < BG_ROWS - 1; y++) {
    for (var x = 1; x < BG_COLS - 1; x++) {
      var idx = y * BG_COLS + x;
      var c = bgLuma.at(idx);
      if (c < 0.05) continue;

      var l = bgLuma.at(idx - 1);
      var r = bgLuma.at(idx + 1);
      var u = bgLuma.at(idx - BG_COLS);
      var d = bgLuma.at(idx + BG_COLS);

      var isOuter = (l < 0.05 || r < 0.05 || u < 0.05 || d < 0.05);
      var diff = Math.abs(c - l) + Math.abs(c - r) + Math.abs(c - u) + Math.abs(c - d);
      var edgeVal = isOuter ? 1.0 : (diff > 0.55 ? Math.min(0.85, diff * 0.85) : 0);
      bgEdge.fill(edgeVal, idx, idx + 1);
    }
  }
  bgReady = true;
};

function drawAsciiBg(ctx, W, H, el, beat) {
  if (!bgReady) return;
  var cW = W / BG_COLS, cH = H / BG_ROWS;
  var kick = beat || 0;

  ctx.save();
  ctx.font = Math.max(8, Math.min(cW * 1.32, cH * 0.88)) + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  var shift = Math.floor(el * 6);
  var shakeX = kick > 0.25 ? (Math.sin(el * 65) * kick * 4.5) : 0;
  var shakeY = -kick * 6.5;
  var zoom = 1 + kick * 0.035;

  ctx.translate(W * 0.5 + shakeX, H * 0.35 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-W * 0.5, -H * 0.35);

  var edgeList = Array.of();

  for (var y = 0; y < BG_ROWS; y++) {
    var ny = (y / BG_ROWS - 0.72) * 1.8;
    for (var x = 0; x < BG_COLS; x++) {
      var idx = y * BG_COLS + x;
      var lum = bgLuma.at(idx);
      if (lum < 0.05) continue;

      var nx = (x / BG_COLS - 0.5) * 1.8;
      var roseMask = Math.min(1, 0.20 + Math.pow(Math.hypot(nx, ny), 1.5) * 0.92);
      var contrast = lum < 0.25 ? (lum * 1.5) : Math.pow(lum, 1.15);
      var alpha = Math.min(0.75, contrast * 0.52 * roseMask);
      if (alpha < 0.03) continue;

      var ch = BIN_CHARS.charAt((x * 7 + y * 13 + shift) % BIN_CHARS.length);
      var px = (x + 0.5) * cW;
      var py = (y + 0.5) * cH;

      ctx.fillStyle = ((x + y) % 3 !== 0)
        ? 'rgba(245, 190, 105, ' + alpha.toFixed(3) + ')'
        : 'rgba(220, 125, 50, ' + alpha.toFixed(3) + ')';
      ctx.fillText(ch, px, py);

      if (kick > 0.08) {
        var ed = bgEdge.at(idx);
        if (ed > 0.2) {
          edgeList.push({ ch: ch, px: px, py: py, ed: ed * roseMask });
        }
      }
    }
  }

  if (kick > 0.08 && edgeList.length) {
    ctx.save();
    ctx.shadowColor = 'rgba(255, 185, 55, 1)';
    ctx.shadowBlur = Math.round(kick * 22);
    var edgeAlpha = Math.min(1, kick * 1.15);

    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < edgeList.length; i++) {
        var g = edgeList.at(i);
        var a = Math.min(1, g.ed * edgeAlpha);
        if (a < 0.05) continue;
        ctx.fillStyle = 'rgba(255, 230, 155, ' + a.toFixed(3) + ')';
        ctx.fillText(g.ch, g.px, g.py);
      }
    }
    ctx.restore();
  }

  ctx.restore();
}
