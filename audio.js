const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio('music.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.85;
bgMusic.preload = 'auto';
bgMusic.setAttribute('playsinline', '');

let started = false, beatPulse = 0, tapGlow = 0;
let lastKickIdx = -1, lastHit = 0;
let pcmData = null, sampleRate = 44100, prevEnergy = 0;
const KICK_STEP = 60 / 128;

function buzz(s) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) {
    app.HapticFeedback.impactOccurred(s);
  }
}

fetch('music.mp3')
  .then(r => r.arrayBuffer())
  .then(buf => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    return ctx.decodeAudioData(buf);
  })
  .then(audioBuf => {
    if (!audioBuf) return;
    sampleRate = audioBuf.sampleRate;
    pcmData = audioBuf.getChannelData(0);
  })
  .catch(() => {});

function initAudio() {
  started = true;
  if (bgMusic.paused) {
    bgMusic.play().catch(() => {});
  }
}

window.addEventListener('touchstart', initAudio, { passive: true });
window.addEventListener('click', initAudio, { passive: true });

function updateBeat(ts) {
  tapGlow *= 0.88;
  beatPulse *= 0.72;

  if (!started || bgMusic.paused || document.hidden) return;
  const t = bgMusic.currentTime;
  const now = ts || performance.now();

  // 1. Прямая бочка (кики 128 BPM) в припевах и долгих дропах
  let dropStart = -1;
  if (t >= 66.2 && t <= 99.0) dropStart = 66.2;
  else if (t >= 133.2 && t <= 167.5) dropStart = 133.2;
  else if (t >= 184.2 && t <= 236.0) dropStart = 184.2;
  else if (t >= 285.2 && t <= 335.0) dropStart = 285.2;

  if (dropStart >= 0) {
    const kickIdx = Math.floor((t - dropStart) / KICK_STEP);
    if (kickIdx !== lastKickIdx) {
      lastKickIdx = kickIdx;
      lastHit = now;
      beatPulse = 1.0;
      buzz('heavy');
    }
  } else {
    lastKickIdx = -1;
  }

  // 2. Детектор живых ударов 808-баса и клэпов по звуковой волне трека
  if (pcmData) {
    const center = Math.floor(t * sampleRate);
    const win = 512;
    if (center > win && center + win < pcmData.length) {
      let sum = 0;
      for (let i = center - win; i < center + win; i += 4) {
        const v = pcmData.at(i);
        sum += v * v;
      }
      const rms = Math.sqrt(sum / (win / 2));
      const delta = rms - prevEnergy;
      prevEnergy = prevEnergy * 0.68 + rms * 0.32;

      // Срабатывает на резких скачках 808-баса и снэйров между ударами бочки или в куплетах
      if (delta > 0.036 && rms > 0.11 && now - lastHit > 145) {
        lastHit = now;
        const power = Math.min(1.25, delta * 12 + rms * 0.8);
        beatPulse = Math.max(beatPulse, power);
        buzz(delta > 0.075 ? 'heavy' : 'medium');
      }
    }
  }
}
