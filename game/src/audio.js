// All sound is synthesized with WebAudio — no audio files, no network.
// A kick is a low thump, a whistle is two tones, the crowd is filtered
// noise that swells, and a goal gets a little horn fanfare.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdSource = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // A looping crowd bed: brown-ish noise through a low-pass filter.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = buffer;
    crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdSource.connect(filter).connect(crowdGain).connect(ctx.destination);
    crowdSource.start();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function thump(power) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t0);
    osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.12);
    gain.gain.setValueAtTime(0.25 + 0.45 * power, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    setMuted(value) {
      muted = value;
      if (crowdGain) crowdGain.gain.value = 0;
    },
    isMuted() {
      return muted;
    },
    kick(power) {
      thump(power);
    },
    bounce() {
      thump(0.25);
    },
    whistle(long) {
      tone(2350, long ? 0.9 : 0.28, 'square', 0.06);
      tone(2350, long ? 0.9 : 0.28, 'square', 0.05, long ? 0 : 0.32);
      if (long) tone(2350, 0.7, 'square', 0.06, 1.0);
    },
    cheer(big) {
      if (!ensure() || muted) return;
      const t0 = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(t0);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, t0);
      crowdGain.gain.linearRampToValueAtTime(big ? 0.5 : 0.22, t0 + 0.25);
      crowdGain.gain.exponentialRampToValueAtTime(0.05, t0 + (big ? 3.2 : 1.4));
      tone(523, 0.5, 'triangle', 0.10, 0.05, 784);
      tone(659, 0.5, 'triangle', 0.08, 0.12, 988);
      if (big) {
        tone(784, 0.7, 'triangle', 0.09, 0.2, 1046);
        tone(1046, 0.9, 'triangle', 0.07, 0.35, 1318);
      }
    },
    setCrowd(level) {
      if (!ensure()) return;
      const t0 = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(t0);
      crowdGain.gain.linearRampToValueAtTime(muted ? 0 : level, t0 + 0.4);
    },
  };
}
