const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

function buzz(style = 'light') {
  if (tg && tg.HapticFeedback) {
    tg.HapticFeedback.impactOccurred(style);
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2800);
}

// Скрытый режим теста (5 тапов по таймеру)
let testMode = new URLSearchParams(location.search).get('test') === '1';
let secretTaps = 0;
let secretTapTimer = null;

// Аудио и анализатор ритма
const audio = new Audio();
audio.loop = true;
audio.preload = 'auto';
audio.setAttribute('playsinline', '');

let audioCtx = null;
let analyser = null;
let freqData = null;
let timeData = null;
let isPlaying = false;
let beatPulse = 0;
let lastBuzzTime = 0;

function setupAudioAnalyser() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  const src = audioCtx.createMediaElementSource(audio);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.82;
  src.connect(analyser);
  analyser.connect(audioCtx.destination);
  freqData = new Uint8Array(analyser.frequencyBinCount);
  timeData = new Uint8Array(analyser.fftSize);
}

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getAvailableTracks() {
  const today = getTodayStr();
  if (testMode) return APP_CONFIG.dailyTracks;
  const list = APP_CONFIG.dailyTracks.filter(t => t.date <= today);
  return list.length ? list : [APP_CONFIG.fallbackTrack];
}

let availableTracks = getAvailableTracks();
let currentTrackIdx = availableTracks.length - 1;

const playBtn = document.getElementById('playBtn');
const trackBadge = document.getElementById('trackBadge');
const trackTitle = document.getElementById('trackTitle');
const trackNote = document.getElementById('trackNote');
const prevTrackBtn = document.getElementById('prevTrackBtn');
const nextTrackBtn = document.getElementById('nextTrackBtn');

function loadTrack(idx, autoPlay = false) {
  availableTracks = getAvailableTracks();
  if (idx < 0) idx = 0;
  if (idx >= availableTracks.length) idx = availableTracks.length - 1;
  currentTrackIdx = idx;

  const tr = availableTracks[currentTrackIdx];
  trackBadge.textContent = tr.label || 'Трек дня';
  trackTitle.textContent = tr.title;
  trackNote.textContent = tr.note;

  prevTrackBtn.disabled = currentTrackIdx <= 0;
  nextTrackBtn.disabled = currentTrackIdx >= availableTracks.length - 1;

  audio.src = tr.file;
  audio.onerror = () => {
    if (!audio.src.endsWith(APP_CONFIG.fallbackTrack.file)) {
      audio.src = APP_CONFIG.fallbackTrack.file;
      if (autoPlay) audio.play().catch(() => {});
    }
  };

  if (autoPlay) {
    setupAudioAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    audio.play().then(() => {
      isPlaying = true;
      playBtn.textContent = '❚❚';
    }).catch(() => {});
  }
}

playBtn.addEventListener('click', () => {
  buzz('medium');
  setupAudioAnalyser();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

  if (audio.paused) {
    audio.play().then(() => {
      isPlaying = true;
      playBtn.textContent = '❚❚';
    }).catch(() => showToast('Нажми ещё раз для запуска звука 🎵'));
  } else {
    audio.pause();
    isPlaying = false;
    playBtn.textContent = '▶';
  }
});

prevTrackBtn.addEventListener('click', () => {
  if (currentTrackIdx > 0) {
    buzz('light');
    loadTrack(currentTrackIdx - 1, isPlaying);
  }
});

nextTrackBtn.addEventListener('click', () => {
  if (currentTrackIdx < availableTracks.length - 1) {
    buzz('light');
    loadTrack(currentTrackIdx + 1, isPlaying);
  }
});

loadTrack(availableTracks.length - 1, false);

