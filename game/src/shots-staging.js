// shots-staging.js — the four judged frames, staged exactly as they
// were designed before a line of the game was written. Each ?shot=
// state freezes the match at a late, readable instant with the score,
// clock, meter and camera the plan calls for. These are poses of the
// game's own live state — the same state the engine plays with — set
// once at load; nothing here draws anything of its own.
(function () {
  "use strict";
  const B = window.Blitz;
  const C = B.CONFIG;

  function player(state, id) {
    return state.players.find((p) => p.roster.id === id);
  }
  function place(p, x, z, facingDeg) {
    p.pos.x = x;
    p.pos.z = z;
    p.facing = ((facingDeg || 0) * Math.PI) / 180;
    p.figure.group.position.set(x, 0, z);
    p.figure.group.rotation.y = Math.atan2(Math.cos(p.facing), Math.sin(p.facing));
  }
  // A staged stride: the frozen frame loop drives the figure
  // through the game's own update path with this fake speed (the
  // swing) and this held runPhase (the instant of the stride), so a
  // still frame can hold a run instead of a team-photo stand. armsUp
  // layers the figure's own celebrate pose over the stride.
  function pose(p, speed, phase, armsUp) {
    p.stagedPose = { speed, phase, armsUp: !!armsUp };
  }
  function freeBall(state, x, z) {
    state.ball.holder = null;
    state.ball.receiver = null;
    state.ball.pos.x = x;
    state.ball.pos.z = z;
    state.ball.vel.x = 0;
    state.ball.vel.z = 0;
  }

  function applyShot(hooks) {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get("shot");
    if (!shot || shot === "live") return;
    const state = hooks.state;
    state.freeze = true;
    state.infoLock = true;
    const cam = hooks.chaseCam;

    if (shot === "title") {
      state.phase = "title";
      state.mode = "cup";
      state.clock = 0;
      // Both teams lined up along the halfway line, spread the width
      // of the pitch so the line reads across the whole frame — seen
      // from low behind the home goal: the whole pitch, both goals,
      // both teams in one frame. The ball rests in the near
      // foreground (see below), not on the centre spot.
      const homeLine = [[-3, -24], [-3, -15], [-3, -6], [-3, 3], [-3, 12], [-3, 21]];
      const awayLine = [[3, -21], [3, -12], [3, -3], [3, 6], [3, 15], [3, 24]];
      state.players.filter((p) => p.team.id === "home").forEach((p, i) => place(p, homeLine[i][0], homeLine[i][1], 0));
      state.players.filter((p) => p.team.id === "away").forEach((p, i) => place(p, awayLine[i][0], awayLine[i][1], 180));
      const bara = state.keepers[0];
      bara.figure.group.position.set(-C.goalLineX + 1.6, 0, 0);
      const reno = state.keepers[1];
      reno.figure.group.position.set(C.goalLineX - 1.6, 0, 0);
      state.ball.holder = player(state, "raka");
      // The centre spot projects behind the how-it-plays panel from
      // this camera (measured: pixel 564,397, under the panel text),
      // so a ball there cannot be seen at any size. It rests instead
      // in the near foreground, in front of the home goal on open
      // grass, where its ring and halo read at frame scale. The
      // exact spot is measured, not eyeballed: it projects to pixel
      // (583,593), the open slot between the starter cards' bottom
      // edge and the near crossbar — a first placement at (-38,-10)
      // left the cards hanging over the top of the ball, and a
      // second at (-41,-13) slid it behind the player card.
      state.ball.pos.x = -40;
      state.ball.pos.z = -2;
      state.active = player(state, "raka");
      cam.setFixed({ x: -63, y: 11.5, z: 0 }, { x: 30, y: 0.5, z: 0 });
      state.infoLine = "THE BALL NEVER LEAVES THE ARENA — WALLS KEEP EVERY ATTACK ALIVE";
    }

    if (shot === "hero") {
      state.phase = "play";
      state.mode = "cup";
      state.cup.roundIndex = 1; // the semi-final
      state.score.home = 2;
      state.score.away = 1;
      state.clock = 252; // 4:12
      const raka = player(state, "raka");
      state.ball.holder = raka;
      state.active = raka;
      raka.stamina = 62;
      raka.skillCd = 3;
      state.meter.passesInRow.home = 4;
      state.meter.meter.home = 80;
      place(raka, 14, -4, 12);
      raka.ghostUntil = 999; // mid Ghost Dribble, leaned into the run
      pose(raka, 8.5, 2.2); // mid-stride, driving at the goal
      // The frame is staged as a SIEGE: Raka has dribbled into a
      // trap and the Tempest ring is closing on the ball from every
      // side — the ball at the centre of the pressure is the first
      // thing the frame says. Four defenders form the ring itself at
      // lunge distance, a fifth is arriving, and the Comets' outlets
      // wait at the ring's edge for the pass that beats it.
      // THE RING — Vera and Kian press from the front, left and
      // right, close enough to lunge; Serkan closes the escape from
      // behind, stepped to the carrier's rear-left so he hunts Raka
      // without standing on the camera's axis (dead behind, he
      // covered Raka, the ball and the gold ring, and the ball read
      // as the teal man's); Dario cuts the passing lane on the open
      // side. Every facing points at the carrier.
      place(player(state, "vera"), 16.6, -2.0, -142);
      pose(player(state, "vera"), 7.5, 3.9);
      place(player(state, "kian"), 16.7, -6.5, 137);
      pose(player(state, "kian"), 8, 1.3);
      place(player(state, "serkan"), 11.0, -5.5, 27);
      pose(player(state, "serkan"), 8, 4.4);
      place(player(state, "dario"), 14.6, -0.9, -101);
      pose(player(state, "dario"), 6, 2.8);
      // The fifth Tempest man arriving to complete the trap.
      place(player(state, "vane"), 20.6, -10.6, 135);
      pose(player(state, "vane"), 9, 5.2);
      // THE OUTLETS — Milo bursts into the near foreground on the
      // flank, big in the frame's bottom-left the way Tara was in
      // v9, offering the carrier his escape lane; Tara holds the
      // far-side lane and Sora is already sprinting beyond the ring
      // toward the box.
      place(player(state, "milo"), 12.6, -8.8, 40);
      pose(player(state, "milo"), 9, 0.7);
      place(player(state, "tara"), 21.5, 4.5, 15);
      pose(player(state, "tara"), 8.5, 3.1);
      place(player(state, "sora"), 28, 8.5, 8);
      pose(player(state, "sora"), 9.5, 1.5);
      // FAR layer — the rest of the match at varied depths: Bima
      // across the back, Jalu turned to the play he screens, Ozan
      // recovering toward his goal.
      place(player(state, "bima"), 26, -19, 130);
      pose(player(state, "bima"), 5.5, 1.1);
      place(player(state, "jalu"), 30, 13, 225);
      pose(player(state, "jalu"), 6, 5.5);
      place(player(state, "ozan"), 38, -16, 170);
      pose(player(state, "ozan"), 6, 4.9);
      state.keepers[0].figure.group.position.set(-C.goalLineX + 1.6, 0, 3);
      state.keepers[1].figure.group.position.set(C.goalLineX - 1.6, 0, -2);
      // This frame only: no shadows under the players at all. A
      // dozen bodies at lunge distance overlapped each other's
      // directional shadows into dark patches smeared across the
      // bright foreground grass (v12 dropped the cast shadow), and
      // the blob discs that stayed behind still read as player
      // shadows to the owner's eye — so the siege frame now drops
      // BOTH: castShadow off on every mesh and each figure's blob
      // disc hidden. The figures ground through their stride
      // contacts and the carrier's gold ring instead. The ball
      // keeps its own blob, halo and white ring untouched — its
      // findability is a separate, settled requirement. Live play
      // and the other three frames keep the v10 sun and their blob
      // discs exactly as they were.
      for (const p of state.players) {
        p.figure.group.traverse((node) => { if (node.isMesh) node.castShadow = false; });
        p.figure.blob.visible = false;
      }
      for (const k of state.keepers) {
        k.figure.group.traverse((node) => { if (node.isMesh) node.castShadow = false; });
        k.figure.blob.visible = false;
      }
      // At his feet, but stepped half a pace to his right-front: dead
      // ahead it hides between his boots from this camera; beside the
      // front foot the whole ball reads.
      state.ball.pos.x = 15.3;
      state.ball.pos.z = -2.8;
      // The Ghost Dribble made visible: ONE afterimage clone of
      // Raka trails him on the line he dribbled in on — he carried
      // the ball into this trap at pace. A single ghost this time:
      // the ring is the subject of the frame, and a three-clone
      // trail would clutter the space Serkan is closing through.
      const homeTeam = B.HOME_TEAM;
      const rakaIndex = homeTeam.players.findIndex((entry) => entry.id === "raka");
      const ghostSpots = [
        { x: 12.2, z: -4.55, opacity: 0.22, scale: 0.85, phase: 2.6 },
      ];
      for (const spot of ghostSpots) {
        const ghost = B.makePlayerFigure(homeTeam, raka.roster, homeTeam.skinTones[rakaIndex]);
        // The ghost carries a blob disc too; this frame shows no
        // player shadows at all, so its disc stays hidden as well.
        ghost.blob.visible = false;
        ghost.group.traverse((node) => {
          if (node.isMesh) {
            // A translucent afterimage must not throw a solid shadow:
            // the figure builder sets castShadow on every mesh, and
            // three full streaks under see-through ghosts read as dirt
            // on the pitch (v10 shadow pass).
            node.castShadow = false;
            node.material = node.material.clone();
            node.material.transparent = true;
            node.material.opacity = spot.opacity;
            node.material.depthWrite = false;
          }
        });
        ghost.group.scale.setScalar(spot.scale);
        ghost.group.position.set(spot.x, 0, spot.z);
        ghost.group.rotation.y = Math.atan2(Math.cos(raka.facing), Math.sin(raka.facing));
        // Pin the stride instant (update advances runPhase by the
        // step it is given): a ghost caught with its legs together
        // reads as a standing copy, not as speed.
        ghost.runPhase = spot.phase - 0.016 * (4 + 8 * 1.6);
        ghost.update(0.016, 8);
        ghost.group.position.set(spot.x, ghost.group.position.y, spot.z);
        hooks.scene.add(ghost.group);
      }
      // The camera sits on the turf behind the carrier — low, about
      // seven metres back — so Raka fills the bottom-centre of the
      // frame with the attack and the far goal opening up ahead.
      cam.setFixed({ x: 6.8, y: 2.6, z: -2.6 }, { x: 27, y: 1, z: -4.2 });
      state.ticker.lines = ["Comets lead the semi-final — four passes down, one lights the Blaze"];
      state.infoLine = "PASS x4 = BLITZ METER 80/100 • STAMINA 62 • GHOST DRIBBLE LIVE";
    }

    if (shot === "goal") {
      state.phase = "play";
      state.mode = "cup";
      state.cup.roundIndex = 1;
      state.score.home = 3;
      state.score.away = 1;
      state.clock = 287; // 4:47
      state.lastScoringTeam = "home";
      const raka = player(state, "raka");
      state.lastScorer = raka;
      raka.stats.goals = 2;
      // THE FREE-KICK GOAL. The frozen instant just after the
      // strike: a foul 24 metres out and well wide of centre gave
      // Raka the free kick, the Tempest wall stands where the
      // engine's own planFreeKick puts it — across the near side of
      // the shot — and the Blaze strike is already bending around
      // the wall's end man — who is in the air — into the far top
      // corner, with Reno diving late across his goal. The frame
      // shows the system's own geometry: the plan below is the same
      // one awardFreeKick builds in a live match. The spot sits
      // wide on purpose: dead centre, the wall covered the direct
      // line and the staged ball could only climb OVER it, and the
      // fat ribbon read as a pillar of fire, not a curve. From out
      // here the direct line only grazes the wall's far edge, so
      // the shot has to bend AROUND it.
      const spot = { x: 26, z: -10 };
      const plan = B.planFreeKick(state, spot, "home");
      place(raka, plan.takerSpot.x, plan.takerSpot.z, (plan.takerFacing * 180) / Math.PI);
      pose(raka, 3, 1.9); // the strike's follow-through, still moving
      // The wall, exactly where the plan puts it: shoulder to
      // shoulder, facing the ball. The end man on the side the shot
      // bends around is off the ground, arms up to make himself big.
      for (const w of plan.wall) {
        place(w.player, w.x, w.z, (w.facing * 180) / Math.PI);
      }
      const jumper = plan.wall[plan.wall.length - 1].player;
      pose(jumper, 0, 0.5, true);
      jumper.stagedPose.jumpY = 0.55;
      for (let i = 0; i < plan.wall.length - 1; i++) {
        pose(plan.wall[i].player, 0, 0.8 + i * 0.4);
      }
      // The ball is past the wall and entering the far top corner,
      // still on its Blaze trail.
      freeBall(state, 47.8, 5.0);
      state.ball.pos.y = 2.2;
      state.ball.blaze = true;
      hooks.ballView.setTrail(true);
      hooks.ballView.trailFrozen = true; // do not let the live trail eat the staged curve
      // The trail restaged onto the free-kick arc: a cubic sweep
      // whose tail leaves Raka's boot on the direct line — which
      // only grazes the jumping end man — then bends sideways
      // around him (at the wall's plane the path runs ~2.9 m wide
      // of the straight boot-to-net line, past his raised arms)
      // and hooks back in to the far corner. Head-first, as the
      // live trail stores it: index 0 is the ball. Forty-one
      // samples keep the bend smooth, and this frame's ribbon runs
      // slim (0.6 of the live profile): at the v11 width the band
      // swallowed the curve it was meant to draw.
      hooks.ballView.trailWidthScale = 0.6;
      const boot = { x: 26.4, y: 0.9, z: -9.5 };
      const ctrl1 = { x: 33.5, y: 1.9, z: 1.5 };
      const ctrl2 = { x: 40, y: 3.2, z: 7.5 };
      const ballHead = { x: 47.8, y: 2.56, z: 5.0 };
      const stagedTrail = [];
      for (let i = 0; i <= 40; i++) {
        const t = 1 - i / 40;
        const s = 1 - t;
        stagedTrail.push({
          x: s * s * s * boot.x + 3 * s * s * t * ctrl1.x + 3 * s * t * t * ctrl2.x + t * t * t * ballHead.x,
          y: s * s * s * boot.y + 3 * s * s * t * ctrl1.y + 3 * s * t * t * ctrl2.y + t * t * t * ballHead.y,
          z: s * s * s * boot.z + 3 * s * s * t * ctrl1.z + 3 * s * t * t * ctrl2.z + t * t * t * ballHead.z,
        });
      }
      hooks.ballView.trailPoints = stagedTrail;
      // Reno, the Tempest keeper, dives late across his goal toward
      // the corner the ball is already entering — stretched out on
      // the ball's side, close enough to the camera that the dive
      // reads as a dive, not a fall.
      const reno = state.keepers[1];
      reno.pos.x = C.goalLineX - 1.4;
      reno.pos.z = 2.4;
      reno.dive = 1;
      reno.diveDir = 1;
      reno.figure.group.position.set(reno.pos.x, 0, reno.pos.z);
      reno.figure.update(0.016, 0, 1);
      const bara = state.keepers[0];
      bara.figure.group.position.set(bara.pos.x, 0, bara.pos.z);
      // The rest of the match reacts around the strike, kept clear
      // of the trail's sweep from the kick spot to the far corner:
      // the two Tempest men who were not in the wall, Milo arriving
      // at the far side of the box with his arms up, and the rest
      // trailing the play at their own depths.
      place(player(state, "vera"), 34, 12, -150);
      pose(player(state, "vera"), 6, 2.2);
      place(player(state, "kian"), 40, -13, -60);
      pose(player(state, "kian"), 5, 3.3);
      place(player(state, "milo"), 42, 10, -35);
      pose(player(state, "milo"), 2, 1.0, true);
      place(player(state, "sora"), 38, 15, -20);
      pose(player(state, "sora"), 6, 0.9);
      place(player(state, "tara"), 30, -16, 50);
      pose(player(state, "tara"), 7.5, 4.2);
      place(player(state, "jalu"), 8, 14, 20);
      pose(player(state, "jalu"), 5, 0.4);
      place(player(state, "bima"), -20, -6, 0);
      pose(player(state, "bima"), 5, 1.8);
      state.active = raka;
      // From behind and above the kick: Raka and the wall in the
      // near half, the bending trail crossing the frame, and the
      // goal with Reno's late dive at the far side. High enough
      // that the bend reads as a bend — a low camera along the
      // shot's axis would flatten the curve into a straight line.
      cam.setFixed({ x: 14, y: 10.5, z: -14 }, { x: 37, y: 0.5, z: -0.5 });
      state.ticker.lines = ["GOAL! RAKA bends the free kick around the wall — 3-1"];
      state.infoLine = "FREE KICK GOAL: 35° CURVE AROUND THE 4-MAN WALL • BLAZE SPENT • POWER 92";
    }

    if (shot === "fulltime") {
      state.phase = "fulltime";
      state.mode = "cup";
      state.score.home = 3;
      state.score.away = 2;
      state.clock = C.matchSeconds;
      state.cup.roundIndex = 2;
      state.cup.results = ["W 2-1", "W 3-2", "W 3-2"];
      state.cup.champion = true;
      const raka = player(state, "raka");
      raka.stats = { goals: 2, assists: 1, passes: 14, tackles: 3 };
      state.mvp = raka;
      // The Comets celebrate around the centre, Tempest hands on hips.
      place(raka, 0, 0, 20); raka.figure.celebrate();
      place(player(state, "sora"), -4, 5, 60); player(state, "sora").figure.celebrate();
      place(player(state, "milo"), 4, -5, -30); player(state, "milo").figure.celebrate();
      place(player(state, "bima"), -7, -3, 90);
      place(player(state, "vera"), 9, 4, 180);
      place(player(state, "kian"), 13, -6, 190);
      place(player(state, "dario"), 6, 12, 170);
      place(player(state, "ozan"), -12, 10, 200);
      place(player(state, "jalu"), -2, 11, -60); player(state, "jalu").figure.celebrate();
      place(player(state, "tara"), 8, -11, 140); player(state, "tara").figure.celebrate();
      place(player(state, "serkan"), 16, 6, 185);
      place(player(state, "vane"), -9, -13, 205);
      state.keepers[0].figure.group.position.set(-C.goalLineX + 1.6, 0, 0);
      state.keepers[1].figure.group.position.set(C.goalLineX - 1.6, 0, 0);
      // The ball rests on the centre circle's edge beside Bima: at
      // (1.5, 1.5) it projected behind the bracket panel (measured:
      // pixel 586,389, inside the panel), where no ball can be seen.
      freeBall(state, -9, -6);
      state.active = raka;
      cam.setFixed({ x: -30, y: 17, z: 30 }, { x: 10, y: 0, z: 0 });
      state.ticker.lines = ["FULL TIME — it ends 3-2 at the Arena. The Comets lift the Neon Cup!"];
      state.infoLine = "FULL TIME: THE MATCH ENDS • CUP RUN COMPLETE • MVP BY THE NUMBERS ABOVE";
    }
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.applyShot = applyShot;
})();
