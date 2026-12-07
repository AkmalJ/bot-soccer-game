// skill-definitions.js — what each of the eight skills does, in numbers
// the HUD can print: name, cooldown, duration and the size of its effect.
// The match code reads these rows; it never invents a second set.
(function () {
  "use strict";

  const SKILLS = {
    blazeCurve: {
      name: "BLAZE CURVE SHOT", cooldown: 12, kind: "shot",
      blurb: "Next shot bends 35 degrees around a defender",
      curveDegrees: 35,
    },
    ghostDribble: {
      name: "GHOST DRIBBLE", cooldown: 8, kind: "dribble",
      blurb: "+40% pace for 2.2s, tackles slide off",
      duration: 2.2, paceBoost: 0.4,
    },
    oneTwoPulse: {
      name: "ONE-TWO PULSE", cooldown: 7, kind: "pass",
      blurb: "Instant give-and-go, marker stunned 0.8s",
      stunSeconds: 0.8, returnDelay: 0.7,
    },
    wallTackle: {
      name: "WALL TACKLE", cooldown: 9, kind: "defend",
      blurb: "Lunge 3m: wins the ball or clears it long",
      lungeDistance: 3.0,
    },
    venomVolley: {
      name: "VENOM VOLLEY", cooldown: 12, kind: "shot",
      blurb: "Next shot dips late and strikes +15% harder",
      powerBoost: 0.15,
    },
    slipstream: {
      name: "SLIPSTREAM", cooldown: 8, kind: "dribble",
      blurb: "+40% pace for 2.2s hugging the wall lane",
      duration: 2.2, paceBoost: 0.4,
    },
    switchbladePass: {
      name: "SWITCHBLADE PASS", cooldown: 7, kind: "pass",
      blurb: "Disguised reverse pass, marker stunned 0.8s",
      stunSeconds: 0.8, returnDelay: 0.7,
    },
    ironShoulder: {
      name: "IRON SHOULDER", cooldown: 9, kind: "defend",
      blurb: "Shoulder charge 3m: wins the ball, no foul here",
      lungeDistance: 3.0,
    },
  };

  function skillOf(player) {
    return SKILLS[player.skill] || null;
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.SKILLS = SKILLS;
  window.Blitz.skillOf = skillOf;
})();
