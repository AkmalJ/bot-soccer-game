// chase-camera.js — the camera the game is judged through. In play
// it rides behind whoever is live, high enough to look down at about
// 35 degrees, so the carrier is big in the foreground and five or six
// other players and the ball still read around him — the Flash Peak
// feel, widened just enough to show a 6v6. On the title screen it
// holds the low wide view from behind a goal; at a goal it swings to
// the scorer; at full time it pulls back over the whole arena.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function makeChaseCamera(camera) {
    return {
      camera,
      mode: "title", // title | chase | goal | wide
      fixedPos: null,
      fixedLook: null,
      orbitAngle: 0,
      smoothPos: null, // v18 chase smoothing state (position)
      smoothFocus: null, // v18 chase smoothing state (look-at)

      setFixed(pos, look) {
        this.mode = "fixed";
        this.fixedPos = pos;
        this.fixedLook = look;
      },

      update(state, dt) {
        const cam = this.camera;
        // Leaving chase mode invalidates the smoothed state, so
        // re-entering chase re-seeds from the camera's real spot.
        if (this.mode !== "chase") {
          this.smoothPos = null;
          this.smoothFocus = null;
        }
        if (this.mode === "fixed" && this.fixedPos) {
          cam.position.lerp(new THREE.Vector3(this.fixedPos.x, this.fixedPos.y, this.fixedPos.z), 0.2);
          cam.lookAt(this.fixedLook.x, this.fixedLook.y, this.fixedLook.z);
          return;
        }
        if (this.mode === "title") {
          // The dedicated title screen's camera (title-screen.js):
          // an elevated three-quarter wide shot of the intro
          // lineup, swaying gently around its held pose.
          const T = window.Blitz.TITLE_CAMERA || { pos: { x: -66, y: 13, z: 0 }, look: { x: 20, y: 0, z: 0 } };
          this.orbitAngle += dt * 0.05;
          const sway = Math.sin(this.orbitAngle);
          cam.position.lerp(new THREE.Vector3(
            T.pos.x + sway * 1.6,
            T.pos.y + Math.sin(this.orbitAngle * 0.6) * 0.8,
            T.pos.z + sway * 2.2
          ), 0.05);
          cam.lookAt(T.look.x, T.look.y, T.look.z);
          return;
        }
        if (this.mode === "goal" && state.lastScorer) {
          const s = state.lastScorer;
          this.orbitAngle += dt * 0.7;
          cam.position.lerp(
            new THREE.Vector3(s.pos.x + Math.cos(this.orbitAngle) * 8, 3.4, s.pos.z + Math.sin(this.orbitAngle) * 8),
            0.06
          );
          cam.lookAt(s.pos.x, 1.4, s.pos.z);
          return;
        }
        if (this.mode === "wide") {
          cam.position.lerp(new THREE.Vector3(-58, 34, 44), 0.04);
          cam.lookAt(0, 0, 0);
          return;
        }
        // Chase: behind the live player, toward the goal he attacks
        // (or, defending, toward the ball). v18: the camera never
        // snaps. Both the camera position and the look-at focus are
        // damped with frame-rate-independent exponential smoothing
        // (tau ~0.42 s / ~0.30 s), so when control switches — a pass
        // landing, a loose ball re-targeting — the view glides to
        // the new man along a continuous path instead of the focus
        // teleporting and the yaw swinging in a single frame (the
        // swing Akmal called dizzying). The smoothed state seeds
        // from wherever the camera actually is when chase mode
        // (re)starts, so even a mode change cannot jump it.
        const active = state.active;
        if (!active) return;
        const dir = active.team.id === "home" ? 1 : -1;
        let focusX = active.pos.x + dir * C.chaseLookAhead;
        let focusZ = active.pos.z;
        if (state.ball.holder && state.ball.holder.team.id !== active.team.id) {
          focusX = state.ball.pos.x;
          focusZ = state.ball.pos.z;
        }
        const back = state.ball.holder === active ? dir : Math.sign(focusX - active.pos.x) || dir;
        const targetPos = new THREE.Vector3(
          active.pos.x - back * C.chaseDistance,
          C.chaseHeight,
          active.pos.z - (focusZ - active.pos.z) * 0.35 - back * 2.5
        );
        targetPos.x = Math.max(-C.wallX - 9, Math.min(C.wallX + 9, targetPos.x));
        targetPos.z = Math.max(-C.wallZ - 12, Math.min(C.wallZ + 12, targetPos.z));
        if (!this.smoothPos || !this.smoothFocus) {
          this.smoothPos = cam.position.clone();
          this.smoothFocus = new THREE.Vector3(focusX, 0.8, focusZ);
        }
        const kPos = 1 - Math.exp(-dt / 0.42);
        const kFocus = 1 - Math.exp(-dt / 0.30);
        this.smoothPos.lerp(targetPos, kPos);
        this.smoothFocus.lerp(new THREE.Vector3(focusX, 0.8, focusZ), kFocus);
        cam.position.copy(this.smoothPos);
        cam.lookAt(this.smoothFocus.x, this.smoothFocus.y, this.smoothFocus.z);
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeChaseCamera = makeChaseCamera;
})();
