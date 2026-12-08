// player-models.js — the footballers: low-poly humanoids with real
// proportions (head about a sixth of the height), built from smooth
// primitives — sphere heads with a face and a spiky hair style per
// player, tapered glossy jersey torsos with a chest band, a front
// number and the big number on the back, articulated arms and legs
// that swing through a run cycle, striped shorts, socks and accent
// boots — lit and shaded like the rest of the scene, with a soft
// blob shadow under the real cast shadow, a gold marker over the
// captain and a dive pose for the keepers, who wear a vivid yellow
// kit and pale gloves so they read as keepers at a glance.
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
      color: isKeeper ? 0x171a21 : team.kitTrim, roughness: 0.5,
    });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf7f3e6, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({
      color: HAIR_COLOURS[hash % HAIR_COLOURS.length], roughness: 0.5,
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
    pelvis.position.y = 1.14;
    const torso = add(new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.285, 0.72, 16), kit));
    torso.position.y = 1.61;
    const hem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.295, 0.07, 16), trim));
    hem.position.y = 1.29;
    const shoulders = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), kit));
    shoulders.scale.set(2.08, 0.62, 0.95);
    shoulders.position.y = 1.97;
    const collar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.06, 12), trim));
    collar.position.y = 1.99;
    const number = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshStandardMaterial({
        map: numberTexture(rosterEntry.number || 0),
        transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1,
      })
    );
    number.position.set(0, 1.66, -0.272);
    number.rotation.y = Math.PI;
    group.add(number);
    // The front of the kit carries its own design: a trim chest band
    // across the upper torso and a smaller number below it, so a
    // player running at the camera reads as a footballer, not a doll.
    const chestBand = add(new THREE.Mesh(new THREE.CylinderGeometry(0.253, 0.26, 0.16, 16), trim));
    chestBand.position.y = 1.80;
    const frontNumber = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.17),
      new THREE.MeshStandardMaterial({
        map: numberTexture(rosterEntry.number || 0),
        transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1,
      })
    );
    frontNumber.position.set(0, 1.52, 0.272);
    group.add(frontNumber);

    // Neck and head: a sphere skull, slightly oval, with the hair
    // style this player's hash deals him — a plain cap, a mohawk, a
    // bun, or a flat top.
    const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), skin));
    neck.position.y = 2.06;
    const headGroup = new THREE.Group();
    headGroup.position.y = 2.10;
    group.add(headGroup);
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 14), skin), headGroup);
    head.scale.set(0.92, 1.05, 0.98);
    head.position.y = 0.16;
    // The face: two dark oval eyes, angled brows and a small mouth
    // line on the front of the skull (+z). Tiny parts, but they are
    // what stops the head reading as a faceless doll in the frames
    // where a player faces the camera.
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.35 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), faceMat);
      eye.scale.set(0.85, 1.5, 0.5);
      eye.position.set(0.068 * side, 0.20, 0.170);
      headGroup.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.013, 0.012), faceMat);
      brow.position.set(0.07 * side, 0.262, 0.163);
      brow.rotation.z = -0.18 * side;
      headGroup.add(brow);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.01, 0.01), faceMat);
    mouth.position.set(0, 0.085, 0.175);
    headGroup.add(mouth);

    // Hair: every style keeps a base cap so no scalp shows through,
    // then the silhouette does the work — spiky cones, a swept
    // fringe, a mohawk ridge or a flat top, dealt by the same hash.
    const style = hash % 4;
    const capTheta = [0.55, 0.38, 0.5, 0.45][style] * Math.PI;
    const cap = add(new THREE.Mesh(
      new THREE.SphereGeometry(0.203, 18, 10, 0, Math.PI * 2, 0, capTheta), hairMat), headGroup);
    cap.scale.set(0.94, 1.06, 1.0);
    cap.position.y = 0.175;
    if (style === 0) {
      // Swept fringe: a flattened wedge tipped forward over the brow.
      const fringe = add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.16), hairMat), headGroup);
      fringe.position.set(0, 0.315, 0.10);
      fringe.rotation.x = 0.5;
    } else if (style === 1) {
      // Anime spikes: a crown of tapered cones, tilted outward.
      const spikes = [
        [0, 0.42, 0.0, 0, 0], [0.09, 0.385, 0.05, 0.35, -0.3], [-0.09, 0.385, 0.05, 0.35, 0.3],
        [0.07, 0.39, -0.08, -0.3, -0.25], [-0.07, 0.39, -0.08, -0.3, 0.25], [0, 0.40, 0.11, 0.55, 0],
      ];
      for (const [sx, sy, sz, rx, rz] of spikes) {
        const spike = add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.17, 6), hairMat), headGroup);
        spike.position.set(sx, sy, sz);
        spike.rotation.set(rx, 0, rz);
      }
    } else if (style === 2) {
      const hawk = add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.32), hairMat), headGroup);
      hawk.position.set(0, 0.39, -0.01);
    } else {
      const flat = add(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.2, 0.07, 14), hairMat), headGroup);
      flat.position.y = 0.35;
    }

    // Legs pivot at the hip: shorts over the thigh, skin below the
    // shorts, then the team sock with its white band and a dark boot.
    const makeLeg = (side) => {
      const leg = new THREE.Group();
      // A ball at the hip pivot, so the leg never opens a gap
      // against the pelvis when it swings.
      const hip = add(new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), shortsMat), leg);
      const shorts = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.3, 12), shortsMat), leg);
      shorts.position.y = -0.15;
      const shortsHem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.137, 0.134, 0.05, 12), trim), leg);
      shortsHem.position.y = -0.275;
      // A trim stripe down the outside of the shorts.
      const stripe = add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.075), trim), leg);
      stripe.position.set(0.138 * side, -0.15, 0);
      const thigh = add(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.26, 12), skin), leg);
      thigh.position.y = -0.43;
      const sock = add(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.36, 12), kit), leg);
      sock.position.y = -0.74;
      const band = add(new THREE.Mesh(new THREE.CylinderGeometry(0.093, 0.093, 0.07, 12), trim), leg);
      band.position.y = -0.60;
      const boot = add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.4), bootMat), leg);
      boot.position.set(0, -0.97, 0.07);
      leg.position.set(0.17 * side, 1.03, 0);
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
      const upper = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.2, 4, 10), kit), arm);
      upper.position.y = -0.16;
      const cuff = add(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.09, 0.07, 12), trim), arm);
      cuff.position.y = -0.30;
      const fore = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 4, 10), skin), arm);
      fore.position.y = -0.44;
      // The keeper's hands are pale gloves, a third bigger than a
      // bare hand, so his dive reads as a save attempt at distance.
      const hand = add(new THREE.Mesh(
        new THREE.SphereGeometry(isKeeper ? 0.09 : 0.07, 10, 8), isKeeper ? gloveMat : skin), arm);
      hand.position.y = -0.61;
      arm.position.set(0.335 * side, 1.95, 0);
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
    tri.position.y = 2.98;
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
    // Embers ride in two systems over their own geometries: fat,
    // bright sparks along the head half of the path (the ball and
    // the curve's apex) and smaller, sparser ones down the tail. The
    // Points objects are built once the soft glow texture exists,
    // further down; the group is what the scene adds and setTrail
    // toggles.
    const emberHeadGeo = new THREE.BufferGeometry();
    emberHeadGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const emberTailGeo = new THREE.BufferGeometry();
    emberTailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const embers = new THREE.Group();
    embers.visible = false;
    const trailGlow = new THREE.PointLight(0xff8c2e, 0, 16);

    // The ribbon: two vertices per path point, pushed out sideways in
    // the ground plane. It hangs off the trail line object, which sits
    // at the world origin, so its coordinates are world coordinates.
    // Its width and colour are a PROFILE along the path, u = 0 at the
    // ball (the head) to u = 1 at the tail: the band swells where the
    // Blaze burns hardest — just off the wall bounce in a staged
    // ricochet, mid-body in live flight — and thins to nothing at the
    // tail, while the colour runs from a near-white hot core at the
    // head through bright and deep orange to a dark ember whose alpha
    // fades out entirely at the tail tip.
    const ribbonWidthStops = [[0, 0.5], [0.3, 0.62], [0.55, 0.75], [0.72, 0.88], [0.88, 0.5], [1, 0.08]];
    const ribbonColorStops = [
      [0, 1, 0.97, 0.88, 1],
      [0.18, 1, 0.66, 0.18, 1],
      [0.45, 1, 0.45, 0.05, 0.98],
      [0.75, 0.95, 0.33, 0.01, 0.95],
      [1, 0.5, 0.13, 0, 0],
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
    trail.add(ribbon);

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
        color: 0xffb347, size: 3.4, sizeAttenuation: true, transparent: true, opacity: 0.95,
        map: glowTexture, alphaMap: glowTexture, depthWrite: false,
      })
    );
    const embersTail = new THREE.Points(
      emberTailGeo,
      new THREE.PointsMaterial({
        color: 0xf55f00, size: 2.0, sizeAttenuation: true, transparent: true, opacity: 0.7,
        map: glowTexture, alphaMap: glowTexture, depthWrite: false,
      })
    );
    embersHead.frustumCulled = false;
    embersTail.frustumCulled = false;
    embers.add(embersHead);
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
      group, ball, ballHalo, ballRing, trail, embers, trailGlow, ribbon, glowSprite,
      trailPoints: [],
      trailFrozen: false, // a staged frame sets this: keep its points
      trailWidthScale: 1, // a staged frame may slim its frozen ribbon
      setTrail(on) {
        trail.visible = on;
        embers.visible = on;
        ribbon.visible = on;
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
          // Sweep the ribbon along the same points: at each point the
          // band runs perpendicular to the path's ground-plane heading,
          // with the profile's width and colour for that point's place
          // along the path (u = 0 at the ball, 1 at the tail).
          const rAttr = ribbon.geometry.getAttribute("position");
          const cAttr = ribbon.geometry.getAttribute("color");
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
            const px = -dz * half;
            const pz = dx * half;
            rAttr.setXYZ(i * 2, p.x + px, p.y, p.z + pz);
            rAttr.setXYZ(i * 2 + 1, p.x - px, p.y, p.z - pz);
            const col = ribbonProfile(ribbonColorStops, u);
            cAttr.setXYZW(i * 2, col[1], col[2], col[3], col[4]);
            cAttr.setXYZW(i * 2 + 1, col[1], col[2], col[3], col[4]);
          }
          rAttr.needsUpdate = true;
          cAttr.needsUpdate = true;
          // Embers: the head system takes the first 55% of the path
          // (the ball and the curve's apex — dense, fat sparks), the
          // tail system the rest (sparse, small). Each spark sits at a
          // fixed per-index scatter, so a frozen staged path holds
          // still instead of shimmering between frames.
          const headCount = Math.ceil(pts.length * 0.55);
          const eHead = emberHeadGeo.getAttribute("position");
          const eTail = emberTailGeo.getAttribute("position");
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const jx = Math.sin(i * 12.9898) * 0.24;
            const jy = Math.abs(Math.sin(i * 78.233)) * 0.3;
            const jz = Math.cos(i * 26.651) * 0.24;
            if (i < headCount) eHead.setXYZ(i, p.x + jx, p.y + jy, p.z + jz);
            else eTail.setXYZ(i - headCount, p.x + jx, p.y + jy, p.z + jz);
          }
          emberHeadGeo.setDrawRange(0, headCount);
          emberTailGeo.setDrawRange(0, pts.length - headCount);
          eHead.needsUpdate = true;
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
