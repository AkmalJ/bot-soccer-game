// hud-layout.js — everything the player reads, in fixed zones that
// never move or overlap: the scoreboard plate and clock top-centre
// with the commentary ticker under it, the radar top-right, the live
// player's card with stamina and the Blitz Meter bottom-left, the
// skill box bottom-right, and a teaching strip along the bottom that
// always says what the numbers on screen mean. The title screen, the
// goal flash and the full-time panel are this file's overlays too.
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
    const homeName = el("span", "team-home", scoreLine, "CRIMSON COMETS");
    const scoreNum = el("span", "score-num", scoreLine, "0 — 0");
    const awayName = el("span", "team-away", scoreLine, "TEAL TEMPEST");
    const clockLine = el("div", "plate-clock", plate, "0:00");
    const ticker = el("div", "ticker", root, "");

    // Top right: radar.
    const radarWrap = el("div", "radar-wrap", root);
    el("div", "radar-label", radarWrap, "RADAR — EVERY PLAYER + THE BALL");
    const radar = el("canvas", "radar", radarWrap);
    radar.width = 196;
    radar.height = 132;
    const radarCtx = radar.getContext("2d");

    // Bottom left: the live player's card.
    const card = el("div", "player-card", root);
    const cardName = el("div", "card-name", card, "RAKA — ST");
    const cardTeam = el("div", "card-team", card, "CRIMSON COMETS • YOU CONTROL THE BALL CARRIER");
    const staminaLabel = el("div", "bar-label", card, "STAMINA");
    const staminaOuter = el("div", "bar-outer", card);
    const staminaFill = el("div", "bar-fill stamina", staminaOuter);
    const meterLabel = el("div", "bar-label", card, "BLITZ METER — 5 PASSES LIGHT THE BLAZE SHOT");
    const meterOuter = el("div", "bar-outer", card);
    const meterFill = el("div", "bar-fill blitz", meterOuter);
    const meterPips = el("div", "meter-pips", card, "PASSES 0/5");

    // Bottom right: the live player's skill.
    const skillBox = el("div", "skill-box", root);
    const skillName = el("div", "skill-name", skillBox, "BLAZE CURVE SHOT");
    const skillState = el("div", "skill-state", skillBox, "READY — PRESS L");
    const skillBlurb = el("div", "skill-blurb", skillBox, "");
    el("div", "controls-line", skillBox, "WASD MOVE • SHIFT SPRINT • J PASS • K SHOOT (HOLD) • L SKILL • SPACE SWITCH / TACKLE");

    // Bottom centre: shot charge + the teaching strip.
    const chargeWrap = el("div", "charge-wrap", root);
    const chargeFill = el("div", "charge-fill", chargeWrap);
    const infoStrip = el("div", "info-strip", root, "");

    // Centre flashes and overlays.
    const goalFlash = el("div", "goal-flash", root);
    const goalFlashMain = el("div", "goal-flash-main", goalFlash, "GOAL!");
    const goalFlashSub = el("div", "goal-flash-sub", goalFlash, "");

    const titleScreen = buildTitle(root, api);
    const fulltimeScreen = buildFulltime(root, api);

    const cache = {};
    function setText(node, key, value) {
      if (cache[key] !== value) {
        cache[key] = value;
        node.textContent = value;
      }
    }

    return {
      update(state) {
        const inMenu = state.phase === "title";
        const inEnd = state.phase === "fulltime";
        titleScreen.root.style.display = inMenu ? "flex" : "none";
        fulltimeScreen.root.style.display = inEnd ? "flex" : "none";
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
          setText(cardName, "cardName", `${active.roster.name} — ${active.roster.role}  •  #${active.roster.number}`);
          setText(cardTeam, "cardTeam", active === state.captain
            ? `${active.team.name} • YOUR CAPTAIN — GOLDRING`
            : `${active.team.name} • CONTROL FOLLOWS THE BALL`);
          staminaFill.style.width = `${Math.round(active.stamina)}%`;
          setText(skillName, "skillName", skill ? skill.name : "—");
          if (skill) {
            setText(skillBlurb, "skillBlurb", skill.blurb);
            if (active.curveArmed) setText(skillState, "skillState", "ARMED — NEXT SHOT CURVES");
            else if (active.skillCd > 0) setText(skillState, "skillState", `READY IN ${Math.ceil(active.skillCd)}s`);
            else setText(skillState, "skillState", "READY — PRESS L");
          }
        }
        const meter = state.meter;
        meterFill.style.width = `${Math.round(meter.meter.home)}%`;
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

  function buildTitle(root, api) {
    const screen = el("div", "overlay title-screen", root);
    el("div", "game-title", screen, "BLITZ ARENA 6v6");
    el("div", "game-sub", screen, "12 PLAYERS • 12 SKILLS • 5:00 MATCH • NO OUT, NO OFFSIDE — RICOCHET FOOTBALL ON A ROOFTOP");
    const menu = el("div", "menu", screen);
    const cupItem = el("button", "menu-item", menu, "▶  NEON CUP — 3 ROUNDS TO THE TROPHY");
    const quickItem = el("button", "menu-item", menu, "▶  QUICK MATCH — ONE 5-MINUTE GAME");
    cupItem.addEventListener("click", () => api.startMatch("cup"));
    quickItem.addEventListener("click", () => api.startMatch("quick"));
    el("div", "howto", screen,
      "HOW IT PLAYS — you control whoever carries the ball; a pass hands control to its receiver. " +
      "Defending, you are the man nearest the ball (SPACE switches / tackles); tackles from behind are fouls " +
      "and concede free kicks. The walls keep the ball live: bounce a shot in off them. Five passes in a row " +
      "light the BLAZE SHOT. Pick your captain with 1-6 — his skill is the strongest on the pitch.");
    const strip = el("div", "starters-strip", screen);
    for (const p of B.HOME_TEAM.players) {
      const skill = B.SKILLS[p.skill];
      const card = el("div", "starter-card", strip);
      el("div", "starter-name", card, `${p.name} — ${p.role}`);
      el("div", "starter-skill", card, skill.name);
      el("div", "starter-cd", card, `COOLDOWN ${skill.cooldown}s • PACE ${p.pace} • SHOT ${p.shot} • PASS ${p.pass}`);
    }
    el("div", "title-foot", screen, "CRIMSON COMETS vs TEAL TEMPEST • THE BALL NEVER LEAVES THE ARENA");
    return { root: screen };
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
