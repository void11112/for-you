const MSGS = [
  'Арина, эта роза никогда не завянет 💙',
  'Ты делаешь каждый мой день особенным ✨',
  'Безумно сильно люблю тебя, Максим 💙'
];

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio('music.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.85;

let started = false, beatPulse = 0, tapGlow = 0;

function buzz(s) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) app.HapticFeedback.impactOccurred(s);
}

function initAudio() {
  if (started) return;
  started = true;
  bgMusic.play().catch(() => {});
  // Ритм в темпе трека Lil Peep — Absolute in Doubt (~116 BPM -> удар каждые 517 мс)
  setInterval(() => {
    if (document.hidden || bgMusic.paused) return;
    beatPulse = 1.0;
    buzz('medium');
  }, 517);
}

function updateBeat() {
  tapGlow *= 0.90;
  beatPulse *= 0.85;
}
