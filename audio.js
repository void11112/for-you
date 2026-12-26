const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio('music.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.85;

let started = false, beatPulse = 0, tapGlow = 0, lastBeatIdx = -1;
const BPM_STEP = 60 / 118;

function buzz(s) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) app.HapticFeedback.impactOccurred(s);
}

function initAudio() {
  if (started) return;
  started = true;
  bgMusic.play().catch(() => {});
}

function updateBeat() {
  tapGlow *= 0.90;
  beatPulse *= 0.84;

  if (started && !bgMusic.paused) {
    const t = bgMusic.currentTime;
    // Бит в треке 24/7 вступает на 0:23 и затихает на 2:43
    const isDrop = (t >= 22.8 && t <= 163.0);
    if (isDrop) {
      const idx = Math.floor((t - 22.8) / BPM_STEP);
      if (idx !== lastBeatIdx) {
        lastBeatIdx = idx;
        beatPulse = 1.0;
        // На припевах (с 1:09 и с 2:18) удар мощнее
        const isChorus = (t >= 69.0 && t <= 115.0) || (t >= 138.0 && t <= 163.0);
        buzz(isChorus ? 'heavy' : 'medium');
      }
    }
  }
}

