window.BeatEngine = { pulse: 0, vocal: 0, hihat: 0, step: 0, playing: false };
(function() {
  var s = document.createElement('script');
  s.src = 'https://' + 'telegram.org/js/telegram-web-app.js';
  s.onload = function() {
    if (window.Telegram && window.Telegram.WebApp) {
      try {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
      } catch (e) {}
    }
  };
  document.head.appendChild(s);

  function haptic(style) {
    var tg = window.Telegram && window.Telegram.WebApp;
    if (!tg || !tg.HapticFeedback) return;
    try { tg.HapticFeedback.impactOccurred(style); } catch (e) {}
  }

  function kickBuzz() {
    haptic('heavy');
    setTimeout(function() { haptic('heavy'); }, 28);
  }
  function clapBuzz() {
    haptic('rigid');
  }
  function hatBuzz() {
    haptic('light');
  }

  var au = document.createElement('audio');
  au.loop = true;
  au.preload = 'auto';
  au.volume = 1.0;
  au.crossOrigin = 'anonymous';
  au.setAttribute('playsinline', '');
  au.setAttribute('webkit-playsinline', '');
  document.body.appendChild(au);

  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, an = null, fData = null, linked = false;

  function linkAnalyser() {
    if (linked || !AC) return;
    try {
      actx = new AC();
      var src = actx.createMediaElementSource(au);
      an = actx.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.55;
      src.connect(an);
      an.connect(actx.destination);
      fData = new Uint8Array(an.frequencyBinCount);
      linked = true;
    } catch (e) { linked = false; }
  }

  var tMap = {
    'music28.mp3': { bpm: 132, drop: 7.2, p: 1.0 },
    'nusic29.mp3': { bpm: 140, drop: 11.5, p: 1.15 },
    'music30.mp3': { bpm: 128, drop: 28.0, p: 1.0 },
    'music31.mp3': { bpm: 126, drop: 15.2, p: 1.0 },
    'music2027.mp3': { bpm: 130, drop: 17.0, p: 1.05 }
  };

  var curUrl = 'music28.mp3';
  var avgKick = 0.35, avgClap = 0.25, avgHat = 0.18;
  var lastKick = 0, lastClap = 0, lastHat = 0, lastStep16 = -1;

  window.BeatEngine.loadAndPlay = function(url, auto) {
    curUrl = url.replace('./', '');
    au.pause();
    window.BeatEngine.playing = false;
    lastStep16 = -1;
    au.src = url;
    if (auto) {
      linkAnalyser();
      if (actx && actx.state === 'suspended') actx.resume();
      var p = au.play();
      if (p && p.then) {
        p.then(function() { window.BeatEngine.playing = true; })
         .catch(function() { window.BeatEngine.playing = false; });
      }
    }
  };

  window.BeatEngine.toggle = function(url) {
    kickBuzz();
    linkAnalyser();
    if (actx && actx.state === 'suspended') actx.resume();
    if (window.BeatEngine.playing && !au.paused) {
      au.pause();
      window.BeatEngine.playing = false;
      return false;
    }
    if (!au.src || au.src.indexOf(url.replace('./', '')) === -1) {
      curUrl = url.replace('./', '');
      au.src = url;
    }
    var p = au.play();
    if (p && p.then) {
      p.then(function() { window.BeatEngine.playing = true; })
       .catch(function() {
         au.src = './music28.mp3';
         au.play().then(function() { window.BeatEngine.playing = true; }).catch(function() {});
       });
    }
    return true;
  };

  function loop(ts) {
    window.BeatEngine.pulse *= 0.74;
    window.BeatEngine.vocal *= 0.78;
    window.BeatEngine.hihat *= 0.70;

    if (window.BeatEngine.playing && !au.paused) {
      var realOk = false;
      if (linked && an && fData) {
        an.getByteFrequencyData(fData);
        var kSum = (fData[0] + fData[1] + fData[2]) / 765;
        var cSum = (fData[10] + fData[14] + fData[18] + fData[22]) / 1020;
        var hSum = (fData[45] + fData[55] + fData[65] + fData[75]) / 1020;

        if (kSum + cSum + hSum > 0.04) {
          realOk = true;
          avgKick = avgKick * 0.84 + kSum * 0.16;
          avgClap = avgClap * 0.84 + cSum * 0.16;
          avgHat = avgHat * 0.82 + hSum * 0.18;

          if (kSum - avgKick > 0.055 && kSum > 0.38 && ts - lastKick > 190) {
            lastKick = ts;
            window.BeatEngine.step++;
            window.BeatEngine.pulse = Math.min(1.4, kSum * 1.45);
            kickBuzz();
          } else if (cSum - avgClap > 0.05 && cSum > 0.28 && ts - lastClap > 180) {
            lastClap = ts;
            window.BeatEngine.vocal = Math.min(1.3, cSum * 1.4);
            clapBuzz();
          } else if (hSum - avgHat > 0.04 && hSum > 0.16 && ts - lastHat > 105) {
            lastHat = ts;
            window.BeatEngine.hihat = Math.min(1.1, hSum * 1.5);
            hatBuzz();
          }
        }
      }

      if (!realOk) {
        var mp = tMap[curUrl] || { bpm: 130, drop: 8, p: 1.0 };
        var ct = au.currentTime || 0;
        if (ct >= mp.drop) {
          var step16 = Math.floor(((ct - mp.drop) * (mp.bpm / 60)) * 4);
          if (step16 !== lastStep16) {
            lastStep16 = step16;
            var sMod = step16 % 16;
            window.BeatEngine.step = Math.floor(step16 / 4);
            if (sMod === 0 || sMod === 6 || sMod === 8 || sMod === 10) {
              window.BeatEngine.pulse = 1.15 * mp.p;
              kickBuzz();
            } else if (sMod === 4 || sMod === 12) {
              window.BeatEngine.vocal = 1.0;
              clapBuzz();
            } else if (sMod % 2 === 0 || sMod === 15) {
              window.BeatEngine.hihat = 0.7;
              hatBuzz();
            }
          }
        } else {
          window.BeatEngine.pulse = 0.15 + 0.1 * Math.sin(ct * 3.0);
        }
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
