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

let started = false, beatPulse = 0, tapGlow = 0, lastHit = 0;
let pcmData = null, sampleRate = 44100, prevEnergy = 0;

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
  beatPulse *= 0.78;

  if (!started || bgMusic.paused || document.hidden) return;
  const t = bgMusic.currentTime;

  const inDrop =
    (t >= 66.0 && t <= 98.5) ||
    (t >= 133.0 && t <= 166.5) ||
    (t >= 184.0 && t <= 217.5) ||
    (t >= 285.0 && t <= 318.5);

  if (!inDrop) return;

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
      prevEnergy = prevEnergy * 0.70 + rms * 0.30;

      if (delta > 0.038 && rms > 0.12 && ts - lastHit > 160) {
        lastHit = ts;
        const power = Math.min(1.35, delta * 12 + rms * 0.85);
        beatPulse = Math.max(beatPulse, power);
        buzz(delta > 0.08 ? 'heavy' : 'medium');
      }
    }
  }
}
