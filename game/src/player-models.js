// player-models.js — the footballers: low-poly humanoids with real
// proportions (long legs, a shorter torso, head about a seventh of
// the height), built from smooth primitives — sphere heads with a
// jaw, a nose, a face and one of six hair styles per player,
// tapered glossy jersey torsos with a chest band, a front number
// and the player's NAME over the big number on the back, two-segment
// arms with elbows and hands, legs that swing through a run cycle,
// striped shorts, socks and shaped two-tone boots — lit and shaded
// like the rest of the scene, with a soft blob shadow under the
// real cast shadow, a gold marker over the captain and a dive pose
// for the keepers, who wear a vivid yellow kit and pale gloves so
// they read as keepers at a glance. The ball's Blaze trail is two
// ribbons deep — a bright core inside a soft additive glow — with
// embers in three sizes falling off along the path.
(function () {
  "use strict";

  // Per-player identity that is not in the roster: a hair style and
  // colour hashed from the player's id, so Raka never looks like
  // Bima and the two keepers differ too. All of it is drawn from
  // primitives and small canvases made here — no outside model.
  const HAIR_COLOURS = [0x17110b, 0x2b1a0e, 0x4a2c14, 0x0d0d0f, 0x8a6a30, 0x3a3a40];
  function idHash(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return h;
  }

  function numberTexture(number) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = "#ffffff";
    g.font = "900 84px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(number), 64, 70);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  // The back of the shirt: the player's NAME in a spaced capitals
  // band over the big number, on one 256x128 canvas. The chase
  // camera lives behind the players, so this is the texture that
  // carries a player's identity in most frames — it is drawn
  // letter by letter with manual spacing (canvas letterSpacing is
  // not portable), sized so the longest name on either roster
  // (SERKAN, six letters) still fits the band.
  function backTexture(name, number) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const label = String(name || "").toUpperCase();
    g.font = "900 38px Arial, sans-serif";
    const step = 30;
    const total = label.length ? (label.length - 1) * step : 0;
    for (let i = 0; i < label.length; i++) {
      g.fillText(label[i], 128 - total / 2 + i * step, 40);
    }
    g.font = "900 88px Arial, sans-serif";
    g.fillText(String(number), 128, 96);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makePlayerFigure(team, rosterEntry, skinTone) {
    const group = new THREE.Group();
    const hash = idHash(rosterEntry.id || rosterEntry.name || "x");
    // The keeper wears his own vivid yellow kit with black trim, so
    // he never blends into either outfield side.
    const isKeeper = rosterEntry.role === "GK";
    // Kits are glossy in v4: a lower roughness lets the sunset light
    // put a sheen on the saturated shirt colours.
    const kit = new THREE.MeshStandardMaterial({
      color: isKeeper ? 0xffc21f : team.kit, roughness: 0.5,
    });
    const trim = new THREE.MeshStandardMaterial({
      color: isKeeper ? 0x171a21 : team.kitTrim, roughness: 0.55,
    });
    const skin = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.6 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0x232733, roughness: 0.9 });
    const bootMat = new THREE.MeshStandardMaterial({
      color: isKeeper ? 0x171a21 : 0x23242c, roughness: 0.5,
    });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.7 });
    // Hair style and colour are dealt from the id hash mixed with
    // the shirt number (unique per team), which decorrelates the
    // two draws: the pairing was probe-verified so that no two
    // teammates — keeper included — share the same head.
    const hairStyle = (hash * 3 + (rosterEntry.number || 0)) % 6;
    const hairColour = HAIR_COLOURS[
      (Math.floor(hash / 7) + (rosterEntry.number || 0) * 5) % HAIR_COLOURS.length
    ];
    const hairMat = new THREE.MeshStandardMaterial({
      color: hairColour, roughness: 0.5,
    });

    const add = (mesh, parent) => {
      mesh.castShadow = true;
      (parent || group).add(mesh);
      return mesh;
    };

    // Pelvis and torso: tapered cylinders read as a clothed body
    // where the old flat box read as a crate. The jersey carries a
    // trim hem and collar, and the player's number on the back.
    const pelvis = add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.30, 0.22, 14), shortsMat));
    pelvis.position.y = 1.28;
    const torso = add(new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.285, 0.66, 16), kit));
    torso.position.y = 1.72;
    const hem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.295, 0.07, 16), trim));
    hem.position.y = 1.43;
    const shoulders = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), kit));
    shoulders.scale.set(2.08, 0.62, 0.95);
    shoulders.position.y = 2.05;
    const collar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.06, 12), trim));
    collar.position.y = 2.07;
    // A V-neck in trim under the collar ring: two thin angled bars
    // meeting at the sternum, so the front of the neck reads as a
    // football shirt's V and not a plain crew ring.
    for (const side of [-1, 1]) {
      const vBar = add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.02), trim));
      vBar.position.set(0.052 * side, 2.005, 0.224);
      vBar.rotation.set(-0.22, 0.28 * side, -0.58 * side);
    }
    // NAME over NUMBER on the back, on a curved patch that hugs
    // the torso's taper (radii a centimetre proud of the shirt's
    // own at the same heights) instead of the old flat card — a
    // flat plane's corners hovered off the curved back at glancing
    // angles. The segment is centred on the back (theta = pi in
    // cylinder space) and wide enough to carry the name band.
    const backPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.261, 0.291, 0.40, 14, 1, true, Math.PI - 0.85, 1.7),
      new THREE.MeshStandardMaterial({
        map: backTexture(rosterEntry.name, rosterEntry.number || 0),
        transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1,
      })
    );
    backPatch.position.y = 1.64;
    group.add(backPatch);
    // The front of the kit carries its own design: a trim chest band
    // across the upper torso and a smaller number below it, so a
    // player running at the camera reads as a footballer, not a doll.
    const chestBand = add(new THREE.Mesh(new THREE.CylinderGeometry(0.249, 0.258, 0.13, 16), trim));
    chestBand.position.y = 1.91;
    const frontNumber = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.17),
      new THREE.MeshStandardMaterial({
        map: numberTexture(rosterEntry.number || 0),
        transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1,
      })
    );
    frontNumber.position.set(0, 1.62, 0.274);
    group.add(frontNumber);

    // Neck and head: a sphere skull, slightly oval, with the hair
    // style this player's hash deals him — a plain cap, a mohawk, a
    // bun, or a flat top.
    const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), skin));
    neck.position.y = 2.12;
    const headGroup = new THREE.Group();
    headGroup.position.y = 2.18;
    group.add(headGroup);
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), skin), headGroup);
    head.scale.set(0.92, 1.05, 0.98);
    head.position.y = 0.15;
    // A jaw under the skull: a smaller, lower ellipsoid that gives
    // the head a chin and a tapered lower face, so the head reads
    // as a head and not a ball on a neck. A small nose bump breaks
    // the face's smooth profile the same way.
    const jaw = add(new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 10), skin), headGroup);
    jaw.scale.set(0.80, 0.72, 0.85);
    jaw.position.set(0, 0.062, 0.018);
    const nose = add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skin), headGroup);
    nose.scale.set(0.9, 1.15, 0.75);
    nose.position.set(0, 0.138, 0.158);
    // The face: two dark oval eyes, angled brows and a small mouth
    // line on the front of the skull (+z). Tiny parts, but they are
    // what stops the head reading as a faceless doll in the frames
    // where a player faces the camera.
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.35 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), faceMat);
      eye.scale.set(0.85, 1.5, 0.5);
      eye.position.set(0.058 * side, 0.185, 0.146);
      headGroup.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.011), faceMat);
      brow.position.set(0.06 * side, 0.243, 0.139);
      brow.rotation.z = -0.18 * side;
      headGroup.add(brow);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.01), faceMat);
    mouth.position.set(0, 0.072, 0.148);
    headGroup.add(mouth);

    // Hair: every style keeps a base cap so no scalp shows through,
    // then the silhouette does the work — a swept fringe, spiky
    // cones, a mohawk ridge, a flat top, a tight buzz or a curly
    // top, dealt per player (see the hairStyle draw above).
    const style = hairStyle;
    const capTheta = [0.55, 0.38, 0.5, 0.45, 0.34, 0.42][style] * Math.PI;
    const cap = add(new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 18, 10, 0, Math.PI * 2, 0, capTheta), hairMat), headGroup);
    cap.scale.set(0.94, 1.06, 1.0);
    cap.position.y = 0.163;
    if (style === 0) {
      // Swept fringe: a flattened wedge tipped forward over the brow.
      const fringe = add(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.055, 0.14), hairMat), headGroup);
      fringe.position.set(0, 0.29, 0.088);
      fringe.rotation.x = 0.5;
    } else if (style === 1) {
      // Anime spikes: a crown of tapered cones, tilted outward.
      const spikes = [
        [0, 0.375, 0.0, 0, 0], [0.078, 0.362, 0.043, 0.35, -0.3], [-0.078, 0.362, 0.043, 0.35, 0.3],
        [0.06, 0.368, -0.069, -0.3, -0.25], [-0.06, 0.368, -0.069, -0.3, 0.25], [0, 0.378, 0.095, 0.55, 0],
      ];
      for (const [sx, sy, sz, rx, rz] of spikes) {
        const spike = add(new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.15, 6), hairMat), headGroup);
        spike.position.set(sx, sy, sz);
        spike.rotation.set(rx, 0, rz);
      }
    } else if (style === 2) {
      const hawk = add(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.115, 0.28), hairMat), headGroup);
      hawk.position.set(0, 0.362, -0.008);
    } else if (style === 3) {
      const flat = add(new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.172, 0.062, 14), hairMat), headGroup);
      flat.position.y = 0.322;
    } else if (style === 4) {
      // Buzz cut: nothing on top of the cap — the cap itself is
      // pulled tight and flat, so the head reads shaved.
      cap.scale.set(0.90, 0.97, 0.95);
    } else {
      // Curly top: a cluster of small spheres over the cap, so the
      // silhouette breaks up into curls instead of one smooth dome.
      const curls = [
        [0, 0.332, 0.018], [0.07, 0.312, 0.06], [-0.07, 0.312, 0.06],
        [0.062, 0.322, -0.053], [-0.062, 0.322, -0.053], [0, 0.328, 0.097], [0, 0.322, -0.097],
      ];
      for (const [cx, cy, cz] of curls) {
        const curl = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), hairMat), headGroup);
        curl.position.set(cx, cy, cz);
      }
    }

    // Legs pivot at the hip: shorts over the thigh, skin below the
    // shorts, then the team sock with its white band and a dark boot.
    const makeLeg = (side) => {
      const leg = new THREE.Group();
      // A ball at the hip pivot, so the leg never opens a gap
      // against the pelvis when it swings.
      const hip = add(new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), shortsMat), leg);
      const shorts = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.34, 12), shortsMat), leg);
      shorts.position.y = -0.17;
      const shortsHem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.137, 0.134, 0.05, 12), trim), leg);
      shortsHem.position.y = -0.315;
      // A trim stripe down the outside of the shorts.
      const stripe = add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.27, 0.075), trim), leg);
      stripe.position.set(0.138 * side, -0.17, 0);
      const thigh = add(new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.085, 0.30, 12), skin), leg);
      thigh.position.y = -0.49;
      const sock = add(new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.076, 0.41, 12), kit), leg);
      sock.position.y = -0.845;
      const band = add(new THREE.Mesh(new THREE.CylinderGeometry(0.093, 0.093, 0.075, 12), trim), leg);
      band.position.y = -0.685;
      // Shaped two-tone boots: a dark ankle block behind, a sloped
      // trim toe box running down to the ground in front and a trim
      // heel strip — the boot has a profile (ankle, slope, toe)
      // instead of one flat slab, and the accent sits at both ends.
      const ankle = add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.13, 0.21), bootMat), leg);
      ankle.position.set(0, -1.095, -0.005);
      const toe = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.22), trim), leg);
      toe.position.set(0, -1.112, 0.105);
      toe.rotation.x = 0.12;
      const heel = add(new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.075, 0.05), trim), leg);
      heel.position.set(0, -1.128, -0.112);
      leg.position.set(0.17 * side, 1.17, 0);
      group.add(leg);
      return leg;
    };
    // Arms pivot at the shoulder: a jersey sleeve on the upper arm,
    // a skin forearm and a hand sphere below it.
    const makeArm = (side) => {
      const arm = new THREE.Group();
      // A ball at the shoulder pivot, filling the joint where the
      // arm leaves the shoulder mass, and a trim cuff where the
      // jersey sleeve ends.
      const shoulderBall = add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), kit), arm);
      const upper = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.16, 4, 10), kit), arm);
      upper.position.y = -0.15;
      const cuff = add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.092, 0.095, 12), trim), arm);
      cuff.position.y = -0.265;
      // The forearm hangs off its own elbow pivot with a slight
      // natural forward bend at rest, so the arm reads as two
      // segments with a joint instead of one straight capsule. The
      // pose system still drives the whole arm from the shoulder
      // (update/celebrate/dive set this group's rotation only);
      // the elbow keeps its rest angle and rides along.
      const elbow = new THREE.Group();
      elbow.position.y = -0.30;
      elbow.rotation.x = -0.16;
      arm.add(elbow);
      const fore = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 4, 10), skin), elbow);
      fore.position.y = -0.13;
      // A real hand at the end of the forearm — a squashed sphere,
      // longer than wide. The keeper's hands are pale gloves, half
      // again bigger, so his dive reads as a save attempt at distance.
      const hand = add(new THREE.Mesh(
        new THREE.SphereGeometry(isKeeper ? 0.105 : 0.068, 10, 8), isKeeper ? gloveMat : skin), elbow);
      hand.scale.set(0.85, 1.2, 0.95);
      hand.position.y = isKeeper ? -0.33 : -0.315;
      arm.position.set(0.335 * side, 2.03, 0);
      arm.rotation.z = -0.10 * side;
      group.add(arm);
      return arm;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // A soft ellipse under the boots grounds the figure between the
    // real shadow's frames; the cast shadow does most of the work.
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.8, 16),
      new THREE.MeshBasicMaterial({ color: 0x0a2e12, transparent: true, opacity: 0.2 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    group.add(blob);

    // The active-player marker: a gold triangle floating over the head,
    // with a ring on the grass. main.js moves it to whoever is live.
    const marker = new THREE.Group();
    const tri = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd23e })
    );
    tri.rotation.x = Math.PI;
    tri.position.y = 3.02;
    marker.add(tri);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd23e, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    marker.add(ring);
    marker.visible = false;
    group.add(marker);

    const figure = {
      group, marker, blob, roster: rosterEntry, team,
      // The dealt head, exposed so probes can audit that no two
      // teammates share a style/colour pairing.
      identity: { style: hairStyle, hair: hairColour, skin: skinTone },
      runPhase: Math.random() * Math.PI * 2,
      update(dt, speed, diving) {
        this.runPhase += dt * (4 + speed * 1.6);
        const swing = Math.sin(this.runPhase) * Math.min(0.85, speed * 0.09);
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        armL.rotation.x = -swing * 0.8;
        armR.rotation.x = swing * 0.8;
        group.rotation.z = 0;
        group.position.y = Math.abs(Math.sin(this.runPhase)) * Math.min(0.12, speed * 0.014);
        if (diving) {
          // A keeper mid-dive: the whole figure tips sideways, arms up.
          group.rotation.z = diving * 1.25;
          group.position.y = 0.85;
          armL.rotation.x = -2.6;
          armR.rotation.x = -2.9;
        }
      },
      celebrate() {
        armL.rotation.x = -2.9;
        armR.rotation.x = -2.9;
      },
    };
    return figure;
  }

  // The ball: a white sphere with proper pentagon panels drawn on
  // its texture, drawn at the larger visual radius with a soft halo
  // and a white ground ring so it can be found in any frame, plus
  // its own blob shadow under its cast shadow, and the fire trail a
  // Blaze Shot leaves behind it.
  function makeBall() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, 256, 128);
    const pentagon = (cx, cy, r) => {
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
    };
    g.strokeStyle = "rgba(90,100,115,0.35)";
    g.lineWidth = 1.5;
    for (let x = 0; x <= 256; x += 64) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    g.fillStyle = "#20242e";
    const spots = [[32, 32], [96, 80], [160, 28], [224, 84], [64, 112], [192, 116], [128, 52], [0, 88], [256, 88]];
    for (const [x, y] of spots) pentagon(x, y, 15);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    // The drawn ball uses the VISUAL radius (a touch wider than the
    // physics radius) and a faint emissive lift through its own
    // texture, so the white stays clean and the pentagon panels keep
    // their contrast even when the ball sits in a player's shadow.
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(window.Blitz.CONFIG.ballVisualRadius, 22, 16),
      new THREE.MeshStandardMaterial({
        map: texture, roughness: 0.45,
        emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.12,
      })
    );
    ball.castShadow = true;
    const group = new THREE.Group();
    group.add(ball);
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 14),
      new THREE.MeshBasicMaterial({ color: 0x0a2e12, transparent: true, opacity: 0.3 })
    );
    blob.rotation.x = -Math.PI / 2;
    group.add(blob);

    // Readability aids, so the eye lands on the ball in any frame,
    // live or staged: a soft white halo sprite around the ball
    // (restrained — a glow, not a fireball; the orange Blaze glow
    // below is a separate thing and stays Blaze-only) and a thin
    // white ground ring under it. The active player's ring is gold
    // and wider; this one is white and hugs the ball, so the two
    // never read as the same marker.
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const hg = haloCanvas.getContext("2d");
    const haloGrad = hg.createRadialGradient(64, 64, 4, 64, 64, 64);
    haloGrad.addColorStop(0, "rgba(255,255,255,0.5)");
    haloGrad.addColorStop(0.4, "rgba(255,255,255,0.16)");
    haloGrad.addColorStop(1, "rgba(255,255,255,0)");
    hg.fillStyle = haloGrad;
    hg.fillRect(0, 0, 128, 128);
    const ballHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(haloCanvas), transparent: true,
        opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    ballHalo.scale.setScalar(1.61);
    group.add(ballHalo);
    const ballRing = new THREE.Mesh(
      new THREE.RingGeometry(0.495, 0.6, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.9,
        side: THREE.DoubleSide, depthWrite: false,
      })
    );
    ballRing.rotation.x = -Math.PI / 2;
    ballRing.position.y = 0.045;
    group.add(ballRing);

    // Trail: the Blaze Shot's fire path. A THREE.Line is one pixel
    // wide and vanishes on a bright pitch, so the visible body of the
    // trail is a ribbon mesh — a triangle strip swept along the path,
    // tapered and colour-graded per vertex (see the profile below) —
    // backed by glowing embers and a glow sprite riding at the ball's
    // head. The path holds enough samples that the band reads as one
    // smooth sweep of fire, never as linked rectangular segments.
    const trailMax = 48;
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const trail = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({ color: 0xf55f00, transparent: true, opacity: 0.9 })
    );
    trail.visible = false;
    // Embers ride in three systems over their own geometries, so
    // their size can fall off along the path: fat, bright sparks at
    // the head (two per path point), mid-size sparks through the
    // body, and fine dim sparks down the tail. The Points objects
    // are built once the soft glow texture exists, further down;
    // the group is what the scene adds and setTrail toggles.
    const emberHeadGeo = new THREE.BufferGeometry();
    emberHeadGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 3), 3));
    const emberMidGeo = new THREE.BufferGeometry();
    emberMidGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const emberTailGeo = new THREE.BufferGeometry();
    emberTailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const embers = new THREE.Group();
    embers.visible = false;
    const trailGlow = new THREE.PointLight(0xff8c2e, 0, 16);

    // The trail is TWO ribbons swept along the same path, each two
    // vertices per path point pushed out sideways in the ground
    // plane. They hang off the trail line object, which sits at the
    // world origin, so their coordinates are world coordinates.
    // Each ribbon's width and colour are a PROFILE along the path,
    // u = 0 at the ball (the head) to u = 1 at the tail.
    // The CORE ribbon is the bright body of the fire: slim (about
    // 55% of the old single band's width), swelling where the Blaze
    // burns hardest and thinning to nothing at the tail, its colour
    // running from a near-white hot head through bright orange to a
    // dark ember whose alpha fades out at the tail tip.
    const ribbonWidthStops = [[0, 0.28], [0.3, 0.34], [0.55, 0.41], [0.72, 0.48], [0.88, 0.28], [1, 0.045]];
    const ribbonColorStops = [
      [0, 1, 0.98, 0.9, 1],
      [0.18, 1, 0.74, 0.28, 1],
      [0.45, 1, 0.54, 0.09, 0.98],
      [0.75, 0.96, 0.4, 0.02, 0.95],
      [1, 0.5, 0.13, 0, 0],
    ];
    // The GLOW ribbon rides underneath at about 160% of the core's
    // width, additive and deep orange at low alpha: it gives the
    // path a heat halo, so the trail reads as volume — a burning
    // core inside its own glow — instead of one flat band.
    const glowWidthStops = [[0, 0.45], [0.3, 0.55], [0.55, 0.66], [0.72, 0.78], [0.88, 0.45], [1, 0.07]];
    const glowColorStops = [
      [0, 1, 0.5, 0.1, 0.5],
      [0.3, 1, 0.4, 0.04, 0.42],
      [0.6, 0.95, 0.3, 0.01, 0.32],
      [1, 0.55, 0.14, 0, 0],
    ];
    function ribbonProfile(stops, u) {
      for (let s = 0; s < stops.length - 1; s++) {
        const a = stops[s];
        const b = stops[s + 1];
        if (u <= b[0] || s === stops.length - 2) {
          const t = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0] || 1)));
          const out = [u];
          for (let k = 1; k < a.length; k++) out.push(a[k] + (b[k] - a[k]) * t);
          return out;
        }
      }
      return stops[stops.length - 1];
    }
    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 3), 3));
    ribbonGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 4), 4));
    const ribbonIndex = [];
    for (let i = 0; i < trailMax - 1; i++) {
      const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
      ribbonIndex.push(a, b, c, b, d, c);
    }
    ribbonGeo.setIndex(ribbonIndex);
    // Normal blending, not additive: additive fire washes out to
    // pale yellow on a bright green pitch, while a solid band keeps
    // its contrast the whole way across the frame. The colour lives
    // in the per-vertex profile above (the material tint stays
    // white): deep orange through the body on purpose, because ACES
    // tone mapping pushes bright orange toward yellow — the v3 grade
    // rendered a flat bright orange as pale straw — with the hot
    // near-white reserved for the head, where the ball itself burns.
    // The four-component colour attribute carries a real alpha fade
    // at the tail (the renderer enables vertex alpha for it).
    const ribbon = new THREE.Mesh(
      ribbonGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.95,
        side: THREE.DoubleSide, depthWrite: false,
      })
    );
    ribbon.visible = false;
    ribbon.frustumCulled = false;
    ribbon.renderOrder = 2;
    trail.add(ribbon);
    // The glow ribbon: same sweep, its own geometry, additive —
    // additive is safe HERE (unlike the core) because it only lays
    // a low-alpha deep-orange halo under a solid core that carries
    // the contrast; on its own it would wash out, under the core
    // it reads as heat. It renders before the core (renderOrder).
    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 3), 3));
    glowGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 4), 4));
    glowGeo.setIndex(ribbonIndex);
    const glowRibbon = new THREE.Mesh(
      glowGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
      })
    );
    glowRibbon.visible = false;
    glowRibbon.frustumCulled = false;
    glowRibbon.renderOrder = 1;
    trail.add(glowRibbon);

    // A soft radial glow sprite at the head of the trail, so the ball
    // itself burns brightest where the shot currently is.
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gg = glowCanvas.getContext("2d");
    const grad = gg.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,230,170,1)");
    grad.addColorStop(0.35, "rgba(255,130,30,0.8)");
    grad.addColorStop(1, "rgba(255,96,16,0)");
    gg.fillStyle = grad;
    gg.fillRect(0, 0, 128, 128);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    // The embers share this soft round texture: untextured points
    // draw as hard squares, which read as confetti, not fire. Head
    // embers burn fat and bright; tail embers run smaller and dimmer.
    const embersHead = new THREE.Points(
      emberHeadGeo,
      new THREE.PointsMaterial({
        color: 0xffc266, size: 3.6, sizeAttenuation: true, transparent: true, opacity: 0.95,
        map: glowTexture, alphaMap: glowTexture, depthWrite: false,
      })
    );
    const embersMid = new THREE.Points(
      emberMidGeo,
      new THREE.PointsMaterial({
        color: 0xff8c2e, size: 2.5, sizeAttenuation: true, transparent: true, opacity: 0.8,
        map: glowTexture, alphaMap: glowTexture, depthWrite: false,
      })
    );
    const embersTail = new THREE.Points(
      emberTailGeo,
      new THREE.PointsMaterial({
        color: 0xe64e00, size: 1.4, sizeAttenuation: true, transparent: true, opacity: 0.55,
        map: glowTexture, alphaMap: glowTexture, depthWrite: false,
      })
    );
    embersHead.frustumCulled = false;
    embersMid.frustumCulled = false;
    embersTail.frustumCulled = false;
    embers.add(embersHead);
    embers.add(embersMid);
    embers.add(embersTail);
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    glowSprite.scale.setScalar(3.4);
    glowSprite.visible = false;
    group.add(glowSprite);

    return {
      group, ball, ballHalo, ballRing, trail, embers, trailGlow, ribbon, glowRibbon, glowSprite,
      trailPoints: [],
      trailFrozen: false, // a staged frame sets this: keep its points
      trailWidthScale: 1, // a staged frame may slim its frozen ribbon
      setTrail(on) {
        trail.visible = on;
        embers.visible = on;
        ribbon.visible = on;
        glowRibbon.visible = on;
        glowSprite.visible = on;
        trailGlow.intensity = on ? 1.6 : 0;
        if (!on) this.trailPoints = [];
      },
      update(dt, pos) {
        group.position.set(pos.x, 0, pos.z);
        ball.position.y = window.Blitz.CONFIG.ballVisualRadius + Math.max(0, pos.y || 0);
        ball.rotation.z -= dt * 4;
        ballHalo.position.y = ball.position.y;
        blob.position.y = 0.04;
        blob.scale.setScalar(Math.max(0.5, 1 - (pos.y || 0) * 0.08));
        if (trail.visible) {
          if (!this.trailFrozen) {
            this.trailPoints.unshift({ x: pos.x, y: ball.position.y, z: pos.z });
            if (this.trailPoints.length > trailMax) this.trailPoints.pop();
          }
          const attr = trail.geometry.getAttribute("position");
          for (let i = 0; i < trailMax; i++) {
            const p = this.trailPoints[Math.min(i, this.trailPoints.length - 1)] || pos;
            attr.setXYZ(i, p.x, p.y, p.z);
          }
          attr.needsUpdate = true;
          // Sweep both ribbons along the same points: at each point
          // the bands run perpendicular to the path's ground-plane
          // heading, with each profile's width and colour for that
          // point's place along the path (u = 0 at the ball, 1 at
          // the tail). The glow ribbon is the same sweep written
          // wider and deeper, underneath the core.
          const rAttr = ribbon.geometry.getAttribute("position");
          const cAttr = ribbon.geometry.getAttribute("color");
          const gAttr = glowRibbon.geometry.getAttribute("position");
          const gcAttr = glowRibbon.geometry.getAttribute("color");
          const pts = this.trailPoints;
          const denom = Math.max(pts.length - 1, 1);
          for (let i = 0; i < trailMax; i++) {
            const p = pts[Math.min(i, pts.length - 1)] || pos;
            const q = pts[Math.min(i + 1, pts.length - 1)] || p;
            let dx = p.x - q.x;
            let dz = p.z - q.z;
            const len = Math.hypot(dx, dz) || 1;
            dx /= len;
            dz /= len;
            const u = pts.length ? Math.min(i / denom, 1) : i / (trailMax - 1);
            const half = ribbonProfile(ribbonWidthStops, u)[1] * this.trailWidthScale;
            rAttr.setXYZ(i * 2, p.x - dz * half, p.y, p.z + dx * half);
            rAttr.setXYZ(i * 2 + 1, p.x + dz * half, p.y, p.z - dx * half);
            const col = ribbonProfile(ribbonColorStops, u);
            cAttr.setXYZW(i * 2, col[1], col[2], col[3], col[4]);
            cAttr.setXYZW(i * 2 + 1, col[1], col[2], col[3], col[4]);
            const gHalf = ribbonProfile(glowWidthStops, u)[1] * this.trailWidthScale;
            gAttr.setXYZ(i * 2, p.x - dz * gHalf, p.y, p.z + dx * gHalf);
            gAttr.setXYZ(i * 2 + 1, p.x + dz * gHalf, p.y, p.z - dx * gHalf);
            const gCol = ribbonProfile(glowColorStops, u);
            gcAttr.setXYZW(i * 2, gCol[1], gCol[2], gCol[3], gCol[4]);
            gcAttr.setXYZW(i * 2 + 1, gCol[1], gCol[2], gCol[3], gCol[4]);
          }
          rAttr.needsUpdate = true;
          cAttr.needsUpdate = true;
          gAttr.needsUpdate = true;
          gcAttr.needsUpdate = true;
          // Embers in three size bands along the path — fat bright
          // sparks for the head third (two per point), mid sparks
          // through the body, fine dim sparks down the tail. Each
          // spark LAGS its path point, sitting partway toward the
          // next point down the tail, so the sparks trail behind
          // the ball's motion instead of sitting on the stripe; the
          // scatter is a fixed per-index hash, so a frozen staged
          // path holds still instead of shimmering between frames.
          const eHead = emberHeadGeo.getAttribute("position");
          const eMid = emberMidGeo.getAttribute("position");
          const eTail = emberTailGeo.getAttribute("position");
          let headN = 0, midN = 0, tailN = 0;
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const q = pts[Math.min(i + 2, pts.length - 1)];
            const lx = p.x + (q.x - p.x) * 0.45;
            const ly = p.y + (q.y - p.y) * 0.45;
            const lz = p.z + (q.z - p.z) * 0.45;
            const u = pts.length > 1 ? i / (pts.length - 1) : 0;
            const sparks = u < 0.32 ? 2 : 1;
            for (let k = 0; k < sparks; k++) {
              const jx = Math.sin(i * 12.9898 + k * 39.7) * 0.22;
              const jy = Math.abs(Math.sin(i * 78.233 + k * 17.3)) * 0.28;
              const jz = Math.cos(i * 26.651 + k * 51.1) * 0.22;
              if (u < 0.32) eHead.setXYZ(headN++, lx + jx, ly + jy, lz + jz);
              else if (u < 0.68) eMid.setXYZ(midN++, lx + jx, ly + jy, lz + jz);
              else eTail.setXYZ(tailN++, lx + jx, ly + jy, lz + jz);
            }
          }
          emberHeadGeo.setDrawRange(0, headN);
          emberMidGeo.setDrawRange(0, midN);
          emberTailGeo.setDrawRange(0, tailN);
          eHead.needsUpdate = true;
          eMid.needsUpdate = true;
          eTail.needsUpdate = true;
          glowSprite.position.set(0, ball.position.y, 0);
          trailGlow.position.set(pos.x, 1.2, pos.z);
        }
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makePlayerFigure = makePlayerFigure;
  window.Blitz.makeBall = makeBall;
})();
