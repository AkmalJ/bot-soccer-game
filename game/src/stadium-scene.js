// stadium-scene.js — the rooftop arena itself: a lush-grass pitch
// with painted areas, two goals with nets, glowing ricochet walls,
// stands of crowd on all four sides, sponsor banners, floodlight
// pylons with a soft glow, and the coastal city at sunset behind it
// all — a bold gradient dusk sky, towers with lit windows, the sea,
// a low sun. Warm directional sunlight throws soft shadows across
// it, and a warm rim light from the far side lifts every figure off
// the grass. Everything is built from Three.js geometry and canvas
// textures made here, so the game loads no image from anywhere else.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function canvasTexture(width, height, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"), width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  // The pitch: mowing stripes in a lush, vivid grass green with a
  // strong light-dark swing between stripes, a fine grain over the
  // whole surface, worn patches where the play lives, and every line
  // a real pitch carries — halfway, centre circle, boxes, spots and
  // arcs — in a slightly off-white paint.
  function pitchTexture() {
    return canvasTexture(2048, 1280, (g, w, h) => {
      const stripeW = w / 12;
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 ? "#1c6b2d" : "#2f9440";
        g.fillRect(i * stripeW, 0, stripeW, h);
      }
      // No real pitch is two flat greens: each mowing stripe gets its
      // own slight tint shift, then a fine seeded grain of light and
      // dark flecks goes over the whole surface. The seed is fixed,
      // so every load paints the same grass. The white lines are
      // drawn after this, so they stay crisp on top.
      const rnd = window.Blitz.makeRandom(20261208);
      for (let i = 0; i < 12; i++) {
        const lift = rnd.range(-3, 4);
        g.fillStyle = lift >= 0
          ? `rgba(255,255,220,${(lift / 255).toFixed(3)})`
          : `rgba(6,40,14,${(-lift / 255).toFixed(3)})`;
        g.fillRect(i * stripeW, 0, stripeW, h);
      }
      for (let i = 0; i < 24000; i++) {
        const light = rnd.chance(0.5);
        g.fillStyle = light
          ? `rgba(205,255,175,${rnd.range(0.05, 0.12).toFixed(3)})`
          : `rgba(8,42,15,${rnd.range(0.07, 0.15).toFixed(3)})`;
        g.fillRect(rnd.next() * w, rnd.next() * h, rnd.range(1.5, 3.5), rnd.range(1.5, 3.5));
      }
      const sx = w / (C.pitchLength + 16);
      const sz = h / (C.pitchWidth + 16);
      const px = (x) => (x + (C.pitchLength + 16) / 2) * sx;
      const pz = (z) => (z + (C.pitchWidth + 16) / 2) * sz;
      const wear = (x, y, r, alpha) => {
        const patch = g.createRadialGradient(x, y, 2, x, y, r);
        patch.addColorStop(0, `rgba(112,96,52,${alpha})`);
        patch.addColorStop(1, "rgba(112,96,52,0)");
        g.fillStyle = patch;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      };
      for (let i = 0; i < 10; i++) {
        wear(rnd.next() * w, rnd.next() * h, rnd.range(30, 80), rnd.range(0.04, 0.09).toFixed(3));
      }
      // The ground wears where the game lives: the centre spot and
      // the two penalty spots.
      wear(px(0), pz(0), 110, 0.13);
      wear(px(-37), pz(0), 70, 0.08);
      wear(px(37), pz(0), 70, 0.08);
      g.strokeStyle = "rgba(255,255,255,0.98)";
      g.lineWidth = 6;
      g.strokeRect(px(-C.pitchLength / 2), pz(-C.pitchWidth / 2), C.pitchLength * sx, C.pitchWidth * sz);
      g.beginPath(); g.moveTo(px(0), pz(-C.pitchWidth / 2)); g.lineTo(px(0), pz(C.pitchWidth / 2)); g.stroke();
      g.beginPath(); g.arc(px(0), pz(0), 9.15 * sx, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(px(0), pz(0), 6, 0, Math.PI * 2); g.fill();
      for (const side of [-1, 1]) {
        const gx = side * (C.pitchLength / 2);
        g.strokeRect(px(Math.min(gx, gx - side * 16.5)), pz(-20.2), 16.5 * sx, 40.4 * sz);
        g.strokeRect(px(Math.min(gx, gx - side * 5.5)), pz(-9.2), 5.5 * sx, 18.4 * sz);
        g.beginPath(); g.arc(px(gx - side * 11), pz(0), 6, 0, Math.PI * 2); g.fill();
      }
    });
  }

  // The crowd: two packed tiers of people in a real crowd's mix of
  // shirt colours — crimson, teal, white, navy, yellow, skin tones
  // and darks — drawn in rows with per-dot size and brightness
  // variation, dark walkway lines every few rows, pale stairway
  // cuts at intervals, and a dark fascia band with a railing line
  // between the tiers. Edge to edge: no concrete shows through.
  function crowdTexture(base) {
    return canvasTexture(1024, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const rnd = window.Blitz.makeRandom(base.length * 977 + w);
      const palette = [
        "#e8e4da", "#f2ead8", "#d8d2c4", // whites / creams
        "#c22430", "#a01828", "#d84a52", // crimson shirts
        "#128a7a", "#0d6e62", "#2fbfa8", // teal shirts
        "#2a3f66", "#1d2c4a", "#41619e", // navy shirts
        "#e8b93c", "#d9a05a", // yellows
        "#d9a077", "#a06a42", "#7a4b28", "#f0c8a0", // skin tones
        "#23242c", "#34363e", "#4a4d55", // darks
        "#7fb0cc", "#9db1d8", // pale blues
      ];
      const weights = [3, 3, 2, 2.4, 1.8, 2, 2.2, 1.8, 2, 2, 1.6, 1.6, 1.2, 1.2, 1.6, 1.4, 1.2, 1.4, 2, 1.8, 1.4, 1.4, 1.4];
      const bag = [];
      palette.forEach((c, i) => { for (let k = 0; k < Math.round(weights[i] * 4); k++) bag.push(c); });
      const stairs = [128, 384, 640, 896];
      const tiers = [[6, 108], [150, 250]];
      for (const [y0, y1] of tiers) {
        for (let y = y0; y < y1; y += 7) {
          // Dark walkway line every sixth row.
          if (((y - y0) / 7) % 6 === 5) { g.fillStyle = "rgba(8,10,18,0.55)"; g.fillRect(0, y + 5, w, 2); }
          let x = -rnd.range(0, 4);
          while (x < w) {
            const onStair = stairs.some((sx) => x > sx - 6 && x < sx + 12);
            if (onStair && rnd.next() < 0.75) { x += rnd.range(5, 7); continue; }
            g.fillStyle = bag[Math.floor(rnd.next() * bag.length)];
            g.globalAlpha = rnd.range(0.82, 1);
            const dw = rnd.range(4.6, 6.4);
            const dh = rnd.range(4.4, 5.6) + (rnd.next() < 0.03 ? 2.6 : 0); // a few raised arms
            g.fillRect(x, y + rnd.range(-0.7, 0.7), dw, dh);
            if (rnd.next() < 0.3) { // brightness variation pass
              g.fillStyle = rnd.next() < 0.5 ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.16)";
              g.fillRect(x, y, dw, dh);
            }
            x += rnd.range(6.2, 7.6);
          }
        }
      }
      g.globalAlpha = 1;
      // Stairway cuts: pale vertical blocks through both tiers.
      g.fillStyle = "#39415e";
      for (const sx of stairs) { g.fillRect(sx, 4, 12, 106); g.fillRect(sx, 148, 12, 104); }
      g.fillStyle = "rgba(0,0,0,0.25)";
      for (const sx of stairs) { for (let y = 10; y < 250; y += 9) g.fillRect(sx, y, 12, 2); }
      // Fascia band between the tiers: dark panels, panel seams and
      // a pale railing line along its top edge.
      g.fillStyle = "#12182b";
      g.fillRect(0, 114, w, 30);
      g.fillStyle = "#e8ecf2";
      g.fillRect(0, 112, w, 2.5);
      g.fillStyle = "rgba(255,255,255,0.10)";
      for (let x = 0; x < w; x += 128) g.fillRect(x, 114, 2, 30);
      // Vertical banner strips in team colours hanging on the fascia.
      const stripCols = ["#c22430", "#128a7a"];
      for (let i = 0; i < 8; i++) {
        g.fillStyle = stripCols[i % 2];
        g.globalAlpha = 0.92;
        g.fillRect(56 + i * 128, 114, 16, 30);
        g.globalAlpha = 1;
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillRect(62 + i * 128, 120, 4, 18);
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
      g.strokeStyle = "rgba(255,255,255,0.5)";
      g.lineWidth = 1.5;
      for (let i = 0; i <= w; i += 11) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
      }
    });
  }

  // A tower facade: dark concrete with a scatter of lit windows,
  // warm and cool, so the skyline reads as a city at dusk.
  function facadeTexture() {
    return canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = "#161d33";
      g.fillRect(0, 0, w, h);
      const rnd = window.Blitz.makeRandom(977351);
      for (let y = 10; y < h - 8; y += 14) {
        for (let x = 8; x < w - 8; x += 16) {
          if (!rnd.chance(0.34)) continue;
          g.fillStyle = rnd.chance(0.75)
            ? `rgba(255,217,160,${rnd.range(0.5, 0.95).toFixed(2)})`
            : `rgba(188,211,255,${rnd.range(0.4, 0.8).toFixed(2)})`;
          g.fillRect(x, y, 7, 8);
        }
      }
    });
  }

  // The dusk sky: a vertical gradient painted once on a tall canvas
  // and wrapped around the scene on a back-side sphere — deep purple
  // up high, a warm orange horizon where the sun goes down.
  function skyTexture() {
    return canvasTexture(32, 512, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#180e2c");
      grad.addColorStop(0.45, "#3a1a58");
      grad.addColorStop(0.68, "#7c2349");
      grad.addColorStop(0.84, "#d95f16");
      grad.addColorStop(0.94, "#f59e38");
      grad.addColorStop(1, "#ffb53e");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
  }

  function glowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,240,200,0.9)");
    grad.addColorStop(0.4, "rgba(255,220,150,0.35)");
    grad.addColorStop(1, "rgba(255,210,130,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }

  // A tube stretched between two points, for goal frames and
  // stanchions: the cylinder is centred on the midpoint and aimed
  // along the line, so any two corners can be joined cleanly.
  function tubeBetween(a, b, radius, mat) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    return mesh;
  }

  // One patch of net: a grid of points laid out by pointAt(u, v),
  // with the net texture tiled by the uv scale so the mesh cells
  // stay the same real-world size on every face of the goal.
  function netPatch(cols, rows, pointAt, cellsX, cellsY, baseTex) {
    const positions = [];
    const uvs = [];
    const index = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const p = pointAt(i / cols, j / rows);
        positions.push(p.x, p.y, p.z);
        uvs.push((i / cols) * cellsX, (j / rows) * cellsY);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
        index.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const tex = baseTex.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    }));
  }

  // A goal built like a real stadium goal: round tube posts and
  // crossbar in glossy white with a sphere at each top corner so
  // the joint reads as one welded frame, angled back stanchions
  // running down to a ground frame behind the line, and a fine
  // net that drapes down the slope and sags a little in the
  // middle instead of hanging as three flat planes. The mouth
  // keeps the old frame's inner edges, so no staged read changes.
  function buildGoal(sign) {
    const goal = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf5f7f9, roughness: 0.32 });
    const gx = sign * C.goalLineX;
    const half = C.goalWidth / 2;
    const depth = C.goalDepth;
    const barY = 3.14;
    const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const side of [-1, 1]) {
      goal.add(tubeBetween(v3(gx, 0, side * half), v3(gx, barY, side * half), 0.11, postMat));
      const corner = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), postMat);
      corner.position.set(gx, barY, side * half);
      corner.castShadow = true;
      goal.add(corner);
      goal.add(tubeBetween(v3(gx, barY, side * half), v3(gx + sign * depth, 0.06, side * half), 0.055, postMat));
      goal.add(tubeBetween(v3(gx, 0.06, side * half), v3(gx + sign * depth, 0.06, side * half), 0.05, postMat));
    }
    goal.add(tubeBetween(v3(gx, barY, -half), v3(gx, barY, half), 0.11, postMat));
    goal.add(tubeBetween(v3(gx + sign * depth, 0.06, -half), v3(gx + sign * depth, 0.06, half), 0.05, postMat));

    const baseTex = netTexture();
    // The back net: hung from the crossbar, draped down the
    // stanchion slope to the ground frame, bellied away from the
    // pitch in the middle where a caught ball would push it.
    goal.add(netPatch(16, 10, (u, v) => {
      const sag = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.35;
      return v3(
        gx + sign * (depth * v + sag),
        barY * (1 - v) + 0.02,
        -half + u * C.goalWidth
      );
    }, 2.7, 1.1, baseTex));
    // The side nets: full height at the mouth, sloping away to
    // nothing at the back, bellied a touch toward the middle.
    for (const side of [-1, 1]) {
      goal.add(netPatch(10, 8, (u, v) => {
        const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.18;
        return v3(
          gx + sign * depth * u,
          barY * (1 - u) * v + 0.02,
          side * (half - belly)
        );
      }, 0.8, 0.65, baseTex));
    }
    return goal;
  }

  function buildStadium(scene, random) {
    scene.background = new THREE.Color(0x221338);
    scene.fog = new THREE.Fog(0x2e1a3e, 300, 700);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(760, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false })
    );
    scene.add(sky);

    // v10 shadow pass: the hemisphere fill lifts a touch (0.7 -> 0.85)
    // so shadow cores read lighter while the lit frame keeps the v5
    // grade — shadowed ground takes proportionally more of its light
    // from this fill than sunlit ground does.
    const hemi = new THREE.HemisphereLight(0xffd9a8, 0x2a3648, 0.85);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffa245, 1.55);
    // Same warm colour and the same azimuth as the v3-v9 sun, but the
    // elevation roughly doubles (y 70 -> 150 over the same horizontal
    // offset): the old raking light dragged a dark streak ~2x body
    // height out of every player across the foreground grass, and the
    // streaks smeared together in the focal area. Shadows now land at
    // ~1x body height, mostly beside and behind the figures, while the
    // light still reads late-afternoon.
    sun.position.set(-120, 150, -80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -75;
    sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 400;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    // The rim light: a warm wash from the far side of the arena, no
    // shadows of its own. It catches shoulders, hair and the tops of
    // heads so every figure pops off the grass behind it.
    const rim = new THREE.DirectionalLight(0xff8a50, 0.45);
    rim.position.set(110, 45, 95);
    scene.add(rim);

    // The pitch slab and its apron.
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(C.pitchLength + 16, C.pitchWidth + 16),
      new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 1 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    scene.add(pitch);
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 104),
      new THREE.MeshStandardMaterial({ color: 0x1a2130, roughness: 1 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.06;
    apron.receiveShadow = true;
    scene.add(apron);

    scene.add(buildGoal(1));
    scene.add(buildGoal(-1));

    // Ricochet walls: low translucent rails with a neon top edge. The
    // bounce marker is a glowing disc the physics moves to the last
    // wall the ball struck, fading over a second.
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x37e0c8, transparent: true, opacity: 0.15 });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x6fe8d4 });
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

    // Stands: four raked banks of crowd with banner boards in
    // front, each bank capped with a dark roof-lip rail along its
    // top edge so the structure reads finished.
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1a2138, roughness: 0.9 });
    const stand = (x, z, rotY, len) => {
      const group = new THREE.Group();
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(len, 9, 10),
        new THREE.MeshStandardMaterial({ map: crowdTexture("#232a44"), roughness: 1 })
      );
      bank.position.y = 4.5;
      bank.rotation.x = 0.42;
      group.add(bank);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.7, 0.7), railMat);
      rail.position.set(0, 10.6, -2.7);
      group.add(rail);
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      scene.add(group);
    };
    stand(0, -46, 0, 150);
    stand(0, 46, Math.PI, 150);
    stand(-72, 0, Math.PI / 2, 104);
    stand(72, 0, -Math.PI / 2, 104);

    const banners = [
      ["BLITZ ARENA", "#b01030", "#ffd23e", 0, -40.6, 0],
      ["RICOCHET FOOTBALL", "#0a7a6a", "#a8ecdf", 0, 40.6, Math.PI],
      ["CRIMSON COMETS", "#b01030", "#eef1f4", -66.5, 0, Math.PI / 2],
      ["TEAL TEMPEST", "#0a7a6a", "#eef1f4", 66.5, 0, -Math.PI / 2],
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

    // Floodlight pylons at the corners, each head wrapped in a soft
    // glow sprite so the lamps bloom a little against the dusk.
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x39445c, roughness: 0.8 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
    const lampGlow = glowTexture();
    for (const px of [-62, 62]) {
      for (const pz of [-40, 40]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 26), pylonMat);
        pole.position.set(px, 13, pz);
        scene.add(pole);
        const head = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 0.8), lampMat);
        head.position.set(px, 26.5, pz);
        head.lookAt(0, 0, 0);
        scene.add(head);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: lampGlow, transparent: true, opacity: 0.45,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
        }));
        glow.scale.setScalar(13);
        glow.position.set(px, 26.5, pz);
        scene.add(glow);
        const light = new THREE.PointLight(0xffe9b8, 0.38, 160);
        light.position.set(px, 25, pz);
        scene.add(light);
      }
    }

    // The city and the sea behind the stands: dark towers with lit
    // windows, a band of water, and the sun going down over it.
    const cityMat = new THREE.MeshStandardMaterial({ map: facadeTexture(), roughness: 0.95 });
    for (let i = 0; i < 26; i++) {
      const hgt = random.range(10, 34);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(random.range(6, 11), hgt, 6), cityMat);
      const angle = (i / 26) * Math.PI * 2;
      tower.position.set(Math.cos(angle) * random.range(120, 165), hgt / 2 - 1, Math.sin(angle) * random.range(95, 130));
      scene.add(tower);
    }
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 260),
      new THREE.MeshStandardMaterial({ color: 0x2e5f8a, roughness: 0.35, metalness: 0.25 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -1.4, -215);
    scene.add(sea);
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(17, 32),
      new THREE.MeshBasicMaterial({ color: 0xffab2e, fog: false })
    );
    sunDisc.position.set(-150, 26, -235);
    scene.add(sunDisc);
    const sunGlow = new THREE.Mesh(
      new THREE.CircleGeometry(30, 32),
      new THREE.MeshBasicMaterial({ color: 0xff8224, transparent: true, opacity: 0.4, fog: false })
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
