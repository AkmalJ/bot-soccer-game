// clock-and-kickoff.js — the shape of a match: who stands where at a
// kickoff, the five-minute clock counting up, the short celebration
// after a goal, and the full-time whistle that ends it. Goals are
// registered here too, so the score lives in exactly one place.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  // Kickoff shape: the team that conceded restarts with the ball at the
  // centre spot, its striker on it; everyone else takes their
  // formation spot, mirrored for the away side.
  function resetKickoff(state, restartTeamId) {
    for (const player of state.players) {
      const dir = player.team.id === "home" ? 1 : -1;
      player.pos.x = player.roster.spot.x * dir;
      player.pos.z = player.roster.spot.z * (player.team.id === "home" ? 1 : -1);
      player.speedNow = 0;
      player.stunned = 0;
      player.tackleCd = 0;
      if (player.roster.role === "ST") {
        player.pos.x = restartTeamId === player.team.id ? -dir * 1.5 : dir * 14;
        player.pos.z = 0;
      }
    }
    for (const keeper of state.keepers) {
      const dir = keeper.team.id === "home" ? 1 : -1;
      keeper.pos.x = -dir * (C.goalLineX - 1.6);
      keeper.pos.z = 0;
      keeper.dive = 0;
      keeper.diveDir = 0;
    }
    const starter = state.players.find(
      (p) => p.team.id === restartTeamId && p.roster.role === "ST"
    );
    state.ball.holder = starter;
    state.ball.receiver = null;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;
    state.ball.pos.x = starter.pos.x;
    state.ball.pos.z = starter.pos.z;
    state.ball.blaze = false;
    state.ball.curve = 0;
    window.Blitz.pickActivePlayer(state);
  }

  function registerGoal(state, scoringTeamId, scorer, events) {
    state.score[scoringTeamId] += 1;
    state.phase = "goal";
    state.phaseTimer = C.goalCelebrationSeconds;
    state.lastScorer = scorer;
    if (scorer) {
      scorer.stats.goals += 1;
      if (state.lastAssist && state.lastAssist !== scorer) state.lastAssist.stats.assists += 1;
    }
    const ricochet = state.clock - state.ball.lastWallHitAt <= 2.5;
    events.push({
      type: "goalScored",
      team: scoringTeamId,
      scorer: scorer ? scorer.roster.name : "?",
      ricochet,
      score: { ...state.score },
    });
  }

  // One tick of match time. Returns true on the tick the whistle blows.
  function tickClock(state, dt, events) {
    if (state.phase === "play") {
      state.clock += dt;
      if (state.clock >= C.matchSeconds) {
        state.clock = C.matchSeconds;
        state.phase = "fulltime";
        events.push({ type: "fulltime", score: { ...state.score } });
        return true;
      }
    } else if (state.phase === "goal") {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = "play";
        // The side that conceded restarts from the centre.
        const conceding = state.lastScoringTeam === "home" ? "away" : "home";
        resetKickoff(state, conceding);
        events.push({ type: "kickoff", team: conceding });
      }
    }
    return false;
  }

  function formatClock(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.resetKickoff = resetKickoff;
  window.Blitz.registerGoal = registerGoal;
  window.Blitz.tickClock = tickClock;
  window.Blitz.formatClock = formatClock;
})();
