// control-switching.js — the rule Akmal asked for: you never control
// one locked player, you control the team, and control follows the
// ball. With the ball, you are the carrier, and a completed pass hands
// control to its receiver. Without it, you are the player nearest the
// ball; Space steps control to the next nearest, or tackles when the
// live player is already close enough to lunge.
(function () {
  "use strict";

  function homePlayers(state) {
    return state.players.filter((p) => p.team.id === "home");
  }

  function distanceToBall(state, player) {
    return Math.hypot(player.pos.x - state.ball.pos.x, player.pos.z - state.ball.pos.z);
  }

  function nearestHome(state, exclude) {
    let best = null;
    let bestDist = Infinity;
    for (const player of homePlayers(state)) {
      if (player === exclude || player.stunned > 0) continue;
      const d = distanceToBall(state, player);
      if (d < bestDist) {
        bestDist = d;
        best = player;
      }
    }
    return best;
  }

  // Called whenever possession changes, a pass lands, or the ball comes
  // loose: work out who the person at the keyboard is now playing as.
  function pickActivePlayer(state) {
    const ball = state.ball;
    if (ball.holder && ball.holder.team.id === "home") {
      state.active = ball.holder;
    } else if (!ball.holder && ball.receiver && ball.receiver.team.id === "home") {
      state.active = ball.receiver; // control travels with the pass
    } else {
      state.active = nearestHome(state, null) || state.active;
    }
    return state.active;
  }

  // Space without the ball: step to the next nearest home player. When
  // the live player is already within lunge range the press is a
  // tackle instead, and main.js resolves it.
  function requestSwitchOrTackle(state) {
    const active = state.active;
    if (state.ball.holder && state.ball.holder.team.id === "home") return "none";
    if (active && distanceToBall(state, active) <= window.Blitz.CONFIG.tackleDistance + 0.6) {
      return "tackle";
    }
    const next = nearestHome(state, active);
    if (next) state.active = next;
    return "switch";
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.pickActivePlayer = pickActivePlayer;
  window.Blitz.requestSwitchOrTackle = requestSwitchOrTackle;
  window.Blitz.nearestHomeToBall = nearestHome;
})();
