// audio-crowd.js — every sound is synthesised with WebAudio, so the
// game ships no audio file: a low crowd bed that swells at a goal, a
// boot thump, the referee's whistle, and a short UI blip. Browsers
// only allow audio after a gesture, so start() is called on the
// first click or key and quietly does nothing before that.
(function () {
  "use strict";

  function makeAudio() {
    let ctx = null;
    let crowdGain = null;

    function ensure() {
      if (ctx) return true;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < data.length; i++) {
          const white = Math.random() * 2 - 1;
          last = last * 0.96 + white * 0.04; // brownish hush, not hiss
          data[i] = last * 2.4;
        }
        const bed = ctx.createBufferSource();
        bed.buffer = buffer;
        bed.loop = true;
        crowdGain = ctx.createGain();
        crowdGain.gain.value = 0.05;
        bed.connect(crowdGain).connect(ctx.destination);
        bed.start();
        return true;
      } catch (err) {
        return false;
      }
    }

    function blip(freq, dur, gain, type) {
      if (!ensure()) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }

    return {
      start() {
        ensure();
        if (ctx && ctx.state === "suspended") ctx.resume();
      },
      kick() {
        blip(120, 0.09, 0.25, "triangle");
      },
      whistle(times) {
        for (let i = 0; i < (times || 1); i++) {
          setTimeout(() => blip(2350, 0.16, 0.12, "square"), i * 220);
        }
      },
      goalRoar() {
        if (!ensure() || !crowdGain) return;
        crowdGain.gain.cancelScheduledValues(ctx.currentTime);
        crowdGain.gain.setValueAtTime(0.30, ctx.currentTime);
        crowdGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2.8);
      },
      uiClick() {
        blip(660, 0.06, 0.10, "sine");
      },
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeAudio = makeAudio;
})();
