// match-sim-test.js — a self-test that only runs with ?test=1 in the
// address. It drives the real match engine with the real actions and
// checks the state changes a player would cause: a kickoff gives the
// ball to a carrier, a pass hands control to its receiver and grows
// the Blitz Meter, a point-blank shot at the far corner registers a
// goal, and the clock runs the match to its full-time screen. All
// waiting is done on the game's own clock (state.time), never on
// wall time, so the result does not depend on how fast the browser
// happens to deliver frames. Results land in #test-results as JSON.
(function () {
  "use strict";

  function runMatchSimTest(hooks) {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("test")) return;
    const state = hooks.state;
    const results = { steps: [], ok: false };
    const nap = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // Wait until the game's own clock has advanced by `seconds`, or
    // until `until()` holds, whichever comes first.
    async function waitGame(seconds, until) {
      const start = state.time;
      for (let i = 0; i < 4000; i++) {
        if (until && until()) return true;
        if (state.time - start >= seconds) return false;
        await nap(25);
      }
      return false;
    }

    (async () => {
      try {
        // Let main.js finish booting first (it sets the title phase
        // after this file is called), then start the match for real.
        await nap(60);
        state.freeze = false;
        state.testMode = true; // park the AI: this test drives, not plays
        hooks.api.startMatch("quick");
        await waitGame(0.3);
        results.steps.push({
          kickoff: !!state.ball.holder,
          holder: state.ball.holder && state.ball.holder.roster.id,
          phase: state.phase,
          ballPos: [Math.round(state.ball.pos.x), Math.round(state.ball.pos.z)],
          receiver: state.ball.receiver && state.ball.receiver.roster.id,
          ticker: state.ticker.current(),
        });

        // A pass: the receiver must collect it, control must travel
        // with the ball, and the Blitz Meter must count the pass.
        const carrier = state.ball.holder;
        const target = hooks.actions.bestPassTarget(carrier);
        const passed = hooks.actions.pass(carrier, target);
        await waitGame(3, () => !!state.ball.holder);
        results.steps.push({
          pass: passed,
          receivedBy: state.ball.holder && state.ball.holder.roster.id,
          targetWas: target && target.roster.id,
          controlFollowed: state.active === state.ball.holder && state.ball.holder === target,
          passesInRow: state.meter.passesInRow.home,
        });

        // A shot from point-blank at the far corner from the keeper:
        // the goal must register on the scoreboard.
        const scorer = state.ball.holder;
        if (scorer) {
          scorer.pos.x = 44;
          scorer.pos.z = -6;
          const shotOk = hooks.actions.shoot(scorer, 100, -1, []);
          await waitGame(1.5, () => state.score.home > 0 || state.score.away > 0);
          results.steps.push({
            scorerWas: scorer.roster.id, shotOk,
            scoreAfterShot: { ...state.score }, phase: state.phase,
          });
        }

        // The clock: skip the celebration, run it to the whistle and
        // expect the full-time state with an MVP named.
        state.phase = "play";
        state.clock = window.Blitz.CONFIG.matchSeconds - 0.05;
        await waitGame(2, () => state.phase === "fulltime");
        results.steps.push({ finalPhase: state.phase, mvpSet: !!state.mvp });

        results.ok =
          results.steps[0].kickoff === true &&
          results.steps[1].pass === true &&
          results.steps[1].receivedBy === results.steps[1].targetWas &&
          results.steps[1].controlFollowed === true &&
          results.steps[1].passesInRow === 1 &&
          results.steps[2].scoreAfterShot.home === 1 &&
          results.steps[3].finalPhase === "fulltime" &&
          results.steps[3].mvpSet === true;
      } catch (err) {
        results.error = String(err && err.message ? err.message : err);
        results.stack = String(err && err.stack ? err.stack : "").split("\n").slice(0, 4).join(" | ");
      }
      const node = document.getElementById("test-results");
      node.textContent = JSON.stringify(results);
      document.title = results.ok ? "TEST-OK" : "TEST-FAIL";
    })();
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.runMatchSimTest = runMatchSimTest;
})();
