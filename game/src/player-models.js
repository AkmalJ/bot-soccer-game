// player-models.js — the footballers: low, readable figures built from
// boxes and cylinders in team kits, with a swinging run cycle, a lean
// into the run, a soft blob shadow so they sit on the grass, a gold
// marker over the captain and a dive pose for the keepers.
(function () {
  "use strict";

  function makePlayerFigure(team, rosterEntry, skinTone) {
    const group = new THREE.Group();
    const kit = new THREE.MeshLambertMaterial({ color: team.kit });
    const trim = new THREE.MeshLambertMaterial({ color: team.kitTrim });
    const skin = new THREE.MeshLambertMaterial({ color: skinTone });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1d2230 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.5), kit);
    torso.position.y = 1.62;
    group.add(torso);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.22, 0.52), trim);
    stripe.position.y = 1.78;
    group.add(stripe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), skin);
    head.position.y = 2.42;
    group.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, 1.9), dark);
    hair.position.y = 2.47;
    group.add(hair);

    const makeLeg = (side) => {
      const leg = new THREE.Group();
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.62), dark);
      thigh.position.y = -0.31;
      leg.add(thigh);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.5), kit);
      sock.position.y = -0.82;
      leg.add(sock);
      // A trim ring at the top of the sock and a dark boot box at the
      // bottom: two cheap contrasts that make the legs read as kit,
      // not as plain cylinders, at screenshot distance.
      const sockTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.09), trim);
      sockTrim.position.y = -0.60;
      leg.add(sockTrim);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.44), dark);
      boot.position.set(0, -1.08, 0.07);
      leg.add(boot);
      leg.position.set(0.24 * side, 1.12, 0);
      group.add(leg);
      return leg;
    };
    const makeArm = (side) => {
      const arm = new THREE.Group();
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.78), skin);
      limb.position.y = -0.36;
      arm.add(limb);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.3), kit);
      sleeve.position.y = -0.13;
      arm.add(sleeve);
      arm.position.set(0.56 * side, 2.05, 0);
      group.add(arm);
      return arm;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // A flat dark ellipse under the boots reads as a shadow at speed.
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 16),
      new THREE.MeshBasicMaterial({ color: 0x06350f, transparent: true, opacity: 0.35 })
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
    tri.position.y = 3.25;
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
      group, marker, roster: rosterEntry, team,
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

  // The ball: a white sphere with hand-drawn dark panels, plus its own
  // blob shadow, and the fire trail a Blaze Shot leaves behind it.
  function makeBall() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    g.fillStyle = "#f7f9fb";
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#20242e";
    const spots = [[16, 16], [48, 40], [80, 14], [112, 42], [32, 56], [96, 58], [64, 26], [0, 44]];
    for (const [x, y] of spots) {
      g.beginPath();
      g.arc(x, y, 8, 0, Math.PI * 2);
      g.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(window.Blitz.CONFIG.ballRadius, 18, 14),
      new THREE.MeshLambertMaterial({ map: texture })
    );
    const group = new THREE.Group();
    group.add(ball);
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 14),
      new THREE.MeshBasicMaterial({ color: 0x06350f, transparent: true, opacity: 0.3 })
    );
    blob.rotation.x = -Math.PI / 2;
    group.add(blob);

    // Trail: the Blaze Shot's fire path. A THREE.Line is one pixel
    // wide and vanishes on a bright pitch, so the visible body of the
    // trail is a ribbon mesh — a triangle strip swept along the path,
    // half a metre wide, additive orange — backed by fat glowing
    // embers and a glow sprite riding at the ball's head.
    const trailMax = 26;
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 3), 3));
    const trail = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({ color: 0xff8c2e, transparent: true, opacity: 0.9 })
    );
    trail.visible = false;
    const embers = new THREE.Points(
      trailGeo,
      new THREE.PointsMaterial({ color: 0xffa63e, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.95 })
    );
    embers.visible = false;
    const trailGlow = new THREE.PointLight(0xff8c2e, 0, 16);

    // The ribbon: two vertices per path point, pushed out sideways in
    // the ground plane. It hangs off the trail line object, which sits
    // at the world origin, so its coordinates are world coordinates.
    const ribbonHalfWidth = 0.6; // a 1.2 m wide band of fire
    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailMax * 2 * 3), 3));
    const ribbonIndex = [];
    for (let i = 0; i < trailMax - 1; i++) {
      const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
      ribbonIndex.push(a, b, c, b, d, c);
    }
    ribbonGeo.setIndex(ribbonIndex);
    // Normal blending, not additive: additive fire washes out to
    // pale yellow on a bright green pitch, while a solid deep-orange
    // band keeps its contrast the whole way across the frame.
    const ribbon = new THREE.Mesh(
      ribbonGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff7a1e, transparent: true, opacity: 0.95,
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
    grad.addColorStop(0.35, "rgba(255,150,50,0.75)");
    grad.addColorStop(1, "rgba(255,110,30,0)");
    gg.fillStyle = grad;
    gg.fillRect(0, 0, 128, 128);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    // The embers share this soft round texture: untextured points
    // draw as hard squares, which read as confetti, not fire.
    embers.material.map = glowTexture;
    embers.material.alphaMap = glowTexture;
    embers.material.needsUpdate = true;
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
      group, ball, trail, embers, trailGlow, ribbon, glowSprite,
      trailPoints: [],
      trailFrozen: false, // a staged frame sets this: keep its points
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
        ball.position.y = window.Blitz.CONFIG.ballRadius + Math.max(0, pos.y || 0);
        ball.rotation.z -= dt * 4;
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
          // band runs perpendicular to the path's ground-plane heading.
          const rAttr = ribbon.geometry.getAttribute("position");
          const pts = this.trailPoints;
          for (let i = 0; i < trailMax; i++) {
            const p = pts[Math.min(i, pts.length - 1)] || pos;
            const q = pts[Math.min(i + 1, pts.length - 1)] || p;
            let dx = p.x - q.x;
            let dz = p.z - q.z;
            const len = Math.hypot(dx, dz) || 1;
            dx /= len;
            dz /= len;
            const px = -dz * ribbonHalfWidth;
            const pz = dx * ribbonHalfWidth;
            rAttr.setXYZ(i * 2, p.x + px, p.y, p.z + pz);
            rAttr.setXYZ(i * 2 + 1, p.x - px, p.y, p.z - pz);
          }
          rAttr.needsUpdate = true;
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
