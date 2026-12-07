// blaze-meter.js — the Blitz Meter, the game's twist in one bar.
// Completed passes in a row fill it; at five the next shot a team takes
// is a Blaze Shot, which curves with a fire trail. A turnover, a tackle
// or a shot spends the run of passes back to zero.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function makeBlazeMeter() {
    return {
      passesInRow: { home: 0, away: 0 },
      meter: { home: 0, away: 0 }, // 0..100, shown on the HUD
      blazeReady: { home: false, away: false },

      // A pass from teamId reached its target: grow the run.
      noteCompletedPass(teamId) {
        this.passesInRow[teamId] += 1;
        const row = this.passesInRow[teamId];
        this.meter[teamId] = Math.min(
          C.blazeMeterMax,
          (row / C.passesPerBlaze) * C.blazeMeterMax
        );
        if (row >= C.passesPerBlaze) this.blazeReady[teamId] = true;
        return this.blazeReady[teamId];
      },

      // Possession changed hands without a shot: the run dies.
      noteTurnover(teamId) {
        this.passesInRow[teamId] = 0;
        this.meter[teamId] = 0;
        this.blazeReady[teamId] = false;
      },

      // A shot leaves the boot: if the Blaze was lit, this is the Blaze
      // Shot, and the meter is spent either way.
      spendOnShot(teamId) {
        const wasBlaze = this.blazeReady[teamId];
        this.noteTurnover(teamId);
        return wasBlaze;
      },

      reset() {
        this.noteTurnover("home");
        this.noteTurnover("away");
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeBlazeMeter = makeBlazeMeter;
})();
