// Generated sound only: stone rumble, collision clacks, sweeping hiss and
// soft chimes, all synthesised with WebAudio. No audio files, no network.

let ctx = null;
let rumbleGain = null;
let sweepGain = null;
let muted = false;

export function setMuted(m) { muted = m; if (rumbleGain) rumbleGain.gain.value = 0; if (sweepGain) sweepGain.gain.value = 0; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const mkLoop = (freq, type) => {
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    return gain;
  };
  rumbleGain = mkLoop(220, 'lowpass');
  sweepGain = mkLoop(2600, 'bandpass');
  return ctx;
}

export function unlockAudio() { ensureContext(); }

// speed 0..1 of the delivered stone; sweeping adds the brush hiss.
export function setSlideSound(speed01, sweeping) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.16, speed01 * 0.2), t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping ? 0.05 : 0, t, 0.05);
}

export function clack(strength) {
  if (!ensureContext() || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1500 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
  gain.gain.setValueAtTime(0.05 + strength * 0.22, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.12);
}

export function chime(notes) {
  if (!ensureContext() || muted) return;
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.6);
  });
}

export function releaseWhoosh() {
  if (!ensureContext() || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(300, t);
  osc.frequency.exponentialRampToValueAtTime(720, t + 0.18);
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.25);
}
