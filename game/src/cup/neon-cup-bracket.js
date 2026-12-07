// neon-cup-bracket.js — the Neon Cup around the matches: three
// rounds (quarter-final, semi-final, final) against a Tempest side
// that gets quicker each round. Winning a match ticks its round on
// the bracket the full-time screen shows; losing sends the Comets
// back to the quarter-final with the bracket wiped.
(function () {
  "use strict";

  const ROUND_NAMES = ["QUARTER-FINAL", "SEMI-FINAL", "THE FINAL"];
  const ROUND_DIFFICULTY = [1.0, 1.12, 1.25]; // away pace and reactions

  function makeCup() {
    return {
      roundIndex: 0,
      results: [null, null, null], // "W 3-2" style strings, or null
      champion: false,

      roundName() {
        return ROUND_NAMES[this.roundIndex];
      },
      difficulty() {
        return ROUND_DIFFICULTY[this.roundIndex];
      },
      recordResult(won, homeScore, awayScore) {
        this.results[this.roundIndex] = `${won ? "W" : "L"} ${homeScore}-${awayScore}`;
        if (won && this.roundIndex === ROUND_NAMES.length - 1) {
          this.champion = true;
        }
        return this.champion;
      },
      advance() {
        if (this.champion) return false;
        this.roundIndex = Math.min(this.roundIndex + 1, ROUND_NAMES.length - 1);
        return true;
      },
      resetRun() {
        this.roundIndex = 0;
        this.results = [null, null, null];
        this.champion = false;
      },
      // The three bracket rows the full-time screen prints.
      bracketRows() {
        return ROUND_NAMES.map((name, i) => ({
          name,
          result: this.results[i],
          state: this.results[i] ? "done" : i === this.roundIndex ? "live" : "next",
        }));
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeCup = makeCup;
  window.Blitz.CUP_ROUNDS = ROUND_NAMES;
})();
