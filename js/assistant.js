/* =====================================================================
   Ayudante IA de la bitácora
   - Con clave de Anthropic: conversa con Claude desde el navegador.
     Conoce el manual de la página y, si la maestra lo permite, sus datos.
     Por defecto los nombres de los estudiantes se cambian por códigos
     (Est-01, Est-02…) antes de salir del navegador.
   - Sin clave: responde preguntas frecuentes con un manual incorporado.
   ===================================================================== */
const AI = (() => {
  const MODEL = "claude-opus-5-6";
  const KEY_STORE = "silvia-ia-clave";
  const OPT_STORE = "silvia-ia-opciones";
  const VIEWS = { grades: "Calificaciones", students: "Estudiantes", setup: "Porcentajes", log: "Bitácora", reminders: "Recordatorios", fees: "Cuotas", files: "Archivos" };

  const MANUAL = `Sos el Ayudante de la "Bitácora de la Maestra Silvia", una página web para llevar notas escolares en Costa Rica (curso lectivo 2027). Le hablás a la maestra Silvia Telleria, de forma cálida, breve y práctica, en español de Costa Rica (voseo: "tocá", "escribí"). Respuestas cortas: unas pocas oraciones o una lista breve. Usá **negritas** solo para resaltar lo clave.

CÓMO FUNCIONA LA PÁGINA
- Arriba: el selector de **Grupo** (puede tener varios grupos), el botón **+ Grupo** (pide nombre y grado 1° a 6°), 🚶‍♀️ muestra u oculta a Silvia caminando, 🔊 apaga o prende los sonidos.
- Pestañas de periodo: **1° Bimestre**, **2° Bimestre** y **⭐ Resumen anual**. Curso 2027: clases del 1 de marzo al 30 de noviembre; fechas de cada bimestre editables en Porcentajes.
- Secciones (en celular están en la barra de abajo):
  • **Calificaciones** (grades): tabla por bimestre. El botón ＋ de cada rubro agrega una actividad (nombre, puntos totales, fecha). Se escriben los puntos obtenidos y todo se calcula solo. ✏️ edita y 🗑️ borra una actividad. Enter o flechas ↑↓ para moverse.
  • **Estudiantes** (students): agregar uno por uno o pegar una lista (un nombre por línea, desde Excel o Word). Cambiar nombre del grupo, elegir grado, borrar grupo. 🎓 junto a un estudiante para eximirlo.
  • **Porcentajes** (setup): peso de cada rubro (por defecto Trabajo cotidiano 40%, Extra clase 20%, Exámenes 40%; deben sumar 100%), agregar Asistencia, Proyecto u otro rubro, grado del grupo, año, cantidad de bimestres, fechas, nota mínima para aprobar (70 por defecto). En 6° grado aparece la prueba nacional (nombre y peso, por defecto 30%).
  • **Bitácora** (log): notas diarias con fecha de lo que pasa en clase.
  • **Recordatorios** (reminders): recordatorios propios con fecha y una lista automática de lo que falta (notas vacías, porcentajes que no suman 100, grupos sin grado, cuotas vencidas, respaldos, bitácora del día).
  • **Cuotas** (fees): cobros de materiales (hojas, fotocopias…). Se crea una cuota con monto por estudiante y fecha límite; por estudiante se anota cuánto pagó (sirven abonos), ✓ si pagó todo o 📦 si trajo el material. Muestra lo recogido, lo que falta y quiénes deben.
  • **Archivos** (files): exportar a Excel (.xlsx con una hoja por grupo y bimestre, resumen anual y cuotas) o .csv; importar desde Excel los cambios (notas, estudiantes y actividades nuevas, pagos de cuotas); informe en Word (.doc); respaldo .txt para descargar y cargar en otra compu; en Chrome/Edge se puede vincular un .txt que se actualiza solo; botón para borrar todo.
- **Cálculo**: en cada rubro se suman puntos obtenidos ÷ puntos posibles; ese porcentaje × peso del rubro = aporte. Nota del bimestre = suma de aportes. Promedio anual = promedio de los bimestres con notas. En 6° grado: nota final = promedio × (100 − peso prueba)% + prueba × peso%. Aprueba con la nota mínima o más.
- **Eximidos**: escribir **E** en una actividad la exime solo a esa. Con 🎓 en Estudiantes se exime de un rubro completo en un bimestre o de la prueba de 6°; el peso del rubro eximido se reparte entre los demás.
- **Datos**: se guardan solos en el navegador de cada aparato. El celular y la compu no se sincronizan solos: se pasa con el respaldo .txt o el Excel. Si se borra el historial del navegador, se pierden; por eso conviene descargar respaldos.
- En el celular se puede instalar con "Agregar a pantalla de inicio".

REGLAS
- Cuando le indiqués una sección, agregá al final un botón con este formato exacto: [[ir:VISTA]] o [[ir:VISTA:BIMESTRE]] donde VISTA es grades, students, setup, log, reminders, fees o files, y BIMESTRE es 1, 2 o 0 (0 = Resumen anual). Máximo dos botones.
- Usá solo los datos que te doy. No inventés estudiantes, notas ni pagos. Si un dato no está, decilo.
- Los estudiantes pueden aparecer con códigos como Est-01. Usá siempre el código exacto al nombrarlos; la página lo cambia por el nombre real.
- No conocés las normas oficiales vigentes del MEP; si te preguntan porcentajes oficiales, reglamento de evaluación o fechas oficiales, dá una orientación general y recomendá confirmarlo con la dirección o el documento oficial del MEP.
- No podés cambiar datos de la página tú mismo: explicá cómo hacerlo.
- Podés ayudar también con tareas de maestra: redactar mensajes para padres, ideas de actividades, rúbricas, comentarios para informes.`;

  /* ---------------- opciones ---------------- */
  let opts = { share: true, protect: true };
  try { opts = { ...opts, ...JSON.parse(localStorage.getItem(OPT_STORE) || "{}") }; } catch (_) { /* sin almacenamiento */ }
  const saveOpts = () => { try { localStorage.setItem(OPT_STORE, JSON.stringify(opts)); } catch (_) {} };
  const getKey = () => { try { return localStorage.getItem(KEY_STORE) || ""; } catch (_) { return ""; } };

  /* ---------------- estado del chat ---------------- */
  let history = [];      // mensajes que se envían a la API (solo se agregan, nunca se editan)
  let frozenSystem = null; // system congelado al empezar la conversación
  let lastSnapshot = "";
  let busy = false;
  let aliasMap = null;   // { byId: Map(id→alias), byAlias: Map(alias→name) }

  /* ---------------- privacidad: códigos para los nombres ---------------- */
  function buildAliases() {
    const byId = new Map(), byAlias = new Map(), names = [];
    let n = 0;
    for (const g of S.groups) for (const s of [...g.students].sort(sortByName)) {
      const a = "Est-" + String(++n).padStart(2, "0");
      byId.set(s.id, a); byAlias.set(a, s.name); names.push([s.name, a]);
    }
    // también el primer nombre si es único y tiene 3+ letras
    const firsts = {};
    names.forEach(([nm]) => { const f = nm.split(/\s+/)[0]; firsts[normName(f)] = (firsts[normName(f)] || 0) + 1; });
    const extra = [];
    names.forEach(([nm, a]) => { const f = nm.split(/\s+/)[0]; if (f.length >= 3 && firsts[normName(f)] === 1 && f !== nm) extra.push([f, a]); });
    const all = [...names, ...extra].sort((x, y) => y[0].length - x[0].length);
    return { byId, byAlias, all };
  }
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function toAlias(text) {
    if (!opts.protect || !aliasMap) return text;
    let t = text;
    for (const [nm, a] of aliasMap.all) t = t.replace(new RegExp(`(^|[^\\p{L}])${reEsc(nm)}(?=$|[^\\p{L}])`, "giu"), `$1${a}`);
    return t;
  }
  function fromAlias(text) {
    if (!aliasMap) return text;
    return text.replace(/Est-\d{2,3}/g, (a) => aliasMap.byAlias.get(a) || a);
  }
  const who = (s) => (opts.protect ? aliasMap.byId.get(s.id) : s.name);

  /* ---------------- datos de la maestra en texto ---------------- */
  function snapshot() {
    if (!opts.share) return "La maestra eligió no compartir los datos de sus grupos. Respondé solo sobre cómo usar la página y temas generales.";
    const L = [];
    L.push(`Fecha de hoy: ${today()}. ${calendarStatus().text || ""}`);
    L.push(`Nota mínima para aprobar: ${S.passMark}. Bimestres: ${S.bimestres} (${S.periods.map((p, i) => `${i + 1}°: ${p.start || "?"} a ${p.end || "?"}`).join("; ")}).`);
    L.push(`Sección abierta ahora: ${VIEWS[S.ui.view] || S.ui.view}, ${S.ui.bim ? S.ui.bim + "° bimestre" : "Resumen anual"}, grupo ${G().name}.`);
    for (const g of S.groups) {
      L.push(`\n## Grupo ${g.name} · ${gradeLabel(g)} · ${g.students.length} estudiantes`);
      L.push(`Rubros: ${g.components.map((c) => `${c.name} ${c.weight}%`).join(", ")}${isSixth(g) ? `; ${g.nat.name} ${g.nat.weight}% de la nota final` : ""}.`);
      for (let b = 1; b <= S.bimestres; b++) {
        const acts = g.activities.filter((a) => a.bim === b);
        if (acts.length) L.push(`Actividades ${b}° bim.: ${acts.map((a) => `${compByKey(g, a.comp)?.name || a.comp}: ${a.name} (/${a.max}${a.date ? ", " + a.date : ""})`).join("; ")}.`);
      }
      for (const s of [...g.students].sort(sortByName)) {
        const parts = [];
        for (let b = 1; b <= S.bimestres; b++) {
          const r = bimGrade(g, s.id, b);
          const comps = g.components.map((c) => { const p = r.parts[c.key]; return p.exempt ? `${c.name} eximido` : p.percent === null ? null : `${c.name} ${round(p.percent, 1)}%`; }).filter(Boolean);
          const missing = g.activities.filter((a) => a.bim === b && num(g.scores[a.id]?.[s.id]) === null && !isEx(g.scores[a.id]?.[s.id]) && !s.exempt?.[`${b}:${a.comp}`]).map((a) => a.name);
          if (r.total !== null || comps.length || missing.length) parts.push(`B${b}: nota ${r.total === null ? "—" : round(r.total)}${comps.length ? ` (${comps.join(", ")})` : ""}${missing.length ? `, sin nota en: ${missing.join(", ")}` : ""}`);
        }
        const fg = finalGrade(g, s.id);
        const ex = Object.keys(s.exempt || {}).map((k) => exemptLabel(g, k));
        const fees = g.fees.map((f) => { const i = feeInfo(g, f, s.id); return i.owe > 0 ? `debe ${money(i.owe)} de ${f.name}` : null; }).filter(Boolean);
        L.push(`- ${who(s)}: ${parts.join(" | ") || "sin notas"}${fg.final !== null || fg.pending ? ` | final ${fg.final === null ? "pendiente" : round(fg.final)} (${condition(fg).replace(/^\S+\s/, "")})` : ""}${isSixth(g) && !fg.natEx ? ` | prueba ${g.natScores[s.id] ?? "sin nota"}` : ""}${ex.length ? ` | eximido: ${ex.join(", ")}` : ""}${fees.length ? ` | ${fees.join(", ")}` : ""}`);
      }
      for (const f of g.fees) {
        const t = feeTotals(g, f);
        L.push(`Cuota "${f.name}": ${money(f.amount)} c/u${f.due ? `, vence ${f.due}` : ""}. Recogido ${money(t.collected)}, falta ${money(t.owed)}, ${t.debtors} deben, ${t.kind} trajeron material.`);
      }
      const logs = [...g.log].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
      if (logs.length) L.push(`Bitácora reciente: ${logs.map((e) => `${e.date}: ${e.text.slice(0, 200)}`).join(" / ")}`);
    }
    const rems = getReminders();
    if (rems.length) L.push(`\nRecordatorios pendientes: ${rems.map((r) => r.text).join(" / ")}`);
    return toAlias(L.join("\n"));
  }

  /* ---------------- interfaz ---------------- */
  let panel, list, input, sendBtn, chips;
  function mount() {
    document.body.insertAdjacentHTML("beforeend", `
      <button id="aiFab" class="ai-fab" title="Preguntale al Ayudante IA">💬<span>Ayudante</span></button>
      <section id="aiPanel" class="ai-panel hidden" aria-label="Ayudante IA">
        <header class="ai-head">
          <div class="avatar small pose-report"></div>
          <div class="ai-title"><b>Ayudante IA</b><span id="aiMode"></span></div>
          <button class="icon-btn sm" id="aiNew" title="Nueva conversación">🧹</button>
          <button class="icon-btn sm" id="aiCfg" title="Configurar">⚙️</button>
          <button class="icon-btn sm" id="aiClose" title="Cerrar">✕</button>
        </header>
        <div class="ai-cfg hidden" id="aiCfgBox"></div>
        <div class="ai-list" id="aiList"></div>
        <div class="ai-chips" id="aiChips"></div>
        <form class="ai-form" id="aiForm">
          <textarea id="aiInput" rows="1" placeholder="Escribí tu pregunta…"></textarea>
          <button class="btn" id="aiSend" type="submit">➤</button>
        </form>
      </section>`);
    panel = $("#aiPanel"); list = $("#aiList"); input = $("#aiInput"); sendBtn = $("#aiSend"); chips = $("#aiChips");
    $("#aiFab").onclick = () => toggle(true);
    $("#aiClose").onclick = () => toggle(false);
    $("#aiNew").onclick = () => { reset(); Sounds.play("pop"); };
    $("#aiCfg").onclick = () => showCfg();
    $("#aiForm").onsubmit = (e) => { e.preventDefault(); ask(input.value); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
    input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(120, input.scrollHeight) + "px"; });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]"); if (!b) return;
      const [view, bim] = b.dataset.go.split(":");
      window.goToReminder({ view, bim: bim === undefined ? undefined : Number(bim) });
      if (window.innerWidth < 760) toggle(false);
    });
    chips.addEventListener("click", (e) => { const c = e.target.closest("button"); if (c) ask(c.textContent); });
    reset();
  }

  function toggle(open) {
    panel.classList.toggle("hidden", !open);
    $("#aiFab").classList.toggle("hidden", open);
    if (open) { Sounds.play("pop"); updateMode(); setTimeout(() => input.focus(), 50); }
  }

  function updateMode() {
    $("#aiMode").textContent = getKey() ? (opts.share ? (opts.protect ? "IA conectada · nombres protegidos" : "IA conectada · con tus datos") : "IA conectada · sin tus datos") : "Modo básico (sin IA)";
  }

  function reset() {
    history = []; frozenSystem = null; lastSnapshot = ""; aliasMap = null;
    list.innerHTML = "";
    const h = new Date().getHours();
    bubble("assistant", `${h < 12 ? "¡Buenos días" : h < 18 ? "¡Buenas tardes" : "¡Buenas noches"}, maestra! 👋 Soy tu ayudante. Preguntame cómo hacer algo en la página, dónde encontrar algo o consultas sobre tus grupos.${getKey() ? "" : "\n\nAhora estoy en **modo básico**: respondo dudas de cómo usar la página. Para hacerme cualquier pregunta, conectá la IA en ⚙️."}`);
    chips.innerHTML = ["¿Cómo agrego una tarea?", "¿Quiénes deben cuotas?", "¿Qué me falta por hacer?", "¿Cómo eximo a un estudiante?", "¿Quiénes van perdiendo?", "¿Cómo paso los datos al celular?"]
      .map((q) => `<button type="button">${q}</button>`).join("");
    chips.classList.remove("hidden");
  }

  function format(text) {
    let h = esc(text);
    const goes = [];
    h = h.replace(/\[\[ir:([a-z]+)(?::(\d))?\]\]/g, (_, v, b) => { if (VIEWS[v]) goes.push([v, b]); return ""; });
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/^\s*[-•]\s+(.*)$/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n/g, "")}</ul>`)
      .replace(/\n/g, "<br>");
    if (goes.length) h += `<div class="ai-go">${goes.slice(0, 2).map(([v, b]) => `<button class="btn small white" data-go="${v}${b !== undefined ? ":" + b : ""}">Ir a ${VIEWS[v]}${b !== undefined ? (b === "0" ? " · Resumen anual" : ` · ${b}° bim.`) : ""} ➜</button>`).join("")}</div>`;
    return h;
  }

  function bubble(role, text) {
    const d = document.createElement("div");
    d.className = "ai-msg " + role;
    d.innerHTML = format(text);
    list.appendChild(d);
    list.scrollTop = list.scrollHeight;
    return d;
  }

  function setBusy(b) { busy = b; sendBtn.disabled = b; sendBtn.textContent = b ? "…" : "➤"; }

  /* ---------------- preguntar ---------------- */
  async function ask(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    input.value = ""; input.style.height = "auto";
    chips.classList.add("hidden");
    bubble("user", q);
    Sounds.play("pop");
    if (!getKey()) { setTimeout(() => bubble("assistant", basicAnswer(q)), 250); return; }
    await askClaude(q);
  }

  async function askClaude(q) {
    setBusy(true);
    const out = bubble("assistant", "");
    out.classList.add("typing");
    out.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    try {
      if (!aliasMap) aliasMap = buildAliases();
      const snap = snapshot();
      if (!frozenSystem) {
        // el system se congela al empezar: los datos nuevos se agregan como mensajes de sistema
        frozenSystem = [
          { type: "text", text: MANUAL, cache_control: { type: "ephemeral" } },
          { type: "text", text: "DATOS DE LA MAESTRA AL EMPEZAR ESTA CONVERSACIÓN:\n" + snap },
        ];
        lastSnapshot = snap;
        history.push({ role: "user", content: toAlias(q) });
      } else {
        history.push({ role: "user", content: toAlias(q) });
        if (snap !== lastSnapshot) {
          history.push({ role: "system", content: "Los datos de la maestra cambiaron. Datos actualizados:\n" + snap });
          lastSnapshot = snap;
        }
      }
      const msg = await streamReply(out);
      history.push({ role: "assistant", content: msg.content }); // se guarda tal cual vino
      out.classList.remove("typing");
      const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      if (msg.stop_reason === "refusal") out.innerHTML = format("Perdón, no puedo ayudar con esa consulta. ¿Lo preguntás de otra forma?");
      else out.innerHTML = format(fromAlias(text) || "(sin respuesta)");
      if (msg.stop_reason === "max_tokens") out.insertAdjacentHTML("beforeend", "<br><i>(La respuesta quedó incompleta.)</i>");
    } catch (err) {
      history.pop(); // la pregunta no recibió respuesta: se quita para poder reintentar
      if (history.length && history[history.length - 1].role === "user") history.pop();
      out.classList.remove("typing");
      out.innerHTML = format(errorText(err));
      out.classList.add("err");
    } finally {
      setBusy(false);
      list.scrollTop = list.scrollHeight;
    }
  }

  async function streamReply(out, retried = false) {
    const client = new window.Anthropic({ apiKey: getKey(), dangerouslyAllowBrowser: true });
    let started = false, acc = "";
    try {
      const stream = client.beta.messages.stream({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: frozenSystem,
        messages: history,
      });
      stream.on("text", (delta) => {
        if (!started) { started = true; out.innerHTML = ""; }
        acc += delta;
        out.innerHTML = format(fromAlias(acc));
        list.scrollTop = list.scrollHeight;
      });
      return await stream.finalMessage();
    } catch (err) {
      // Si el historial quedó inválido (bloques de razonamiento), se quitan y se reintenta una vez
      if (!retried && err instanceof window.Anthropic.BadRequestError && /signature|thinking/i.test(err.message || "")) {
        history = history.map((m) => (m.role === "assistant" && Array.isArray(m.content) ? { ...m, content: m.content.filter((b) => b.type !== "thinking" && b.type !== "redacted_thinking") } : m));
        return streamReply(out, true);
      }
      throw err;
    }
  }

  function errorText(err) {
    const A = window.Anthropic;
    if (err instanceof A.AuthenticationError) return "🔑 La clave de la IA no es válida. Revisala en ⚙️.";
    if (err instanceof A.PermissionDeniedError) return "🔒 Esta clave no tiene permiso para usar este modelo. Revisá la cuenta en la consola de Anthropic.";
    if (err instanceof A.RateLimitError) return "⏳ Muchas preguntas seguidas o se acabó el saldo de la cuenta. Esperá un momento o revisá el saldo.";
    if (err instanceof A.BadRequestError) return /credit|balance/i.test(err.message || "") ? "💳 La cuenta de la IA no tiene saldo. Recargala en la consola de Anthropic." : "😕 La IA no pudo procesar la pregunta. Probá con 🧹 Nueva conversación.";
    if (err instanceof A.InternalServerError || err instanceof A.OverloadedError) return "😴 La IA está ocupada en este momento. Probá de nuevo en un ratito.";
    if (err instanceof A.APIConnectionError) return "📶 No hay conexión a internet o no se pudo llegar a la IA. Revisá la conexión.";
    if (err instanceof A.APIError) return "😕 Algo salió mal con la IA. Probá de nuevo.";
    console.error(err);
    return "😕 Algo salió mal. Probá de nuevo.";
  }

  /* ---------------- configuración ---------------- */
  function showCfg() {
    const box = $("#aiCfgBox");
    if (!box.classList.contains("hidden")) { box.classList.add("hidden"); return; }
    const k = getKey();
    box.innerHTML = `
      <h3>⚙️ Conectar la IA</h3>
      <p class="hint">El ayudante usa <b>Claude</b>, de Anthropic. Necesitás una <b>clave de API</b> de tu cuenta en <a href="https://platform.claude.com/" target="_blank" rel="noopener">platform.claude.com</a> (se paga por uso: cada pregunta cuesta más o menos entre ₡10 y ₡50, según cuántos datos haya). La clave se guarda <b>solo en este navegador</b>.</p>
      <label class="field">Clave de API<input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-…" value="${k ? "••••••••••••" : ""}"></label>
      <label class="chk"><input type="checkbox" id="aiShare" ${opts.share ? "checked" : ""}> Dejar que la IA vea mis grupos, notas y cuotas</label>
      <label class="chk"><input type="checkbox" id="aiProtect" ${opts.protect ? "checked" : ""} ${opts.share ? "" : "disabled"}> Proteger los nombres de los estudiantes (se envían como Est-01, Est-02…)</label>
      <p class="hint">Lo que preguntés y los datos que permitás se envían a Anthropic para responder. Con los nombres protegidos, los nombres reales no salen de este aparato.</p>
      <div class="row"><button class="btn" id="aiSaveCfg">Guardar</button>${k ? '<button class="btn white" id="aiDelKey">Quitar clave</button>' : ""}<span class="spacer"></span><button class="btn white" id="aiCloseCfg">Cerrar</button></div>`;
    box.classList.remove("hidden");
    $("#aiShare").onchange = (e) => { $("#aiProtect").disabled = !e.target.checked; };
    $("#aiSaveCfg").onclick = () => {
      const v = $("#aiKey").value.trim();
      try { if (v && !/^•+$/.test(v)) localStorage.setItem(KEY_STORE, v); } catch (_) {}
      opts.share = $("#aiShare").checked; opts.protect = $("#aiProtect").checked; saveOpts();
      box.classList.add("hidden"); updateMode(); reset(); toast(getKey() ? "IA conectada 🤖" : "Configuración guardada");
    };
    $("#aiCloseCfg").onclick = () => box.classList.add("hidden");
    const del = $("#aiDelKey");
    if (del) del.onclick = () => { try { localStorage.removeItem(KEY_STORE); } catch (_) {} box.classList.add("hidden"); updateMode(); reset(); toast("Clave quitada", "pop"); };
  }

  /* ---------------- modo básico (sin IA) ---------------- */
  const FAQ = [
    { k: ["agrego tarea", "agregar actividad", "nueva actividad", "tarea", "examen nuevo", "trabajo"], a: "En **Calificaciones**, elegí el bimestre y tocá el botón **＋** del rubro (Trabajo cotidiano, Extra clase o Exámenes). Poné el nombre y los puntos totales, y después escribí los puntos de cada estudiante. La nota se calcula sola. [[ir:grades]]" },
    { k: ["agregar estudiante", "alumno", "lista", "nombres", "pegar"], a: "En **Estudiantes** podés agregar uno por uno o pegar la lista completa (un nombre por línea, copiada de Excel o Word) y tocar **Agregar todos**. [[ir:students]]" },
    { k: ["exim", "exonera"], a: "Para eximir de **una actividad**, escribí **E** en lugar de la nota. Para eximir de **un rubro completo** (por ejemplo Exámenes) o de la prueba de 6°, andá a **Estudiantes** y tocá 🎓 junto al nombre. El peso de lo eximido se reparte entre los demás rubros. [[ir:students]]" },
    { k: ["porcentaje", "peso", "rubro", "valor"], a: "Los porcentajes de cada rubro se cambian en **Porcentajes**. Tienen que sumar 100%. Ahí también podés agregar Asistencia, Proyecto u otro rubro. [[ir:setup]]" },
    { k: ["cuota", "pago", "hojas", "material", "cobro", "deben", "debe"], a: null },
    { k: ["excel", "exportar", "descargar"], a: "En **Archivos** tocá **Descargar .xlsx**. Sale un Excel con una hoja por grupo y bimestre, el resumen anual y las cuotas. Si hacés cambios en ese Excel, subilo con **Importar desde Excel** y se pasan a la página. [[ir:files]]" },
    { k: ["word", "informe", "imprimir", "reporte"], a: "En **Archivos** tocá **Informe del grupo actual** para bajar un Word con las notas, el resumen anual, eximidos, cuotas y la bitácora. En Calificaciones también está el botón 🖨️ Imprimir. [[ir:files]]" },
    { k: ["respaldo", "celular", "otra compu", "pasar datos", "sincron", "perder", "backup", "txt"], a: "Los datos se guardan en cada aparato por separado. Para pasarlos, en **Archivos** descargá el **respaldo .txt** y en el otro aparato usá **Cargar respaldo .txt**. Conviene hacer un respaldo cada semana. [[ir:files]]" },
    { k: ["sexto", "6", "prueba nacional", "prueba"], a: "Si el grupo es de **6° grado** (se elige en Porcentajes), la prueba nacional cuenta en la nota final. Su nota (0 a 100) se escribe en el **Resumen anual**. [[ir:setup]] [[ir:grades:0]]" },
    { k: ["grado", "grupo nuevo", "otro grupo", "crear grupo"], a: "Tocá **+ Grupo** arriba, poné el nombre y el grado. Para cambiar el grado de un grupo que ya existe, andá a **Porcentajes**. [[ir:setup]]" },
    { k: ["bitacora", "diario", "anotar", "nota del dia"], a: "En **Bitácora** escribís lo que pasó en clase con su fecha. [[ir:log]]" },
    { k: ["recordatorio", "falta", "pendiente", "hacer"], a: null },
    { k: ["promedio", "nota final", "anual", "pasa", "aprueba", "perdiendo"], a: null },
    { k: ["calcula", "como se saca", "formula"], a: "En cada rubro se suman los puntos obtenidos y se dividen entre los puntos posibles. Ese porcentaje se multiplica por el peso del rubro. La nota del bimestre es la suma de esos aportes, y la anual es el promedio de los bimestres. [[ir:setup]]" },
    { k: ["fecha", "bimestre", "calendario", "vacaciones"], a: "Las fechas de cada bimestre se cambian en **Porcentajes**, en la parte de Curso lectivo. [[ir:setup]]" },
    { k: ["instalar", "app", "pantalla de inicio"], a: "En el celular, abrí la página y en el menú del navegador elegí **Agregar a pantalla de inicio**. Queda como una app con tu caricatura." },
  ];

  function basicAnswer(q) {
    const t = normName(q);
    let best = null, score = 0;
    for (const f of FAQ) {
      const s = f.k.reduce((a, k) => a + (t.includes(normName(k)) ? k.length : 0), 0);
      if (s > score) { score = s; best = f; }
    }
    if (best && best.a === null) {
      if (best.k.includes("cuota")) return debtors();
      if (best.k.includes("recordatorio")) {
        const r = getReminders();
        return r.length ? `Esto es lo que te falta:\n${r.slice(0, 6).map((x) => "- " + x.text).join("\n")}${r.length > 6 ? `\n- …y ${r.length - 6} más.` : ""} [[ir:reminders]]` : "¡Todo al día! 🌟 No tenés pendientes. [[ir:reminders]]";
      }
      if (best.k.includes("promedio")) return failing();
    }
    if (best) return best.a;
    return "No encontré eso en mi manual. Puedo ayudarte con: agregar tareas o estudiantes, porcentajes, eximidos, cuotas, Excel y Word, respaldos y recordatorios.\n\nPara preguntarme cualquier cosa, conectá la IA en ⚙️.";
  }

  function debtors() {
    const lines = [];
    for (const g of S.groups) for (const s of [...g.students].sort(sortByName)) {
      const owe = g.fees.map((f) => ({ f, i: feeInfo(g, f, s.id) })).filter((x) => x.i.owe > 0);
      if (owe.length) lines.push(`- **${s.name}** (${g.name}): ${owe.map((x) => `${x.f.name} ${money(x.i.owe)}`).join(", ")}`);
    }
    if (!S.groups.some((g) => g.fees.length)) return "Todavía no hay cuotas. Las creás en **Cuotas**. [[ir:fees]]";
    return lines.length ? `Deben:\n${lines.slice(0, 15).join("\n")}${lines.length > 15 ? `\n- …y ${lines.length - 15} más.` : ""} [[ir:fees]]` : "¡Nadie debe nada! 🎉 [[ir:fees]]";
  }

  function failing() {
    const lines = [];
    for (const g of S.groups) for (const s of g.students) {
      for (let b = 1; b <= S.bimestres; b++) {
        const t = bimGrade(g, s.id, b).total;
        if (t !== null && t < S.passMark) lines.push(`- **${s.name}** (${g.name}): ${fmt(t)} en el ${b}° bimestre`);
      }
    }
    return lines.length ? `Bajo ${S.passMark}:\n${lines.slice(0, 15).join("\n")} [[ir:grades:0]]` : `Nadie está bajo ${S.passMark} por ahora. 🌟 [[ir:grades:0]]`;
  }

  return { mount, toggle };
})();

AI.mount();
