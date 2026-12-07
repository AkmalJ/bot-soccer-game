// random.js — a small seeded random generator. The match and the staged
// screenshot states share it, so a given seed always deals the same
// crowd, the same AI choices and the same frame for the camera.
(function () {
  "use strict";

  // Mulberry32: one 32-bit state word, fast and good enough for a game.
  function makeRandom(seed) {
    let state = (seed >>> 0) || 1;
    return {
      next() {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      range(min, max) {
        return min + (max - min) * this.next();
      },
      pick(list) {
        return list[Math.floor(this.next() * list.length) % list.length];
      },
      chance(probability) {
        return this.next() < probability;
      },
    };
  }

  // The seed rides in the page address (?seed=7); staged shots pin it.
  function seedFromAddress() {
    const params = new URLSearchParams(window.location.search);
    const raw = parseInt(params.get("seed") || "7", 10);
    return Number.isFinite(raw) ? raw : 7;
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeRandom = makeRandom;
  window.Blitz.seedFromAddress = seedFromAddress;
})();
