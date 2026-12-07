// radar-minimap.js — the top-right radar: the whole pitch in a small
// plate, both goals, every player as a kit-coloured dot, the live
// player ringed in gold, the keeper dots squared, and the ball white.
// It is drawn fresh each frame from the match state, nothing cached.
(function () {
  "use strict";
  const C = window.Blitz.CONFIG;

  function drawRadar(ctx, state, width, height) {
    const pad = 6;
    const scaleX = (width - pad * 2) / (C.wallX * 2);
    const scaleZ = (height - pad * 2) / (C.wallZ * 2);
    const toX = (x) => pad + (x + C.wallX) * scaleX;
    const toY = (z) => pad + (z + C.wallZ) * scaleZ;

    ctx.fillStyle = "rgba(10,26,18,0.88)";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(125,252,233,0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(toX(-C.pitchLength / 2), toY(-C.pitchWidth / 2), C.pitchLength * scaleX, C.pitchWidth * scaleZ);
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(-C.pitchWidth / 2));
    ctx.lineTo(toX(0), toY(C.pitchWidth / 2));
    ctx.stroke();
    // Goal mouths.
    ctx.fillStyle = "#ffd23e";
    ctx.fillRect(toX(-C.goalLineX) - 2, toY(-C.goalWidth / 2), 3, C.goalWidth * scaleZ);
    ctx.fillRect(toX(C.goalLineX) - 1, toY(-C.goalWidth / 2), 3, C.goalWidth * scaleZ);

    const dot = (x, z, colour, r) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(toX(x), toY(z), r, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const keeper of state.keepers) {
      ctx.fillStyle = keeper.team.id === "home" ? "#ff8f9d" : "#8ff5e9";
      ctx.fillRect(toX(keeper.pos.x) - 3, toY(keeper.pos.z) - 3, 6, 6);
    }
    for (const player of state.players) {
      dot(player.pos.x, player.pos.z, player.team.id === "home" ? "#ff4757" : "#12c2b2", 3.4);
      if (player === state.active) {
        ctx.strokeStyle = "#ffd23e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toX(player.pos.x), toY(player.pos.z), 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    dot(state.ball.pos.x, state.ball.pos.z, "#ffffff", 2.6);
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.drawRadar = drawRadar;
})();
