const drops = Array.of();
const splashes = Array.of();

function initRain() {
  drops.length = 0;
  for (let i = 0; i < 90; i++) {
    const depth = 0.35 + Math.random() * 0.65;
    drops.push({
      x: Math.random() * 480,
      y: Math.random() * 960,
      len: 10 + depth * 18,
      vy: 4.5 + depth * 6.5,
      vx: -0.7 - depth * 0.5,
      alpha: 0.10 + depth * 0.24,
      w: 0.6 + depth * 0.7,
      gold: Math.random() > 0.45
    });
  }
}
initRain();

function drawRain(ctx, W, H, beat) {
  ctx.save();
  ctx.lineCap = 'round';
  const boost = 1 + (beat || 0) * 0.15;

  for (let i = 0; i < drops.length; i++) {
    const d = drops.at(i);
    d.x += d.vx * boost;
    d.y += d.vy * boost;

    if (d.y > H - 18) {
      if (Math.random() > 0.65) {
        splashes.push({ x: d.x, y: H - 14 - Math.random() * 14, r: 1, alpha: d.alpha * 1.4, gold: d.gold });
      }
      d.y = -20;
      d.x = Math.random() * (W + 60);
    }
    if (d.x < -30) d.x = W + 20;

    ctx.strokeStyle = d.gold
      ? 'rgba(255, 200, 115, ' + d.alpha + ')'
      : 'rgba(255, 145, 70, ' + d.alpha + ')';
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
    ctx.strokeStyle = s.gold
      ? 'rgba(255, 215, 140, ' + s.alpha + ')'
      : 'rgba(255, 160, 90, ' + s.alpha + ')';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r * 2.2, s.r * 0.65, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.restore();
}
