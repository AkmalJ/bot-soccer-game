// input-controls.js — keyboard and mouse, read once per frame into a
// plain snapshot the match engine consumes: a move vector, the sprint
// and action buttons, the shot charge while a shot is held, and the
// aim offset the mouse gives a shot or a pass.
//
// The mouse leads (v18 — Akmal found J/K/L under the aiming hand
// awkward): aim with the mouse, CLICK to pass, HOLD the left button
// and release to shoot with the charge built while held, RIGHT-click
// for the skill. A click only becomes a pass if it was quick (under
// 200 ms) and landed on the game canvas itself, so clicking a menu
// button never passes the ball, and a charged shot never also fires
// a pass. Every key from the original scheme still works as a
// fallback: WASD or the arrow keys move, J passes, K charges a shot,
// L is the skill, Space switches or tackles.
(function () {
  "use strict";

  function makeInput(target) {
    const keys = new Set();
    const pressed = new Set(); // keys/buttons that went down this frame
    let aimZ = 0; // -1..1 across the goal mouth, from the mouse
    let charge = 0; // 0..100 while a shot is held
    let keyCharging = false; // K held
    let mouseCharging = false; // left button held past the click window
    let lmbDownAt = 0; // when the left button went down (0 = up)
    let passPending = false; // a quick canvas click waiting to be read
    let shotReleased = 0; // the power of the shot let go this frame

    function releaseShot() {
      shotReleased = charge;
      charge = 0;
    }

    target.addEventListener("keydown", (event) => {
      if (!keys.has(event.code)) pressed.add(event.code);
      keys.add(event.code);
      if (["ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
      if (event.code === "KeyK") keyCharging = true;
    });
    target.addEventListener("keyup", (event) => {
      keys.delete(event.code);
      if (event.code === "KeyK" && keyCharging) {
        keyCharging = false;
        if (!mouseCharging) releaseShot();
      }
    });
    target.addEventListener("mousemove", (event) => {
      aimZ = Math.max(-1, Math.min(1, (event.clientX / window.innerWidth - 0.5) * 2));
    });
    target.addEventListener("mousedown", (event) => {
      if (event.button === 0) {
        pressed.add("Mouse0"); // the title screen's confirm click
        lmbDownAt = performance.now();
      } else if (event.button === 2) {
        pressed.add("Mouse2");
      }
    });
    target.addEventListener("mouseup", (event) => {
      if (event.button !== 0 || lmbDownAt === 0) return;
      const heldMs = performance.now() - lmbDownAt;
      lmbDownAt = 0;
      if (mouseCharging) {
        mouseCharging = false;
        if (!keyCharging) releaseShot();
      } else if (heldMs < 200 && event.target && event.target.tagName === "CANVAS") {
        // A quick click on the pitch itself: a pass. Clicks that
        // land on buttons or panels never reach this branch.
        passPending = true;
      }
    });
    target.addEventListener("contextmenu", (event) => {
      // The right button is the skill; the browser menu must never
      // open over the game.
      if (event.target && event.target.tagName === "CANVAS") event.preventDefault();
    });

    return {
      snapshot(dt) {
        // A left-button hold crosses into a shot charge at 200 ms;
        // from there it charges at the same rate K always did.
        if (lmbDownAt !== 0 && !mouseCharging && performance.now() - lmbDownAt >= 200) {
          mouseCharging = true;
        }
        const charging = keyCharging || mouseCharging;
        if (charging) charge = Math.min(100, charge + dt * 85);
        const move = {
          x: (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0),
          z: (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0),
        };
        const snap = {
          move,
          sprint: keys.has("ShiftLeft") || keys.has("ShiftRight"),
          pass: pressed.has("KeyJ") || passPending,
          skill: pressed.has("KeyL") || pressed.has("Mouse2"),
          switchOrTackle: pressed.has("Space"),
          confirm: pressed.has("Enter") || pressed.has("Mouse0"),
          charge,
          charging,
          shotReleased,
          aimZ,
        };
        pressed.clear();
        passPending = false;
        shotReleased = 0;
        return snap;
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeInput = makeInput;
})();
