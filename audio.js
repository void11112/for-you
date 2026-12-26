const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
}

const bgMusic = new Audio('music.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.85;

let started = false, beatPulse = 0, tapGlow = 0, lastHit = 0;
let pcmData = null, sampleRate = 44100, prevEnergy = 0;

function buzz(s) {
  const app = window.Telegram && window.Telegram.WebApp;
  if (app && app.HapticFeedback) app.HapticFeedback.impactOccurred(s);
}

// Фоновая загрузка звуковой волны трека для точного попадания в каждый реальный удар баса/клэпа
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
  if (started) return;
  started = true;
  bgMusic.play().catch(() => {});
}

function updateBeat(ts) {
  tapGlow *= 0.88;
  beatPulse *= 0.80;

  if (!started || bgMusic.paused || document.hidden) return;
  const t = bgMusic.currentTime;

  // Реальный анализ звуковой волны в текущей секунде трека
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
      prevEnergy = prevEnergy * 0.72 + rms * 0.28;

      // Срабатывает только на резких скачках громкости (удар 808-бочки или клэпа), без маятника
      if (delta > 0.042 && rms > 0.11 && ts - lastHit > 155) {
        lastHit = ts;
        const power = Math.min(1.3, delta * 11 + rms * 0.8);
        beatPulse = Math.max(beatPulse, power);
        buzz(delta > 0.085 ? 'heavy' : 'medium');
      }
    }
  }
}
