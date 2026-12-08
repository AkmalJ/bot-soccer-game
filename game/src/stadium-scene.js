// stadium-scene.js — the rooftop arena itself: a striped pitch with
// painted areas, two goals with nets, glowing ricochet walls, stands of
// crowd on all four sides, sponsor banners, floodlight pylons, and the
// coastal city at sunset behind it all (skyline, sea, a low sun).
// Everything is built from Three.js geometry and canvas textures made
// here, so the game loads no image from anywhere else.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function canvasTexture(width, height, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"), width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    return texture;
  }

  // The pitch: mowing stripes, a border apron, and every line a real
  // pitch carries — halfway, centre circle, boxes, spots and arcs.
  function pitchTexture() {
    return canvasTexture(1024, 640, (g, w, h) => {
      const stripeW = w / 12;
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 ? "#2e9e4f" : "#35b558";
        g.fillRect(i * stripeW, 0, stripeW, h);
      }
      // No real pitch is two flat greens: each mowing stripe gets its
      // own slight tint shift, then a seeded speckle of light and dark
      // flecks and a few worn patches go over the whole surface. The
      // seed is fixed, so every load paints the same grass. The white
      // lines are drawn after this, so they stay crisp on top.
      const rnd = window.Blitz.makeRandom(20261208);
      for (let i = 0; i < 12; i++) {
        const lift = rnd.range(-7, 9);
        g.fillStyle = lift >= 0
          ? `rgba(255,255,220,${(lift / 255).toFixed(3)})`
          : `rgba(6,40,14,${(-lift / 255).toFixed(3)})`;
        g.fillRect(i * stripeW, 0, stripeW, h);
      }
      for (let i = 0; i < 5200; i++) {
        const light = rnd.chance(0.5);
        g.fillStyle = light
          ? `rgba(230,255,215,${rnd.range(0.04, 0.11).toFixed(3)})`
          : `rgba(8,45,16,${rnd.range(0.04, 0.12).toFixed(3)})`;
        g.fillRect(rnd.next() * w, rnd.next() * h, rnd.range(1.5, 3.5), rnd.range(1.5, 3.5));
      }
      for (let i = 0; i < 14; i++) {
        const x = rnd.next() * w;
        const y = rnd.next() * h;
        const r = rnd.range(18, 52);
        const patch = g.createRadialGradient(x, y, 2, x, y, r);
        patch.addColorStop(0, `rgba(112,96,52,${rnd.range(0.05, 0.12).toFixed(3)})`);
        patch.addColorStop(1, "rgba(112,96,52,0)");
        g.fillStyle = patch;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      const sx = w / (C.pitchLength + 16);
      const sz = h / (C.pitchWidth + 16);
      const px = (x) => (x + (C.pitchLength + 16) / 2) * sx;
      const pz = (z) => (z + (C.pitchWidth + 16) / 2) * sz;
      g.strokeStyle = "rgba(255,255,255,0.92)";
      g.lineWidth = 3;
      g.strokeRect(px(-C.pitchLength / 2), pz(-C.pitchWidth / 2), C.pitchLength * sx, C.pitchWidth * sz);
      g.beginPath(); g.moveTo(px(0), pz(-C.pitchWidth / 2)); g.lineTo(px(0), pz(C.pitchWidth / 2)); g.stroke();
      g.beginPath(); g.arc(px(0), pz(0), 9.15 * sx, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(px(0), pz(0), 4, 0, Math.PI * 2); g.fill();
      for (const side of [-1, 1]) {
        const gx = side * (C.pitchLength / 2);
        g.strokeRect(px(Math.min(gx, gx - side * 16.5)), pz(-20.2), 16.5 * sx, 40.4 * sz);
        g.strokeRect(px(Math.min(gx, gx - side * 5.5)), pz(-9.2), 5.5 * sx, 18.4 * sz);
        g.beginPath(); g.arc(px(gx - side * 11), pz(0), 4, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function crowdTexture(base, fleck) {
    return canvasTexture(512, 128, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const rnd = window.Blitz.makeRandom(base.length * 977 + w);
      for (let i = 0; i < 4200; i++) {
        g.fillStyle = fleck[Math.floor(rnd.next() * fleck.length)];
        const s = rnd.range(2.5, 4.5);
        g.fillRect(rnd.next() * w, rnd.next() * h, s, s);
      }
    });
  }

  function bannerTexture(text, bg, fg) {
    return canvasTexture(1024, 96, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fg;
      g.font = "900 58px Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }

  function netTexture() {
    return canvasTexture(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.lineWidth = 2;
      for (let i = 0; i <= w; i += 16) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
      }
    });
  }

  function buildGoal(sign) {
    const goal = new THREE.Group();
    const postMat = new THREE.MeshBasicMaterial({ color: 0xf5f7fa });
    const post = (x, y, z, sx, sy, sz) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), postMat);
      mesh.position.set(x, y, z);
      goal.add(mesh);
    };
    const gx = sign * C.goalLineX;
    post(gx, 1.6, -C.goalWidth / 2, 0.35, 3.2, 0.35);
    post(gx, 1.6, C.goalWidth / 2, 0.35, 3.2, 0.35);
    post(gx, 3.2, 0, 0.35, 0.35, C.goalWidth + 0.35);
    const netMat = new THREE.MeshBasicMaterial({
      map: netTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false,
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(C.goalWidth, 3.2), netMat);
    back.position.set(gx + sign * C.goalDepth, 1.6, 0);
    back.rotation.y = Math.PI / 2;
    goal.add(back);
    for (const side of [-1, 1]) {
      const wallNet = new THREE.Mesh(new THREE.PlaneGeometry(C.goalDepth, 3.2), netMat);
      wallNet.position.set(gx + (sign * C.goalDepth) / 2, 1.6, side * (C.goalWidth / 2));
      goal.add(wallNet);
    }
    return goal;
  }

  function buildStadium(scene, random) {
    scene.background = new THREE.Color(0x38224f);
    scene.fog = new THREE.Fog(0x3a2350, 280, 640);

    const hemi = new THREE.HemisphereLight(0xffd9a0, 0x2a3c58, 1.12);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffb36b, 1.28);
    sun.position.set(-120, 70, -80);
    scene.add(sun);

    // The pitch slab and its apron.
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(C.pitchLength + 16, C.pitchWidth + 16),
      new THREE.MeshLambertMaterial({ map: pitchTexture() })
    );
    pitch.rotation.x = -Math.PI / 2;
    scene.add(pitch);
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 104),
      new THREE.MeshLambertMaterial({ color: 0x27324a })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.06;
    scene.add(apron);

    scene.add(buildGoal(1));
    scene.add(buildGoal(-1));

    // Ricochet walls: low translucent rails with a neon top edge. The
    // bounce marker is a glowing disc the physics moves to the last
    // wall the ball struck, fading over a second.
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x37e0c8, transparent: true, opacity: 0.16 });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x7dfce9 });
    const wallPieces = [];
    const addWall = (x, z, len, alongX) => {
      const geo = alongX ? new THREE.BoxGeometry(len, 1.5, 0.4) : new THREE.BoxGeometry(0.4, 1.5, len);
      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set(x, 0.75, z);
      scene.add(mesh);
      const edgeGeo = alongX ? new THREE.BoxGeometry(len, 0.18, 0.5) : new THREE.BoxGeometry(0.5, 0.18, len);
      const edge = new THREE.Mesh(edgeGeo, edgeMat);
      edge.position.set(x, 1.55, z);
      scene.add(edge);
      wallPieces.push(mesh);
    };
    addWall(0, -C.wallZ, C.wallX * 2, true);
    addWall(0, C.wallZ, C.wallX * 2, true);
    // End walls leave the goal mouth open.
    const endSegLen = C.wallZ - C.goalWidth / 2;
    for (const s of [-1, 1]) {
      addWall(s * C.wallX, -(C.goalWidth / 2 + endSegLen / 2), endSegLen, false);
      addWall(s * C.wallX, C.goalWidth / 2 + endSegLen / 2, endSegLen, false);
    }
    const bounceMark = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffcf4d, transparent: true, opacity: 0 })
    );
    scene.add(bounceMark);

    // Stands: four raked banks of crowd with banner boards in front.
    const flecks = ["#ffd23e", "#f2f5f7", "#ff7a59", "#7dfce9", "#e8b98d", "#34558b"];
    const stand = (x, z, rotY, len) => {
      const group = new THREE.Group();
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(len, 9, 10),
        new THREE.MeshLambertMaterial({ map: crowdTexture("#26314d", flecks) })
      );
      bank.position.y = 4.5;
      bank.rotation.x = 0.42;
      group.add(bank);
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      scene.add(group);
    };
    stand(0, -46, 0, 150);
    stand(0, 46, Math.PI, 150);
    stand(-72, 0, Math.PI / 2, 104);
    stand(72, 0, -Math.PI / 2, 104);

    const banners = [
      ["BLITZ ARENA", "#7a1020", "#ffd23e", 0, -40.6, 0],
      ["RICOCHET FOOTBALL", "#0b4f4a", "#7dfce9", 0, 40.6, Math.PI],
      ["CRIMSON COMETS", "#7a1020", "#ffffff", -66.5, 0, Math.PI / 2],
      ["TEAL TEMPEST", "#0b4f4a", "#ffffff", 66.5, 0, -Math.PI / 2],
    ];
    for (const [text, bg, fg, x, z, rotY] of banners) {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 4.3),
        new THREE.MeshBasicMaterial({ map: bannerTexture(text, bg, fg) })
      );
      board.position.set(x, 2.6, z);
      board.rotation.y = rotY;
      scene.add(board);
    }

    // Floodlight pylons at the corners.
    const pylonMat = new THREE.MeshLambertMaterial({ color: 0x39445c });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
    for (const px of [-62, 62]) {
      for (const pz of [-40, 40]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 26), pylonMat);
        pole.position.set(px, 13, pz);
        scene.add(pole);
        const head = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 0.8), lampMat);
        head.position.set(px, 26.5, pz);
        head.lookAt(0, 0, 0);
        scene.add(head);
        const light = new THREE.PointLight(0xffe9b8, 0.38, 160);
        light.position.set(px, 25, pz);
        scene.add(light);
      }
    }

    // The city and the sea behind the stands: dark towers with lit
    // windows, a band of water, and the sun going down over it.
    const cityMat = new THREE.MeshLambertMaterial({ color: 0x1c2440 });
    for (let i = 0; i < 26; i++) {
      const hgt = random.range(10, 34);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(random.range(6, 11), hgt, 6), cityMat);
      const angle = (i / 26) * Math.PI * 2;
      tower.position.set(Math.cos(angle) * random.range(120, 165), hgt / 2 - 1, Math.sin(angle) * random.range(95, 130));
      scene.add(tower);
    }
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 260),
      new THREE.MeshLambertMaterial({ color: 0x27506e })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -1.4, -215);
    scene.add(sea);
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(17, 32),
      new THREE.MeshBasicMaterial({ color: 0xff9c41 })
    );
    sunDisc.position.set(-150, 26, -235);
    scene.add(sunDisc);
    const sunGlow = new THREE.Mesh(
      new THREE.CircleGeometry(30, 32),
      new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.35 })
    );
    sunGlow.position.set(-150, 26, -236);
    scene.add(sunGlow);

    return {
      bounceMark,
      flashBounce(x, z) {
        bounceMark.position.set(x, 1.0, z);
        bounceMark.material.opacity = 0.95;
      },
      update(dt) {
        if (bounceMark.material.opacity > 0) {
          bounceMark.material.opacity = Math.max(0, bounceMark.material.opacity - dt * 0.9);
        }
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.buildStadium = buildStadium;
})();
