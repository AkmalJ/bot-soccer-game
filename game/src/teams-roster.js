// teams-roster.js — the twelve original players of Blitz Arena, six
// a side, each with a role, a home spot in the formation and one
// skill. The keepers are arena AI, named for the commentary, and hold
// no skill slot: the twelve skills of the title belong to the twelve
// outfielders.
(function () {
  "use strict";

  // Formation spots are given for the home side, which attacks +x.
  // The away side mirrors them. Roles: ST striker, WF wing forward,
  // CM central midfielder, DM defensive midfielder, CB centre back,
  // WB wing back.
  const HOME_TEAM = {
    id: "home",
    name: "CRIMSON COMETS",
    short: "CRI",
    kit: 0xa30d22,
    kitTrim: 0xffd23e,
    skinTones: [0xe8b98d, 0x8a5a34, 0xd9a066, 0x6e4423, 0xc98d5f, 0x7a4e2a],
    players: [
      { id: "raka", name: "RAKA", role: "ST", number: 9, spot: { x: 10, z: -5 }, skill: "blazeCurve", pace: 10.4, shot: 96, pass: 84 },
      { id: "sora", name: "SORA", role: "WF", number: 11, spot: { x: 2, z: 17 }, skill: "ghostDribble", pace: 11.2, shot: 82, pass: 88 },
      { id: "milo", name: "MILO", role: "CM", number: 8, spot: { x: -13, z: 6 }, skill: "oneTwoPulse", pace: 9.4, shot: 78, pass: 95 },
      { id: "bima", name: "BIMA", role: "CB", number: 4, spot: { x: -29, z: -7 }, skill: "wallTackle", pace: 8.8, shot: 70, pass: 80 },
      { id: "jalu", name: "JALU", role: "DM", number: 6, spot: { x: -19, z: 13 }, skill: "pivotPing", pace: 9.0, shot: 74, pass: 91 },
      { id: "tara", name: "TARA", role: "WB", number: 2, spot: { x: -14, z: -21 }, skill: "railRunner", pace: 10.9, shot: 79, pass: 86 },
    ],
    keeper: { id: "bara", name: "BARA", role: "GK", number: 1, skinTone: 0xb57a45 },
  };

  const AWAY_TEAM = {
    id: "away",
    name: "TEAL TEMPEST",
    short: "TEA",
    kit: 0x00856f,
    kitTrim: 0xf2f5f7,
    skinTones: [0xd9a066, 0xe8b98d, 0x6e4423, 0x8a5a34, 0xe0aa72, 0x5d3a1e],
    players: [
      { id: "vera", name: "VERA", role: "ST", number: 9, spot: { x: 10, z: 5 }, skill: "venomVolley", pace: 10.2, shot: 95, pass: 83 },
      { id: "kian", name: "KIAN", role: "WF", number: 7, spot: { x: 2, z: -17 }, skill: "slipstream", pace: 11.3, shot: 81, pass: 87 },
      { id: "dario", name: "DARIO", role: "CM", number: 10, spot: { x: -13, z: -6 }, skill: "switchbladePass", pace: 9.5, shot: 79, pass: 94 },
      { id: "ozan", name: "OZAN", role: "CB", number: 5, spot: { x: -29, z: 7 }, skill: "ironShoulder", pace: 8.7, shot: 71, pass: 81 },
      { id: "serkan", name: "SERKAN", role: "DM", number: 6, spot: { x: -19, z: -13 }, skill: "darkPivot", pace: 9.1, shot: 75, pass: 90 },
      { id: "vane", name: "VANE", role: "WB", number: 3, spot: { x: -14, z: 21 }, skill: "glassWing", pace: 11.0, shot: 80, pass: 85 },
    ],
    keeper: { id: "reno", name: "RENO", role: "GK", number: 1, skinTone: 0x96683c },
  };

  window.Blitz = window.Blitz || {};
  window.Blitz.HOME_TEAM = HOME_TEAM;
  window.Blitz.AWAY_TEAM = AWAY_TEAM;
})();
