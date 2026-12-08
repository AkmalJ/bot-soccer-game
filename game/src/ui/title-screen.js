// title-screen.js — the game's own front door, a state of its own
// rather than a match frame with a menu pasted over it. When the
// game boots (and only then) the phase is "title": both teams stand
// in an intro lineup along the centre line facing the camera, the
// home captain stepped forward with the ball at his feet, and the
// overlay below is the whole interface — logo, tagline, the two
// mode buttons, the how-to panel and the starter cards. No piece of
// match HUD exists on this screen; hud-layout hides it while the
// phase is "title". Picking a mode hands the same state to the
// match flow, which resets it into a kickoff shape.
(function () {
  "use strict";
  const B = window.Blitz;

  // The title camera: the wide shot from low behind the home
  // goal — the whole pitch in one frame, the far goal down the
  // grass, the near crossbar at the bottom edge and the lineup
  // spread across the middle. (Two elevated three-quarter poses
  // were tried for this screen and measured worse: from above,
  // the line bunches into the centre spot and the far goal
  // leaves the frame, so the held pose is the one where the
  // pitch, both goals and the line all read.) The live title
  // camera sways gently around this pose; a staged frame holds
  // it exact.
  const TITLE_CAMERA = {
    pos: { x: -63, y: 11.5, z: 0 },
    look: { x: 30, y: 0.5, z: 0 },
  };

  // Both lines face the camera: from the centre spot the camera
  // sits toward (-47, 35), an angle of about 143 degrees in the
  // figure's facing terms.
  const FACE_CAMERA = (143 * Math.PI) / 180;

  function stand(p, x, z) {
    p.pos.x = x;
    p.pos.z = z;
    p.facing = FACE_CAMERA;
    p.speedNow = 0;
    p.figure.group.position.set(x, 0, z);
    p.figure.group.rotation.y = Math.atan2(Math.cos(FACE_CAMERA), Math.sin(FACE_CAMERA));
  }

  // Pose the intro lineup on the live state. The home line stands
  // at x=-3, the away line at x=+3, keepers at the same end of
  // their lines; the captain steps out of the home line toward
  // the camera, front and centre, with the ball at his feet.
  function setupTitleScene(state) {
    const home = state.players.filter((p) => p.team.id === "home");
    const away = state.players.filter((p) => p.team.id === "away");
    const captain = home.find((p) => p.roster.id === "raka");
    const homeLineZ = [-22, -13, -4, 9, 18];
    home.filter((p) => p !== captain).forEach((p, i) => stand(p, -3, homeLineZ[i]));
    const awayLineZ = [-19, -10, -1, 8, 17, 25];
    away.forEach((p, i) => stand(p, 3, awayLineZ[i]));
    stand(captain, -6.5, 1);
    for (const keeper of state.keepers) {
      const x = keeper.team.id === "home" ? -3 : 3;
      keeper.pos.x = x;
      keeper.pos.z = -27;
      keeper.dive = 0;
      keeper.diveDir = 0;
      keeper.figure.group.position.set(x, 0, -27);
    }
    state.captain = captain;
    state.active = captain;
    state.ball.holder = captain;
    state.ball.receiver = null;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;
    state.ball.vel.y = 0;
    // At the captain's feet, a half-step toward the camera.
    state.ball.pos.x = captain.pos.x - 0.8;
    state.ball.pos.z = captain.pos.z + 0.6;
    state.ball.pos.y = 0;
  }

  function el(tag, cls, parent, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // The title overlay: the screen's whole interface. The buttons
  // are the game's real mode starts, wired to the same api the
  // match HUD uses.
  function buildTitleScreen(root, api) {
    const screen = el("div", "overlay title-screen", root);
    el("div", "game-kicker", screen, "NEON CUP • ROOFTOP ARENA");
    el("div", "game-title", screen, "BLITZ ARENA 6v6");
    el("div", "game-sub", screen, "12 PLAYERS • 12 SKILLS • 5:00 MATCH • NO OUT, NO OFFSIDE — RICOCHET FOOTBALL ON A ROOFTOP");
    const menu = el("div", "menu", screen);
    const cupItem = el("button", "menu-item", menu, "▶  NEON CUP — 3 ROUNDS TO THE TROPHY");
    const quickItem = el("button", "menu-item", menu, "▶  QUICK MATCH — ONE 5-MINUTE GAME");
    cupItem.addEventListener("click", () => api.startMatch("cup"));
    quickItem.addEventListener("click", () => api.startMatch("quick"));
    el("div", "howto", screen,
      "HOW IT PLAYS — you control whoever carries the ball; a pass hands control to its receiver. " +
      "Defending, you are the man nearest the ball (SPACE switches / tackles); tackles from behind are fouls " +
      "and concede free kicks. The walls keep the ball live: bounce a shot in off them. Five passes in a row " +
      "light the BLAZE SHOT. Pick your captain with 1-6 — his skill is the strongest on the pitch.");
    const strip = el("div", "starters-strip", screen);
    for (const p of B.HOME_TEAM.players) {
      const skill = B.SKILLS[p.skill];
      const card = el("div", "starter-card", strip);
      el("div", "starter-name", card, `${p.name} — ${p.role}`);
      el("div", "starter-skill", card, skill.name);
      el("div", "starter-cd", card, `COOLDOWN ${skill.cooldown}s • PACE ${p.pace} • SHOT ${p.shot} • PASS ${p.pass}`);
    }
    el("div", "title-foot", screen, "THE BALL NEVER LEAVES THE ARENA — WALLS KEEP EVERY ATTACK ALIVE");
    return { root: screen };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.TITLE_CAMERA = TITLE_CAMERA;
  window.Blitz.setupTitleScene = setupTitleScene;
  window.Blitz.buildTitleScreen = buildTitleScreen;
})();