// Опрос настроения
function initMoodCheck() {
  const todayKey = 'mood_answered_' + getTodayStr();
  if (localStorage.getItem(todayKey) && !testMode) return;

  const card = document.getElementById('moodCard');
  const qEl = document.getElementById('moodQuestion');
  const optEl = document.getElementById('moodOptions');
  const repEl = document.getElementById('moodReply');

  qEl.textContent = APP_CONFIG.moodCheck.question;
  optEl.innerHTML = '';
  repEl.classList.add('hidden');
  optEl.classList.remove('hidden');
  card.classList.remove('hidden');
  card.style.opacity = '1';

  APP_CONFIG.moodCheck.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'mood-btn';
    btn.textContent = opt.label;
    btn.addEventListener('click', () => {
      buzz('medium');
      localStorage.setItem(todayKey, opt.label);
      optEl.classList.add('hidden');
      repEl.textContent = opt.reply;
      repEl.classList.remove('hidden');
      spawnBurst(window.innerWidth * 0.5, 180, 18);
      setTimeout(() => {
        card.style.opacity = '0';
        setTimeout(() => card.classList.add('hidden'), 400);
      }, 3600);
    });
    optEl.appendChild(btn);
  });
}
initMoodCheck();

// Модальное окно
const modalOverlay = document.getElementById('modalOverlay');
const modalDate = document.getElementById('modalDate');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalClose = document.getElementById('modalClose');
let typeInterval = null;

function openModal(dateStr, titleStr, fullText, typewriter = false) {
  clearInterval(typeInterval);
  modalDate.textContent = dateStr;
  modalTitle.textContent = titleStr;
  modalOverlay.classList.remove('hidden');

  if (!typewriter) {
    modalText.textContent = fullText;
    return;
  }

  modalText.textContent = '';
  let i = 0;
  typeInterval = setInterval(() => {
    i++;
    modalText.textContent = fullText.slice(0, i);
    if (i >= fullText.length) clearInterval(typeInterval);
  }, 26);
}

modalClose.addEventListener('click', () => {
  buzz('light');
  clearInterval(typeInterval);
  modalOverlay.classList.add('hidden');
});

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    clearInterval(typeInterval);
    modalOverlay.classList.add('hidden');
  }
});

// 4 карточки
const cardsGrid = document.getElementById('cardsGrid');

function renderCards() {
  cardsGrid.innerHTML = '';
  const now = Date.now();

  APP_CONFIG.cards.forEach(c => {
    const unlockTs = new Date(c.unlockDate).getTime();
    const isUnlocked = testMode || now >= unlockTs;
    const isOpened = localStorage.getItem('card_opened_' + c.id) === '1';

    const div = document.createElement('div');
    div.className = 'day-card ' + (isUnlocked ? (isOpened ? 'opened' : 'unlocked') : 'locked');
    div.innerHTML = `
      <div class="card-icon">${isUnlocked ? (isOpened ? '🧡' : '✨') : '🔒'}</div>
      <div class="card-date">${c.dateLabel}</div>
      <div class="card-sub">${isUnlocked ? c.shortTitle : 'Откроется в 00:00'}</div>
    `;

    div.addEventListener('click', () => {
      if (!isUnlocked) {
        buzz('light');
        showToast(`Карточка «${c.dateLabel}» откроется ровно в 00:00 ✨`);
        return;
      }
      buzz('medium');
      localStorage.setItem('card_opened_' + c.id, '1');
      renderCards();
      openModal(c.dateLabel, c.title, c.text, false);
    });

    cardsGrid.appendChild(div);
  });
}
renderCards();

// Таймер и капсула 2027
const timerDisplay = document.getElementById('timerDisplay');
const progressFill = document.getElementById('progressFill');
const capsuleBtn = document.getElementById('capsuleBtn');
const capsuleLabel = document.getElementById('capsuleLabel');

const targetTs = new Date(APP_CONFIG.targetDate).getTime();
const startTs = new Date('2026-12-27T00:00:00').getTime();

