// teams-roster.js — the eight original players of Blitz Arena, four a
// side, each with a role, a home spot in the formation and one skill.
// The keepers are arena AI, named for the commentary, and hold no skill
// slot: the eight skills of the title belong to the eight outfielders.
(function () {
  "use strict";

  // Formation spots are given for the home side, which attacks +x.
  // The away side mirrors them. Roles: ST striker, WF wing forward,
  // CM central midfielder, CB centre back.
  const HOME_TEAM = {
    id: "home",
    name: "CRIMSON COMETS",
    short: "CRI",
    kit: 0xc22430,
    kitTrim: 0xffd23e,
    skinTones: [0xe8b98d, 0x8a5a34, 0xd9a066, 0x6e4423],
    players: [
      { id: "raka", name: "RAKA", role: "ST", number: 9, spot: { x: 10, z: -5 }, skill: "blazeCurve", pace: 10.4, shot: 96, pass: 84 },
      { id: "sora", name: "SORA", role: "WF", number: 11, spot: { x: 2, z: 17 }, skill: "ghostDribble", pace: 11.2, shot: 82, pass: 88 },
      { id: "milo", name: "MILO", role: "CM", number: 8, spot: { x: -13, z: 6 }, skill: "oneTwoPulse", pace: 9.4, shot: 78, pass: 95 },
      { id: "bima", name: "BIMA", role: "CB", number: 4, spot: { x: -29, z: -7 }, skill: "wallTackle", pace: 8.8, shot: 70, pass: 80 },
    ],
    keeper: { id: "bara", name: "BARA", role: "GK", number: 1 },
  };

  const AWAY_TEAM = {
    id: "away",
    name: "TEAL TEMPEST",
    short: "TEA",
    kit: 0x0e8f86,
    kitTrim: 0xf2f5f7,
    skinTones: [0xd9a066, 0xe8b98d, 0x6e4423, 0x8a5a34],
    players: [
      { id: "vera", name: "VERA", role: "ST", number: 9, spot: { x: 10, z: 5 }, skill: "venomVolley", pace: 10.2, shot: 95, pass: 83 },
      { id: "kian", name: "KIAN", role: "WF", number: 7, spot: { x: 2, z: -17 }, skill: "slipstream", pace: 11.3, shot: 81, pass: 87 },
      { id: "dario", name: "DARIO", role: "CM", number: 10, spot: { x: -13, z: -6 }, skill: "switchbladePass", pace: 9.5, shot: 79, pass: 94 },
      { id: "ozan", name: "OZAN", role: "CB", number: 5, spot: { x: -29, z: 7 }, skill: "ironShoulder", pace: 8.7, shot: 71, pass: 81 },
    ],
    keeper: { id: "reno", name: "RENO", role: "GK", number: 1 },
  };

  window.Blitz = window.Blitz || {};
  window.Blitz.HOME_TEAM = HOME_TEAM;
  window.Blitz.AWAY_TEAM = AWAY_TEAM;
})();
