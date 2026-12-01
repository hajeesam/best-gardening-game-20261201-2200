// A small seeded random source (mulberry32): one seed always replays the same
// garden — the same weather, the same pests, the same market. The screenshot
// scenes and any determinism check both lean on this.

export function createRng(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [min, max). */
    int(min, max) {
      return min + Math.floor(next() * (max - min));
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
  };
}