function updateTimer() {
  const now = Date.now();
  const diff = targetTs - now;
  const isReady = testMode || diff <= 0;

  const pct = Math.max(0, Math.min(100, ((now - startTs) / (targetTs - startTs)) * 100));
  progressFill.style.width = (isReady ? 100 : pct).toFixed(1) + '%';

  if (isReady) {
    capsuleLabel.textContent = testMode ? 'Тестовый режим • 2027' : 'С Новым 2027 годом! 🎆';
    timerDisplay.textContent = '00 : 00 : 00 : 00';
    capsuleBtn.className = 'capsule-btn ready';
    capsuleBtn.textContent = '✨ Открыть новогоднюю капсулу';
    return;
  }

  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  timerDisplay.textContent =
    String(d).padStart(2, '0') + ' : ' +
    String(h).padStart(2, '0') + ' : ' +
    String(m).padStart(2, '0') + ' : ' +
    String(s).padStart(2, '0');
}
setInterval(updateTimer, 500);
updateTimer();

capsuleBtn.addEventListener('click', () => {
  const isReady = testMode || Date.now() >= targetTs;
  if (!isReady) {
    buzz('light');
    spawnBurst(window.innerWidth * 0.5, window.innerHeight - 90, 14);
    showToast('Тсс... Капсула откроется ровно под бой курантов 🥂');
    return;
  }

  buzz('heavy');
  spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 45);
  openModal(
    APP_CONFIG.finalCapsule.dateLabel,
    APP_CONFIG.finalCapsule.title,
    APP_CONFIG.finalCapsule.text,
    true
  );
});

