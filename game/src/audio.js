// Generated WebAudio sounds for Emberrow Garden: no audio files, every blip and chime
// is an oscillator (and a little filtered noise for rain) built at call time.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, at, dur, type, vol) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + at);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.02);
  }

  function noise(at, dur, vol) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(ctx.currentTime + at);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(220, 0, 0.12, 'triangle', 0.18); tone(330, 0.06, 0.12, 'triangle', 0.12); },
    water() { noise(0, 0.25, 0.15); tone(520, 0, 0.18, 'sine', 0.08); },
    harvest() { tone(523, 0, 0.12, 'sine', 0.16); tone(659, 0.08, 0.12, 'sine', 0.16); tone(784, 0.16, 0.2, 'sine', 0.16); },
    coin() { tone(988, 0, 0.1, 'square', 0.08); tone(1319, 0.07, 0.16, 'square', 0.08); },
    day() { tone(392, 0, 0.2, 'triangle', 0.12); tone(494, 0.1, 0.2, 'triangle', 0.12); tone(587, 0.2, 0.3, 'triangle', 0.1); },
    rain() { noise(0, 0.5, 0.1); },
    error() { tone(140, 0, 0.15, 'sawtooth', 0.08); },
    click() { tone(660, 0, 0.06, 'sine', 0.1); },
    festival() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.14)); },
  };
}
