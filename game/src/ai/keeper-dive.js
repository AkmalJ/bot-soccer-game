// keeper-dive.js — the two arena keepers, Bara and Reno. A keeper
// shadows the ball along his line, and when a real shot comes at his
// goal he reads its line, dives toward where it will cross, and if
// the ball reaches his gloves it is turned away — wide, up, anywhere
// but in. Cup rounds raise his reactions with the difficulty value.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function makeKeeper(team, rosterEntry, figure) {
    const dir = team.id === "home" ? 1 : -1;
    return {
      team,
      roster: rosterEntry,
      figure,
      pos: { x: -dir * (C.goalLineX - 1.6), z: 0 },
      facing: dir > 0 ? 0 : Math.PI,
      dive: 0, // 0 upright, 1 fully stretched (for the figure's pose)
      diveDir: 0,
      diveTimer: 0,
      saveCd: 0,
      name: rosterEntry.name,
    };
  }

  function updateKeeper(state, keeper, dt, events, random) {
    const ball = state.ball;
    const myGoalX = keeper.pos.x;
    const difficulty = state.difficulty || 1;
    keeper.saveCd = Math.max(0, keeper.saveCd - dt);

    // Shadow the ball, tighter the closer it gets.
    const closeness = Math.max(0, 1 - Math.abs(ball.pos.x - myGoalX) / 70);
    const targetZ = Math.max(-5.6, Math.min(5.6, ball.pos.z * (0.35 + closeness * 0.4)));
    const dz = targetZ - keeper.pos.z;
    keeper.pos.z += Math.max(-C.keeperSpeed * dt, Math.min(C.keeperSpeed * dt, dz));

    // A shot on its way: fast, free, and heading at this goal.
    const headingHere =
      !ball.holder &&
      Math.sign(ball.vel.x) === Math.sign(myGoalX) &&
      window.Blitz.ballSpeed(ball) > 13 &&
      Math.abs(ball.pos.x - myGoalX) < 34 * difficulty;
    if (headingHere && keeper.diveTimer <= 0) {
      const timeToLine = Math.abs(myGoalX - ball.pos.x) / Math.max(4, Math.abs(ball.vel.x));
      const zAtLine = ball.pos.z + ball.vel.z * timeToLine;
      if (Math.abs(zAtLine) < C.goalWidth / 2 + 1.5) {
        keeper.diveDir = Math.sign(zAtLine - keeper.pos.z) || 1;
        keeper.diveTimer = 0.55;
        keeper.diveTargetZ = zAtLine;
      }
    }
    if (keeper.diveTimer > 0) {
      keeper.diveTimer -= dt;
      keeper.dive = Math.min(1, keeper.dive + dt * 6);
      const diveSpeed = 13 * difficulty;
      keeper.pos.z += keeper.diveDir * diveSpeed * dt;
      keeper.pos.z = Math.max(-C.goalWidth / 2 - 1, Math.min(C.goalWidth / 2 + 1, keeper.pos.z));
    } else {
      keeper.dive = Math.max(0, keeper.dive - dt * 4);
    }

    // The save itself: ball close, moving at the goal, gloves ready.
    const dist = Math.hypot(ball.pos.x - keeper.pos.x, ball.pos.z - keeper.pos.z);
    if (!ball.holder && dist < 2.4 && keeper.saveCd <= 0 && Math.sign(ball.vel.x) === Math.sign(myGoalX)) {
      keeper.saveCd = 0.8;
      ball.vel.x = -ball.vel.x * 0.45;
      ball.vel.z = (ball.pos.z - keeper.pos.z) * 5 + random.range(-2, 2);
      ball.vel.y = 5;
      ball.blaze = false;
      ball.curve = 0;
      ball.receiver = null;
      ball.shotBy = null;
      events.push({ type: "save", keeper: keeper.roster.name });
    }

    keeper.figure.group.position.set(keeper.pos.x, 0, keeper.pos.z);
    // Home's keeper minds the -x goal and faces +x, and vice versa.
    keeper.figure.group.rotation.y = keeper.team.id === "home" ? Math.PI / 2 : -Math.PI / 2;
    keeper.figure.update(dt, 0, keeper.dive * keeper.diveDir);
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeKeeper = makeKeeper;
  window.Blitz.updateKeeper = updateKeeper;
})();
