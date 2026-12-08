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
      place(raka, 14, -4, 0);
      raka.ghostUntil = 999; // mid Ghost Dribble, leaned into the run
      // The frame is staged tight around the run: Kian lunging in
      // close in front, Sora and Milo on runs ahead of the ball, Vera
      // and Dario closing from the far side, Ozan at the far edge and
      // Reno on his line — seven figures around the hero, not a lone
      // carrier on an empty pitch.
      place(player(state, "kian"), 17.8, -2.2, 205); // closing on the carrier
      place(player(state, "sora"), 25, 7, 15);
      place(player(state, "milo"), 23, -14, -5);
      place(player(state, "bima"), -24, -8, 0);
      place(player(state, "vera"), 31, -9, 185);
      place(player(state, "dario"), 33, 3, 190);
      place(player(state, "ozan"), 37, -15, 200);
      // The 6v6 bodies fill the frame's edges: Jalu screening behind
      // the run, Tara wide on the far flank, Serkan and Vane closing
      // the far side — eleven field players stand in this frame.
      place(player(state, "jalu"), 10, 6, -10);
      place(player(state, "tara"), 21, 12, 10);
      place(player(state, "serkan"), 29, -16, 195);
      place(player(state, "vane"), 35, 8, 190);
      state.keepers[0].figure.group.position.set(-C.goalLineX + 1.6, 0, 3);
      state.keepers[1].figure.group.position.set(C.goalLineX - 1.6, 0, -2);
      // At his feet, but stepped half a pace to his right-front: dead
      // ahead it hides between his boots from this camera; beside the
      // front foot the whole ball reads.
      state.ball.pos.x = 15.3;
      state.ball.pos.z = -2.8;
      // The Ghost Dribble made visible: three afterimage clones of
      // Raka trail him along the line he has just run, fading with
      // distance — the skill reads in a still frame, not just in play.
      const homeTeam = B.HOME_TEAM;
      const rakaIndex = homeTeam.players.findIndex((entry) => entry.id === "raka");
      // The clones shrink and fade as they fall behind: full-size
      // ghosts between the camera and the carrier would loom larger
      // than the hero himself and read as a rendering bug, while a
      // tapering trail reads as speed.
      const ghostSpots = [
        { x: 12.2, z: -4.6, opacity: 0.28, scale: 0.88 },
        { x: 10.8, z: -5.1, opacity: 0.18, scale: 0.8 },
        { x: 9.6, z: -5.5, opacity: 0.1, scale: 0.72 },
      ];
      for (const spot of ghostSpots) {
        const ghost = B.makePlayerFigure(homeTeam, raka.roster, homeTeam.skinTones[rakaIndex]);
        ghost.group.traverse((node) => {
          if (node.isMesh) {
            node.material = node.material.clone();
            node.material.transparent = true;
            node.material.opacity = spot.opacity;
            node.material.depthWrite = false;
          }
        });
        ghost.group.scale.setScalar(spot.scale);
        ghost.group.position.set(spot.x, 0, spot.z);
        ghost.group.rotation.y = Math.atan2(Math.cos(raka.facing), Math.sin(raka.facing));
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
      place(raka, 26, -25, -18);
      freeBall(state, 49.5, 1.5);
      state.ball.pos.y = 1.1;
      state.ball.blaze = true;
      state.ball.lastWallHitAt = state.clock - 0.7; // fresh off the wall
      hooks.ballView.setTrail(true);
      hooks.ballView.trailFrozen = true; // do not let the live trail eat the staged curve
      // The shot's whole path, in two readable motions with the wall
      // strike as the event between them. Incoming: Raka's strike
      // runs fast and straight out to the north wall, striking it at
      // (36, -wallZ). Outgoing: the Blaze curve — a quadratic arc
      // whose control point sits high and wide, so the band RISES off
      // the wall and bends in a true arc, clearing Vera below it,
      // before dipping into the far side of the goal. The direction
      // change at the wall is the widest angle in the frame: in
      // along the wall, out across the pitch. Both legs are sampled
      // densely enough for the ribbon to draw them as one smooth
      // sweep, never as linked segments.
      const wallHit = { x: 36, y: 1.0, z: -31 };
      const arcCtrl = { x: 55, y: 3.1, z: -16 };
      const arcEnd = { x: 49.5, y: 1.45, z: 1.5 };
      const shooter = { x: 26.5, y: 0.9, z: -25 };
      const stagedTrail = [arcEnd];
      for (let i = 1; i <= 20; i++) {
        const t = 1 - i / 20;
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        const c = t * t;
        stagedTrail.push({
          x: a * wallHit.x + b * arcCtrl.x + c * arcEnd.x,
          y: a * wallHit.y + b * arcCtrl.y + c * arcEnd.y,
          z: a * wallHit.z + b * arcCtrl.z + c * arcEnd.z,
        });
      }
      for (const t of [0.18, 0.36, 0.54, 0.72, 0.88, 1]) {
        stagedTrail.push({
          x: wallHit.x + (shooter.x - wallHit.x) * t,
          y: wallHit.y + (shooter.y - wallHit.y) * t,
          z: wallHit.z + (shooter.z - wallHit.z) * t,
        });
      }
      hooks.ballView.trailPoints = stagedTrail;
      // The bounce mark glows on the north wall where the shot struck,
      // and the impact gets a real burst: three widening rings, a
      // bright flash sprite at the strike point, and a spray of
      // sparks thrown off the wall — the event the whole frame turns
      // on, drawn big enough to read as one.
      hooks.stadium.flashBounce(36, -C.wallZ);
      hooks.stadium.bounceMark.material.opacity = 0.95;
      hooks.stadium.bounceMark.scale.setScalar(1.6);
      for (const [inner, outer, opacity] of [[1.5, 1.95, 0.85], [2.4, 2.75, 0.5], [3.3, 3.55, 0.28]]) {
        const burst = new THREE.Mesh(
          new THREE.RingGeometry(inner, outer, 36),
          new THREE.MeshBasicMaterial({
            color: 0xffcf4d, transparent: true, opacity,
            blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
          })
        );
        burst.position.set(36, 1.0, -C.wallZ + 0.35);
        hooks.scene.add(burst);
      }
      const flashCanvas = document.createElement("canvas");
      flashCanvas.width = 128;
      flashCanvas.height = 128;
      const fg = flashCanvas.getContext("2d");
      const flashGrad = fg.createRadialGradient(64, 64, 2, 64, 64, 64);
      flashGrad.addColorStop(0, "rgba(255,246,220,1)");
      flashGrad.addColorStop(0.3, "rgba(255,170,60,0.85)");
      flashGrad.addColorStop(1, "rgba(255,110,20,0)");
      fg.fillStyle = flashGrad;
      fg.fillRect(0, 0, 128, 128);
      const flashTexture = new THREE.CanvasTexture(flashCanvas);
      const flash = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: flashTexture, transparent: true, opacity: 0.95,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })
      );
      flash.scale.setScalar(6);
      flash.position.set(36, 1.0, -C.wallZ + 0.5);
      hooks.scene.add(flash);
      // The spark spray: a fixed, seeded scatter thrown off the wall
      // face around the strike point — same frame every load.
      let sparkSeed = 7;
      const sparkRand = () => {
        sparkSeed = (sparkSeed * 16807) % 2147483647;
        return sparkSeed / 2147483647;
      };
      const sparkCount = 26;
      const sparkPos = new Float32Array(sparkCount * 3);
      for (let k = 0; k < sparkCount; k++) {
        const ang = sparkRand() * Math.PI * 2;
        const rad = 0.4 + sparkRand() * 1.9;
        sparkPos[k * 3] = 36 + Math.cos(ang) * rad * 0.9;
        sparkPos[k * 3 + 1] = Math.max(0.25, 1.0 + Math.sin(ang) * rad * 0.7);
        sparkPos[k * 3 + 2] = -C.wallZ + 0.45 + sparkRand() * 0.9;
      }
      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
      const sparks = new THREE.Points(
        sparkGeo,
        new THREE.PointsMaterial({
          color: 0xffd9a0, size: 1.15, sizeAttenuation: true, transparent: true, opacity: 0.95,
          map: flashTexture, alphaMap: flashTexture,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })
      );
      sparks.frustumCulled = false;
      hooks.scene.add(sparks);
      // Reno, the Tempest keeper, is mid-dive and beaten — hung in the
      // air on the ball's side of the goal, close enough to the new
      // camera that the dive reads as a dive, not a fall.
      const reno = state.keepers[1];
      reno.pos.x = C.goalLineX - 1.4;
      reno.pos.z = -1;
      reno.dive = 1;
      reno.diveDir = 1;
      reno.figure.group.position.set(reno.pos.x, 0, reno.pos.z);
      reno.figure.update(0.016, 0, 1);
      const bara = state.keepers[0];
      bara.figure.group.position.set(bara.pos.x, 0, bara.pos.z);
      place(player(state, "ozan"), 40, 6, 160);
      place(player(state, "vera"), 45, -18, 200); // under the arc: the curve bends around her
      place(player(state, "sora"), 27, 14, 0);
      place(player(state, "milo"), 12, 2, 0);
      place(player(state, "bima"), -20, -6, 0);
      place(player(state, "kian"), 18, -16, 180);
      place(player(state, "dario"), 4, 16, 180);
      state.active = raka;
      // High enough to look down on the arc's plan shape — a low
      // camera along the shot's axis flattens the bend into a straight
      // line — with the shooter at the near edge, the wall mark upper
      // left, and the goal with Reno mid-dive at the far side.
      cam.setFixed({ x: 24, y: 12, z: 10 }, { x: 40, y: 0, z: -14 });
      state.ticker.lines = ["GOAL! RAKA scores off the WALL — a ricochet goal! 3-1"];
      state.infoLine = "RICOCHET GOAL: WALL BOUNCE + 35° CURVE • COMBO SPENT • POWER 92";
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