// 5 быстрых тапов по цифрам таймера = режим проверки
timerDisplay.addEventListener('click', () => {
  secretTaps++;
  clearTimeout(secretTapTimer);
  secretTapTimer = setTimeout(() => { secretTaps = 0; }, 1200);

  if (secretTaps >= 5) {
    secretTaps = 0;
    testMode = !testMode;
    buzz('heavy');
Используйте код с осторожностью.
showToast(testMode ? '🔓 Режим проверки включён' : '🔒 Обычный режим с таймером');
loadTrack(getAvailableTracks().length - 1, isPlaying);
renderCards();
updateTimer();
if (testMode) initMoodCheck();
}
});
// Фон: гирлянда боке + золотая аудио-волна
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');
let W = window.innerWidth;
let H = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
function resizeCanvas() {
W = window.innerWidth;
H = window.innerHeight;
dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = Math.round(W * dpr);
canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
const bokehLights = Array.from({ length: 22 }, () => ({
x: Math.random() * W,
y: Math.random() * H,
r: 22 + Math.random() * 55,
vx: (Math.random() - 0.5) * 0.25,
vy: -0.12 - Math.random() * 0.22,
phase: Math.random() * Math.PI * 2,
warm: Math.random() > 0.35
}));
const sparks = Array.from({ length: 40 }, () => ({
x: Math.random() * W,
y: Math.random() * H,
r: 1 + Math.random() * 2.2,
vy: 0.25 + Math.random() * 0.55,
vx: (Math.random() - 0.5) * 0.3,
alpha: 0.2 + Math.random() * 0.6
}));
const bursts = [];
function spawnBurst(x, y, count) {
for (let i = 0; i < count; i++) {
const ang = Math.random() * Math.PI * 2;
const spd = 1.5 + Math.random() * 4.5;
bursts.push({
x, y,
vx: Math.cos(ang) * spd,
vy: Math.sin(ang) * spd - 1,
life: 1,
size: 2 + Math.random() * 3
});
}
}
window.addEventListener('pointerdown', (e) => {
if (e.target === canvas) {
buzz('light');
spawnBurst(e.clientX, e.clientY, 12);
}
});
function animateBg(ts) {
const t = ts * 0.001;
beatPulse *= 0.84;
let bassEnergy = 0;
if (isPlaying && analyser && freqData && timeData) {
analyser.getByteFrequencyData(freqData);
analyser.getByteTimeDomainData(timeData);
let sum = 0;
for (let i = 0; i < 10; i++) sum += freqData[i];
bassEnergy = (sum / 10) / 255;
if (bassEnergy > 0.68 && ts - lastBuzzTime > 220) {
lastBuzzTime = ts;
beatPulse = Math.max(beatPulse, bassEnergy);
buzz(bassEnergy > 0.85 ? 'medium' : 'light');
}
}
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, H * 0.85);
bgGrad.addColorStop(0, '#140c06');
bgGrad.addColorStop(1, '#070504');
ctx.fillStyle = bgGrad;
ctx.fillRect(0, 0, W, H);
bokehLights.forEach(b => {
b.x += b.vx;
b.y += b.vy;
if (b.y < -b.r) { b.y = H + b.r; b.x = Math.random() * W; }
if (b.x < -b.r) b.x = W + b.r;
if (b.x > W + b.r) b.x = -b.r;
const pulse = 1 + Math.sin(t * 1.4 + b.phase) * 0.12 + beatPulse * 0.25;
const rad = b.r * pulse;
const alpha = (0.08 + Math.sin(t * 1.8 + b.phase) * 0.03) + beatPulse * 0.09;
const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad);
if (b.warm) {
grad.addColorStop(0, rgba(255, 205, 115, ${alpha.toFixed(3)}));
grad.addColorStop(0.55, rgba(255, 155, 55, ${(alpha * 0.45).toFixed(3)}));
grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
} else {
grad.addColorStop(0, rgba(255, 140, 50, ${alpha.toFixed(3)}));
grad.addColorStop(0.6, rgba(200, 85, 25, ${(alpha * 0.4).toFixed(3)}));
grad.addColorStop(1, 'rgba(180, 70, 20, 0)');
}
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
ctx.fill();
});
const waveY = H - 125;
ctx.save();
ctx.shadowColor = 'rgba(255, 184, 77, 0.95)';
ctx.shadowBlur = 14 + beatPulse * 16;
for (let layer = 0; layer < 2; layer++) {
ctx.beginPath();
const steps = 64;
for (let i = 0; i <= steps; i++) {
const ratio = i / steps;
const x = ratio * W;
const edgeFade = Math.sin(ratio * Math.PI);
let audioOffset = 0;
if (isPlaying && timeData) {
const idx = Math.floor(ratio * (timeData.length - 1));
const v = (timeData[idx] - 128) / 128;
audioOffset = v * 48 * edgeFade;
} else {
audioOffset = Math.sin(ratio * 8 + t * 2.2 + layer) * 6 * edgeFade;
}
const harmonic = Math.sin(ratio * 10 - t * 3 + layer * 1.5) * (4 + beatPulse * 14) * edgeFade;
const y = waveY + audioOffset + harmonic;
if (i === 0) ctx.moveTo(x, y);
else ctx.lineTo(x, y);
}
ctx.lineWidth = layer === 0 ? 2.4 : 1.1;
ctx.strokeStyle = layer === 0
? rgba(255, 215, 130, ${(0.55 + beatPulse * 0.4).toFixed(2)})
: rgba(255, 155, 60, ${(0.35 + beatPulse * 0.35).toFixed(2)});
ctx.stroke();
}
ctx.restore();
sparks.forEach(s => {
s.y += s.vy * (1 + beatPulse * 0.5);
s.x += s.vx + Math.sin(t + s.y * 0.02) * 0.2;
if (s.y > H) { s.y = -5; s.x = Math.random() * W; }
ctx.fillStyle = rgba(255, 220, 150, ${s.alpha});
ctx.beginPath();
ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
ctx.fill();
});
for (let i = bursts.length - 1; i >= 0; i--) {
const p = bursts[i];
p.x += p.vx;
p.y += p.vy;
p.vy += 0.06;
p.life -= 0.022;
if (p.life <= 0) {
bursts.splice(i, 1);
continue;
}
ctx.fillStyle = rgba(255, 210, 120, ${p.life.toFixed(2)});
ctx.beginPath();
ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
ctx.fill();
}
requestAnimationFrame(animateBg);
}
requestAnimationFrame(animateBg);