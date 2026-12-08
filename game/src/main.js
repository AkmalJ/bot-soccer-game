// main.js — the match engine. It builds the arena and the players,
// then runs the loop that ties every system together: your input on
// the live player (control follows the ball), the role brain moving
// everyone else, the Tempest carrier's decisions, the keepers, the
// ball's physics and ricochets, skills and the Blitz Meter, the clock
// and kickoffs, the cup, the camera, the HUD and the crowd. Actions
// (pass, shoot, tackle, skill) are defined here once and used by the
// person, the AI and the self-test alike.
(function () {
  "use strict";
  const B = window.Blitz;
  const C = B.CONFIG;

  // ---------- scene ----------
  const container = document.getElementById("scene");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(-66, 13, 0);
  camera.lookAt(20, 0, 0);
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const random = B.makeRandom(B.seedFromAddress());
  const stadium = B.buildStadium(scene, random);
  const ballView = B.makeBall();
  scene.add(ballView.group);
  scene.add(ballView.trail);
  scene.add(ballView.embers);
  scene.add(ballView.trailGlow);

  // ---------- goal confetti (v18) ----------
  // A burst of team-coloured paper at the goal mouth when a goal
  // lands, living exactly as long as the goal pause: it pops up,
  // gravity pulls it down, and it fades out with the phase.
  const CONFETTI_COUNT = 120;
  const confettiPos = new Float32Array(CONFETTI_COUNT * 3);
  const confettiCol = new Float32Array(CONFETTI_COUNT * 3);
  const confettiVel = new Float32Array(CONFETTI_COUNT * 3);
  const confettiGeo = new THREE.BufferGeometry();
  confettiGeo.setAttribute("position", new THREE.BufferAttribute(confettiPos, 3));
  confettiGeo.setAttribute("color", new THREE.BufferAttribute(confettiCol, 3));
  const confettiMat = new THREE.PointsMaterial({ size: 0.38, vertexColors: true, transparent: true, opacity: 0 });
  const confetti = new THREE.Points(confettiGeo, confettiMat);
  confetti.visible = false;
  confetti.frustumCulled = false;
  scene.add(confetti);
  let confettiLife = 0;

  function burstConfetti(x, z, teamId) {
    const teamColor = new THREE.Color(teamId === "home" ? 0xd40f2a : 0x00a894);
    const gold = new THREE.Color(0xf2c14e);
    const white = new THREE.Color(0xffffff);
    const inward = -Math.sign(x || 1);
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      confettiPos[i * 3] = x + (Math.random() - 0.5) * 1.5;
      confettiPos[i * 3 + 1] = 2.2 + Math.random() * 2.8;
      confettiPos[i * 3 + 2] = z + (Math.random() - 0.5) * (C.goalWidth - 2);
      confettiVel[i * 3] = inward * (1 + Math.random() * 3.5);
      confettiVel[i * 3 + 1] = 1.5 + Math.random() * 3.5;
      confettiVel[i * 3 + 2] = (Math.random() - 0.5) * 3;
      const c = i % 3 === 0 ? gold : i % 3 === 1 ? white : teamColor;
      confettiCol[i * 3] = c.r;
      confettiCol[i * 3 + 1] = c.g;
      confettiCol[i * 3 + 2] = c.b;
    }
    confettiGeo.attributes.position.needsUpdate = true;
    confettiGeo.attributes.color.needsUpdate = true;
    confettiLife = C.goalCelebrationSeconds;
    confettiMat.opacity = 0.95;
    confetti.visible = true;
  }

  function updateConfetti(dt) {
    if (!confetti.visible) return;
    confettiLife -= dt;
    if (confettiLife <= 0) {
      confetti.visible = false;
      confettiMat.opacity = 0;
      return;
    }
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      confettiVel[i * 3 + 1] -= 5.5 * dt;
      confettiPos[i * 3] += confettiVel[i * 3] * dt;
      confettiPos[i * 3 + 1] += confettiVel[i * 3 + 1] * dt;
      confettiPos[i * 3 + 2] += confettiVel[i * 3 + 2] * dt;
      if (confettiPos[i * 3 + 1] < 0.06) {
        confettiPos[i * 3 + 1] = 0.06;
        confettiVel[i * 3 + 1] = 0;
      }
    }
    confettiGeo.attributes.position.needsUpdate = true;
    confettiMat.opacity = Math.min(0.95, confettiLife / 1.1);
  }

  // ---------- players ----------
  function makePlayer(team, rosterEntry, skinTone) {
    const figure = B.makePlayerFigure(team, rosterEntry, skinTone);
    scene.add(figure.group);
    return {
      roster: rosterEntry, team, figure,
      pos: { x: rosterEntry.spot.x, z: rosterEntry.spot.z },
      facing: team.id === "home" ? 0 : Math.PI,
      speedNow: 0, stamina: C.staminaMax,
      skillCd: 0, stunned: 0, tackleCd: 0,
      ghostUntil: -1, curveArmed: false, powerArmed: false,
      aiPassCd: 0,
      stats: { goals: 0, assists: 0, passes: 0, tackles: 0 },
    };
  }

  const players = [];
  const teamOf = { home: B.HOME_TEAM, away: B.AWAY_TEAM };
  for (const team of [B.HOME_TEAM, B.AWAY_TEAM]) {
    team.players.forEach((entry, i) => players.push(makePlayer(team, entry, team.skinTones[i])));
  }
  const keepers = [B.HOME_TEAM, B.AWAY_TEAM].map((team) => {
    const figure = B.makePlayerFigure(team, team.keeper, team.keeper.skinTone ?? team.skinTones[team.id === "home" ? 2 : 1]);
    scene.add(figure.group);
    return B.makeKeeper(team, team.keeper, figure);
  });

  // ---------- state ----------
  const state = {
    phase: "title", // title | play | goal | fulltime
    phaseTimer: 0,
    mode: "cup",
    clock: 0,
    score: { home: 0, away: 0 },
    players, keepers,
    ball: B.makeBallState(),
    active: null, captain: null,
    meter: B.makeBlazeMeter(),
    ticker: B.makeTicker(random),
    cup: B.makeCup(),
    difficulty: 1,
    lastScorer: null, lastScoringTeam: null, lastGoalRicochet: false, lastAssist: null, lastPasser: null,
    celebrants: null, // v18: scorer + 2 nearest teammates, set on a goal
    mvp: null, chargeShown: 0, infoLine: "", infoLock: false,
    freeze: false, pendingReturn: null, time: 0, setPiece: null,
  };
  state.captain = players.find((p) => p.roster.id === "raka");
  state.active = state.captain;

  // The captain's extra gold band, so he reads on the pitch as well.
  const captainRing = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.42, 28),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  captainRing.rotation.x = -Math.PI / 2;
  captainRing.position.y = 0.04;
  state.captain.figure.group.add(captainRing);

  const audio = B.makeAudio();
  const input = B.makeInput(window);
  const chaseCam = B.makeChaseCamera(camera);

  // ---------- movement ----------
  function movePlayer(p, tx, tz, maxSpeed, dt) {
    const dx = tx - p.pos.x;
    const dz = tz - p.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05 || p.stunned > 0) {
      p.speedNow = 0;
      return;
    }
    const speed = Math.min(maxSpeed, dist / Math.max(dt, 0.001));
    p.speedNow = speed;
    p.pos.x += (dx / dist) * speed * dt;
    p.pos.z += (dz / dist) * speed * dt;
    p.pos.x = Math.max(-C.wallX + 1.2, Math.min(C.wallX - 1.2, p.pos.x));
    p.pos.z = Math.max(-C.wallZ + 1.2, Math.min(C.wallZ - 1.2, p.pos.z));
    p.facing = Math.atan2(dz, dx);
  }

  function syncFigure(p, dt) {
    p.figure.group.position.set(p.pos.x, 0, p.pos.z);
    p.figure.group.rotation.y = Math.atan2(Math.cos(p.facing), Math.sin(p.facing));
    p.figure.update(dt, p.speedNow, 0);
    // The goal celebration (v18): the men in state.celebrants throw
    // their arms up for the whole goal pause.
    if (state.phase === "goal" && state.celebrants && state.celebrants.includes(p)) {
      p.figure.celebrate();
    }
    // A wall man jumping at a free-kick strike (free-kick.js sets
    // jumpT on him): a half-second hop over the figure's own bob.
    if (p.jumpT > 0) {
      const progress = 1 - p.jumpT / 0.45;
      p.figure.group.position.y += Math.sin(progress * Math.PI) * 0.55;
    }
    p.figure.marker.visible = p === state.active && state.phase === "play";
  }

  // ---------- actions ----------
  function attackDirOf(team) {
    return team.id === "home" ? 1 : -1;
  }

  function bestPassTarget(p) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of players) {
      if (mate.team !== p.team || mate === p) continue;
      const forward = (mate.pos.x - p.pos.x) * attackDirOf(p.team);
      let openness = Infinity;
      for (const foe of players) {
        if (foe.team === p.team) continue;
        openness = Math.min(openness, Math.hypot(foe.pos.x - mate.pos.x, foe.pos.z - mate.pos.z));
      }
      const dist = Math.hypot(mate.pos.x - p.pos.x, mate.pos.z - p.pos.z);
      const score = forward * 1.1 + openness * 1.5 - dist * 0.22;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return best;
  }

  function doPass(p, target) {
    if (!target || state.ball.holder !== p) return false;
    const lead = 0.35;
    const tx = target.pos.x, tz = target.pos.z;
    const dx = tx - p.pos.x, dz = tz - p.pos.z;
    const dist = Math.hypot(dx, dz) || 1;
    state.ball.holder = null;
    state.ball.receiver = target;
    state.ball.vel.x = (dx / dist) * C.passSpeed;
    state.ball.vel.z = (dz / dist) * C.passSpeed;
    state.ball.vel.y = 0;
    state.ball.pos.x = p.pos.x + (dx / dist) * 1.1;
    state.ball.pos.z = p.pos.z + (dz / dist) * 1.1;
    state.ball.shotBy = null;
    state.lastPasser = p;
    p.stats.passes += 1;
    p.facing = Math.atan2(dz, dx);
    audio.pass();
    B.pickActivePlayer(state);
    return true;
  }

  function doShoot(p, power, aimZ, events) {
    if (state.ball.holder !== p) return false;
    const dir = attackDirOf(p.team);
    const goalX = dir * C.goalLineX;
    const targetZ = (aimZ || 0) * (C.goalWidth / 2 - 1.2);
    const dx = goalX - p.pos.x;
    const dz = targetZ - p.pos.z;
    const dist = Math.hypot(dx, dz) || 1;
    const blaze = state.meter.spendOnShot(p.team.id);
    let speed = C.shotBaseSpeed + (power / 100) * (C.shotFullPowerSpeed - C.shotBaseSpeed);
    if (p.powerArmed) speed *= 1 + B.SKILLS[p.roster.skill].powerBoost;
    state.ball.holder = null;
    state.ball.receiver = null;
    state.ball.vel.x = (dx / dist) * speed;
    state.ball.vel.z = (dz / dist) * speed;
    state.ball.vel.y = 2 + power * 0.05;
    state.ball.pos.x = p.pos.x + (dx / dist) * 1.1;
    state.ball.pos.z = p.pos.z + (dz / dist) * 1.1;
    state.ball.shotBy = p;
    state.ball.blaze = blaze;
    state.ball.curve = 0;
    if (blaze) {
      state.ball.curve = (p.pos.z > 0 ? -1 : 1) * 26; // bends back toward the middle
      events.push({ type: "blazeShot", scorer: p.roster.name });
    } else if (p.curveArmed) {
      state.ball.curve = (p.pos.z > 0 ? -1 : 1) * 20;
    }
    p.curveArmed = false;
    p.powerArmed = false;
    ballView.setTrail(blaze);
    audio.kick();
    // A real chance — an on-target strike from range, or any
    // Blaze shot — and the stand gasps (audio-crowd.js).
    if (Math.abs(targetZ) <= C.goalWidth / 2 && (dist < 30 || blaze)) audio.gasp();
    return true;
  }

  function doTackle(p, events) {
    if (p.tackleCd > 0 || p.stunned > 0) return false;
    p.tackleCd = C.tackleCooldownSeconds;
    const holder = state.ball.holder;
    if (holder && holder.team !== p.team) {
      const d = Math.hypot(holder.pos.x - p.pos.x, holder.pos.z - p.pos.z);
      const ghosting = state.time < holder.ghostUntil;
      if (d <= C.tackleDistance + 0.7 && !ghosting) {
        // Contact. A challenge from the front or the side plays the
        // ball and wins it; one from behind the carrier's shoulder
        // line plays the man — a foul, and the carrier's team gets a
        // free kick where he went down (free-kick.js owns the rule).
        if (B.isFoulChallenge(p, holder)) {
          B.awardFreeKick(state, holder, p, events);
          return true;
        }
        state.ball.holder = p;
        state.meter.noteTurnover(holder.team.id);
        p.stats.tackles += 1;
        events.push({ type: "tackleWon", player: p.roster.name });
        B.pickActivePlayer(state);
        return true;
      }
    }
    return false;
  }

  function doSkill(p, events) {
    if (p.skillCd > 0 || p.stunned > 0) return false;
    const skill = B.SKILLS[p.roster.skill];
    if (!skill) return false;
    if (skill.kind === "shot") {
      if (state.ball.holder !== p) return false;
      if (skill.curveDegrees) p.curveArmed = true;
      if (skill.powerBoost) p.powerArmed = true;
    } else if (skill.kind === "dribble") {
      p.ghostUntil = state.time + skill.duration;
    } else if (skill.kind === "pass") {
      if (state.ball.holder !== p) return false;
      const target = bestPassTarget(p);
      if (!target) return false;
      let nearestFoe = null, nd = Infinity;
      for (const foe of players) {
        if (foe.team === p.team) continue;
        const d = Math.hypot(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z);
        if (d < nd) { nd = d; nearestFoe = foe; }
      }
      if (nearestFoe && nd < 6) nearestFoe.stunned = skill.stunSeconds;
      doPass(p, target);
      state.pendingReturn = { from: target, to: p, at: state.time + skill.returnDelay };
    } else if (skill.kind === "defend") {
      const holder = state.ball.holder;
      if (holder && holder.team !== p.team) {
        movePlayer(p, holder.pos.x, holder.pos.z, C.sprintSpeed * 1.6, 0.12);
        doTackle(p, events);
      } else if (holder === p) {
        doShoot(p, 68, 0, events); // the long clearance
      } else {
        movePlayer(p, state.ball.pos.x, state.ball.pos.z, C.sprintSpeed * 1.6, 0.12);
      }
    }
    p.skillCd = skill.cooldown;
    events.push({ type: "skillUsed", player: p.roster.name, skill: skill.name });
    return true;
  }

  const actions = { pass: doPass, shoot: doShoot, tackle: doTackle, skill: doSkill, bestPassTarget };

  // ---------- possession ----------
  function updatePossession(events) {
    const ball = state.ball;
    if (ball.holder) return;
    // The man a pass was aimed at can take it at full pace, and while
    // a pass is still travelling with purpose nobody else can pick
    // it off — an interception needs a pass that has nearly died.
    // A loose ball with no receiver can be collected once it slows.
    let best = null, bestDist = Infinity;
    const speed = B.ballSpeed(ball);
    for (const p of players) {
      if (p.stunned > 0) continue;
      const d = Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z);
      if (p === ball.receiver) {
        if (d < 1.9 && d < bestDist) { best = p; bestDist = d; }
      } else if (ball.receiver ? speed < 9 : speed < 17) {
        if (d < C.pickupDistance && d < bestDist) { best = p; bestDist = d; }
      }
    }
    if (!best) return;
    const wasReceiver = best === ball.receiver;
    const passingTeam = state.lastPasser ? state.lastPasser.team.id : null;
    ball.holder = best;
    ball.receiver = null;
    ball.blaze = false;
    ball.curve = 0;
    ballView.setTrail(false);
    if (wasReceiver && passingTeam === best.team.id) {
      const lit = state.meter.noteCompletedPass(best.team.id);
      if (lit) events.push({ type: "blazeLit", team: best.team.id });
    } else if (passingTeam && passingTeam !== best.team.id) {
      state.meter.noteTurnover(passingTeam);
    }
    B.pickActivePlayer(state);
  }

  // ---------- the person's player ----------
  function updateHuman(snap, dt, events) {
    const p = state.active;
    if (!p || p.team.id !== "home") return;
    // A pass is coming to the live player: until it arrives he runs
    // to meet it himself, unless the person steers him off that run.
    if (state.ball.receiver === p && snap.move.x === 0 && snap.move.z === 0) {
      movePlayer(p, state.ball.pos.x, state.ball.pos.z, C.walkSpeed * 1.15, dt);
      return;
    }
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const fwd = Math.atan2(camDir.x, camDir.z);
    const mx = snap.move.x, mz = snap.move.z;
    if (mx !== 0 || mz !== 0) {
      const ang = fwd + Math.atan2(-mx, -mz);
      const holding = state.ball.holder === p;
      let speed = holding ? C.dribbleSpeed : C.walkSpeed;
      if (snap.sprint && p.stamina > 1) {
        speed *= holding ? 1.3 : 1.5;
        p.stamina = Math.max(0, p.stamina - C.sprintDrainPerSecond * dt);
      } else {
        p.stamina = Math.min(C.staminaMax, p.stamina + C.staminaRecoverPerSecond * dt);
      }
      if (state.time < p.ghostUntil) speed *= 1 + B.SKILLS[p.roster.skill].paceBoost;
      movePlayer(p, p.pos.x + Math.sin(ang) * 4, p.pos.z + Math.cos(ang) * 4, speed, dt);
    } else {
      p.speedNow = 0;
      if (state.ball.holder === p) {
        p.facing = Math.atan2(0 - p.pos.z, C.goalLineX - p.pos.x);
      }
    }
    if (snap.pass && state.ball.holder === p) doPass(p, bestPassTarget(p));
    state.chargeShown = snap.charging && state.ball.holder === p ? snap.charge : 0;
    if (snap.shotReleased > 0 && state.ball.holder === p) {
      doShoot(p, Math.max(18, snap.shotReleased), snap.aimZ, events);
      state.chargeShown = 0;
    }
    if (snap.skill) doSkill(p, events);
    if (snap.switchOrTackle) {
      const result = B.requestSwitchOrTackle(state);
      if (result === "tackle") doTackle(state.active, events);
    }
  }

  // ---------- AI ----------
  function updateAI(dt, events) {
    const holder = state.ball.holder;
    for (const p of players) {
      if (p === state.active && p.team.id === "home") continue;
      if (holder === p && p.team.id === "away") {
        const order = B.decideAwayCarrier(state, p, dt, random);
        if (order.action === "pass") doPass(p, order.target);
        else if (order.action === "shoot") {
          if (p.skillCd <= 0 && B.SKILLS[p.roster.skill].kind === "shot" && random.chance(0.5)) doSkill(p, events);
          doShoot(p, order.power, order.aimZ, events);
        } else if (order.move) {
          movePlayer(p, order.move.x, order.move.z, order.move.speed, dt);
          p.facing = Math.atan2(order.move.z - p.pos.z, order.move.x - p.pos.x);
        }
        continue;
      }
      if (holder === p) continue; // the home carrier is the person's
      const want = B.desiredMove(state, p);
      if (want) movePlayer(p, want.x, want.z, want.speed, dt);
      // AI players use their skills and tackles on their own timers.
      if (p.team.id === "away") {
        const foe = state.ball.holder;
        if (foe && foe.team.id === "home") {
          const d = Math.hypot(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z);
          if (d < C.tackleDistance + 0.5) doTackle(p, events);
        }
        if (p.skillCd <= 0 && state.ball.holder === p) doSkill(p, events);
      }
    }
  }

  // ---------- match flow ----------
  const api = {
    startMatch(mode) {
      state.mode = mode;
      state.score.home = 0;
      state.score.away = 0;
      state.clock = 0;
      state.difficulty = mode === "cup" ? state.cup.difficulty() : 1;
      for (const p of players) {
        p.stats = { goals: 0, assists: 0, passes: 0, tackles: 0 };
        p.stamina = C.staminaMax;
        p.skillCd = 0;
      }
      state.meter.reset();
      state.setPiece = null;
      state.celebrants = null;
      state.phase = "play";
      chaseCam.mode = "chase";
      B.resetKickoff(state, "home");
      state.ticker.push(mode === "cup" ? `Neon Cup ${state.cup.roundName()} — kickoff at the Arena` : "Quick match — kickoff at the Arena");
      audio.start();
      audio.whistle(1);
      audio.startMatchMusic();
    },
    rematch() {
      api.startMatch(state.mode);
    },
    nextCup() {
      if (state.cup.advance()) api.startMatch("cup");
    },
  };

  function processEvents(events) {
    for (const event of events) {
      state.ticker.noteEvent(state, event);
      if (event.type === "wallBounce") {
        stadium.flashBounce(event.x, event.z);
        audio.wallBounce();
      } else if (event.type === "foul") {
        audio.whistle(2);
      } else if (event.type === "goal") {
        const scoringTeam = event.side > 0 ? "home" : "away";
        const scorer = state.ball.shotBy && state.ball.shotBy.team.id === scoringTeam
          ? state.ball.shotBy
          : players.find((p) => p.team.id === scoringTeam && p.roster.role === "ST");
        state.lastAssist = state.lastPasser && state.lastPasser.team.id === scoringTeam && state.lastPasser !== scorer
          ? state.lastPasser : null;
        state.lastScoringTeam = scoringTeam;
        B.registerGoal(state, scoringTeam, scorer, events);
        state.lastGoalRicochet = state.clock - state.ball.lastWallHitAt <= 2.5;
        chaseCam.mode = "goal";
        audio.goalRoar();
        // The celebration party (v18): the scorer and his two
        // nearest teammates converge on him and celebrate through
        // the goal pause; confetti pops at the goal mouth.
        if (scorer) {
          const mates = players
            .filter((p) => p.team.id === scoringTeam && p !== scorer)
            .sort((a, b) =>
              Math.hypot(a.pos.x - scorer.pos.x, a.pos.z - scorer.pos.z) -
              Math.hypot(b.pos.x - scorer.pos.x, b.pos.z - scorer.pos.z));
          state.celebrants = [scorer, mates[0], mates[1]].filter(Boolean);
          burstConfetti(event.side * C.goalLineX, state.ball.pos.z, scoringTeam);
        }
        ballView.setTrail(false);
        state.ball.blaze = false;
      } else if (event.type === "goalScored") {
        // registerGoal already pushed its bookkeeping; nothing extra.
      } else if (event.type === "fulltime") {
        let bestScore = -1;
        for (const p of players) {
          if (p.team.id !== "home") continue;
          const s = p.stats.goals * 3 + p.stats.assists * 2 + p.stats.passes * 0.1 + p.stats.tackles;
          if (s > bestScore) { bestScore = s; state.mvp = p; }
        }
        if (state.mode === "cup") {
          state.cup.recordResult(state.score.home > state.score.away, state.score.home, state.score.away);
        }
        chaseCam.mode = "wide";
        audio.whistle(3);
        audio.stopMatchMusic();
      } else if (event.type === "blazeLit") {
        audio.blazeReady();
      } else if (event.type === "kickoff") {
        chaseCam.mode = "chase";
        state.celebrants = null;
      }
    }
  }

  function updateInfoLine() {
    if (state.infoLock) return;
    if (state.phase === "setpiece" && state.setPiece) {
      state.infoLine = state.setPiece.teamId === "home"
        ? "FREE KICK — AIM WITH THE MOUSE • HOLD K, RELEASE TO STRIKE • A LIT BLAZE BENDS IT 35° AROUND THE WALL"
        : "FREE KICK AGAINST YOU — THE WALL IS SET • WIN THE SECOND BALL";
      return;
    }
    const m = state.meter;
    if (m.blazeReady.home) {
      state.infoLine = "BLAZE LIT — SHOOT NOW: THE BALL BENDS 35° WITH A FIRE TRAIL";
    } else if (m.passesInRow.home > 0) {
      state.infoLine = `PASSES ${m.passesInRow.home}/5 — ${C.passesPerBlaze - m.passesInRow.home} MORE LIGHT THE BLAZE SHOT`;
    } else if (state.ball.holder && state.ball.holder.team.id === "away") {
      state.infoLine = "DEFEND: YOU ARE THE MAN NEAREST THE BALL — SPACE SWITCHES, SPACE AGAIN TACKLES";
    } else {
      state.infoLine = "NO OUT OF BOUNDS — SHOTS BOUNCE OFF THE GLOWING WALLS AND STAY LIVE";
    }
  }

  // ---------- HUD ----------
  const hud = B.makeHud(document.getElementById("hud"), api);

  // Boot state: the dedicated title screen (title-screen.js) — an
  // intro lineup, not a kickoff shape. This must be set BEFORE the
  // staging hooks run, or it would wipe a staged frame; a staged
  // title frame re-poses the same scene for itself.
  B.resetKickoff(state, "home");
  state.phase = "title";
  if (B.setupTitleScene) B.setupTitleScene(state);

  // ---------- staging + self-test hooks ----------
  const hooks = { state, api, actions, chaseCam, ballView, scene, camera, renderer, stadium, audio };
  if (B.applyShot) B.applyShot(hooks);
  if (B.runMatchSimTest) B.runMatchSimTest(hooks);

  // ---------- the loop ----------
  let lastTime = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    state.time += dt;
    const events = [];

    if (!state.freeze) {
      const snap = input.snapshot(dt);
      if (state.phase === "title") {
        // Captain pick on 1-4 (key handler below); Enter starts the cup.
        if (snap.confirm) api.startMatch("cup");
        chaseCam.mode = "title";
      } else if (state.phase === "play") {
        updateHuman(snap, dt, events);
        // The self-test (?test=1) parks the AI so it can drive the
        // engine deterministically; a real match never sets this.
        if (!state.testMode) updateAI(dt, events);
        B.stepBall(state.ball, dt, state.clock, events);
        updatePossession(events);
        if (state.pendingReturn && state.time >= state.pendingReturn.at) {
          const { from, to } = state.pendingReturn;
          state.pendingReturn = null;
          if (state.ball.holder === from) doPass(from, to);
        }
        B.tickClock(state, dt, events);
      } else if (state.phase === "goal") {
        // The celebration: play is frozen, the clock file runs the
        // pause down and resets the kickoff when it lapses. The
        // scorer's party converges on him (v18); everyone else
        // stays put.
        B.tickClock(state, dt, events);
        if (state.celebrants && state.lastScorer) {
          const s = state.lastScorer;
          state.celebrants.forEach((p, i) => {
            if (p === s) {
              p.speedNow = 0;
              return;
            }
            const a = (i / state.celebrants.length) * Math.PI * 2 + 0.7;
            movePlayer(p, s.pos.x + Math.cos(a) * 2.4, s.pos.z + Math.sin(a) * 2.4, C.walkSpeed, dt);
          });
          for (const p of players) {
            if (!state.celebrants.includes(p)) p.speedNow = 0;
          }
        }
      } else if (state.phase === "setpiece") {
        // A free kick is being set: the ball is dead on the spot,
        // the wall forms and the taker aims (free-kick.js). The
        // clock, possession and ball physics all hold off until the
        // strike puts the ball back in play.
        B.updateFreeKick(state, dt, snap, events, { movePlayer, shoot: doShoot, random });
      }
      for (const p of players) {
        p.skillCd = Math.max(0, p.skillCd - dt);
        p.tackleCd = Math.max(0, p.tackleCd - dt);
        p.stunned = Math.max(0, p.stunned - dt);
        p.jumpT = Math.max(0, (p.jumpT || 0) - dt);
        if (p !== state.active || !input) {
          p.stamina = Math.min(C.staminaMax, p.stamina + C.staminaRecoverPerSecond * dt * 0.4);
        }
        syncFigure(p, dt);
      }
      // On the title screen the keepers stand in the lineup with
      // their teams; their goal-minding only runs once a match does.
      if (state.phase !== "title") {
        for (const keeper of keepers) B.updateKeeper(state, keeper, dt, events, random);
      }
      state.ticker.update(dt);
      processEvents(events);
      updateInfoLine();
      // The title loop (v18): on while the title screen is up, off
      // the moment a match starts. Both calls are idempotent, and
      // the audio module itself stays silent until the first
      // gesture unlocks the context.
      if (state.phase === "title") { audio.startTitleMusic(); audio.stopMatchMusic(); }
      else audio.stopTitleMusic();
    } else {
      // A staged frame: fully frozen, exactly as staged — including
      // the bounce mark's glow, which a live update would fade away.
      // A figure the staging wants mid-stride carries a stagedPose:
      // it is driven through the same update path live play uses —
      // the fake speed sets the swing, the held runPhase picks the
      // stride instant — with dt pinned to 0 so the pose cannot
      // drift between the staging and the capture. Live play never
      // sets stagedPose and never runs this branch.
      for (const p of players) {
        if (p.stagedPose) {
          p.figure.runPhase = p.stagedPose.phase;
          p.figure.update(0, p.stagedPose.speed, 0);
          if (p.stagedPose.armsUp) p.figure.celebrate();
          // A staged leap (the free-kick wall's jumping end man):
          // the figure's own update owns the bob, the staging adds
          // the height of the jump on top of it.
          if (p.stagedPose.jumpY) p.figure.group.position.y += p.stagedPose.jumpY;
        } else {
          p.figure.update(dt, 0, 0);
        }
      }
    }
    ballView.update(dt, state.ball.pos);
    updateConfetti(dt);
    chaseCam.update(state, dt);
    hud.update(state);
    renderer.render(scene, camera);
  }

  // Captain selection keys (title screen): 1-6 pick a Comet starter.
  window.addEventListener("keydown", (event) => {
    audio.start();
    if (state.phase !== "title") return;
    const idx = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].indexOf(event.code);
    if (idx >= 0) {
      const pick = players.filter((p) => p.team.id === "home")[idx];
      if (pick) {
        state.captain.figure.group.remove(captainRing);
        state.captain = pick;
        state.active = pick;
        pick.figure.group.add(captainRing);
        state.ticker.push(`${pick.roster.name} wears the captain's ring tonight`);
      }
    }
  });
  window.addEventListener("mousedown", () => audio.start());

  requestAnimationFrame(frame);

  window.BlitzArena = hooks;
})();
