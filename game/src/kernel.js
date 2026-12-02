// Deterministic random helpers for Mira's Harvest.
//
// Two separate streams keep the game reproducible:
//  - mulberry32: one rolling stream per garden, spent on pest rolls only.
//  - hash01: a pure function of (seed, day, salt) for the daily weather
//    and the daily market jitter, so those never depend on how many
//    random draws happened earlier in the run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash01(seed, day, salt) {
  let h = (seed >>> 0) ^ 0x9E3779B9;
  h = Math.imul(h ^ (day >>> 0), 0x85EBCA6B);
  h = Math.imul(h ^ (salt >>> 0), 0xC2B2AE35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5BD1E995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
