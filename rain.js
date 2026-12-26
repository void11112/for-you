const drops = Array.of();
const splashes = Array.of();

function initRain() {
  drops.length = 0;
  for (let i = 0; i < 95; i++) {
    const depth = 0.35 + Math.random() * 0.65;
    drops.push({
      x: Math.random() * 480,
      y: Math.random() * 960,
      len: 10 + depth * 18,
      vy: 4.5 + depth * 6.5,
      vx: -0.7 - depth * 0.5,
      alpha: 0.12 + depth * 0.28,
      w: 0.6 + depth * 0.7,
      teal: Math.random() > 0.45
    });
  }
}
initRain();

function drawRain(ctx, W, H, beat) {
  ctx.save();
  ctx.lineCap = 'round';
  const boost = 1 + (beat || 0) * 0.25;

  for (let i = 0; i < drops.length; i++) {
    const d = drops.at(i);
    d.x += d.vx * boost;
    d.y += d.vy * boost;

    if (d.y > H - 18) {
      if (Math.random() > 0.65) {
        splashes.push({ x: d.x, y: H - 14 - Math.random() * 14, r: 1, alpha: d.alpha * 1.4, teal: d.teal });
      }
      d.y = -20;
      d.x = Math.random() * (W + 60);
    }
    if (d.x < -30) d.x = W + 20;

    ctx.strokeStyle = d.teal
      ? 'rgba(75, 225, 215, ' + d.alpha + ')'
      : 'rgba(155, 130, 255, ' + d.alpha + ')';
    ctx.lineWidth = d.w;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.vx * 1.6, d.y - d.len);
    ctx.stroke();
  }

  for (let i = splashes.length - 1; i >= 0; i--) {
    const s = splashes.at(i);
    s.r += 0.45;
    s.alpha -= 0.025;
    if (s.alpha <= 0) {
      splashes.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = s.teal
      ? 'rgba(110, 240, 230, ' + s.alpha + ')'
      : 'rgba(175, 155, 255, ' + s.alpha + ')';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r * 2.2, s.r * 0.65, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.restore();
}
