// opponent-brain.js — the Teal Tempest when Vera or a teammate of
// hers carries the ball: dribble at the Comets' goal, lean away from
// the nearest challenger, pass when pressed and the lane is open, and
// shoot inside range. Its decisions come back as plain orders; the
// match engine carries them out with the same actions a person gets.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function openness(state, player) {
    // How far the nearest Comet stands from this Tempest player.
    let best = Infinity;
    for (const foe of state.players) {
      if (foe.team.id !== "home") continue;
      best = Math.min(best, Math.hypot(foe.pos.x - player.pos.x, foe.pos.z - player.pos.z));
    }
    return best;
  }

  function bestPassTarget(state, carrier) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of state.players) {
      if (mate.team.id !== carrier.team.id || mate === carrier) continue;
      // Forward progress plus room to breathe, minus distance.
      const forward = (carrier.pos.x - mate.pos.x) * 0.8; // away attacks -x
      const score = openness(state, mate) * 1.6 + forward - Math.hypot(mate.pos.x - carrier.pos.x, mate.pos.z - carrier.pos.z) * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  // Decide for the away carrier this frame. Returns
  // { move:{x,z,speed}, action:null|'pass'|'shoot', target, power }.
  function decideCarrier(state, carrier, dt, random) {
    carrier.aiPassCd = Math.max(0, (carrier.aiPassCd || 0) - dt);
    const goalX = -C.goalLineX; // the Comets' goal
    const distGoal = Math.hypot(carrier.pos.x - goalX, carrier.pos.z);
    const nearestFoe = Math.min(
      ...state.players
        .filter((p) => p.team.id === "home")
        .map((p) => Math.hypot(p.pos.x - carrier.pos.x, p.pos.z - carrier.pos.z))
    );

    // In range with a sight of goal: shoot, harder the closer in.
    if (distGoal < 27 && carrier.aiPassCd <= 0.2) {
      return {
        move: null,
        action: "shoot",
        power: Math.max(45, 100 - distGoal * 1.6),
        aimZ: random.range(-0.55, 0.55),
      };
    }
    // Pressed: move it on to the most open teammate.
    if (nearestFoe < 3.4 && carrier.aiPassCd <= 0) {
      const target = bestPassTarget(state, carrier);
      if (target) {
        carrier.aiPassCd = 1.4;
        return { move: null, action: "pass", target };
      }
    }
    // Dribble: at the goal, bending away from the nearest challenger.
    let tx = goalX;
    let tz = carrier.pos.z * 0.35;
    let nearest = null;
    let nd = Infinity;
    for (const foe of state.players) {
      if (foe.team.id !== "home") continue;
      const d = Math.hypot(foe.pos.x - carrier.pos.x, foe.pos.z - carrier.pos.z);
      if (d < nd) { nd = d; nearest = foe; }
    }
    if (nearest && nd < 6) {
      tz += carrier.pos.z >= nearest.pos.z ? 5.5 : -5.5;
    }
    return {
      move: { x: tx, z: Math.max(-C.wallZ + 3, Math.min(C.wallZ - 3, tz)), speed: C.dribbleSpeed * (state.difficulty || 1) },
      action: null,
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.decideAwayCarrier = decideCarrier;
  window.Blitz.bestAwayPassTarget = bestPassTarget;
})();
