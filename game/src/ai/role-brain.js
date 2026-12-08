// role-brain.js — where every player who is not on the ball should
// be, and how fast they should get there. Attacking, the team keeps
// its formation shape pushed up toward the goal it attacks and the
// wide players offer a lane; defending, the two nearest players press
// the carrier and the rest fall back toward their own goal. This is
// what makes a move look shaped rather than a crowd chasing a ball.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function attackDir(team) {
    return team.id === "home" ? 1 : -1;
  }

  function formationSpot(state, player) {
    const dir = attackDir(player.team);
    const spot = player.roster.spot;
    // The whole shape slides with the ball: a third of its travel.
    const shiftX = state.ball.pos.x * 0.32;
    let x = spot.x * dir + shiftX;
    let z = spot.z * (player.team.id === "home" ? 1 : -1) + state.ball.pos.z * 0.18;
    // Defenders hold a line in front of their own goal, and the
    // defensive midfielder screens a few metres in front of them.
    if (player.roster.role === "CB") x = Math.min(x * dir, 34) * dir;
    if (player.roster.role === "DM") x = Math.min(x * dir, 24) * dir;
    // Keep everyone inside the walls with a margin for their boots.
    x = Math.max(-C.wallX + 2.5, Math.min(C.wallX - 2.5, x));
    z = Math.max(-C.wallZ + 2.5, Math.min(C.wallZ - 2.5, z));
    return { x, z };
  }

  // The move a player wants this frame, or null to stand. The carrier
  // and the person-controlled player are not this file's business.
  function desiredMove(state, player) {
    if (player.stunned > 0) return null;
    const ball = state.ball;
    const holder = ball.holder;
    const myTeamHasBall = holder && holder.team.id === player.team.id;

    if (holder && holder !== player && !myTeamHasBall) {
      // Defending against a carrier: two nearest press, rest shape up.
      const mates = state.players
        .filter((p) => p.team.id === player.team.id)
        .sort((a, b) => distToBall(state, a) - distToBall(state, b));
      if (mates[0] === player || mates[1] === player) {
        return { x: ball.pos.x, z: ball.pos.z, speed: C.walkSpeed * 1.06, pressing: true };
      }
      const spot = formationSpot(state, player);
      return { x: spot.x - attackDir(player.team) * 5, z: spot.z, speed: C.walkSpeed * 0.8 };
    }

    if (!holder) {
      // A pass on its way: its receiver goes to meet it, everyone
      // else holds shape. A truly loose ball: the nearest on each
      // side goes for it, the rest hold shape so the pickup has
      // somewhere to go.
      if (ball.receiver === player) {
        return { x: ball.pos.x, z: ball.pos.z, speed: C.walkSpeed * 1.15, pressing: true };
      }
      if (ball.receiver) {
        const spot = formationSpot(state, player);
        return { x: spot.x, z: spot.z, speed: C.walkSpeed * 0.75 };
      }
      const mates = state.players
        .filter((p) => p.team.id === player.team.id)
        .sort((a, b) => distToBall(state, a) - distToBall(state, b));
      if (mates[0] === player) {
        return { x: ball.pos.x, z: ball.pos.z, speed: C.walkSpeed * 1.05, pressing: true };
      }
      const spot = formationSpot(state, player);
      return { x: spot.x, z: spot.z, speed: C.walkSpeed * 0.75 };
    }

    // Our ball, not the carrier: offer a lane ahead of the play.
    const spot = formationSpot(state, player);
    const ahead = attackDir(player.team) * (player.roster.role === "CB" ? 3 : 9);
    return { x: spot.x + ahead, z: spot.z, speed: C.walkSpeed * 0.85 };
  }

  function distToBall(state, player) {
    return Math.hypot(player.pos.x - state.ball.pos.x, player.pos.z - state.ball.pos.z);
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.formationSpot = formationSpot;
  window.Blitz.desiredMove = desiredMove;
})();
