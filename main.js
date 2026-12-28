(function() {
  var tg = window.Telegram && window.Telegram.WebApp;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor('#030a08');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#030a08');
    } catch (e) {}
  }

  function buzz(s) {
    if (tg && tg.HapticFeedback) {
      try {
        if (s === 'success') tg.HapticFeedback.notificationOccurred('success');
        else tg.HapticFeedback.impactOccurred(s || 'medium');
      } catch (e) {}
    }
  }

  function toast(m) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = m;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(function() { el.classList.add('hidden'); }, 2400);
  }

  if (!window.APP_CONFIG) {
    window.APP_CONFIG = {
      myUsername: 'Extazzy00d',
      adminBtn: true,
      previewAll: false,
      targetDate: '2027-01-01T00:00:00+03:00',
      fallbackTrack: { file: 'music.mp3', cover: 'cover28.png', title: 'Домино', note: 'Включи звук ✨' },
      dailyTracks: [
        { date: '2026-12-28', label: 'Трек 28 декабря', file: 'music28.mp3', cover: 'cover28.png', title: 'Домино', note: 'Первый день отсчёта ✨' },
        { date: '2026-12-29', label: 'Трек 29 декабря', file: 'music29.mp3', cover: 'cover29.png', title: 'Спасательный круг', note: 'Ты — мой спасательный круг 🧡' },
        { date: '2026-12-30', label: 'Трек 30 декабря', file: 'music30.mp3', cover: 'cover30.png', title: 'Absolute in Doubt', note: 'Остался один день 🎄' },
        { date: '2026-12-31', label: 'Трек 31 декабря', file: 'music31.mp3', cover: 'cover31.png', title: 'Между нами', note: 'Километры ничего не изменят 🤍' },
        { date: '2027-01-01', label: 'Главный трек 2027', file: 'music2027.mp3', cover: 'cover2027.png', title: 'Руки Вверх! — С новым годом!', note: 'С Новым 2027 годом! 🥂🎆' }
      ],
      cards: [
        { id: 'dec28', unlockDate: '2026-12-28T00:00:00+03:00', dateLabel: '28 декабря', title: 'День 1 • Наше тепло', text: 'Первое тёплое воспоминание ✨', question: 'Какой наш момент из 2026 года первым приходит в голову?' },
        { id: 'dec29', unlockDate: '2026-12-29T00:00:00+03:00', dateLabel: '29 декабря', title: 'День 2 • Твоя улыбка', text: 'Второе воспоминание 🧡', question: 'Что в нас заставляет тебя улыбаться чаще всего?' },
        { id: 'dec30', unlockDate: '2026-12-30T00:00:00+03:00', dateLabel: '30 декабря', title: 'День 3 • Маленькое желание', text: 'Остался один день 🎄', question: 'Куда бы ты хотела сходить вдвоём в январе?' },
        { id: 'dec31', unlockDate: '2026-12-31T00:00:00+03:00', dateLabel: '31 декабря', title: 'День 4 • Финал 2026', text: 'Жду полуночи ✨', question: 'Загадала желание под бой курантов?' }
      ],
      finalCapsule: { dateLabel: '1 января 2027 • 00:00', title: 'С Новым 2027 годом, Арина 🧡', text: 'С Новым годом, родная! ✨', question: 'Напиши пару слов 🧡' }
    };
  }

  var cfg = window.APP_CONFIG || {};
  var adminMode = !!cfg.previewAll;

  var admBtn = document.createElement('button');
  admBtn.textContent = adminMode ? '🔓 Админка: ВСЁ ОТКРЫТО' : '⚙️ Админка';
  admBtn.style.cssText = 'position:fixed;bottom:calc(12px + env(safe-area-inset-bottom, 0px));right:14px;z-index:99;background:rgba(255,209,102,0.2);border:1px solid #ffd166;color:#ffe8a3;font-size:11px;padding:5px 10px;border-radius:12px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)';
  if (cfg.adminBtn === false) admBtn.style.display = 'none';
  document.body.appendChild(admBtn);

  admBtn.onclick = function() {
    adminMode = !adminMode;
    if (window.APP_CONFIG) window.APP_CONFIG.previewAll = adminMode;
    buzz('heavy');
    admBtn.textContent = adminMode ? '🔓 Админка: ВСЁ ОТКРЫТО' : '⚙️ Админка: ПО ДАТАМ';
    toast(adminMode ? 'Все дни и капсула открыты ✨' : 'Строгий режим по времени Минска 🔒');
    renderCards();
    tick();
    if (adminMode) showMood();
    if (window.MusicReload) window.MusicReload();
  };

  function minskDate() {
    var n = new Date(), m = new Date(n.getTime() + (n.getTimezoneOffset() + 180) * 60000);
    return m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0');
  }

  function showMood() {
    if (!cfg.moodCheck) return;
    var k = 'mood_' + minskDate();
    if (localStorage.getItem(k) && !adminMode) return;
    var card = document.getElementById('moodCard');
    var optEl = document.getElementById('moodOptions');
    var repEl = document.getElementById('moodReply');
    if (!card || !optEl || !repEl) return;
    document.getElementById('moodQuestion').textContent = cfg.moodCheck.question;
    optEl.innerHTML = ''; repEl.classList.add('hidden'); optEl.classList.remove('hidden');
    card.classList.remove('hidden'); card.style.opacity = '1';
    cfg.moodCheck.options.forEach(function(o) {
      var b = document.createElement('button');
      b.className = 'mood-btn'; b.textContent = o.label;
      b.onclick = function() {
        buzz('success'); localStorage.setItem(k, o.label); optEl.classList.add('hidden');
        repEl.textContent = o.reply; repEl.classList.remove('hidden');
        setTimeout(function() {
          card.style.opacity = '0';
          setTimeout(function() { card.classList.add('hidden'); }, 400);
        }, 3000);
      };
      optEl.appendChild(b);
    });
  }
  showMood();

  var modal = document.getElementById('modalOverlay');
  var tTimer = null, actId = '', actLbl = '';

  function openModal(id, d, t, txt, q) {
    clearInterval(tTimer); actId = id; actLbl = d;
    document.getElementById('modalDate').textContent = d;
    document.getElementById('modalTitle').textContent = t;
    var m = document.getElementById('modalText');
    var rBox = document.getElementById('modalReplyBox');
    modal.classList.remove('hidden');
    m.textContent = '';
    if (q && rBox) {
      rBox.classList.remove('hidden');
      document.getElementById('modalQuestion').textContent = q;
      document.getElementById('modalInput').value = localStorage.getItem('ans_' + id) || '';
    } else if (rBox) {
      rBox.classList.add('hidden');
    }
    var i = 0;
    tTimer = setInterval(function() {
      i++; m.textContent = txt.slice(0, i);
      if (i >= txt.length) clearInterval(tTimer);
    }, 20);
  }

  document.getElementById('modalClose').onclick = function() {
    buzz('light'); clearInterval(tTimer); modal.classList.add('hidden');
  };

  var sendBtn = document.getElementById('modalSendBtn');
  if (sendBtn) {
    sendBtn.onclick = function() {
      var val = document.getElementById('modalInput').value.trim();
      if (!val) { buzz('light'); toast('Напиши пару слов ✨'); return; }
      buzz('success');
      localStorage.setItem('ans_' + actId, val);

      var username = (cfg.myUsername || '').replace(/^@/, '').trim();
      if (!username || username.indexOf('впиши') !== -1) {
        toast('Впиши свой ник в config.js — ответ сохранён 🧡');
        return;
      }

      var msg = '💌 Ответ (' + actLbl + '):\n' + val;
      var url = 'https://t.me/' + encodeURIComponent(username) + '?text=' + encodeURIComponent(msg);

      try {
        if (tg && tg.openTelegramLink) tg.openTelegramLink(url);
        else if (tg && tg.openLink) tg.openLink(url);
        else window.open(url, '_blank');
      } catch (e) {
        window.open(url, '_blank');
      }
    };
  }

  function renderCards() {
    var grid = document.getElementById('cardsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    var cards = cfg.cards || [];
    if (!cards.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#ffd89b;font-size:12px;padding:12px">Карточки не загрузились — проверь config.js</div>';
      return;
    }
    var now = Date.now();
    cards.forEach(function(c) {
      var ok = adminMode || now >= new Date(c.unlockDate).getTime();
      var op = localStorage.getItem('op_' + c.id) === '1';
      var d = document.createElement('div');
      d.className = 'day-card ' + (ok ? (op ? 'opened' : 'unlocked') : 'locked');
      var ic = document.createElement('div'); ic.className = 'card-icon'; ic.textContent = ok ? (op ? '🎄' : '🎁') : '🔒';
      var dt = document.createElement('div'); dt.className = 'card-date'; dt.textContent = c.dateLabel.replace(' декабря', ' дек');
      var sb = document.createElement('div'); sb.className = 'card-sub'; sb.textContent = ok ? 'Открыть' : '00:00';
      d.appendChild(ic); d.appendChild(dt); d.appendChild(sb);
      d.onclick = function() {
        if (!ok) { buzz('light'); toast('Откроется ' + c.dateLabel + ' в 00:00 ✨'); return; }
        buzz('medium'); localStorage.setItem('op_' + c.id, '1'); renderCards();
        openModal(c.id, c.dateLabel, c.title, c.text, c.question);
      };
      grid.appendChild(d);
    });
  }
  renderCards();

  var targetTs = new Date(cfg.targetDate || '2027-01-01T00:00:00+03:00').getTime();
  var startTs = new Date('2026-12-27T00:00:00+03:00').getTime();

  function tick() {
    var now = Date.now(), diff = targetTs - now, ready = diff <= 0;
    var pct = ready ? 100 : Math.max(0, Math.min(100, ((now - startTs) / (targetTs - startTs)) * 100));
    var fill = document.getElementById('progressFill');
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    var btn = document.getElementById('capsuleBtn');
    var el = document.getElementById('timerDisplay');
    if (!btn || !el) return;
    if (ready) {
      document.getElementById('capsuleLabel').textContent = 'С Новым 2027 годом! 🎆';
      el.textContent = '00 : 00 : 00 : 00';
      btn.className = 'capsule-btn ready';
      btn.textContent = '🎁 Открыть новогоднюю капсулу';
      return;
    }
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    el.textContent = String(d).padStart(2, '0') + ' : ' + String(h).padStart(2, '0') + ' : ' + String(m).padStart(2, '0') + ' : ' + String(s).padStart(2, '0');
    btn.className = adminMode ? 'capsule-btn ready' : 'capsule-btn locked';
    btn.textContent = adminMode ? '🎁 Открыть капсулу 2027 (Админ)' : '🔒 Откроется в 00:00 1 января';
  }
  setInterval(tick, 250); tick();

  document.getElementById('capsuleBtn').onclick = function() {
    if (!adminMode && Date.now() < targetTs) {
      buzz('light'); toast('Капсула откроется ровно под бой курантов 🥂'); return;
    }
    buzz('success');
    var fc = cfg.finalCapsule || {};
    openModal('final2027', fc.dateLabel || '2027', fc.title || 'С Новым годом!', fc.text || '', fc.question);
  };

  var cv = document.getElementById('bgCanvas'), ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 3);
  function rsz() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }

  var snow = [], lights = [], garland = [];
  function buildGarland() {
    garland = [];
    var count = 22;
    for (var i = 0; i < count; i++) {
      var t = i / (count - 1);
      var x = t * W;
      var y = 26 + Math.sin(t * Math.PI) * 46;
      garland.push({ x: x, y: y, phase: Math.random() * 6.28, hue: i % 3 });
    }
  }
  window.onresize = function() { rsz(); buildGarland(); };
  rsz(); buildGarland();

  for (var i = 0; i < 45; i++) snow.push({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() * 2.5, v: 0.4 + Math.random() * 0.8 });
  for (var j = 0; j < 18; j++) lights.push({ x: Math.random() * W, y: Math.random() * H, r: 28 + Math.random() * 50, p: Math.random() * 6.28, c: j % 3 });

  function drawGarland(t, mp) {
    var pulse = mp.active ? (0.55 + mp.beat * 0.45) : 0.35;
    for (var i = 0; i < garland.length; i++) {
      var g = garland[i];
      var flicker = 0.55 + 0.45 * Math.sin(t * (1.6 + mp.beat * 2.2) + g.phase);
      var alpha = pulse * flicker;
      var col = g.hue === 0 ? '255,209,102' : (g.hue === 1 ? '230,57,70' : '46,196,182');
      var gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 26 + mp.beat * 14);
      gr.addColorStop(0, 'rgba(' + col + ',' + (0.55 * alpha) + ')');
      gr.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 26 + mp.beat * 14, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,250,235,' + (0.75 * alpha + 0.15) + ')';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 3.2 + mp.beat * 1.2, 0, 6.283);
      ctx.fill();
    }
    ctx.beginPath();
    for (var k = 0; k < garland.length; k++) {
      var p = garland[k];
      if (k === 0) ctx.moveTo(p.x, p.y);
      else {
        var prev = garland[k - 1];
        ctx.quadraticCurveTo((prev.x + p.x) / 2, (prev.y + p.y) / 2 + 10, p.x, p.y);
      }
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255,220,160,' + (0.25 + mp.beat * 0.25) + ')';
    ctx.stroke();
  }

  function draw(ts) {
    var t = ts * 0.001;
    var mp = window.MusicPulse || { active: false, beat: 0, vocal: 0 };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.5, H * 0.9);
    g.addColorStop(0, '#0a221a'); g.addColorStop(1, '#030a08');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    for (var k = 0; k < lights.length; k++) {
      var b = lights[k], rad = b.r * (1 + Math.sin(t + b.p) * 0.1 + mp.beat * 0.25);
      var gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
      var col = b.c === 0 ? '255,209,102' : (b.c === 1 ? '230,57,70' : '46,196,182');
      gr.addColorStop(0, 'rgba(' + col + ',' + (0.12 + mp.beat * 0.08) + ')');
      gr.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, rad, 0, 6.283); ctx.fill();
    }

    drawGarland(t, mp);

    ctx.save();
    ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12 + mp.beat * 14;
    ctx.beginPath();
    for (var s = 0; s <= 60; s++) {
      var r = s / 60, x = r * W, fade = Math.sin(r * 3.14159);
      var y = (H - 135) + Math.sin(r * 9 + t * (mp.active ? 6 : 2)) * (mp.active ? (12 + mp.vocal * 22) : 5) * fade;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,209,102,' + (0.6 + mp.beat * 0.4) + ')';
    ctx.stroke(); ctx.restore();

    ctx.fillStyle = 'rgba(255,250,240,0.75)';
    for (var q = 0; q < snow.length; q++) {
      var p = snow[q];
      p.y += p.v * (1 + mp.beat * 0.5);
      p.x += Math.sin(t + p.y * 0.02) * 0.35;
      if (p.y > H) { p.y = -5; p.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();