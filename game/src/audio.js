// Tiny WebAudio synth blips: one sound per garden action, no audio files.
// The context is created lazily on first use (browsers block audio before
// a gesture) and every call is guarded, so headless runs stay silent.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, when, vol) {
  if (muted) return;
  const c = audio();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const start = c.currentTime + (when || 0);
  osc.type = type || "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol || 0.12, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export function playSound(name) {
  if (muted) return;
  try {
    if (name === "plant") {
      tone(220, 0.12, "triangle", 0);
      tone(330, 0.14, "triangle", 0.08);
    } else if (name === "water") {
      tone(620, 0.1, "sine", 0);
      tone(420, 0.16, "sine", 0.09);
    } else if (name === "harvest") {
      tone(523, 0.1, "triangle", 0);
      tone(659, 0.1, "triangle", 0.08);
      tone(784, 0.16, "triangle", 0.16);
    } else if (name === "sell") {
      tone(880, 0.09, "square", 0, 0.06);
      tone(1318, 0.14, "square", 0.07, 0.06);
    } else if (name === "error") {
      tone(140, 0.18, "sawtooth", 0, 0.07);
    } else if (name === "day") {
      tone(392, 0.12, "sine", 0);
      tone(523, 0.18, "sine", 0.1);
    } else if (name === "fanfare") {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", i * 0.11));
    }
  } catch (e) {
    // Sound is garnish; a failed beep never breaks the game.
  }
}
