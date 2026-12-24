/* =====================================================================
   Fondo de parque (ilustración original en SVG) y la Maestra Silvia
   animada que camina por la pantalla, saluda y da recordatorios.
   ===================================================================== */

/* ---------------- fondo ---------------- */
function buildScene() {
  const W = 1600, H = 900, INK = "#9aa596";
  const rnd = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
  const scallop = (y0, amp, step, fill, stroke = INK) => {
    let d = `M0 ${H} L0 ${y0}`;
    for (let x = 0; x <= W + step; x += step) {
      const h = y0 - amp * (0.5 + rnd());
      d += ` Q${x + step / 2} ${h} ${x + step} ${y0 + rnd() * 8}`;
    }
    return `<path d="${d} L${W + step} ${H} Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`;
  };
  // pinceladas de árboles en la colina
  let treeDots = "";
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = 250 + rnd() * 120, r = 12 + rnd() * 16;
    treeDots += `<path d="M${x - r} ${y} q${r / 2} ${-r} ${r} ${-r * 0.2} q${r / 2} ${-r * 0.9} ${r} 0" fill="none" stroke="#c3cdbb" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  // baranda de piedra
  let rail = "";
  for (let x = 10; x < W; x += 34) {
    if (x > 690 && x < 910) continue; // abertura del camino
    rail += `<path d="M${x} 520 q-6 10 0 20 q6 10 0 22 h14 q-6 -12 0 -22 q6 -10 0 -20 z" fill="#f2efe8" stroke="${INK}" stroke-width="1"/>`;
  }
  // arbolitos podados a los lados del camino
  let topi = "";
  const rows = [[640, 560, 22], [560, 590, 28], [460, 630, 34], [330, 690, 42]];
  rows.forEach(([xl, y, r]) => {
    [xl, W - xl].forEach((x) => {
      topi += `<rect x="${x - 4}" y="${y}" width="8" height="${r * 1.2}" fill="#c3b5a3" stroke="${INK}" stroke-width="1"/>
        <rect x="${x - r * 0.6}" y="${y + r * 1.1}" width="${r * 1.2}" height="${r * 0.7}" fill="#e2e5dc" stroke="${INK}" stroke-width="1"/>
        <circle cx="${x}" cy="${y - r * 0.2}" r="${r}" fill="#cbd7c1" stroke="${INK}" stroke-width="1.2"/>
        <path d="M${x - r * 0.5} ${y - r * 0.3} q${r * 0.3} ${-r * 0.4} ${r * 0.6} 0" fill="none" stroke="#e3ebdc" stroke-width="1.4" stroke-linecap="round"/>`;
    });
  });
  // setos
  const hedge = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#cdd8c3" stroke="${INK}" stroke-width="1.2"/>
    <path d="M${x + 10} ${y + h * 0.4} q${w / 4} ${-h * 0.3} ${w / 2} 0" fill="none" stroke="#e1e9da" stroke-width="1.4" stroke-linecap="round"/>`;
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
      <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f3"/><stop offset="1" stop-color="#f8f9f8"/></linearGradient>
      <linearGradient id="lawnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eee2"/><stop offset="1" stop-color="#dfe6d6"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#skyG)"/>
    <g class="sc-cloud" style="animation-duration:70s"><path d="M120 120 q10 -40 50 -30 q20 -30 55 -5 q35 -5 35 30 z" fill="#fff" stroke="${INK}" stroke-width="1.2"/></g>
    <g class="sc-cloud" style="animation-duration:95s;animation-delay:-40s"><path d="M1150 90 q10 -34 44 -26 q18 -26 48 -4 q30 -4 30 30 z" fill="#fff" stroke="${INK}" stroke-width="1.2"/></g>
    ${scallop(230, 40, 90, "#e3e9dd")}
    ${scallop(300, 50, 70, "#d6dfcf")}
    ${treeDots}
    <!-- lago -->
    <rect x="0" y="400" width="${W}" height="80" fill="#dde8ec" stroke="${INK}" stroke-width="1.4"/>
    <g stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" class="sc-waves">
      <path d="M120 430 h60 M420 450 h90 M800 425 h70 M1150 445 h80 M1400 430 h60"/>
    </g>
    <!-- césped -->
    <rect x="0" y="478" width="${W}" height="${H - 478}" fill="url(#lawnG)" stroke="${INK}" stroke-width="1.4"/>
    <rect x="0" y="512" width="${W}" height="10" fill="#f2efe8" stroke="${INK}" stroke-width="1"/>
    ${rail}
    <rect x="0" y="560" width="${W}" height="10" fill="#f2efe8" stroke="${INK}" stroke-width="1"/>
    <!-- camino -->
    <path d="M700 520 L900 520 L1240 ${H} L360 ${H} Z" fill="#efeadf" stroke="${INK}" stroke-width="1.4"/>
    ${topi}
    ${hedge(60, 600, 260, 40)}${hedge(1280, 600, 260, 40)}
    ${hedge(-20, 690, 300, 50)}${hedge(1320, 690, 300, 50)}
    <!-- fuente -->
    <g class="fountain">
      <ellipse cx="800" cy="760" rx="230" ry="46" fill="#ebe7dd" stroke="${INK}" stroke-width="1.4"/>
      <ellipse cx="800" cy="752" rx="205" ry="34" fill="#dce8ec" stroke="${INK}" stroke-width="1.2"/>
      <path d="M640 752 q40 -8 80 0 M880 748 q40 -8 80 0" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <rect x="786" y="660" width="28" height="92" fill="#ebe7dd" stroke="${INK}" stroke-width="1.2"/>
      <ellipse cx="800" cy="662" rx="60" ry="12" fill="#ebe7dd" stroke="${INK}" stroke-width="1.2"/>
      <g class="jet" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round">
        <path d="M800 655 C795 560 805 520 800 470" stroke="#d6f0fb" stroke-width="16"/>
        <path d="M800 655 C795 560 805 520 800 470" class="j1"/>
        <path d="M800 480 C760 500 735 560 740 640" class="j2"/>
        <path d="M800 480 C840 500 865 560 860 640" class="j2"/>
      </g>
    </g>
    <!-- arbustos del frente -->
    ${hedge(-40, 830, 380, 90)}${hedge(1260, 830, 400, 90)}
  </svg>`;
}

/* ---------------- Silvia caminante (su caricatura recortada en dos capas) ---------------- */
/* Canelo: perrito original estilo tira cómica (color caramelo, orejas cafés, parche en el ojo y pañoleta). */
const PUP_SVG = `
<svg class="pup-svg" viewBox="0 0 120 110" aria-hidden="true">
  <ellipse cx="58" cy="104" rx="38" ry="5" fill="#00000022"/>
  <g class="pup-body">
    <!-- cola -->
    <g class="pup-tail"><path d="M30 84 C14 80 10 64 18 56 C20 66 26 72 34 74" fill="#d9a066" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round"/></g>
    <!-- cuerpo sentado -->
    <path d="M30 98 C24 78 32 60 52 56 C72 52 84 66 84 82 L84 98 Z" fill="#d9a066" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M44 74 q6 -6 14 -2" fill="none" stroke="#b98149" stroke-width="2" stroke-linecap="round"/>
    <!-- patas -->
    <path d="M62 98 L62 80 M74 98 L74 80" stroke="#2b2b2b" stroke-width="2.5"/>
    <ellipse cx="64" cy="99" rx="8" ry="4" fill="#f3d2a2" stroke="#2b2b2b" stroke-width="2.2"/>
    <ellipse cx="78" cy="99" rx="8" ry="4" fill="#f3d2a2" stroke="#2b2b2b" stroke-width="2.2"/>
    <ellipse cx="38" cy="99" rx="9" ry="4.5" fill="#d9a066" stroke="#2b2b2b" stroke-width="2.2"/>
    <!-- pañoleta -->
    <path d="M54 54 L88 52 L74 70 Z" fill="#4fb3bf" stroke="#2b2b2b" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="72" cy="58" r="1.6" fill="#fff"/><circle cx="78" cy="56" r="1.6" fill="#fff"/>
    <!-- cabeza -->
    <g class="pup-head">
      <g class="pup-ear-back"><path d="M58 22 C48 22 44 36 48 48 C52 46 56 38 60 30 Z" fill="#8a5a34" stroke="#2b2b2b" stroke-width="2.2" stroke-linejoin="round"/></g>
      <path d="M56 30 C56 14 72 8 86 12 C98 16 104 28 100 40 C108 40 112 46 108 52 C102 58 90 56 82 54 C70 56 58 50 56 40 Z" fill="#d9a066" stroke="#2b2b2b" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M86 40 C96 38 108 42 108 50 C104 56 92 56 84 52 Z" fill="#f3d2a2" stroke="#2b2b2b" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="106" cy="45" rx="4.5" ry="3.5" fill="#3b2416"/>
      <circle cx="105" cy="44" r="1.1" fill="#fff"/>
      <path d="M92 53 q5 4 10 1" fill="none" stroke="#2b2b2b" stroke-width="2" stroke-linecap="round"/>
      <path d="M95 55 q2 6 6 2 q-1 -3 -6 -2" fill="#ff8b9a" stroke="#2b2b2b" stroke-width="1.5"/>
      <!-- parche y ojo -->
      <ellipse cx="84" cy="30" rx="9" ry="8" fill="#b9773f"/>
      <g class="pup-eye"><ellipse cx="85" cy="30" rx="3.4" ry="4.2" fill="#2b2b2b"/><circle cx="86.2" cy="28.4" r="1.2" fill="#fff"/></g>
      <path d="M79 21 q6 -4 12 0" fill="none" stroke="#2b2b2b" stroke-width="2" stroke-linecap="round"/>
      <circle cx="96" cy="48" r="0" />
      <g class="pup-ear"><path d="M66 16 C58 14 54 24 56 36 C62 38 68 30 70 22 Z" fill="#8a5a34" stroke="#2b2b2b" stroke-width="2.2" stroke-linejoin="round"/></g>
      <path d="M72 12 q2 -6 6 -4" fill="none" stroke="#2b2b2b" stroke-width="2" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;

const MAESTRA_HTML = `<div class="w-svg" role="button" title="Tocame y te digo qué falta">
  <div class="maestra">
    <img class="cuerpo" src="assets/maestra-cuerpo.png?v=2" alt="Maestra Silvia" draggable="false">
    <img class="brazo" src="assets/maestra-brazo.png?v=2" alt="" draggable="false">
    <span class="saludo-lineas"><i></i><i></i><i></i></span>
  </div>
</div>`;

/* Silvia acompañante: se queda quieta en una esquina (sin caminar, para no cansar la vista).
   Saluda una vez al entrar y, si hay pendientes, avisa uno cada pocos minutos. Tocarla muestra el siguiente. */
window.Walker = (() => {
  let el, fig, bubble, textEl, goBtn;
  let timer = null, every = null, idx = 0, started = false, current = null;
  const PAUSE = 180000; // un aviso cada 3 minutos como máximo
  const SHOW = 9000;    // tiempo que se ve el globo
  let enabled = localStorage.getItem("silvia-walker") !== "0";

  function mount() {
    el = document.createElement("div");
    el.id = "walker";
    el.className = "walker hidden";
    el.innerHTML = `<div class="pup" role="button" title="Canelo · tocalo">${PUP_SVG}<span class="pup-say">¡Guau!</span></div><div class="w-bubble hidden"><button class="w-x" title="Cerrar">✕</button><div class="w-text"></div>
      <div class="w-actions"><button class="btn small w-go hidden">Ir ➜</button><button class="btn small white w-next">Otro</button></div></div>${MAESTRA_HTML}`;
    document.body.appendChild(el);
    fig = el.querySelector(".w-svg");
    // Canelo: mueve la cola y parpadea de vez en cuando; si lo tocan, ladra
    const pup = el.querySelector(".pup");
    const wag = () => { pup.classList.remove("wag"); void pup.offsetWidth; pup.classList.add("wag"); };
    pup.addEventListener("click", () => {
      Sounds.play("bark"); wag();
      pup.classList.remove("hop"); void pup.offsetWidth; pup.classList.add("hop");
    });
    setInterval(() => { if (!document.hidden) wag(); }, 14000);
    setInterval(() => { if (!document.hidden) { pup.classList.add("blink"); setTimeout(() => pup.classList.remove("blink"), 220); } }, 5200);
    setTimeout(wag, 1500);
    bubble = el.querySelector(".w-bubble");
    textEl = el.querySelector(".w-text");
    goBtn = el.querySelector(".w-go");
    fig.addEventListener("click", () => { Sounds.play("pop"); talk(nextMessage()); });
    el.querySelector(".w-x").onclick = hideBubble;
    el.querySelector(".w-next").onclick = () => talk(nextMessage());
    goBtn.onclick = () => { if (current?.go) window.goToReminder(current.go); hideBubble(); };
  }

  function greeting() {
    const h = new Date().getHours();
    const saludo = h < 12 ? "¡Buenos días" : h < 18 ? "¡Buenas tardes" : "¡Buenas noches";
    const n = window.getReminders ? window.getReminders().length : 0;
    return { text: `${saludo}! ${n ? `Tenés ${n} pendiente${n > 1 ? "s" : ""}. Tocame para verlos.` : "Todo está al día."}` };
  }

  function nextMessage() {
    const list = window.getReminders ? window.getReminders() : [];
    if (!list.length) return { text: "Todo está al día. 🌟" };
    return list[idx++ % list.length];
  }

  function talk(msg) {
    current = msg;
    textEl.textContent = msg.text;
    goBtn.classList.toggle("hidden", !msg.go);
    bubble.classList.remove("hidden");
    // saludo corto con la mano (unos segundos) y luego quieta
    el.classList.remove("waving"); void el.offsetWidth; el.classList.add("waving");
    clearTimeout(timer);
    timer = setTimeout(hideBubble, msg.go ? SHOW + 4000 : SHOW);
  }

  function hideBubble() { bubble.classList.add("hidden"); el.classList.remove("waving"); }

  function start() {
    if (started) return;
    started = true;
    el.classList.toggle("hidden", !enabled);
    setTimeout(() => enabled && talk(greeting()), 1200);
    every = setInterval(() => {
      if (!enabled || document.hidden || !bubble.classList.contains("hidden")) return;
      const list = window.getReminders ? window.getReminders() : [];
      if (list.length) talk(nextMessage());
    }, PAUSE);
  }

  return {
    mount, start,
    toggle() { enabled = !enabled; localStorage.setItem("silvia-walker", enabled ? "1" : "0"); if (started) el.classList.toggle("hidden", !enabled); if (!enabled) hideBubble(); return enabled; },
    get enabled() { return enabled; },
    say(text) { talk({ text }); },
    // foto o personaje del docente en lugar de la caricatura
    setPhoto(url) {
      if (!fig) return;
      if (url) { if (fig.dataset.photo !== url) { fig.innerHTML = `<img class="w-photo" src="${url}" alt="">`; fig.dataset.photo = url; } }
      else if (fig.dataset.photo) { fig.innerHTML = MAESTRA_HTML.replace(/^<div[^>]*>|<\/div>$/g, ""); delete fig.dataset.photo; }
    },
  };
})();

document.getElementById("scene").innerHTML = buildScene();
Walker.mount();
