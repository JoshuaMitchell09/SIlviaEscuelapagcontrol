/* =====================================================================
   Fondo de parque (ilustración original en SVG) y la Maestra Silvia
   animada que camina por la pantalla, saluda y da recordatorios.
   ===================================================================== */

/* ---------------- fondo ---------------- */
function buildScene() {
  const W = 1600, H = 900, INK = "#34452f";
  const rnd = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
  const scallop = (y0, amp, step, fill, stroke = INK) => {
    let d = `M0 ${H} L0 ${y0}`;
    for (let x = 0; x <= W + step; x += step) {
      const h = y0 - amp * (0.5 + rnd());
      d += ` Q${x + step / 2} ${h} ${x + step} ${y0 + rnd() * 8}`;
    }
    return `<path d="${d} L${W + step} ${H} Z" fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  // pinceladas de árboles en la colina
  let treeDots = "";
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = 250 + rnd() * 120, r = 12 + rnd() * 16;
    treeDots += `<path d="M${x - r} ${y} q${r / 2} ${-r} ${r} ${-r * 0.2} q${r / 2} ${-r * 0.9} ${r} 0" fill="none" stroke="#6f9d5f" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  // baranda de piedra
  let rail = "";
  for (let x = 10; x < W; x += 34) {
    if (x > 690 && x < 910) continue; // abertura del camino
    rail += `<path d="M${x} 520 q-6 10 0 20 q6 10 0 22 h14 q-6 -12 0 -22 q6 -10 0 -20 z" fill="#f1ede0" stroke="${INK}" stroke-width="2"/>`;
  }
  // arbolitos podados a los lados del camino
  let topi = "";
  const rows = [[640, 560, 22], [560, 590, 28], [460, 630, 34], [330, 690, 42]];
  rows.forEach(([xl, y, r]) => {
    [xl, W - xl].forEach((x) => {
      topi += `<rect x="${x - 4}" y="${y}" width="8" height="${r * 1.2}" fill="#8a6a4a" stroke="${INK}" stroke-width="2"/>
        <rect x="${x - r * 0.6}" y="${y + r * 1.1}" width="${r * 1.2}" height="${r * 0.7}" fill="#cfd8c2" stroke="${INK}" stroke-width="2"/>
        <circle cx="${x}" cy="${y - r * 0.2}" r="${r}" fill="#9ccf86" stroke="${INK}" stroke-width="2.5"/>
        <path d="M${x - r * 0.5} ${y - r * 0.3} q${r * 0.3} ${-r * 0.4} ${r * 0.6} 0" fill="none" stroke="#c9eab6" stroke-width="3" stroke-linecap="round"/>`;
    });
  });
  // setos
  const hedge = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#86bf70" stroke="${INK}" stroke-width="2.5"/>
    <path d="M${x + 10} ${y + h * 0.4} q${w / 4} ${-h * 0.3} ${w / 2} 0" fill="none" stroke="#b6e19e" stroke-width="3" stroke-linecap="round"/>`;
  // flores
  let flowers = "";
  const fc = ["#ff9aa8", "#ffd84d", "#c5a8ff", "#ffffff", "#ff8b7e"];
  for (let i = 0; i < 90; i++) {
    const side = rnd() < 0.5 ? rnd() * 520 : W - rnd() * 520;
    const y = 640 + rnd() * 240;
    flowers += `<circle cx="${side}" cy="${y}" r="${3 + rnd() * 3}" fill="${fc[i % fc.length]}" stroke="${INK}" stroke-width="1.2"/>`;
  }

  return `
  <svg class="scene-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7eefa"/><stop offset="1" stop-color="#f6fcff"/></linearGradient>
      <linearGradient id="lawnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7ecc0"/><stop offset="1" stop-color="#b9dc9c"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#skyG)"/>
    <g class="sc-cloud" style="animation-duration:70s"><path d="M120 120 q10 -40 50 -30 q20 -30 55 -5 q35 -5 35 30 z" fill="#fff" stroke="${INK}" stroke-width="2.5"/></g>
    <g class="sc-cloud" style="animation-duration:95s;animation-delay:-40s"><path d="M1150 90 q10 -34 44 -26 q18 -26 48 -4 q30 -4 30 30 z" fill="#fff" stroke="${INK}" stroke-width="2.5"/></g>
    ${scallop(230, 40, 90, "#cfe6bf")}
    ${scallop(300, 50, 70, "#b4d79f")}
    ${treeDots}
    <!-- lago -->
    <rect x="0" y="400" width="${W}" height="80" fill="#bfe1ee" stroke="${INK}" stroke-width="3"/>
    <g stroke="#ffffff" stroke-width="3" stroke-linecap="round" class="sc-waves">
      <path d="M120 430 h60 M420 450 h90 M800 425 h70 M1150 445 h80 M1400 430 h60"/>
    </g>
    <!-- césped -->
    <rect x="0" y="478" width="${W}" height="${H - 478}" fill="url(#lawnG)" stroke="${INK}" stroke-width="3"/>
    <rect x="0" y="512" width="${W}" height="10" fill="#f1ede0" stroke="${INK}" stroke-width="2"/>
    ${rail}
    <rect x="0" y="560" width="${W}" height="10" fill="#f1ede0" stroke="${INK}" stroke-width="2"/>
    <!-- camino -->
    <path d="M700 520 L900 520 L1240 ${H} L360 ${H} Z" fill="#efe5cf" stroke="${INK}" stroke-width="3"/>
    ${topi}
    ${hedge(60, 600, 260, 40)}${hedge(1280, 600, 260, 40)}
    ${hedge(-20, 690, 300, 50)}${hedge(1320, 690, 300, 50)}
    <!-- fuente -->
    <g class="fountain">
      <ellipse cx="800" cy="760" rx="230" ry="46" fill="#e6e0cf" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="800" cy="752" rx="205" ry="34" fill="#a9d8ec" stroke="${INK}" stroke-width="2.5"/>
      <path d="M640 752 q40 -8 80 0 M880 748 q40 -8 80 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="786" y="660" width="28" height="92" fill="#e6e0cf" stroke="${INK}" stroke-width="2.5"/>
      <ellipse cx="800" cy="662" rx="60" ry="12" fill="#e6e0cf" stroke="${INK}" stroke-width="2.5"/>
      <g class="jet" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round">
        <path d="M800 655 C795 560 805 520 800 470" stroke="#d6f0fb" stroke-width="16"/>
        <path d="M800 655 C795 560 805 520 800 470" class="j1"/>
        <path d="M800 480 C760 500 735 560 740 640" class="j2"/>
        <path d="M800 480 C840 500 865 560 860 640" class="j2"/>
      </g>
    </g>
    ${flowers}
    <!-- arbustos del frente -->
    ${hedge(-40, 830, 380, 90)}${hedge(1260, 830, 400, 90)}
  </svg>`;
}

/* ---------------- Silvia caminante ---------------- */
const SILVIA_SVG = `
<svg class="w-svg" viewBox="0 0 120 210" aria-hidden="true">
  <ellipse cx="60" cy="204" rx="30" ry="5" fill="#00000026"/>
  <g class="w-body">
    <!-- piernas -->
    <g class="legL"><rect x="49" y="150" width="8" height="44" rx="3" fill="#f3cdb0" stroke="#2b2b2b" stroke-width="2"/>
      <ellipse cx="51" cy="196" rx="10" ry="5" fill="#6b4a32" stroke="#2b2b2b" stroke-width="2"/></g>
    <g class="legR"><rect x="63" y="150" width="8" height="44" rx="3" fill="#f3cdb0" stroke="#2b2b2b" stroke-width="2"/>
      <ellipse cx="69" cy="196" rx="10" ry="5" fill="#6b4a32" stroke="#2b2b2b" stroke-width="2"/></g>
    <!-- falda -->
    <path d="M40 116 L80 116 L90 160 L30 160 Z" fill="#8f8277" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- brazo de atrás con el libro -->
    <g class="armL">
      <path d="M40 84 Q30 100 36 118" stroke="#a98bd8" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M40 84 Q30 100 36 118" stroke="#2b2b2b" stroke-width="13" fill="none" stroke-linecap="round" opacity=".0"/>
      <rect x="28" y="104" width="20" height="26" rx="2" fill="#b97a45" stroke="#2b2b2b" stroke-width="2" transform="rotate(-8 38 117)"/>
      <rect x="31" y="108" width="12" height="6" fill="#f3e0c4" transform="rotate(-8 38 117)"/>
      <circle cx="40" cy="120" r="5" fill="#f3cdb0" stroke="#2b2b2b" stroke-width="1.8"/>
    </g>
    <!-- torso: suéter morado + blusa floreada -->
    <path d="M40 80 Q60 72 80 80 L84 122 L36 122 Z" fill="#a98bd8" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M52 79 L68 79 L66 122 L54 122 Z" fill="#fff6ef" stroke="#2b2b2b" stroke-width="1.8"/>
    <g fill="#ff9aa8"><circle cx="57" cy="88" r="2"/><circle cx="63" cy="97" r="2"/><circle cx="57" cy="107" r="2"/><circle cx="62" cy="116" r="2"/></g>
    <g fill="#8cc47a"><circle cx="61" cy="86" r="1.4"/><circle cx="58" cy="99" r="1.4"/><circle cx="63" cy="109" r="1.4"/></g>
    <!-- brazo que saluda -->
    <g class="armR">
      <path d="M80 84 Q90 100 86 118" stroke="#2b2b2b" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M80 84 Q90 100 86 118" stroke="#a98bd8" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="122" r="5.5" fill="#f3cdb0" stroke="#2b2b2b" stroke-width="1.8"/>
    </g>
    <!-- cabeza -->
    <rect x="55" y="70" width="10" height="10" fill="#f3cdb0"/>
    <g class="w-head">
      <ellipse cx="30" cy="62" rx="7" ry="13" fill="#b98a55" stroke="#2b2b2b" stroke-width="2" transform="rotate(20 30 62)"/>
      <ellipse cx="90" cy="62" rx="7" ry="13" fill="#b98a55" stroke="#2b2b2b" stroke-width="2" transform="rotate(-20 90 62)"/>
      <circle cx="60" cy="50" r="25" fill="#f6d3b8" stroke="#2b2b2b" stroke-width="2.5"/>
      <path d="M35 50 Q34 22 60 23 Q86 22 85 50 Q80 34 62 33 Q50 34 44 40 Q40 44 35 50 Z" fill="#b98a55" stroke="#2b2b2b" stroke-width="2"/>
      <path d="M48 31 q8 -4 16 -1" stroke="#d9b17f" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="35" cy="56" r="2" fill="#ffd84d" stroke="#2b2b2b" stroke-width="1"/>
      <circle cx="85" cy="56" r="2" fill="#ffd84d" stroke="#2b2b2b" stroke-width="1"/>
      <!-- lentes morados -->
      <g fill="#ffffff55" stroke="#7f53c4" stroke-width="3">
        <rect x="41" y="43" width="16" height="12" rx="5"/><rect x="63" y="43" width="16" height="12" rx="5"/>
        <path d="M57 48 h6" fill="none"/>
      </g>
      <path d="M45 50 q4 -4 8 0 M67 50 q4 -4 8 0" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="61" r="4" fill="#ff9aa8" opacity=".7"/><circle cx="76" cy="61" r="4" fill="#ff9aa8" opacity=".7"/>
      <path class="mouth" d="M51 62 Q60 73 69 62 Z" fill="#8a3434" stroke="#2b2b2b" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M55 66 q5 3 10 0" stroke="#ff9aa8" stroke-width="2" fill="none"/>
    </g>
  </g>
</svg>`;

const Walker = (() => {
  let el, svg, bubble, textEl, goBtn;
  let x = -140, dir = 1, target = 200, state = "idle", last = 0, timer = null, idx = 0, started = false, current = null;
  const SPEED = 70; // px/seg
  const WIDTH_BASE = 110;
  let WIDTH = WIDTH_BASE;
  let enabled = localStorage.getItem("silvia-walker") !== "0";

  function mount() {
    el = document.createElement("div");
    el.id = "walker";
    el.className = "walker hidden";
    el.innerHTML = `<div class="w-bubble hidden"><button class="w-x" title="Cerrar">✕</button><div class="w-text"></div>
      <div class="w-actions"><button class="btn small w-go hidden">Ir ➜</button><button class="btn small white w-next">Otro</button></div></div>${SILVIA_SVG}`;
    document.body.appendChild(el);
    svg = el.querySelector(".w-svg");
    bubble = el.querySelector(".w-bubble");
    textEl = el.querySelector(".w-text");
    goBtn = el.querySelector(".w-go");
    svg.addEventListener("click", () => { Sounds.play("boing"); talk(nextMessage()); });
    el.querySelector(".w-x").onclick = () => { hideBubble(); walkSomewhere(); };
    el.querySelector(".w-next").onclick = () => talk(nextMessage());
    goBtn.onclick = () => { if (current?.go) window.goToReminder(current.go); hideBubble(); walkSomewhere(); };
  }

  function greeting() {
    const h = new Date().getHours();
    const saludo = h < 12 ? "¡Buenos días" : h < 18 ? "¡Buenas tardes" : "¡Buenas noches";
    const n = window.getReminders ? window.getReminders().length : 0;
    return { text: `${saludo}! 👋 Soy la maestra Silvia. ${n ? `Tengo ${n} recordatorio${n > 1 ? "s" : ""} para vos.` : "¡Todo está al día! 🌟"}` };
  }

  const cheers = [
    "¡Qué lindo día para enseñar! ☀️",
    "Tocame cuando quieras y te digo qué falta 😊",
    "¡Todo al día! Me voy a dar una vueltita por el parque 🌳",
    "¿Ya tomaste agüita hoy? 💧",
  ];

  function nextMessage() {
    const list = window.getReminders ? window.getReminders() : [];
    if (!list.length) return { text: cheers[idx++ % cheers.length] };
    const m = list[idx++ % list.length];
    return m;
  }

  function talk(msg) {
    current = msg;
    state = "talk";
    el.classList.remove("walking");
    el.classList.add("waving");
    textEl.textContent = msg.text;
    goBtn.classList.toggle("hidden", !msg.go);
    bubble.classList.remove("hidden");
    requestAnimationFrame(placeBubble);
    placeBubble();
    Sounds.play("tweet");
    clearTimeout(timer);
    timer = setTimeout(() => { hideBubble(); walkSomewhere(); }, msg.go ? 11000 : 7000);
  }

  // que el globo nunca se salga de la pantalla (también en celular)
  function placeBubble() {
    if (bubble.classList.contains("hidden")) return;
    const bw = bubble.offsetWidth || 260;
    const wW = el.offsetWidth || WIDTH;
    const vw = window.innerWidth;
    let left = wW * 0.4; // a la derecha de la cabeza
    left = Math.min(left, vw - 12 - bw - x);
    left = Math.max(left, 12 - x);
    bubble.style.left = left + "px";
    const arrow = Math.min(bw - 34, Math.max(14, wW * 0.5 - left - 10));
    bubble.style.setProperty("--arrow", arrow + "px");
  }

  function hideBubble() { bubble.classList.add("hidden"); el.classList.remove("waving"); }

  function walkSomewhere() {
    clearTimeout(timer);
    WIDTH = el.offsetWidth || WIDTH_BASE;
    const max = window.innerWidth - WIDTH - 10;
    // a veces sale de la pantalla y vuelve a entrar por el otro lado
    if (Math.random() < 0.2) target = dir > 0 ? window.innerWidth + 40 : -WIDTH - 40;
    else {
      let t; do { t = 20 + Math.random() * Math.max(40, max - 20); } while (Math.abs(t - x) < 150 && max > 400);
      target = t;
    }
    dir = target > x ? 1 : -1;
    state = "walk";
    el.classList.add("walking");
    el.classList.remove("waving");
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    if (state === "walk") {
      x += dir * SPEED * dt;
      if ((dir > 0 && x >= target) || (dir < 0 && x <= target)) {
        x = target;
        if (x > window.innerWidth) { x = -WIDTH - 20; walkSomewhere(); }
        else if (x < -WIDTH) { x = window.innerWidth + 20; walkSomewhere(); }
        else { state = "pause"; el.classList.remove("walking"); timer = setTimeout(() => talk(nextMessage()), 600); }
      }
    }
    el.style.transform = `translateX(${x}px)`;
    svg.style.transform = `scaleX(${dir})`;
    requestAnimationFrame(frame);
  }

  function start() {
    if (started) return;
    started = true;
    el.classList.toggle("hidden", !enabled);
    x = -WIDTH; target = Math.min(window.innerWidth * 0.3, 360); dir = 1;
    state = "walk"; el.classList.add("walking");
    // primera parada: saludo
    const firstStop = () => {
      if (state === "walk") return requestAnimationFrame(firstStop);
      clearTimeout(timer); talk(greeting());
    };
    requestAnimationFrame(frame);
    requestAnimationFrame(firstStop);
  }

  return {
    mount, start,
    toggle() { enabled = !enabled; localStorage.setItem("silvia-walker", enabled ? "1" : "0"); if (started) el.classList.toggle("hidden", !enabled); return enabled; },
    get enabled() { return enabled; },
    say(text) { talk({ text }); },
  };
})();

document.getElementById("scene").innerHTML = buildScene();
Walker.mount();
