// commentary-ticker.js — the one-line voice of the match that runs
// under the scoreboard: it turns match events into short calls, keeps
// the latest few, and idles with colour when nothing is happening, so
// the ticker is never a dead strip on a screenshot.
(function () {
  "use strict";

  const IDLE_LINES = [
    "The rooftop crowd is in full voice tonight",
    "No out of bounds here — the walls keep it alive",
    "Five passes light the Blaze. Watch the meter",
    "The Comets' captain wears the gold ring",
    "Sunset over the harbour, neon on the walls",
  ];

  function makeTicker(random) {
    return {
      lines: ["Welcome to Blitz Arena — first to brag, five minutes to prove it"],
      idleTimer: 6,

      push(line) {
        this.lines.push(line);
        if (this.lines.length > 4) this.lines.shift();
      },
      current() {
        return this.lines[this.lines.length - 1];
      },
      noteEvent(state, event) {
        switch (event.type) {
          case "goalScored":
            this.push(
              event.ricochet
                ? `GOAL! ${event.scorer} scores off the WALL — a ricochet goal! ${event.score.home}-${event.score.away}`
                : `GOAL! ${event.scorer} finds the net! ${event.score.home}-${event.score.away}`
            );
            break;
          case "save":
            this.push(`${event.keeper} dives and turns it away!`);
            break;
          case "blazeLit":
            this.push(`${event.team === "home" ? "Comets" : "Tempest"} — five passes! The next shot BLAZES`);
            break;
          case "blazeShot":
            this.push(`${event.scorer} lets fly — a BLAZE SHOT, bending away!`);
            break;
          case "skillUsed":
            this.push(`${event.player} — ${event.skill}!`);
            break;
          case "tackleWon":
            this.push(`${event.player} wins it clean — all ball, no foul`);
            break;
          case "foul":
            this.push(
              `FOUL! ${event.player} brings down ${event.fouled} from behind — free kick, ${event.team === "home" ? "Comets" : "Tempest"}`
            );
            break;
          case "freeKickTaken":
            this.push(`${event.player} strikes the free kick…`);
            break;
          case "wallBounce":
            if (random.chance(0.3)) this.push("Off the glowing wall and back into play!");
            break;
          case "fulltime":
            this.push(`FULL TIME — it ends ${event.score.home}-${event.score.away} at the Arena`);
            break;
          case "kickoff":
            this.push(event.team === "home" ? "Comets restart from the centre" : "Tempest restart from the centre");
            break;
        }
      },
      update(dt) {
        this.idleTimer -= dt;
        if (this.idleTimer <= 0) {
          this.idleTimer = 9;
          this.push(random.pick(IDLE_LINES));
        }
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeTicker = makeTicker;
})();
