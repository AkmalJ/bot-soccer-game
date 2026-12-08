// free-kick.js — fouls and the set piece they concede. A tackle
// that wins the ball is legal and play rolls on; a tackle that
// makes contact from behind the carrier's shoulder line is a foul,
// and the fouled team gets a free kick where it happened. The set
// piece is a real match state of its own: the ball goes dead on the
// spot, the defending team builds a wall of its nearest men between
// the ball and its goal, its keeper sets, the taker steps back —
// and when the strike comes the ball is simply live again, with
// rebounds, saves, wall bounces and ricochets all counting as usual.
// A charged Blaze bends the free kick with the same 35° curve system
// an open-play Blaze Shot uses.
(function () {
  "use strict";
  const B = window.Blitz;
  const C = B.CONFIG;

  const FORM_SECONDS = 1.5; // the wall and the shape walk to their marks
  const AI_AIM_SECONDS = 1.15; // a Tempest taker settles, then strikes

  // The foul test, from the geometry the tackle already knows: the
  // direction from the carrier to the tackler, against the way the
  // carrier faces. In front of the shoulder line (cos >= -0.34,
  // about 110°) the challenge can play the ball and is clean; behind
  // it the tackler can only play the man, and that is a foul. No
  // dice: the same approach gives the same verdict every time.
  function isFoulChallenge(tackler, carrier) {
    const dx = tackler.pos.x - carrier.pos.x;
    const dz = tackler.pos.z - carrier.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const cos = (dx * Math.cos(carrier.facing) + dz * Math.sin(carrier.facing)) / d;
    return cos < -0.34;
  }

  function attackedGoal(teamId) {
    return { x: (teamId === "home" ? 1 : -1) * C.goalLineX, z: 0 };
  }

  // The set-piece shape for a free kick at `spot` won by `teamId`:
  // the wall the defending team builds (its three or four nearest
  // men, shoulder to shoulder on the ball-to-goal line, about five
  // metres out, closer when the spot is near the goal so the wall
  // never stands inside its own net), and the spot the taker steps
  // back to. The engine and the staged screenshot both read this, so
  // the frame shows the system's own geometry.
  function planFreeKick(state, spot, teamId) {
    const goal = attackedGoal(teamId);
    const dx = goal.x - spot.x;
    const dz = goal.z - spot.z;
    const distGoal = Math.hypot(dx, dz) || 1;
    const ux = dx / distGoal;
    const uz = dz / distGoal;
    const wallCount = distGoal <= 32 ? 4 : 3;
    const wallDist = Math.max(2.4, Math.min(5.2, distGoal - 3));
    const cx = spot.x + ux * wallDist;
    const cz = spot.z + uz * wallDist;
    const px = -uz; // the wall line runs perpendicular to the shot
    const pz = ux;
    const defenders = state.players
      .filter((p) => p.team.id !== teamId)
      .sort((a, b) =>
        Math.hypot(a.pos.x - spot.x, a.pos.z - spot.z) -
        Math.hypot(b.pos.x - spot.x, b.pos.z - spot.z))
      .slice(0, wallCount);
    const wall = defenders.map((player, i) => {
      const off = (i - (defenders.length - 1) / 2) * 1.15;
      const x = cx + px * off;
      const z = cz + pz * off;
      return { player, x, z, facing: Math.atan2(spot.z - z, spot.x - x) };
    });
    return {
      wall,
      wallCount,
      distGoal,
      takerSpot: { x: spot.x - ux * 1.5, z: spot.z - uz * 1.5 },
      takerFacing: Math.atan2(uz, ux),
    };
  }

  // The whistle: the ball goes dead on the foul spot, the shape is
  // planned, and the match enters the set-piece state. The fouled
  // player takes it; a keeper never holds the ball in open play, but
  // if one were ever fouled the team's captain (home) or striker
  // would step up instead.
  function awardFreeKick(state, fouled, fouler, events) {
    const spot = { x: fouled.pos.x, z: fouled.pos.z };
    const ball = state.ball;
    ball.holder = null;
    ball.receiver = null;
    ball.vel.x = 0;
    ball.vel.z = 0;
    ball.pos.x = spot.x;
    ball.pos.z = spot.z;
    ball.pos.y = 0;
    ball.blaze = false;
    ball.curve = 0;
    ball.shotBy = null;

    let taker = fouled;
    if (!state.players.includes(fouled)) {
      taker = fouled.team.id === "home" && state.captain
        ? state.captain
        : state.players.find((p) => p.team.id === fouled.team.id && p.roster.role === "ST") || fouled;
    }

    const plan = planFreeKick(state, spot, fouled.team.id);
    const assignments = new Map();
    assignments.set(taker, { x: plan.takerSpot.x, z: plan.takerSpot.z, facing: plan.takerFacing });
    for (const w of plan.wall) assignments.set(w.player, { x: w.x, z: w.z, facing: w.facing });
    for (const p of state.players) {
      if (assignments.has(p)) continue;
      const s = B.formationSpot(state, p);
      assignments.set(p, { x: s.x, z: s.z, facing: p.facing });
    }

    state.setPiece = {
      teamId: fouled.team.id,
      spot,
      taker,
      fouler,
      wall: plan.wall.map((w) => w.player),
      assignments,
      stage: "form",
      timer: 0,
    };
    state.phase = "setpiece";
    state.chargeShown = 0;
    if (fouled.team.id === "home") state.active = taker;
    else B.pickActivePlayer(state);
    events.push({
      type: "foul",
      player: fouler.roster.name,
      fouled: fouled.roster.name,
      team: fouled.team.id,
    });
  }

  // The strike: the wall's end man on the side the shot is aimed
  // jumps, the taker is given the ball where he stands, and the
  // ordinary shot action does the rest — power, aim and a lit Blaze
  // bending it — after which the phase is simply play again.
  function strikeFreeKick(state, sp, power, aimZ, events, helpers) {
    let jumper = null;
    let bestSide = -Infinity;
    for (const w of sp.wall) {
      const side = (w.pos.z - sp.spot.z) * Math.sign(aimZ || 1);
      if (side > bestSide) {
        bestSide = side;
        jumper = w;
      }
    }
    if (jumper) jumper.jumpT = 0.45;
    state.ball.holder = sp.taker;
    state.setPiece = null;
    state.phase = "play";
    helpers.shoot(sp.taker, power, aimZ, events);
    events.push({ type: "freeKickTaken", player: sp.taker.roster.name });
    state.chargeShown = 0;
  }

  // One tick of the set piece, called by the match loop while the
  // phase is "setpiece" (the clock, possession and the ball's own
  // physics all hold off — the ball is dead). First the shape forms:
  // every player walks to the mark the plan gave him, the wall
  // shoulder to shoulder facing the ball. Then the aim: a person
  // aims with the mouse and strikes with a held-and-released K,
  // exactly the open-play shot; a Tempest taker settles for a beat
  // and picks the corner away from the keeper, with the curve a lit
  // Blaze gives any shot.
  function updateFreeKick(state, dt, snap, events, helpers) {
    const sp = state.setPiece;
    if (!sp) {
      state.phase = "play";
      return;
    }
    sp.timer += dt;
    state.ball.pos.x = sp.spot.x;
    state.ball.pos.z = sp.spot.z;
    state.ball.pos.y = 0;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;

    for (const [p, mark] of sp.assignments) {
      const d = Math.hypot(mark.x - p.pos.x, mark.z - p.pos.z);
      if (d > 0.25) {
        helpers.movePlayer(p, mark.x, mark.z, C.walkSpeed * 1.12, dt);
      } else {
        p.speedNow = 0;
        p.facing = mark.facing;
      }
    }

    if (sp.stage === "form") {
      if (sp.timer >= FORM_SECONDS) {
        sp.stage = "aim";
        sp.timer = 0;
      }
      return;
    }

    if (sp.teamId === "home") {
      state.chargeShown = snap && snap.charging ? snap.charge : 0;
      if (snap && snap.shotReleased > 0) {
        strikeFreeKick(state, sp, Math.max(18, snap.shotReleased), snap.aimZ, events, helpers);
      }
    } else if (sp.timer >= AI_AIM_SECONDS) {
      const keeper = state.keepers[sp.teamId === "home" ? 1 : 0];
      const aimZ = keeper.pos.z > sp.spot.z ? -0.85 : 0.85;
      strikeFreeKick(state, sp, 80 + helpers.random.range(0, 14), aimZ, events, helpers);
    }
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.isFoulChallenge = isFoulChallenge;
  window.Blitz.planFreeKick = planFreeKick;
  window.Blitz.awardFreeKick = awardFreeKick;
  window.Blitz.updateFreeKick = updateFreeKick;
})();

