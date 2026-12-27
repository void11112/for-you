window.onerror = function(msg, url, line) {
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;top:10px;left:10px;right:10px;background:#2a1208;color:#ffb84d;border:1px solid #ffb84d;padding:12px;border-radius:12px;font-family:monospace;font-size:12px;z-index:99999';
  box.textContent = 'Ошибка (' + line + '): ' + msg;
  document.body.appendChild(box);
};

var tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); }

function buzz(s) {
  if (tg && tg.HapticFeedback) try { tg.HapticFeedback.impactOccurred(s || 'light'); } catch (e) {}
}

function showToast(msg) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(function() { el.classList.add('hidden'); }, 2800);
}

var testMode = location.search.indexOf('test=1') !== -1;
var secretTaps = 0, secretTapTimer = null;

var audio = new Audio();
audio.loop = true;
audio.preload = 'auto';
audio.setAttribute('playsinline', '');

var audioCtx = null, analyser = null, freqData = null, timeData = null;
var isPlaying = false, beatPulse = 0, lastBuzzTime = 0;

function setupAudio() {
  if (audioCtx) return;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    audioCtx = new AC();
    var src = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
    timeData = new Uint8Array(analyser.fftSize);
  } catch (e) {}
}

function getTodayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function getAvailableTracks() {
  var today = getTodayStr();
  if (testMode) return APP_CONFIG.dailyTracks;
  var list = APP_CONFIG.dailyTracks.filter(function(t) { return t.date <= today; });
  return list.length ? list : new Array(APP_CONFIG.fallbackTrack);
}

var tracks = getAvailableTracks(), trackIdx = tracks.length - 1;
var playBtn = document.getElementById('playBtn');
var trackBadge = document.getElementById('trackBadge');
var trackTitle = document.getElementById('trackTitle');
var trackNote = document.getElementById('trackNote');
var prevBtn = document.getElementById('prevTrackBtn');
var nextBtn = document.getElementById('nextTrackBtn');

function loadTrack(idx, auto) {
  tracks = getAvailableTracks();
  trackIdx = Math.max(0, Math.min(tracks.length - 1, idx));
  var tr = tracks[trackIdx];
  trackBadge.textContent = tr.label || 'Трек дня';
  trackTitle.textContent = tr.title;
  trackNote.textContent = tr.note;
  prevBtn.disabled = trackIdx <= 0;
  nextBtn.disabled = trackIdx >= tracks.length - 1;

  audio.src = tr.file;
  audio.onerror = function() {
    if (audio.src.indexOf(APP_CONFIG.fallbackTrack.file) === -1) {
      audio.src = APP_CONFIG.fallbackTrack.file;
      if (auto) audio.play().catch(function() {});
    }
  };
  if (auto) {
    setupAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    audio.play().then(function() { isPlaying = true; playBtn.textContent = '❚❚'; }).catch(function() {});
  }
}

playBtn.addEventListener('click', function() {
  buzz('medium');
  setupAudio();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  if (audio.paused) {
    audio.play().then(function() { isPlaying = true; playBtn.textContent = '❚❚'; })
      .catch(function() { showToast('Нажми ещё раз для запуска звука 🎵'); });
  } else {
    audio.pause(); isPlaying = false; playBtn.textContent = '▶';
  }
});

prevBtn.addEventListener('click', function() { if (trackIdx > 0) { buzz('light'); loadTrack(trackIdx - 1, isPlaying); } });
nextBtn.addEventListener('click', function() { if (trackIdx < tracks.length - 1) { buzz('light'); loadTrack(trackIdx + 1, isPlaying); } });
loadTrack(tracks.length - 1, false);

function initMood() {
  var key = 'mood_' + getTodayStr();
  if (localStorage.getItem(key) && !testMode) return;
  var card = document.getElementById('moodCard');
  var optEl = document.getElementById('moodOptions');
  var repEl = document.getElementById('moodReply');
  document.getElementById('moodQuestion').textContent = APP_CONFIG.moodCheck.question;
  optEl.innerHTML = '';
  repEl.classList.add('hidden');
  optEl.classList.remove('hidden');
  card.classList.remove('hidden');
  card.style.opacity = '1';

  APP_CONFIG.moodCheck.options.forEach(function(o) {
    var btn = document.createElement('button');
    btn.className = 'mood-btn';
    btn.textContent = o.label;
    btn.addEventListener('click', function() {
      buzz('medium');
      localStorage.setItem(key, o.label);
      optEl.classList.add('hidden');
      repEl.textContent = o.reply;
      repEl.classList.remove('hidden');
      spawnBurst(window.innerWidth * 0.5, 180, 18);
      setTimeout(function() { card.style.opacity = '0'; setTimeout(function() { card.classList.add('hidden'); }, 400); }, 3500);
    });
    optEl.appendChild(btn);
  });
}
initMood();

