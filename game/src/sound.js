// Neon Orbit Pinball — all sounds are synthesized with WebAudio.
// No audio files, no network requests: every effect is an oscillator
// and a gain envelope built at play time.
export function makeSound() {
  let ctx = null;
  let enabled = true;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 1, slideTo = null) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.5, lowpass = 1200) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  const effects = {
    flipper() { tone(180, 0.06, 'square', 0.5, 320); },
    bumper() { tone(220, 0.12, 'sine', 1, 90); noise(0.08, 0.4, 900); },
    sling() { tone(140, 0.09, 'square', 0.7, 260); },
    rollover() { tone(660, 0.09, 'sine', 0.7); },
    target() { tone(520, 0.1, 'triangle', 0.8, 780); },
    'targets-all'() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.8), i * 70)); },
    spinner() { tone(880, 0.05, 'sine', 0.5, 1320); },
    ramp() { [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.7), i * 60)); },
    jackpot() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.9), i * 80)); },
    neo() { [440, 587, 880].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.7), i * 70)); },
    launch() { tone(160, 0.35, 'sawtooth', 0.5, 720); },
    drain() { tone(320, 0.5, 'sawtooth', 0.6, 70); },
    save() { [659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.7), i * 80)); },
    gameover() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.7), i * 160)); },
    start() { [262, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.7), i * 90)); },
  };

  return {
    play(name) {
      if (effects[name]) effects[name]();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    isEnabled() {
      return enabled;
    },
  };
}
