// config.js — every fixed number of a Blitz Arena match in one place:
// pitch geometry, wall positions, speeds, stamina and clock tuning.
// Other files read these values; none of them hard-code their own.
(function () {
  "use strict";

  const CONFIG = {
    // Pitch: the playing grass, inside the glowing arena walls.
    pitchLength: 96, // metres along x, goal to goal
    pitchWidth: 58, // metres along z
    wallX: 54, // arena end walls just behind each goal
    wallZ: 32, // arena side walls: the ball never leaves play
    goalWidth: 14, // the opening in each end wall
    goalDepth: 4, // net box behind the goal line
    goalLineX: 48, // the line a shot must cross, inside the opening

    // Match shape.
    matchSeconds: 300, // a five-minute match, clock counts up
    goalCelebrationSeconds: 2.6, // pause on a goal before the kickoff
    teamSize: 6, // six outfield players a side, plus an AI keeper

    // Movement.
    walkSpeed: 9.2,
    sprintSpeed: 13.8,
    dribbleSpeed: 8.4, // carrying the ball is a touch slower
    keeperSpeed: 7.5,
    playerRadius: 0.9,
    ballRadius: 0.42, // the physics radius: wall bounces clamp on it, play reads only this
    ballVisualRadius: 0.36, // the drawn ball, deliberately under the physics radius: the white ground ring, halo and measured staging positions (v6) do the finding now, so the sphere itself reads as a true football proportion against a shin; physics never reads it

    // Stamina: sprinting drains, standing and walking recover.
    staminaMax: 100,
    sprintDrainPerSecond: 22,
    staminaRecoverPerSecond: 9,

    // Ball.
    passSpeed: 27,
    shotBaseSpeed: 24,
    shotFullPowerSpeed: 41,
    ballFriction: 0.55, // velocity lost per second while rolling free
    pickupDistance: 1.35, // how close a free ball must be to collect it
    tackleDistance: 1.9,
    tackleCooldownSeconds: 1.1,

    // The Blitz Meter: five completed passes light one Blaze Shot.
    passesPerBlaze: 5,
    blazeMeterMax: 100,

    // Camera: the chase view behind the active player. v18 pulled
    // it ~26% closer (13.5 -> 10.0, height 8.2 -> 6.6) — the wide
    // framing read as zoomed-out on a PC monitor; the look-down
    // stays about 35 degrees.
    chaseDistance: 10.0,
    chaseHeight: 6.6, // about a 35-degree look-down on the carrier
    chaseLookAhead: 6.0,
  };

  window.Blitz = window.Blitz || {};
  window.Blitz.CONFIG = CONFIG;
})();
