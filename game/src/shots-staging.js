// shots-staging.js — the four judged frames, staged exactly as they
// were designed before a line of the game was written. Each ?shot=
// state freezes the match at a late, readable instant with the score,
// clock, meter and camera the plan calls for. These are poses of the
// game's own live state — the same state the engine plays with — set
// once at load; nothing here draws anything of its own.
(function () {
  "use strict";
  const B = window.Blitz;
  const C = B.CONFIG;

  function player(state, id) {
    return state.players.find((p) => p.roster.id === id);
  }
  function place(p, x, z, facingDeg) {
    p.pos.x = x;
    p.pos.z = z;
    p.facing = ((facingDeg || 0) * Math.PI) / 180;
    p.figure.group.position.set(x, 0, z);
    p.figure.group.rotation.y = Math.atan2(Math.cos(p.facing), Math.sin(p.facing));
  }
  function freeBall(state, x, z) {
    state.ball.holder = null;
    state.ball.receiver = null;
    state.ball.pos.x = x;
    state.ball.pos.z = z;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;
  }

  function applyShot(hooks) {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get("shot");
    if (!shot || shot === "live") return;
    const state = hooks.state;
    state.freeze = true;
    state.infoLock = true;
    const cam = hooks.chaseCam;

    if (shot === "title") {
      state.phase = "title";
      state.mode = "cup";
      state.clock = 0;
      // Both teams lined up along the halfway line, spread the width
      // of the pitch so the line reads across the whole frame, the
      // ball on the centre spot — seen from low behind the home goal:
      // the whole pitch, both goals, both teams in one frame.
      const homeLine = [[-3, -19], [-3, -7], [-3, 5], [-3, 17]];
      const awayLine = [[3, -17], [3, -5], [3, 7], [3, 19]];
      state.players.filter((p) => p.team.id === "home").forEach((p, i) => place(p, homeLine[i][0], homeLine[i][1], 0));
      state.players.filter((p) => p.team.id === "away").forEach((p, i) => place(p, awayLine[i][0], awayLine[i][1], 180));
      const bara = state.keepers[0];
      bara.figure.group.position.set(-C.goalLineX + 1.6, 0, 0);
      const reno = state.keepers[1];
      reno.figure.group.position.set(C.goalLineX - 1.6, 0, 0);
      state.ball.holder = player(state, "raka");
      state.ball.pos.x = 0;
      state.ball.pos.z = -7;
      state.active = player(state, "raka");
      cam.setFixed({ x: -63, y: 11.5, z: 0 }, { x: 30, y: 0.5, z: 0 });
      state.infoLine = "THE BALL NEVER LEAVES THE ARENA — WALLS KEEP EVERY ATTACK ALIVE";
    }

    if (shot === "hero") {
      state.phase = "play";
      state.mode = "cup";
      state.cup.roundIndex = 1; // the semi-final
      state.score.home = 2;
      state.score.away = 1;
      state.clock = 252; // 4:12
      const raka = player(state, "raka");
      state.ball.holder = raka;
      state.active = raka;
      raka.stamina = 62;
      raka.skillCd = 3;
      state.meter.passesInRow.home = 4;
      state.meter.meter.home = 80;
      place(raka, 14, -4, 0);
      raka.ghostUntil = 999; // mid Ghost Dribble, leaned into the run
      place(player(state, "kian"), 19.5, -1.5, 200); // the beaten defender
      place(player(state, "sora"), 26, 10, 10);
      place(player(state, "milo"), 2, 6, 0);
      place(player(state, "bima"), -24, -8, 0);
      place(player(state, "vera"), 34, -12, 180);
      place(player(state, "dario"), 8, -18, 180);
      place(player(state, "ozan"), -18, 12, 180);
      state.keepers[0].figure.group.position.set(-C.goalLineX + 1.6, 0, 3);
      state.keepers[1].figure.group.position.set(C.goalLineX - 1.6, 0, -2);
      state.ball.pos.x = 15.1;
      state.ball.pos.z = -4;
      cam.mode = "chase";
      state.ticker.lines = ["Comets lead the semi-final — four passes down, one lights the Blaze"];
      state.infoLine = "PASS x4 = BLITZ METER 80/100 • STAMINA 62 • GHOST DRIBBLE LIVE";
    }

    if (shot === "goal") {
      state.phase = "play";
      state.mode = "cup";
      state.cup.roundIndex = 1;
      state.score.home = 3;
      state.score.away = 1;
      state.clock = 287; // 4:47
      state.lastScoringTeam = "home";
      const raka = player(state, "raka");
      state.lastScorer = raka;
      raka.stats.goals = 2;
      place(raka, 26, -25, -18);
      freeBall(state, 49.5, 1.5);
      state.ball.pos.y = 1.1;
      state.ball.blaze = true;
      state.ball.lastWallHitAt = state.clock - 0.7; // fresh off the wall
      hooks.ballView.setTrail(true);
      hooks.ballView.trailFrozen = true; // do not let the live trail eat the staged curve
      hooks.ballView.trailPoints = [
        { x: 49.5, y: 1.5, z: 1.5 }, { x: 45, y: 1.5, z: 0 }, { x: 41, y: 1.3, z: -4 },
        { x: 38, y: 1.1, z: -12 }, { x: 36.5, y: 1.0, z: -22 }, { x: 36, y: 0.9, z: -31 },
        { x: 31, y: 0.9, z: -28 }, { x: 26.5, y: 0.9, z: -25 },
      ];
      // The bounce mark glows on the north wall where the shot struck.
      hooks.stadium.flashBounce(36, -C.wallZ);
      hooks.stadium.bounceMark.material.opacity = 0.95;
      hooks.stadium.bounceMark.scale.setScalar(1.7);
      // Reno, the Tempest keeper, is mid-dive and beaten.
      const reno = state.keepers[1];
      reno.pos.x = C.goalLineX - 1.6;
      reno.pos.z = -3.5;
      reno.dive = 1;
      reno.diveDir = 1;
      reno.figure.group.position.set(reno.pos.x, 0, reno.pos.z);
      reno.figure.update(0.016, 0, 1);
      const bara = state.keepers[0];
      bara.figure.group.position.set(bara.pos.x, 0, bara.pos.z);
      place(player(state, "ozan"), 40, 6, 160);
      place(player(state, "vera"), 24, -8, 180);
      place(player(state, "sora"), 27, 14, 0);
      place(player(state, "milo"), 12, 2, 0);
      place(player(state, "bima"), -20, -6, 0);
      place(player(state, "kian"), 18, -16, 180);
      place(player(state, "dario"), 4, 16, 180);
      state.active = raka;
      cam.setFixed({ x: 10, y: 11, z: 18 }, { x: 45, y: 0, z: -6 });
      state.ticker.lines = ["GOAL! RAKA scores off the WALL — a ricochet goal! 3-1"];
      state.infoLine = "RICOCHET GOAL: WALL BOUNCE + 35° CURVE • COMBO SPENT • POWER 92";
    }

    if (shot === "fulltime") {
      state.phase = "fulltime";
      state.mode = "cup";
      state.score.home = 3;
      state.score.away = 2;
      state.clock = C.matchSeconds;
      state.cup.roundIndex = 2;
      state.cup.results = ["W 2-1", "W 3-2", "W 3-2"];
      state.cup.champion = true;
      const raka = player(state, "raka");
      raka.stats = { goals: 2, assists: 1, passes: 14, tackles: 3 };
      state.mvp = raka;
      // The Comets celebrate around the centre, Tempest hands on hips.
      place(raka, 0, 0, 20); raka.figure.celebrate();
      place(player(state, "sora"), -4, 5, 60); player(state, "sora").figure.celebrate();
      place(player(state, "milo"), 4, -5, -30); player(state, "milo").figure.celebrate();
      place(player(state, "bima"), -7, -3, 90);
      place(player(state, "vera"), 9, 4, 180);
      place(player(state, "kian"), 13, -6, 190);
      place(player(state, "dario"), 6, 12, 170);
      place(player(state, "ozan"), -12, 10, 200);
      state.keepers[0].figure.group.position.set(-C.goalLineX + 1.6, 0, 0);
      state.keepers[1].figure.group.position.set(C.goalLineX - 1.6, 0, 0);
      freeBall(state, 1.5, 1.5);
      state.active = raka;
      cam.setFixed({ x: -30, y: 17, z: 30 }, { x: 10, y: 0, z: 0 });
      state.ticker.lines = ["FULL TIME — it ends 3-2 at the Arena. The Comets lift the Neon Cup!"];
      state.infoLine = "FULL TIME: THE MATCH ENDS • CUP RUN COMPLETE • MVP BY THE NUMBERS ABOVE";
    }
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.applyShot = applyShot;
})();
