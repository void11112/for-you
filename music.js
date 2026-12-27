window.MusicPulse = { active: false, beat: 0, vocal: 0 };

(function() {
  var tg = window.Telegram && window.Telegram.WebApp;
  function haptic(type) {
    if (tg && tg.HapticFeedback) {
      try { tg.HapticFeedback.impactOccurred(type || 'medium'); } catch (e) {}
    }
  }

  var audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 1.0;
  audio.setAttribute('playsinline', '');
  audio.setAttribute('webkit-playsinline', '');

  var idx = 0;
  var lastTick = 0;

  function getList() {
    var cfg = window.APP_CONFIG;
    if (!cfg || !cfg.dailyTracks) {
      return [{ label: 'Трек дня', file: 'music.mp3', cover: 'cover28.png', title: 'Домино', note: 'Новый год близко ✨' }];
    }
    if (cfg.previewAll) return cfg.dailyTracks;
    var n = new Date(), m = new Date(n.getTime() + (n.getTimezoneOffset() + 180) * 60000);
    var td = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0');
    var filtered = cfg.dailyTracks.filter(function(t) { return t.date <= td; });
    return filtered.length ? filtered : [cfg.fallbackTrack];
  }

  function updateUI(playing) {
    window.MusicPulse.active = playing;
    var icon = document.getElementById('playIcon');
    var disc = document.getElementById('vinylDisc');
    if (icon) icon.textContent = playing ? '❚❚' : '▶';
    if (disc) {
      if (playing) disc.classList.add('spinning');
      else disc.classList.remove('spinning');
    }
  }

  function tryPlay() {
    var cfg = window.APP_CONFIG;
    var fb = (cfg && cfg.fallbackTrack && cfg.fallbackTrack.file) || 'music.mp3';
    var p = audio.play();
    if (p && p.then) {
      p.then(function() {
        updateUI(true);
      }).catch(function() {
        if (audio.src.indexOf(fb) === -1) {
          audio.src = './' + fb;
          audio.load();
          audio.play().then(function() { updateUI(true); }).catch(function() {});
        }
      });
    }
  }

  function load(newIdx, autoPlay) {
    var list = getList();
    idx = Math.max(0, Math.min(list.length - 1, newIdx));
    var tr = list[idx];

    var bEl = document.getElementById('trackBadge');
    var tEl = document.getElementById('trackTitle');
    var nEl = document.getElementById('trackNote');
    var pBtn = document.getElementById('prevTrackBtn');
    var xBtn = document.getElementById('nextTrackBtn');
    var cov = document.getElementById('vinylCover');

    if (bEl) bEl.textContent = tr.label || 'Трек дня';
    if (tEl) tEl.textContent = tr.title || 'Трек';
    if (nEl) nEl.textContent = tr.note || '';
    if (pBtn) pBtn.disabled = idx <= 0;
    if (xBtn) xBtn.disabled = idx >= list.length - 1;

    if (cov) {
      if (tr.cover) {
        cov.src = './' + tr.cover;
        cov.classList.remove('hidden');
        cov.onerror = function() { cov.classList.add('hidden'); };
      } else {
        cov.classList.add('hidden');
      }
    }

    audio.pause();
    updateUI(false);
    audio.src = './' + tr.file;
    audio.load();
    audio.onerror = function() {
      var fb = (window.APP_CONFIG && window.APP_CONFIG.fallbackTrack && window.APP_CONFIG.fallbackTrack.file) || 'music.mp3';
      if (audio.src.indexOf(fb) === -1) {
        audio.src = './' + fb;
        audio.load();
        if (autoPlay) tryPlay();
      }
    };
    if (autoPlay) tryPlay();
  }

  // Цикл ритма и вибрации Taptic Engine
  setInterval(function() {
    if (!window.MusicPulse.active || audio.paused) {
      window.MusicPulse.beat *= 0.8;
      window.MusicPulse.vocal *= 0.8;
      return;
    }
    var ct = audio.currentTime || 0;
    var phase = (ct * 2.15) % 1;
    var now = Date.now();
    if (phase < 0.18 && now - lastTick > 420) {
      lastTick = now;
      window.MusicPulse.beat = 1.0;
      haptic('light');
    } else {
      window.MusicPulse.beat *= 0.85;
    }
    window.MusicPulse.vocal = 0.4 + 0.5 * Math.abs(Math.sin(ct * 4.2));
  }, 50);

  window.addEventListener('DOMContentLoaded', function() {
    var playBtn = document.getElementById('playBtn');
    var prevBtn = document.getElementById('prevTrackBtn');
    var nextBtn = document.getElementById('nextTrackBtn');

    if (playBtn) {
      playBtn.onclick = function() {
        haptic('heavy');
        if (audio.paused) tryPlay();
        else { audio.pause(); updateUI(false); }
      };
    }
    if (prevBtn) prevBtn.onclick = function() { if (idx > 0) { haptic('medium'); load(idx - 1, true); } };
    if (nextBtn) nextBtn.onclick = function() { if (idx < getList().length - 1) { haptic('medium'); load(idx + 1, true); } };

    var list = getList();
    var isPreview = window.APP_CONFIG && window.APP_CONFIG.previewAll;
    load(isPreview ? 0 : list.length - 1, false);
  });
})();
