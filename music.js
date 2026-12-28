window.MusicPulse = { active: false, beat: 0, vocal: 0 };

(function() {
  var tg = window.Telegram && window.Telegram.WebApp;
  function haptic(type) {
    if (tg && tg.HapticFeedback) {
      try { tg.HapticFeedback.impactOccurred(type || 'medium'); } catch (e) {}
    }
  }

  var cfg = window.APP_CONFIG || {};
  var audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 1.0;
  audio.setAttribute('playsinline', '');
  audio.setAttribute('webkit-playsinline', '');

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, source = null, analysers = {}, filters = {}, eqNodes = [];
  var rafId = null, lastHit = { kick: 0, clap: 0, hihat: 0 };
  var lastEnergy = { kick: 0, clap: 0, hihat: 0 };
  var idx = 0, fallbackTried = false;

  var TRACK_PROFILES = {
    'music28.mp3': {
      name: 'Домино',
      eq: [
        { type: 'lowshelf',  freq: 120,  gain: 2.0,  q: 0.7 },
        { type: 'peaking',   freq: 450,  gain: -1.0, q: 0.9 },
        { type: 'peaking',   freq: 2500, gain: 1.5,  q: 1.0 },
        { type: 'highshelf', freq: 7000, gain: 1.0,  q: 0.7 }
      ],
      bands: {
        kick:  { type: 'lowpass',  freq: 100, q: 1.0, threshold: 0.28, attackThreshold: 0.06, minInterval: 150, haptic: 'heavy'  },
        clap:  { type: 'bandpass', freq: 1600, q: 1.2, threshold: 0.18, attackThreshold: 0.05, minInterval: 110, haptic: 'medium' },
        hihat: { type: 'highpass', freq: 8000, q: 0.8, threshold: 0.10, attackThreshold: 0.04, minInterval: 50,  haptic: 'light'  }
      }
    },
    'music29.mp3': {
      name: 'Спасательный круг',
      eq: [
        { type: 'lowshelf',  freq: 100,  gain: 2.5,  q: 0.7 },
        { type: 'peaking',   freq: 400,  gain: -1.5, q: 0.9 },
        { type: 'peaking',   freq: 2000, gain: 1.0,  q: 1.0 },
        { type: 'highshelf', freq: 6500, gain: 0.5,  q: 0.7 }
      ],
      bands: {
        kick:  { type: 'lowpass',  freq: 110, q: 1.1, threshold: 0.26, attackThreshold: 0.06, minInterval: 150, haptic: 'heavy'  },
        clap:  { type: 'bandpass', freq: 1700, q: 1.2, threshold: 0.16, attackThreshold: 0.05, minInterval: 110, haptic: 'medium' },
        hihat: { type: 'highpass', freq: 8500, q: 0.8, threshold: 0.09, attackThreshold: 0.04, minInterval: 45,  haptic: 'light'  }
      }
    },
    'music30.mp3': {
      name: 'Absolute in Doubt',
      eq: [
        { type: 'lowshelf',  freq: 130,  gain: 1.5,  q: 0.7 },
        { type: 'peaking',   freq: 500,  gain: -2.0, q: 0.9 },
        { type: 'peaking',   freq: 3000, gain: 2.5,  q: 1.0 },
        { type: 'highshelf', freq: 8000, gain: 2.0,  q: 0.8 }
      ],
      bands: {
        kick:  { type: 'lowpass',  freq: 105, q: 1.0, threshold: 0.30, attackThreshold: 0.06, minInterval: 150, haptic: 'rigid'  },
        clap:  { type: 'bandpass', freq: 1800, q: 1.3, threshold: 0.18, attackThreshold: 0.05, minInterval: 110, haptic: 'medium' },
        hihat: { type: 'highpass', freq: 9000, q: 0.9, threshold: 0.08, attackThreshold: 0.03, minInterval: 40,  haptic: 'light'  }
      }
    },
    'music31.mp3': {
      name: 'Между нами',
      eq: [
        { type: 'lowshelf',  freq: 110,  gain: 1.0,  q: 0.6 },
        { type: 'peaking',   freq: 350,  gain: -0.5, q: 0.8 },
        { type: 'peaking',   freq: 1800, gain: 1.0,  q: 0.9 },
        { type: 'highshelf', freq: 6000, gain: 0.5,  q: 0.7 }
      ],
      bands: {
        kick:  { type: 'lowpass',  freq: 95,  q: 0.9, threshold: 0.30, attackThreshold: 0.05, minInterval: 160, haptic: 'soft'   },
        clap:  { type: 'bandpass', freq: 1500, q: 1.1, threshold: 0.20, attackThreshold: 0.05, minInterval: 120, haptic: 'medium' },
        hihat: { type: 'highpass', freq: 7500, q: 0.7, threshold: 0.12, attackThreshold: 0.04, minInterval: 55,  haptic: 'light'  }
      }
    },
    'music2027.mp3': {
      name: 'Руки Вверх! — С новым годом!',
      eq: [
        { type: 'lowshelf',  freq: 120,  gain: 3.0,  q: 0.8 },
        { type: 'peaking',   freq: 500,  gain: -1.0, q: 0.9 },
        { type: 'peaking',   freq: 3000, gain: 2.0,  q: 1.0 },
        { type: 'highshelf', freq: 8500, gain: 2.5,  q: 0.8 }
      ],
      bands: {
        kick:  { type: 'lowpass',  freq: 115, q: 1.1, threshold: 0.24, attackThreshold: 0.06, minInterval: 145, haptic: 'heavy'  },
        clap:  { type: 'bandpass', freq: 1750, q: 1.2, threshold: 0.15, attackThreshold: 0.05, minInterval: 105, haptic: 'medium' },
        hihat: { type: 'highpass', freq: 9000, q: 0.9, threshold: 0.07, attackThreshold: 0.03, minInterval: 38,  haptic: 'light'  }
      }
    }
  };

  var DEFAULT_PROFILE = {
    name: 'Default',
    eq: [
      { type: 'lowshelf',  freq: 120,  gain: 1.5, q: 0.7 },
      { type: 'peaking',   freq: 1000, gain: 0.0, q: 1.0 },
      { type: 'highshelf', freq: 7000, gain: 1.0, q: 0.7 }
    ],
    bands: {
      kick:  { type: 'lowpass',  freq: 105, q: 1.0, threshold: 0.28, attackThreshold: 0.06, minInterval: 150, haptic: 'heavy'  },
      clap:  { type: 'bandpass', freq: 1600, q: 1.2, threshold: 0.18, attackThreshold: 0.05, minInterval: 110, haptic: 'medium' },
      hihat: { type: 'highpass', freq: 8500, q: 0.8, threshold: 0.10, attackThreshold: 0.04, minInterval: 45,  haptic: 'light'  }
    }
  };

  var currentProfile = DEFAULT_PROFILE;

  function getProfile(file) {
    var key = (file || '').split('/').pop();
    return TRACK_PROFILES[key] || DEFAULT_PROFILE;
  }

  function rebuildChain(profile) {
    if (!ctx || !source) return;
    eqNodes.forEach(function(n) { try { n.disconnect(); } catch (e) {} });
    Object.keys(analysers).forEach(function(k) {
      try { filters[k].disconnect(); analysers[k].disconnect(); } catch (e) {}
    });
    eqNodes = []; analysers = {}; filters = {};

    var last = source;
    (profile.eq || []).forEach(function(e) {
      var bq = ctx.createBiquadFilter();
      bq.type = e.type;
      bq.frequency.value = e.freq;
      bq.gain.value = e.gain;
      if (e.q) bq.Q.value = e.q;
      last.connect(bq);
      last = bq;
      eqNodes.push(bq);
    });

    var bands = profile.bands;
    Object.keys(bands).forEach(function(key) {
      var b = bands[key];
      var filter = ctx.createBiquadFilter();
      filter.type = b.type;
      filter.frequency.value = b.freq;
      filter.Q.value = b.q;
      var an = ctx.createAnalyser();
      an.fftSize = 512;
      an.smoothingTimeConstant = 0.1;
      last.connect(filter);
      filter.connect(an);
      an.connect(ctx.destination);
      filters[key] = filter;
      analysers[key] = an;
    });

    currentProfile = profile;
  }

  function ensureCtx() {
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      source = ctx.createMediaElementSource(audio);
      rebuildChain(currentProfile);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function getList() {
    if (!cfg.dailyTracks) return [cfg.fallbackTrack || { file: 'music.mp3', title: 'Трек', note: '' }];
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
    var fb = (cfg.fallbackTrack && cfg.fallbackTrack.file) || 'music.mp3';
    ensureCtx();
    var p = audio.play();
    if (p && p.then) {
      p.then(function() { updateUI(true); })
        .catch(function() {
          var current = audio.src || '';
          if (current.indexOf(fb) === -1 && !fallbackTried) {
            fallbackTried = true;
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
    fallbackTried = false;
    lastEnergy = { kick: 0, clap: 0, hihat: 0 };

    var profile = getProfile(tr.file);
    if (ctx && source) rebuildChain(profile);
    else currentProfile = profile;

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

    audio.onloadedmetadata = function() {
      if (!audio.duration || audio.duration === Infinity || isNaN(audio.duration)) {
        var fb = (cfg.fallbackTrack && cfg.fallbackTrack.file) || 'music.mp3';
        if ((audio.src || '').indexOf(fb) === -1 && !fallbackTried) {
          fallbackTried = true;
          audio.src = './' + fb;
          audio.load();
          if (autoPlay) tryPlay();
        }
      }
    };

    audio.onerror = function() {
      var fb = (cfg.fallbackTrack && cfg.fallbackTrack.file) || 'music.mp3';
      if ((audio.src || '').indexOf(fb) === -1 && !fallbackTried) {
        fallbackTried = true;
        audio.src = './' + fb;
        audio.load();
        if (autoPlay) tryPlay();
      }
    };
    if (autoPlay) tryPlay();
  }

  function tickAnalysis() {
    window.MusicPulse.beat *= 0.8;
    window.MusicPulse.vocal *= 0.8;
    if (!window.MusicPulse.active || audio.paused) {
      rafId = requestAnimationFrame(tickAnalysis);
      return;
    }
    var now = performance.now();
    var bands = currentProfile.bands;
    Object.keys(bands).forEach(function(key) {
      var b = bands[key];
      var an = analysers[key];
      if (!an) return;
      var buf = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) sum += buf[i];
      var energy = sum / (buf.length * 255);
      var attack = energy - lastEnergy[key];
      lastEnergy[key] = energy * 0.6 + lastEnergy[key] * 0.4;
      if (attack > b.attackThreshold && energy > b.threshold && now - lastHit[key] > b.minInterval) {
        lastHit[key] = now;
        haptic(b.haptic);
        if (key === 'kick') window.MusicPulse.beat = Math.min(1.4, energy * 1.6);
        if (key === 'clap') window.MusicPulse.vocal = Math.max(window.MusicPulse.vocal, energy * 1.4);
      }
    });
    rafId = requestAnimationFrame(tickAnalysis);
  }

  function startAnalysis() {
    if (rafId === null) rafId = requestAnimationFrame(tickAnalysis);
  }

  function bind() {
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
    load(cfg.previewAll ? 0 : list.length - 1, false);
    startAnalysis();
  }

  window.MusicReload = function() {
    var list = getList();
    load(cfg.previewAll ? 0 : list.length - 1, window.MusicPulse.active);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();