(function typeSectionTitle() {
  var lbl = document.querySelector('.section-label');
  if (!lbl) return;
  var full = lbl.textContent.trim();
  lbl.textContent = '';
  var k = 0;
  var tId = setInterval(function() {
    k++;
    lbl.innerHTML = full.slice(0, k) + (k < full.length ? '<span class="typing-cursor">▍</span>' : '');
    if (k >= full.length) clearInterval(tId);
  }, 55);
})();

var modal = document.getElementById('modalOverlay'), typeTimer = null;
function openModal(dStr, tStr, text) {
  clearInterval(typeTimer);
  document.getElementById('modalDate').textContent = dStr;
  document.getElementById('modalTitle').textContent = tStr;
  var mText = document.getElementById('modalText');
  modal.classList.remove('hidden');
  mText.textContent = '';
  var i = 0;
  typeTimer = setInterval(function() {
    i++;
    mText.innerHTML = text.slice(0, i) + (i < text.length ? '<span class="typing-cursor">▍</span>' : '');
    if (i >= text.length) clearInterval(typeTimer);
  }, 24);
}
document.getElementById('modalClose').addEventListener('click', function() { buzz('light'); clearInterval(typeTimer); modal.classList.add('hidden'); });
modal.addEventListener('click', function(e) { if (e.target === modal) { clearInterval(typeTimer); modal.classList.add('hidden'); } });

var cardsGrid = document.getElementById('cardsGrid');
function renderCards() {
  cardsGrid.innerHTML = '';
  var now = Date.now();
  APP_CONFIG.cards.forEach(function(c) {
    var ok = testMode || now >= new Date(c.unlockDate).getTime();
    var opened = localStorage.getItem('opened_' + c.id) === '1';
    var div = document.createElement('div');
    div.className = 'day-card ' + (ok ? (opened ? 'opened' : 'unlocked') : 'locked');
    div.innerHTML = '<div class="card-icon">' + (ok ? (opened ? '🧡' : '✨') : '🔒') + '</div><div class="card-date">' + c.dateLabel + '</div><div class="card-sub">' + (ok ? c.shortTitle : 'Откроется в 00:00') + '</div>';
    div.addEventListener('click', function() {
      if (!ok) { buzz('light'); showToast('Карточка «' + c.dateLabel + '» откроется ровно в 00:00 ✨'); return; }
      buzz('medium'); localStorage.setItem('opened_' + c.id, '1'); renderCards(); openModal(c.dateLabel, c.title, c.text);
    });
    cardsGrid.appendChild(div);
  });
}
renderCards();

var timerEl = document.getElementById('timerDisplay'), progEl = document.getElementById('progressFill');
var capBtn = document.getElementById('capsuleBtn'), capLbl = document.getElementById('capsuleLabel');
var targetTs = new Date(APP_CONFIG.targetDate).getTime(), startTs = new Date('2026-12-27T00:00:00').getTime(), lastCnt = -1;

function updateTimer() {
  var now = Date.now(), diff = targetTs - now, ready = testMode || diff <= 0;
  var cnt = APP_CONFIG.cards.filter(function(c) { return testMode || now >= new Date(c.unlockDate).getTime(); }).length;
  if (cnt !== lastCnt) { lastCnt = cnt; renderCards(); }
  progEl.style.width = (ready ? 100 : Math.max(0, Math.min(100, ((now - startTs) / (targetTs - startTs)) * 100))).toFixed(1) + '%';

  if (ready) {
    capLbl.textContent = testMode ? 'Тестовый режим • 2027' : 'С Новым 2027 годом! 🎆';
    timerEl.textContent = '00 : 00 : 00 : 00';
    capBtn.className = 'capsule-btn ready';
    capBtn.textContent = '✨ Открыть новогоднюю капсулу';
    return;
  }
  var d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
  var m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
  timerEl.textContent = String(d).padStart(2, '0') + ' : ' + String(h).padStart(2, '0') + ' : ' + String(m).padStart(2, '0') + ' : ' + String(s).padStart(2, '0');
}
setInterval(updateTimer, 500);
updateTimer();

capBtn.addEventListener('click', function() {
  if (!testMode && Date.now() < targetTs) {
    buzz('light'); spawnBurst(window.innerWidth * 0.5, window.innerHeight - 90, 14);
    showToast('Тсс... Капсула откроется ровно под бой курантов 🥂'); return;
  }
  buzz('heavy'); spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 45);
  openModal(APP_CONFIG.finalCapsule.dateLabel, APP_CONFIG.finalCapsule.title, APP_CONFIG.finalCapsule.text);
});

timerEl.addEventListener('click', function() {
  secretTaps++; clearTimeout(secretTapTimer);
  secretTapTimer = setTimeout(function() { secretTaps = 0; }, 1200);
  if (secretTaps >= 5) {
    secretTaps = 0; testMode = !testMode; buzz('heavy');
    showToast(testMode ? '🔓 Режим проверки включён' : '🔒 Обычный режим с таймером');
    loadTrack(getAvailableTracks().length - 1, isPlaying); renderCards(); updateTimer();
    if (testMode) initMood();
  }
});

