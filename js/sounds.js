/* Sonidos originales generados con Web Audio (sin archivos externos). */
const Sounds = (() => {
  let ctx = null;
  let muted = localStorage.getItem("silvia-muted") === "1";

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, { type = "triangle", vol = 0.18, slide = 0 } = {}) {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime + start);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, c.currentTime + start + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + start);
    o.stop(c.currentTime + start + dur + 0.05);
  }

  const play = {
    // rechinido de puerta de madera
    creak() {
      const c = ac();
      const o = c.createOscillator();
      const g = c.createGain();
      const lfo = c.createOscillator();
      const lg = c.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(140, c.currentTime);
      o.frequency.linearRampToValueAtTime(320, c.currentTime + 0.8);
      lfo.frequency.value = 28; lg.gain.value = 40;
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.9);
      o.connect(g).connect(c.destination);
      o.start(); lfo.start();
      o.stop(c.currentTime + 1); lfo.stop(c.currentTime + 1);
    },
    // melodía alegre corta de piano (original)
    jingle() {
      const notes = [523, 659, 784, 659, 698, 880, 784, 1047];
      notes.forEach((f, i) => tone(f, i * 0.13, 0.22, { type: "triangle", vol: 0.16 }));
      tone(262, 0, 0.5, { type: "sine", vol: 0.1 });
      tone(349, 0.52, 0.5, { type: "sine", vol: 0.1 });
    },
    // "boing" al aparecer
    boing() { tone(220, 0, 0.35, { type: "sine", vol: 0.25, slide: 380 }); },
    pop() { tone(660, 0, 0.08, { type: "square", vol: 0.05 }); },
    ok() { tone(784, 0, 0.12, { vol: 0.12 }); tone(1047, 0.1, 0.18, { vol: 0.12 }); },
    oops() { tone(330, 0, 0.18, { type: "square", vol: 0.06, slide: -120 }); },
    // trino de pajarito
    // ladrido corto y simpático (sonido original)
    bark() {
      tone(520, 0, 0.12, { type: "square", vol: 0.07, slide: -220 });
      tone(560, 0.17, 0.12, { type: "square", vol: 0.07, slide: -240 });
    },
    tweet() {
      [0, 0.12, 0.24].forEach((t) => tone(2200, t, 0.08, { type: "sine", vol: 0.08, slide: 900 }));
    },
  };

  return {
    play(name) { if (!muted && play[name]) { try { play[name](); } catch (e) { /* sin audio */ } } },
    toggle() { muted = !muted; localStorage.setItem("silvia-muted", muted ? "1" : "0"); return !muted; },
    get on() { return !muted; },
  };
})();
