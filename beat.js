window.BeatEngine = { pulse: 0, vocal: 0, step: 0, playing: false };
(function() {
  var tg = window.Telegram && window.Telegram.WebApp;
  function hit(t) {
    if (tg && tg.HapticFeedback) {
      try { tg.HapticFeedback.impactOccurred(t || 'heavy'); } catch (e) {}
    }
  }
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, an = null, data = null, src = null, buf = null;
  var offset = 0, startedAt = 0, avg = 0.35, lastHit = 0;

  function ensureCtx() {
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (ctx && !an) {
      an = ctx.createAnalyser();
      an.fftSize = 128;
      an.smoothingTimeConstant = 0.65;
      data = new Uint8Array(an.frequencyBinCount);
      an.connect(ctx.destination);
    }
  }

  function startBuf(b) {
    ensureCtx();
    if (src) { try { src.stop(); src.disconnect(); } catch (e) {} }
    src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.connect(an);
    src.start(0, offset % b.duration);
    startedAt = ctx.currentTime - offset;
    window.BeatEngine.playing = true;
  }

  window.BeatEngine.loadAndPlay = function(url, auto) {
    if (src) { try { src.stop(); src.disconnect(); } catch (e) {} src = null; }
    window.BeatEngine.playing = false;
    buf = null; offset = 0;
    if (!auto) return;
    ensureCtx();
    fetch(url).then(function(r) { return r.arrayBuffer(); })
      .then(function(ab) { return ctx.decodeAudioData(ab); })
      .then(function(decoded) { buf = decoded; startBuf(decoded); })
      .catch(function() {});
  };

  window.BeatEngine.toggle = function(url) {
    hit('heavy');
    if (window.BeatEngine.playing) {
      if (ctx) offset = ctx.currentTime - startedAt;
      if (src) { try { src.stop(); src.disconnect(); } catch (e) {} src = null; }
      window.BeatEngine.playing = false;
      return false;
    }
    if (buf) { startBuf(buf); return true; }
    window.BeatEngine.loadAndPlay(url, true);
    return true;
  };

  function loop(ts) {
    window.BeatEngine.pulse *= 0.75;
    window.BeatEngine.vocal *= 0.80;
    if (window.BeatEngine.playing && an && data) {
      an.getByteFrequencyData(data);
      var bSum = (data[0] + data[1] + data[2] + data[3]) / 1020;
      var vSum = (data[6] + data[8] + data[10] + data[12] + data[14]) / 1275;
      avg = avg * 0.84 + bSum * 0.16;
      if (bSum - avg > 0.055 && bSum > 0.40 && ts - lastHit > 165) {
        lastHit = ts;
        window.BeatEngine.step++;
        window.BeatEngine.pulse = Math.min(1.4, bSum * 1.4);
        hit('heavy');
      }
      window.BeatEngine.vocal = Math.max(window.BeatEngine.vocal, vSum * 1.3);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
