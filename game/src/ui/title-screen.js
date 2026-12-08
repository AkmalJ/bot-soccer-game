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

  // The title camera (v18 rescue): a low three-quarter shot from
  // pitch level near the centre circle — NOT the old behind-goal
  // wide shot, which left the bottom half of the frame an empty
  // green trapezoid and the lineup a row of specks. From here the
  // two groups around the centre circle are heroes (the front row
  // reads at 100+ px), the foreground is the centre circle and
  // the men themselves, and the far boards, crowd banks and
  // skyline fill the background. The live title camera sways
  // gently around this pose; a staged frame holds it exact.
  const TITLE_CAMERA = {
    pos: { x: -14.5, y: 5.5, z: 13.5 },
    look: { x: 2.5, y: 1.0, z: -0.5 },
  };

  // Every figure faces the camera itself: the facing that looks
  // straight down the line from where he stands to TITLE_CAMERA.
  function faceCamera(x, z) {
    return Math.atan2(TITLE_CAMERA.pos.z - z, TITLE_CAMERA.pos.x - x);
  }

  function standFigure(figure, x, z) {
    const f = faceCamera(x, z);
    figure.group.position.set(x, 0, z);
    figure.group.rotation.y = Math.atan2(Math.cos(f), Math.sin(f));
    return f;
  }

  function stand(p, x, z) {
    p.pos.x = x;
    p.pos.z = z;
    p.facing = standFigure(p.figure, x, z);
    p.speedNow = 0;
  }

  // Pose the intro lineup on the live state: two groups angled
  // around the centre circle, home on the camera side with the
  // captain stepped front and centre (biggest in frame, the ball
  // at his feet toward the camera), Tempest mirrored behind the
  // centre spot, each keeper at the far end of his group.
  function setupTitleScene(state) {
    const home = state.players.filter((p) => p.team.id === "home");
    const away = state.players.filter((p) => p.team.id === "away");
    const captain = home.find((p) => p.roster.id === "raka");
    const homeSpots = [[-7.6, 0.4], [-3.9, 5.6], [-1.6, 6.6], [-8.6, -2.8], [-3.5, -2.0]];
    home.filter((p) => p !== captain).forEach((p, i) => stand(p, homeSpots[i][0], homeSpots[i][1]));
    const awaySpots = [[4.4, -3.2], [7.6, -0.6], [6.4, -5.6], [1.8, -6.4], [8.8, 2.6], [0.4, 5.2]];
    away.forEach((p, i) => stand(p, awaySpots[i][0], awaySpots[i][1]));
    stand(captain, -6.0, 4.6);
    for (const keeper of state.keepers) {
      const spot = keeper.team.id === "home" ? [-4.5, -6.5] : [10.6, -4.6];
      keeper.pos.x = spot[0];
      keeper.pos.z = spot[1];
      keeper.dive = 0;
      keeper.diveDir = 0;
      standFigure(keeper.figure, spot[0], spot[1]);
    }
    state.captain = captain;
    state.active = captain;
    state.ball.holder = captain;
    state.ball.receiver = null;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;
    state.ball.vel.y = 0;
    // At the captain's feet, a step toward the camera, so the
    // ball reads in frame with him.
    const dx = TITLE_CAMERA.pos.x - captain.pos.x;
    const dz = TITLE_CAMERA.pos.z - captain.pos.z;
    const dl = Math.hypot(dx, dz) || 1;
    state.ball.pos.x = captain.pos.x + (dx / dl) * 0.95;
    state.ball.pos.z = captain.pos.z + (dz / dl) * 0.95;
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
      "Aim with the mouse — click to pass, hold and release a click to shoot, right-click for your skill; " +
      "WASD or the arrow keys move, and J / K / L work too. " +
      "Defending, you are the man nearest the ball (SPACE switches / tackles); tackles from behind are fouls " +
      "and concede free kicks. The walls keep the ball live: bounce a shot in off them. Five passes in a row " +
      "light the BLAZE SHOT. Pick your captain with 1-6 — his skill is the strongest on the pitch.");
    const strip = el("div", "starters-strip", screen);
    for (const p of B.HOME_TEAM.players) {
      const skill = B.SKILLS[p.skill];
      const card = el("div", "starter-card", strip);
      el("div", "starter-chip", card, String(p.number));
      const body = el("div", "starter-body", card);
      el("div", "starter-name", body, `${p.name} — ${p.role}`);
      el("div", "starter-skill", body, skill.name);
      el("div", "starter-cd", body, `COOLDOWN ${skill.cooldown}s • PACE ${p.pace} • SHOT ${p.shot} • PASS ${p.pass}`);
    }
    el("div", "title-foot", screen, "THE BALL NEVER LEAVES THE ARENA — WALLS KEEP EVERY ATTACK ALIVE");
    return { root: screen };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.TITLE_CAMERA = TITLE_CAMERA;
  window.Blitz.setupTitleScene = setupTitleScene;
  window.Blitz.buildTitleScreen = buildTitleScreen;
})();
