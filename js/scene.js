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
const MAESTRA_HTML = `<div class="w-svg" role="button" title="Tocame y te digo qué falta">
  <div class="maestra">
    <img class="cuerpo" src="assets/maestra-cuerpo.png" alt="Maestra Silvia" draggable="false">
    <img class="brazo" src="assets/maestra-brazo.png" alt="" draggable="false">
    <span class="saludo-lineas"><i></i><i></i><i></i></span>
  </div>
</div>`;

/* Silvia acompañante: se queda quieta en una esquina (sin caminar, para no cansar la vista).
   Saluda una vez al entrar y, si hay pendientes, avisa uno cada pocos minutos. Tocarla muestra el siguiente. */
const Walker = (() => {
  let el, fig, bubble, textEl, goBtn;
  let timer = null, every = null, idx = 0, started = false, current = null;
  const PAUSE = 180000; // un aviso cada 3 minutos como máximo
  const SHOW = 9000;    // tiempo que se ve el globo
  let enabled = localStorage.getItem("silvia-walker") !== "0";

  function mount() {
    el = document.createElement("div");
    el.id = "walker";
    el.className = "walker hidden";
    el.innerHTML = `<div class="w-bubble hidden"><button class="w-x" title="Cerrar">✕</button><div class="w-text"></div>
      <div class="w-actions"><button class="btn small w-go hidden">Ir ➜</button><button class="btn small white w-next">Otro</button></div></div>${MAESTRA_HTML}`;
    document.body.appendChild(el);
    fig = el.querySelector(".w-svg");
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
  };
})();

document.getElementById("scene").innerHTML = buildScene();
Walker.mount();
