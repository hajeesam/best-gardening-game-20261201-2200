// Every sound in the game is synthesised here with the Web Audio API — no
// audio files, no network. A short blip for planting, a splash for watering,
// a chime for harvest, a little fanfare for the festival. Silent until the
// player first interacts (browsers demand that), and M mutes it all.

export function createSounds() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, when, length, type = 'sine', gain = 0.12) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ac.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + length);
      osc.connect(amp).connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + length + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    plant() {
      tone(220, 0, 0.09, 'triangle', 0.1);
      tone(330, 0.07, 0.12, 'triangle', 0.08);
    },
    water() {
      tone(520, 0, 0.08, 'sine', 0.06);
      tone(420, 0.08, 0.1, 'sine', 0.06);
      tone(340, 0.16, 0.14, 'sine', 0.05);
    },
    harvest() {
      tone(523, 0, 0.12, 'sine', 0.1);
      tone(659, 0.09, 0.12, 'sine', 0.1);
      tone(784, 0.18, 0.2, 'sine', 0.1);
    },
    coin() {
      tone(880, 0, 0.07, 'square', 0.05);
      tone(1174, 0.06, 0.12, 'square', 0.05);
    },
    bad() {
      tone(160, 0, 0.2, 'sawtooth', 0.06);
    },
    festival() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.18, 'triangle', 0.1));
    },
  };
}