var canvas = document.getElementById('bgCanvas'), ctx = canvas.getContext('2d');
Используйте код с осторожностью.
var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
function resize() { W = window.innerWidth; H = window.innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
window.addEventListener('resize', resize); resize();
var bokeh = new Array(), sparks = new Array(), bursts = new Array();
for (var i = 0; i < 22; i++) bokeh.push({ x: Math.random() * W, y: Math.random() * H, r: 22 + Math.random() * 55, vx: (Math.random() - 0.5) * 0.25, vy: -0.12 - Math.random() * 0.22, p: Math.random() * 6.28, w: Math.random() > 0.35 });
for (var i = 0; i < 40; i++) sparks.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.2, vy: 0.25 + Math.random() * 0.55, vx: (Math.random() - 0.5) * 0.3, a: 0.2 + Math.random() * 0.6 });
function spawnBurst(x, y, n) {
for (var i = 0; i < n; i++) {
var a = Math.random() * 6.28, sp = 1.5 + Math.random() * 4.5;
bursts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, l: 1, sz: 2 + Math.random() * 3 });
}
}
window.addEventListener('pointerdown', function(e) { if (e.target === canvas) { buzz('light'); spawnBurst(e.clientX, e.clientY, 12); } });
function animate(ts) {
var t = ts * 0.001; beatPulse *= 0.84;
if (isPlaying && analyser && freqData && timeData) {
analyser.getByteFrequencyData(freqData); analyser.getByteTimeDomainData(timeData);
var sum = 0; for (var i = 0; i < 10; i++) sum += freqData[i];
var bass = (sum / 10) / 255;
if (bass > 0.68 && ts - lastBuzzTime > 220) { lastBuzzTime = ts; beatPulse = Math.max(beatPulse, bass); buzz(bass > 0.85 ? 'medium' : 'light'); }
}
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
var bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, H * 0.85);
bg.addColorStop(0, '#140c06'); bg.addColorStop(1, '#070504');
ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
for (var k = 0; k < bokeh.length; k++) {
var b = bokeh[k]; b.x += b.vx; b.y += b.vy;
if (b.y < -b.r) { b.y = H + b.r; b.x = Math.random() * W; }
if (b.x < -b.r) b.x = W + b.r; if (b.x > W + b.r) b.x = -b.r;
var rad = b.r * (1 + Math.sin(t * 1.4 + b.p) * 0.12 + beatPulse * 0.25);
var al = 0.08 + Math.sin(t * 1.8 + b.p) * 0.03 + beatPulse * 0.09;
var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
g.addColorStop(0, (b.w ? 'rgba(255,205,115,' : 'rgba(255,140,50,') + al.toFixed(3) + ')');
g.addColorStop(0.6, (b.w ? 'rgba(255,155,55,' : 'rgba(200,85,25,') + (al * 0.4).toFixed(3) + ')');
g.addColorStop(1, 'rgba(180,70,20,0)');
ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, rad, 0, 6.283); ctx.fill();
}
var wY = H - 125; ctx.save();
ctx.shadowColor = 'rgba(255, 184, 77, 0.95)'; ctx.shadowBlur = 14 + beatPulse * 16;
for (var lr = 0; lr < 2; lr++) {
ctx.beginPath();
for (var s = 0; s <= 64; s++) {
var r = s / 64, x = r * W, fade = Math.sin(r * 3.14159);
var off = (isPlaying && timeData) ? ((timeData[Math.floor(r * (timeData.length - 1))] - 128) / 128) * 48 * fade : Math.sin(r * 8 + t * 2.2 + lr) * 6 * fade;
var y = wY + off + Math.sin(r * 10 - t * 3 + lr * 1.5) * (4 + beatPulse * 14) * fade;
if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
}
ctx.lineWidth = lr === 0 ? 2.4 : 1.1;
ctx.strokeStyle = lr === 0 ? 'rgba(255,215,130,' + (0.55 + beatPulse * 0.4).toFixed(2) + ')' : 'rgba(255,155,60,' + (0.35 + beatPulse * 0.35).toFixed(2) + ')';
ctx.stroke();
}
ctx.restore();
for (var sp = 0; sp < sparks.length; sp++) {
var s = sparks[sp]; s.y += s.vy * (1 + beatPulse * 0.5); s.x += s.vx + Math.sin(t + s.y * 0.02) * 0.2;
if (s.y > H) { s.y = -5; s.x = Math.random() * W; }
ctx.fillStyle = 'rgba(255,220,150,' + s.a + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
}
for (var j = bursts.length - 1; j >= 0; j--) {
var p = bursts[j]; p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.l -= 0.022;
if (p.l <= 0) { bursts.splice(j, 1); continue; }
ctx.fillStyle = 'rgba(255,210,120,' + p.l.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.sz * p.l, 0, 6.283); ctx.fill();
}
requestAnimationFrame(animate);
}
requestAnimationFrame(animate);