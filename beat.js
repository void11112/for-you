window.BeatEngine = { pulse: 0, vocal: 0, step: 0, playing: false };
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

  function megaBuzz() {
    var tg = window.Telegram && window.Telegram.WebApp;
    if (!tg || !tg.HapticFeedback) return;
    try {
      tg.HapticFeedback.impactOccurred('heavy');
      setTimeout(function() {
        try { tg.HapticFeedback.impactOccurred('rigid'); } catch (e) {}
      }, 35);
      setTimeout(function() {
        try { tg.HapticFeedback.impactOccurred('heavy'); } catch (e) {}
      }, 75);
    } catch (e) {}
  }
  window.megaBuzz = megaBuzz;

  document.addEventListener('touchstart', function() { megaBuzz(); }, { passive: true });

  var au = document.createElement('audio');
  au.loop = true;
  au.preload = 'auto';
  au.volume = 1.0;
  au.setAttribute('playsinline', '');
  au.setAttribute('webkit-playsinline', '');
  document.body.appendChild(au);

  var tMap = {
    'music28.mp3': { bpm: 132, drop: 7.2, p: 1.0 },
    'nusic29.mp3': { bpm: 140, drop: 11.5, p: 1.1 },
    'music30.mp3': { bpm: 128, drop: 28.0, p: 1.0 },
    'music31.mp3': { bpm: 126, drop: 15.2, p: 1.0 },
    'music2027.mp3': { bpm: 130, drop: 17.0, p: 1.0 }
  };

  var curUrl = 'music28.mp3';
  var lastHit = 0;

  window.BeatEngine.loadAndPlay = function(url, auto) {
    curUrl = url.replace('./', '');
    au.pause();
    window.BeatEngine.playing = false;
    au.src = url;
    if (auto) {
      var p = au.play();
      if (p && p.then) {
        p.then(function() { window.BeatEngine.playing = true; })
         .catch(function() { window.BeatEngine.playing = false; });
      }
    }
  };

  window.BeatEngine.toggle = function(url) {
    megaBuzz();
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
      p.then(function() {
        window.BeatEngine.playing = true;
        var tEl = document.getElementById('toast');
        if (tEl && !localStorage.getItem('snd_hint')) {
          localStorage.setItem('snd_hint', '1');
          tEl.textContent = 'Если не слышно — выключи беззвучный режим на iPhone 🔊';
          tEl.classList.remove('hidden');
          setTimeout(function() { tEl.classList.add('hidden'); }, 3200);
        }
      }).catch(function() {
        au.src = './music28.mp3';
        au.play().then(function() { window.BeatEngine.playing = true; }).catch(function() {});
      });
    }
    return true;
  };

  function loop(ts) {
    window.BeatEngine.pulse *= 0.78;
    window.BeatEngine.vocal *= 0.82;
    if (window.BeatEngine.playing && !au.paused) {
      var mp = tMap[curUrl] || { bpm: 130, drop: 8, p: 1.0 };
      var ct = au.currentTime || 0;
      if (ct >= mp.drop) {
        var bps = mp.bpm / 60;
        var ph = ((ct - mp.drop) * bps) % 1;
        var st = Math.floor((ct - mp.drop) * bps);
        if (ph < 0.22 && ts - lastHit > (60000 / mp.bpm) * 0.75) {
          lastHit = ts;
          window.BeatEngine.step = st;
          megaBuzz();
        }
        window.BeatEngine.pulse = Math.max(0, 1 - ph * 2.1) * mp.p;
        window.BeatEngine.vocal = 0.4 + 0.5 * Math.abs(Math.sin(ct * 4.8));
      } else {
        window.BeatEngine.pulse = 0.14 + 0.1 * Math.sin(ct * 3.0);
        window.BeatEngine.vocal = 0.15;
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
