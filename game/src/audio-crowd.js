// audio-crowd.js — every sound is synthesised with WebAudio, so the
// game ships no audio file: a crowd bed that breathes on its own LFO
// and swells into a roar at a goal (with a whistle peep and a little
// rising jingle over it), a boot thump with a noise snap, a softer
// pass tick, a dull wall knock, the referee's whistle as a sine peep
// (never a square-wave siren), a UI blip, and a quiet synth loop for
// the title screen. Everything runs through one master gain so no
// stack of sounds can clip. Browsers only allow audio after a
// gesture, so start() is called on the first click or key and
// quietly does nothing before that.
(function () {
  "use strict";

  function makeAudio() {
    let ctx = null;
    let master = null;
    let crowdGain = null;
    let crowdFilter = null;
    let titleGain = null;
    let titleTimer = null;
    let titleStep = 0;
    let matchTimer = null;
    let matchStep = 0;
    let lastGaspAt = -10;
    // Probe-visible markers: every cue bumps a counter so a
    // headless test can prove the triggers fired without hearing.
    const debug = { cues: {}, titleMusic: false, matchMusic: false };
    const bump = (name) => { debug.cues[name] = (debug.cues[name] || 0) + 1; };

    function ensure() {
      if (ctx) return true;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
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
        crowdGain.gain.value = 0.12; // audible under play, not a hiss on top of it
        // The bed breathes: a slow LFO walks the gain ±0.035 around
        // the base on a ~14 s period, so the crowd feels alive even
        // when nothing is happening.
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.07;
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 0.035;
        lfo.connect(lfoDepth).connect(crowdGain.gain);
        lfo.start();
        // The bed runs through a lowpass the gasp cue can sweep
        // bright when a shot flies at goal.
        crowdFilter = ctx.createBiquadFilter();
        crowdFilter.type = "lowpass";
        crowdFilter.frequency.value = 480;
        bed.connect(crowdFilter).connect(crowdGain).connect(master);
        bed.start();
        return true;
      } catch (err) {
        return false;
      }
    }

    function tone(freq, dur, gain, type, when, slideTo) {
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function blip(freq, dur, gain, type) {
      if (!ensure()) return;
      tone(freq, dur, gain, type, 0, 0);
    }

    function noiseBurst(dur, gain, freq, when) {
      const t0 = ctx.currentTime + (when || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = freq;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(bp).connect(g).connect(master);
      src.start(t0);
    }

    function whistlePeep(when) {
      // A referee's peep, not a siren: sine at ~2200 Hz with a tiny
      // pitch wobble, kept quiet.
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(2200, t0);
      osc.frequency.linearRampToValueAtTime(2260, t0 + 0.05);
      osc.frequency.linearRampToValueAtTime(2160, t0 + 0.12);
      osc.frequency.linearRampToValueAtTime(2200, t0 + 0.17);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    }

    // The title loop: a slow minor-key pluck pattern (A minor —
    // F — C — G), one soft triangle pluck every half second,
    // cycling roots and fifths. Quiet enough to sit under a menu.
    const TITLE_PATTERN = [220.0, 329.63, 261.63, 392.0, 174.61, 261.63, 220.0, 329.63, 196.0, 293.66, 246.94, 392.0, 174.61, 329.63, 261.63, 493.88];

    return {
      start() {
        ensure();
        if (ctx && ctx.state === "suspended") ctx.resume();
      },
      kick() {
        // A boot, not a beep: a short filtered noise snap over a
        // sine that drops through the strike.
        if (!ensure()) return;
        noiseBurst(0.07, 0.20, 400, 0);
        tone(150, 0.09, 0.22, "sine", 0, 60);
      },
      pass() {
        if (!ensure()) return;
        tone(700, 0.045, 0.05, "triangle", 0, 420);
      },
      wallBounce() {
        if (!ensure()) return;
        tone(170, 0.08, 0.13, "sine", 0, 85);
        noiseBurst(0.04, 0.05, 300, 0);
      },
      whistle(times) {
        if (!ensure()) return;
        for (let i = 0; i < (times || 1); i++) {
          setTimeout(() => { if (ctx) whistlePeep(0); }, i * 240);
        }
      },
      goalRoar() {
        if (!ensure() || !crowdGain) return;
        bump("goal");
        whistlePeep(0);
        // The roar: the same bed, swelled hard and let down over
        // ~4 s back to its breathing base (the LFO keeps walking
        // it afterwards).
        const t = ctx.currentTime;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(Math.max(crowdGain.gain.value, 0.12), t);
        crowdGain.gain.linearRampToValueAtTime(0.32, t + 0.25);
        crowdGain.gain.exponentialRampToValueAtTime(0.12, t + 4.0);
        // And a little rising jingle over the top — four notes up.
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => tone(f, 0.22, 0.12, "triangle", 0.08 + i * 0.11, 0));
        // The celebration segment: while the scorer's party plays
        // out on the pitch, the motif repeats a step higher with
        // a held top note, over a soft major pad (~3 s total).
        const phrase2 = [659.25, 783.99, 1046.5, 1318.5];
        phrase2.forEach((f, i) => tone(f, i === 3 ? 1.4 : 0.22, 0.10, "triangle", 0.95 + i * 0.13, 0));
        [261.63, 329.63, 392.0].forEach((f) => tone(f, 2.4, 0.035, "sine", 0.85, 0));
      },
      gasp() {
        // A chance: the stand inhales — the crowd filter sweeps
        // bright and the bed swells for about a second, then
        // settles (a goal hands over to the roar instead).
        if (!ensure() || !crowdGain || !crowdFilter) return;
        const t = ctx.currentTime;
        if (t - lastGaspAt < 1.5) return;
        lastGaspAt = t;
        bump("gasp");
        crowdFilter.frequency.cancelScheduledValues(t);
        crowdFilter.frequency.setValueAtTime(Math.max(crowdFilter.frequency.value, 480), t);
        crowdFilter.frequency.linearRampToValueAtTime(1500, t + 0.35);
        crowdFilter.frequency.exponentialRampToValueAtTime(520, t + 1.15);
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(Math.max(crowdGain.gain.value, 0.12), t);
        crowdGain.gain.linearRampToValueAtTime(0.24, t + 0.3);
        crowdGain.gain.exponentialRampToValueAtTime(0.12, t + 1.25);
      },
      blazeReady() {
        // The Blaze meter just lit: a rising riser into a
        // two-note ready chime.
        if (!ensure()) return;
        bump("blaze");
        tone(280, 0.55, 0.06, "sine", 0, 880);
        tone(1318.5, 0.35, 0.05, "sine", 0.5, 0);
        tone(1760, 0.5, 0.05, "sine", 0.62, 0);
      },
      uiClick() {
        blip(660, 0.06, 0.10, "sine");
      },
      startTitleMusic() {
        if (!ensure() || titleTimer) return;
        bump("titleMusic");
        debug.titleMusic = true;
        titleGain = ctx.createGain();
        titleGain.gain.value = 0.0;
        titleGain.gain.setTargetAtTime(0.06, ctx.currentTime, 0.4);
        titleGain.connect(master);
        titleStep = 0;
        // A soft pad under the pluck motif: root + fifth
        // triangles that crossfade every four plucks (2 s), so
        // the loop reads as a little theme, not a lone arpeggio.
        const PAD_ROOTS = [110.0, 87.31, 130.81, 98.0];
        let padNodes = [];
        const swapPad = (root) => {
          const t0 = ctx.currentTime;
          for (const n of padNodes) {
            n.g.gain.cancelScheduledValues(t0);
            n.g.gain.setValueAtTime(n.g.gain.value, t0);
            n.g.gain.linearRampToValueAtTime(0.0, t0 + 0.3);
            n.o.stop(t0 + 0.35);
          }
          padNodes = [];
          for (const mult of [1, 1.5, 2]) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "triangle";
            o.frequency.value = root * mult;
            g.gain.setValueAtTime(0.0, t0);
            g.gain.linearRampToValueAtTime(mult === 2 ? 0.10 : 0.20, t0 + 0.35);
            o.connect(g).connect(titleGain);
            o.start(t0);
            padNodes.push({ o, g });
          }
        };
        const pluck = () => {
          if (!titleGain) return;
          if (titleStep % 4 === 0) swapPad(PAD_ROOTS[(titleStep / 4) % 4]);
          const f = TITLE_PATTERN[titleStep % TITLE_PATTERN.length];
          titleStep += 1;
          const t0 = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = f;
          g.gain.setValueAtTime(0.5, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
          osc.connect(g).connect(titleGain);
          osc.start(t0);
          osc.stop(t0 + 0.5);
        };
        pluck();
        titleTimer = setInterval(pluck, 500);
      },
      stopTitleMusic() {
        debug.titleMusic = false;
        if (!titleTimer) return;
        clearInterval(titleTimer);
        titleTimer = null;
        if (titleGain && ctx) {
          titleGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.15);
          const g = titleGain;
          setTimeout(() => { try { g.disconnect(); } catch (err) { /* already gone */ } }, 600);
        }
        titleGain = null;
      },
      startMatchMusic() {
        // The match loop: Am F C G, one bar each, 8th steps at
        // ~132 BPM — a sub-bass pulse on every step and a light
        // arpeggio on the off-steps, kept low so the SFX and the
        // crowd sit on top of it.
        if (!ensure() || matchTimer) return;
        bump("matchMusic");
        debug.matchMusic = true;
        matchStep = 0;
        const ROOTS = [55.0, 43.65, 65.41, 49.0];
        const ARP = [4, 6, 8, 6];
        matchTimer = setInterval(() => {
          if (!ctx) return;
          const root = ROOTS[Math.floor(matchStep / 8) % 4];
          tone(root, 0.16, 0.075, "sine", 0, root * 0.99);
          if (matchStep % 2 === 1) {
            tone(root * ARP[Math.floor(matchStep / 2) % 4], 0.14, 0.026, "triangle", 0, 0);
          }
          matchStep += 1;
        }, 227);
      },
      stopMatchMusic() {
        debug.matchMusic = false;
        if (!matchTimer) return;
        clearInterval(matchTimer);
        matchTimer = null;
      },
      debug,
    };
  }

  window.Blitz = window.Blitz || {};
  window.Blitz.makeAudio = makeAudio;
})();
