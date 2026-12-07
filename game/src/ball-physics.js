// ball-physics.js — the ball when nobody holds it: rolling friction,
// a rising and falling flight, the curve a Blaze Shot bends with, the
// ricochet off the arena walls (there is no out of bounds in Blitz
// Arena) and the crossing of a goal line. It reports what happened as
// events; the match engine decides what they mean.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  // Ball state: pos {x,y,z}, vel {x,y,z}, holder (a player or null),
  // receiver (the player a pass was aimed at), curve (sideways bend per
  // second, from a Blaze or curve skill), blaze (fire trail lit),
  // lastWallHitAt (clock time of the last ricochet, for goal flavour).
  function makeBallState() {
    return {
      pos: { x: 0, y: 0, z: 0 },
      vel: { x: 0, y: 0, z: 0 },
      holder: null,
      receiver: null,
      curve: 0,
      blaze: false,
      shotBy: null,
      lastWallHitAt: -99,
      wallHitSide: null,
    };
  }

  function stepBall(ball, dt, clock, events) {
    if (ball.holder) {
      // Carried: the ball rides just ahead of the holder's boots.
      const h = ball.holder;
      ball.pos.x = h.pos.x + Math.cos(h.facing) * 1.05;
      ball.pos.z = h.pos.z + Math.sin(h.facing) * 1.05;
      ball.pos.y = 0;
      ball.vel.x = 0;
      ball.vel.z = 0;
      return;
    }

    // Curve bends the flight sideways, always toward the goal's middle.
    if (ball.curve !== 0) {
      ball.vel.z += ball.curve * dt * Math.sign(ball.vel.x || 1);
    }
    ball.pos.x += ball.vel.x * dt;
    ball.pos.z += ball.vel.z * dt;
    if (ball.pos.y > 0 || ball.vel.y > 0) {
      ball.pos.y += ball.vel.y * dt;
      ball.vel.y -= 22 * dt;
      if (ball.pos.y <= 0) {
        ball.pos.y = 0;
        ball.vel.y = Math.abs(ball.vel.y) > 3 ? -ball.vel.y * 0.35 : 0;
      }
    }
    const drag = Math.max(0, 1 - C.ballFriction * dt);
    ball.vel.x *= drag;
    ball.vel.z *= drag;

    // Side walls: the ricochet the whole game is named for.
    for (const side of [-1, 1]) {
      if (ball.pos.z * side > C.wallZ - C.ballRadius && ball.vel.z * side > 0) {
        ball.pos.z = side * (C.wallZ - C.ballRadius);
        ball.vel.z = -ball.vel.z * 0.88;
        ball.lastWallHitAt = clock;
        ball.wallHitSide = side;
        events.push({ type: "wallBounce", x: ball.pos.x, z: side * C.wallZ });
      }
    }

    // End walls: a goal mouth in the middle, wall either side of it.
    for (const side of [-1, 1]) {
      const inMouth = Math.abs(ball.pos.z) < C.goalWidth / 2 && ball.pos.y < 3.1;
      if (ball.pos.x * side > C.goalLineX && !inMouth) {
        // Struck the end wall beside the goal: bounce back into play.
        if (ball.pos.x * side < C.wallX - C.ballRadius) {
          ball.pos.x = side * C.goalLineX;
          ball.vel.x = -ball.vel.x * 0.82;
          ball.lastWallHitAt = clock;
          ball.wallHitSide = side * 2;
          events.push({ type: "wallBounce", x: side * C.wallX, z: ball.pos.z });
        }
      }
      if (inMouth && ball.pos.x * side > C.goalLineX + 0.4) {
        // Across the line, inside the mouth, under the bar: a goal.
        events.push({ type: "goal", side });
        ball.pos.x = side * (C.goalLineX + C.goalDepth * 0.6);
        ball.vel.x = 0;
        ball.vel.z = 0;
        ball.vel.y = 0;
        return;
      }
      if (ball.pos.x * side > C.wallX - C.ballRadius) {
        ball.pos.x = side * (C.wallX - C.ballRadius);
        ball.vel.x = -Math.abs(ball.vel.x) * 0.3 * side;
      }
    }
  }

  function ballSpeed(ball) {
    return Math.hypot(ball.vel.x, ball.vel.z);
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeBallState = makeBallState;
  window.Blitz.stepBall = stepBall;
  window.Blitz.ballSpeed = ballSpeed;
})();
