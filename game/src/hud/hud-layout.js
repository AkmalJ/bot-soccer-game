// hud-layout.js — everything the player reads during a match, in
// fixed zones that never move or overlap: the scoreboard plate and
// clock top-centre with the commentary ticker under it, the radar
// top-right, the live player's card with stamina and the Blitz
// Meter bottom-left, the skill box bottom-right, and a teaching
// strip along the bottom that always says what the numbers on
// screen mean. The goal flash and the full-time panel are this
// file's overlays; the title screen is its own module
// (ui/title-screen.js) and none of this match HUD shows on it.
(function () {
  "use strict";
  const B = window.Blitz;

  function el(tag, cls, parent, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeHud(root, api) {
    root.innerHTML = "";

    // Top centre: one continuous plate — round, score, clock.
    const plate = el("div", "plate", root);
    const roundLine = el("div", "plate-round", plate, "NEON CUP • QUARTER-FINAL • ROOFTOP ARENA");
    const scoreLine = el("div", "plate-score", plate);
    el("span", "chip chip-home", scoreLine);
    const homeName = el("span", "team-home", scoreLine, "CRIMSON COMETS");
    const scoreNum = el("span", "score-num", scoreLine, "0 — 0");
    const awayName = el("span", "team-away", scoreLine, "TEAL TEMPEST");
    el("span", "chip chip-away", scoreLine);
    const clockLine = el("div", "plate-clock", plate, "0:00");
    const ticker = el("div", "ticker", root, "");

    // Top right: radar.
    const radarWrap = el("div", "radar-wrap", root);
    el("div", "radar-label", radarWrap, "RADAR — EVERY PLAYER + THE BALL");
    const radar = el("canvas", "radar", radarWrap);
    radar.width = 196;
    radar.height = 132;
    const radarCtx = radar.getContext("2d");

    // Bottom left: the live player's card — his portrait chip
    // (drawn from the same identity his figure wears), his name,
    // a segmented stamina bar and the Blitz Meter with its flame
    // marker at the lit threshold.
    const card = el("div", "player-card", root);
    const cardTop = el("div", "card-top", card);
    const chipCanvas = el("canvas", "portrait-chip", cardTop);
    chipCanvas.width = 108;
    chipCanvas.height = 108;
    const chipCtx = chipCanvas.getContext("2d");
    const cardHead = el("div", "card-head", cardTop);
    const cardName = el("div", "card-name", cardHead, "RAKA — ST");
    const cardTeam = el("div", "card-team", cardHead, "CRIMSON COMETS • YOU CONTROL THE BALL CARRIER");
    const staminaLabel = el("div", "bar-label", card, "STAMINA");
    const staminaOuter = el("div", "bar-outer segmented", card);
    const staminaSegs = [];
    for (let i = 0; i < 10; i++) staminaSegs.push(el("div", "seg on", staminaOuter));
    const meterLabel = el("div", "bar-label", card, "BLITZ METER — 5 PASSES LIGHT THE BLAZE SHOT");
    const meterOuter = el("div", "bar-outer meter", card);
    const meterFill = el("div", "bar-fill blitz", meterOuter);
    el("div", "meter-flame", meterOuter);
    const meterPips = el("div", "meter-pips", card, "PASSES 0/5");

    // Bottom right: the live player's skill — a drawn glyph for
    // the skill, its state in big type, and a bar that refills
    // over the cooldown.
    const skillBox = el("div", "skill-box", root);
    const skillTop = el("div", "skill-top", skillBox);
    const iconCanvas = el("canvas", "skill-icon", skillTop);
    iconCanvas.width = 80;
    iconCanvas.height = 80;
    const iconCtx = iconCanvas.getContext("2d");
    const skillHead = el("div", "skill-head", skillTop);
    const skillName = el("div", "skill-name", skillHead, "BLAZE CURVE SHOT");
    const skillState = el("div", "skill-state", skillHead, "READY — PRESS L");
    const cdOuter = el("div", "bar-outer cd", skillBox);
    const cdFill = el("div", "bar-fill cd-fill", cdOuter);
    const skillBlurb = el("div", "skill-blurb", skillBox, "");
    el("div", "controls-line", skillBox, "MOUSE AIM • CLICK PASS • HOLD CLICK + RELEASE TO SHOOT • RIGHT-CLICK SKILL • WASD / ARROWS MOVE • SHIFT SPRINT • SPACE SWITCH / TACKLE • J / K / L ALSO WORK");

    // Bottom centre: shot charge + the teaching strip.
    const chargeWrap = el("div", "charge-wrap", root);
    const chargeFill = el("div", "charge-fill", chargeWrap);
    const infoStrip = el("div", "info-strip", root, "");

    // Centre flashes and overlays.
    const goalFlash = el("div", "goal-flash", root);
    const goalFlashMain = el("div", "goal-flash-main", goalFlash, "GOAL!");
    const goalFlashSub = el("div", "goal-flash-sub", goalFlash, "");

    const titleScreen = B.buildTitleScreen(root, api);
    const fulltimeScreen = buildFulltime(root, api);

    // The match HUD's elements, hidden wholesale while the title
    // screen is up: that screen is its own interface (title-screen.js).
    const matchHud = [plate, ticker, radarWrap, card, skillBox, infoStrip];

    const cache = {};
    function setText(node, key, value) {
      if (cache[key] !== value) {
        cache[key] = value;
        node.textContent = value;
      }
    }

    const css = (hex) => `#${hex.toString(16).padStart(6, "0")}`;

    // The portrait chip: the active player's head, drawn from the
    // identity his 3D figure wears — skin tone, hair style and
    // colour — over his kit colour, so the card and the man on the
    // pitch are visibly the same person.
    function drawPortrait(ctx, player) {
      const id = player.figure.identity || { style: 0, hair: 0x2a1c10, skin: 0xd9a066 };
      const kit = css(player.team.kit);
      ctx.clearRect(0, 0, 108, 108);
      ctx.fillStyle = kit;
      ctx.fillRect(0, 0, 108, 108);
      // Shoulders in kit, neck and head in skin.
      ctx.fillStyle = css(id.skin);
      ctx.fillRect(48, 62, 12, 14);
      ctx.beginPath();
      ctx.ellipse(54, 88, 34, 20, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = kit;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(54, 46, 24, 0, Math.PI * 2);
      ctx.fillStyle = css(id.skin);
      ctx.fill();
      // Hair, by the figure's own style: 0 fringe, 1 spikes,
      // 2 mohawk, 3 flat top, 4 buzz, 5 curls.
      ctx.fillStyle = css(id.hair);
      const capArc = (r, y) => { ctx.beginPath(); ctx.arc(54, y, r, Math.PI, Math.PI * 2); ctx.fill(); };
      if (id.style === 0) { capArc(24.5, 46); ctx.fillRect(31, 22, 46, 7); }
      else if (id.style === 1) {
        capArc(24, 47);
        for (const dx of [-14, 0, 14]) {
          ctx.beginPath(); ctx.moveTo(54 + dx - 6, 30); ctx.lineTo(54 + dx, 10); ctx.lineTo(54 + dx + 6, 30); ctx.fill();
        }
      } else if (id.style === 2) { capArc(24, 47); ctx.fillRect(49, 8, 10, 26); }
      else if (id.style === 3) { capArc(24, 47); ctx.fillRect(31, 14, 46, 10); }
      else if (id.style === 4) { capArc(24.5, 45); }
      else {
        capArc(24, 47);
        for (const [dx, dy] of [[-15, 26], [0, 20], [15, 26], [-8, 21], [8, 21]]) {
          ctx.beginPath(); ctx.arc(54 + dx, dy, 7.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Eyes.
      ctx.fillStyle = "#1c1310";
      ctx.beginPath(); ctx.arc(46, 48, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(62, 48, 2.4, 0, Math.PI * 2); ctx.fill();
    }

    // The skill glyph, one per skill kind: a flame for a shot, a
    // zigzag burst for a dribble, crossed arrows for a pass, a
    // shield for a defensive skill.
    function drawSkillIcon(ctx, kind) {
      ctx.clearRect(0, 0, 80, 80);
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      if (kind === "shot") {
        const grad = ctx.createLinearGradient(0, 70, 0, 8);
        grad.addColorStop(0, "#ff8c2e");
        grad.addColorStop(1, "#ffd23e");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(40, 4);
        ctx.bezierCurveTo(52, 22, 62, 30, 62, 46);
        ctx.bezierCurveTo(62, 62, 52, 72, 40, 72);
        ctx.bezierCurveTo(28, 72, 18, 62, 18, 46);
        ctx.bezierCurveTo(18, 34, 28, 28, 32, 18);
        ctx.bezierCurveTo(34, 26, 38, 28, 40, 28);
        ctx.bezierCurveTo(42, 28, 44, 20, 40, 4);
        ctx.fill();
        ctx.fillStyle = "#fff3c4";
        ctx.beginPath();
        ctx.moveTo(40, 34);
        ctx.bezierCurveTo(47, 44, 50, 48, 50, 55);
        ctx.bezierCurveTo(50, 63, 45, 67, 40, 67);
        ctx.bezierCurveTo(35, 67, 30, 63, 30, 55);
        ctx.bezierCurveTo(30, 48, 35, 44, 40, 34);
        ctx.fill();
      } else if (kind === "dribble") {
        ctx.strokeStyle = "#7dfce9";
        ctx.beginPath();
        ctx.moveTo(12, 56); ctx.lineTo(28, 24); ctx.lineTo(42, 48); ctx.lineTo(56, 18); ctx.lineTo(70, 40);
        ctx.stroke();
      } else if (kind === "pass") {
        ctx.strokeStyle = "#ffd23e";
        ctx.beginPath(); ctx.moveTo(14, 30); ctx.lineTo(58, 30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(48, 18); ctx.lineTo(62, 30); ctx.lineTo(48, 42); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(66, 52); ctx.lineTo(22, 52); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(32, 40); ctx.lineTo(18, 52); ctx.lineTo(32, 64); ctx.stroke();
      } else {
        ctx.strokeStyle = "#8ff5e9";
        ctx.beginPath();
        ctx.moveTo(40, 8); ctx.lineTo(64, 16); ctx.lineTo(64, 40);
        ctx.bezierCurveTo(64, 58, 54, 66, 40, 72);
        ctx.bezierCurveTo(26, 66, 16, 58, 16, 40);
        ctx.lineTo(16, 16); ctx.closePath();
        ctx.stroke();
      }
    }

    let portraitFor = null;
    let iconFor = null;

    return {
      update(state) {
        const inMenu = state.phase === "title";
        const inEnd = state.phase === "fulltime";
        titleScreen.root.style.display = inMenu ? "flex" : "none";
        fulltimeScreen.root.style.display = inEnd ? "flex" : "none";
        for (const node of matchHud) node.style.display = inMenu ? "none" : "";
        if (inMenu) chargeWrap.style.display = "none";
        if (inEnd) fulltimeScreen.fill(state);

        setText(roundLine, "round", state.mode === "cup"
          ? `NEON CUP • ${state.cup.roundName()} • ROOFTOP ARENA`
          : "QUICK MATCH • ROOFTOP ARENA");
        setText(scoreNum, "score", `${state.score.home} — ${state.score.away}`);
        setText(clockLine, "clock", B.formatClock(state.clock));
        setText(ticker, "ticker", state.ticker.current());

        B.drawRadar(radarCtx, state, radar.width, radar.height);

        const active = state.active;
        if (active) {
          const skill = B.skillOf(active.roster);
          if (portraitFor !== active.roster.id) {
            portraitFor = active.roster.id;
            drawPortrait(chipCtx, active);
          }
          setText(cardName, "cardName", `${active.roster.name} — ${active.roster.role}  •  #${active.roster.number}`);
          setText(cardTeam, "cardTeam", active === state.captain
            ? `${active.team.name} • YOUR CAPTAIN — GOLDRING`
            : `${active.team.name} • CONTROL FOLLOWS THE BALL`);
          const segsOn = Math.round(active.stamina / 10);
          staminaSegs.forEach((seg, i) => seg.classList.toggle("on", i < segsOn));
          setText(skillName, "skillName", skill ? skill.name : "—");
          if (skill) {
            if (iconFor !== active.roster.skill) {
              iconFor = active.roster.skill;
              drawSkillIcon(iconCtx, skill.kind);
            }
            setText(skillBlurb, "skillBlurb", skill.blurb);
            cdFill.style.width = active.skillCd > 0
              ? `${Math.round((1 - active.skillCd / skill.cooldown) * 100)}%`
              : "100%";
            if (active.curveArmed) setText(skillState, "skillState", "ARMED — NEXT SHOT CURVES");
            else if (active.skillCd > 0) setText(skillState, "skillState", `READY IN ${Math.ceil(active.skillCd)}s`);
            else setText(skillState, "skillState", "READY — PRESS L");
          }
        }
        const meter = state.meter;
        meterFill.style.width = `${Math.round(meter.meter.home)}%`;
        meterOuter.classList.toggle("lit", meter.blazeReady.home);
        setText(meterPips, "pips", meter.blazeReady.home
          ? "BLAZE LIT — NEXT SHOT BENDS WITH FIRE"
          : `PASSES ${meter.passesInRow.home}/${B.CONFIG.passesPerBlaze}`);

        if (state.chargeShown > 0) {
          chargeWrap.style.display = "block";
          chargeFill.style.width = `${Math.round(state.chargeShown)}%`;
        } else {
          chargeWrap.style.display = "none";
        }
        setText(infoStrip, "info", state.infoLine || "");

        if (state.phase === "goal" && state.lastScorer) {
          goalFlash.style.display = "flex";
          setText(goalFlashMain, "goalMain", state.lastGoalRicochet ? "RICOCHET GOAL!" : "GOAL!");
          setText(goalFlashSub, "goalSub",
            `${state.lastScorer.roster.name} • ${state.score.home} — ${state.score.away} • ${B.formatClock(state.clock)}`);
        } else {
          goalFlash.style.display = "none";
        }
      },
    };
  }

  function buildFulltime(root, api) {
    const screen = el("div", "overlay fulltime-screen", root);
    el("div", "ft-title", screen, "FULL TIME");
    const score = el("div", "ft-score", screen, "3 — 2");
    const verdict = el("div", "ft-verdict", screen, "");
    const bracket = el("div", "ft-bracket", screen);
    const mvp = el("div", "ft-mvp", screen, "");
    const buttons = el("div", "menu", screen);
    const nextBtn = el("button", "menu-item", buttons, "▶  NEXT CUP MATCH");
    const rematchBtn = el("button", "menu-item", buttons, "▶  REMATCH THIS ROUND");
    nextBtn.addEventListener("click", () => api.nextCup());
    rematchBtn.addEventListener("click", () => api.rematch());
    return {
      root: screen,
      fill(state) {
        score.textContent = `${state.score.home} — ${state.score.away}`;
        const won = state.score.home > state.score.away;
        verdict.textContent = state.mode !== "cup"
          ? (won ? "COMETS WIN THE QUICK MATCH" : state.score.home === state.score.away ? "HONOURS EVEN AT THE ARENA" : "TEMPEST TAKE THE QUICK MATCH")
          : state.cup.champion
            ? "🏆 NEON CUP CHAMPIONS — THE COMETS LIFT THE TROPHY"
            : won
              ? `COMETS WIN THE ${state.cup.roundName()} — INTO THE NEXT ROUND`
              : `TEMPEST WIN THE ${state.cup.roundName()} — THE CUP RUN ENDS`;
        bracket.innerHTML = "";
        for (const row of state.cup.bracketRows()) {
          const line = el("div", "bracket-row", bracket,
            `${row.result ? "✓" : row.state === "live" ? "•" : "—"}  ${row.name}${row.result ? "  —  " + row.result : ""}`);
          line.dataset.state = row.state;
        }
        const mvpPlayer = state.mvp;
        if (mvpPlayer) {
          const s = mvpPlayer.stats;
          mvp.textContent = `MVP — ${mvpPlayer.roster.name} (${mvpPlayer.roster.role}): ${s.goals} GOALS • ${s.assists} ASSISTS • ${s.passes} PASSES • ${s.tackles} TACKLES`;
        }
        nextBtn.style.display = state.mode === "cup" && !state.cup.champion && state.score.home > state.score.away ? "block" : "none";
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeHud = makeHud;
})();
