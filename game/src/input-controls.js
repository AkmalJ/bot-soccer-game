// input-controls.js — keyboard and mouse, read once per frame into a
// plain snapshot the match engine consumes: a move vector, the sprint
// and action buttons, the shot charge while K is held, and the aim
// offset the mouse gives a shot or a pass.
(function () {
  "use strict";

  function makeInput(target) {
    const keys = new Set();
    const pressed = new Set(); // keys that went down this frame
    let aimZ = 0; // -1..1 across the goal mouth, from the mouse
    let charge = 0; // 0..100 while K is held
    let charging = false;
    let shotReleased = 0; // the power of the shot let go this frame

    target.addEventListener("keydown", (event) => {
      if (!keys.has(event.code)) pressed.add(event.code);
      keys.add(event.code);
      if (["ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
      if (event.code === "KeyK") charging = true;
    });
    target.addEventListener("keyup", (event) => {
      keys.delete(event.code);
      if (event.code === "KeyK" && charging) {
        charging = false;
        shotReleased = charge;
        charge = 0;
      }
    });
    target.addEventListener("mousemove", (event) => {
      aimZ = Math.max(-1, Math.min(1, (event.clientX / window.innerWidth - 0.5) * 2));
    });
    target.addEventListener("mousedown", () => {
      pressed.add("Mouse0");
    });

    return {
      snapshot(dt) {
        if (charging) charge = Math.min(100, charge + dt * 85);
        const move = {
          x: (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0),
          z: (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0),
        };
        const snap = {
          move,
          sprint: keys.has("ShiftLeft") || keys.has("ShiftRight"),
          pass: pressed.has("KeyJ"),
          skill: pressed.has("KeyL"),
          switchOrTackle: pressed.has("Space"),
          confirm: pressed.has("Enter") || pressed.has("Mouse0"),
          charge,
          charging,
          shotReleased,
          aimZ,
        };
        pressed.clear();
        shotReleased = 0;
        return snap;
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeInput = makeInput;
})();
