/* =====================================================================
   Asistente de ayuda de la bitácora
   No usa internet ni IA: busca la respuesta en un manual incorporado y,
   para algunas preguntas (quién debe, qué falta, quién va bajo), revisa
   los datos guardados en este navegador.
   ===================================================================== */
const Help = (() => {
  const VIEWS = { attendance: "Asistencia", grades: "Calificaciones", students: "Estudiantes", setup: "Porcentajes", log: "Bitácora", reminders: "Recordatorios", fees: "Cuotas", files: "Archivos" };

  /* ---------------- manual: temas, palabras clave y respuesta ---------------- */
  const TOPICS = [
    { t: "Agregar una tarea o examen", k: ["agrego tarea", "agregar tarea", "agregar actividad", "nueva actividad", "tarea", "examen", "quiz", "prueba corta", "trabajo", "actividad"],
      a: "En **Calificaciones**, elegí el periodo y tocá el botón **＋** del rubro (Trabajo cotidiano, Extra clase o Exámenes). Escribí el nombre y los puntos totales. Después anotá los puntos de cada estudiante: la nota se calcula sola. [[ir:grades]]" },
    { t: "Editar o borrar una actividad", k: ["borrar actividad", "editar actividad", "cambiar puntos", "eliminar tarea", "borrar tarea", "me equivoque", "tarea", "examen", "actividad", "borr", "elimin", "edit", "modific", "quit"],
      a: "En **Calificaciones**, en el encabezado de la actividad tocá ✏️ para cambiar el nombre, los puntos o la fecha, o 🗑️ para borrarla con sus notas. [[ir:grades]]" },
    { t: "Escribir notas", k: ["escribir nota", "poner nota", "anotar nota", "puntos", "calificar", "llenar notas"],
      a: "En **Calificaciones** escribí los **puntos obtenidos** (no el porcentaje) en cada casilla. Con **Enter** o las flechas ↑ ↓ pasás al siguiente estudiante. Si un número sale en rojo, es mayor que los puntos totales. [[ir:grades]]" },
    { t: "Agregar estudiantes", k: ["agregar estudiante", "alumno", "lista de estudiantes", "nombres", "pegar lista", "matricula"],
      a: "En **Estudiantes** podés agregar uno por uno o **pegar la lista completa** (un nombre por línea, copiada de Excel o Word) y tocar **Agregar todos**. [[ir:students]]" },
    { t: "Cambiar o quitar un estudiante", k: ["cambiar nombre", "corregir nombre", "quitar estudiante", "borrar estudiante", "se fue", "traslado", "quit", "alumno", "estudiante"],
      a: "En **Estudiantes**, tocá el nombre para corregirlo. Con 🗑️ se quita del grupo junto con sus notas (hacé un respaldo antes por si acaso). [[ir:students]]" },
    { t: "Eximir a un estudiante", k: ["exim", "exonera", "exento", "adecuacion", "articulo 49", "90", "95", "ultima prueba"],
      a: () => "**Eximirse de la última prueba (" + (RULES.eximir?.articulo || "art. 49") + "):** en **Estudiantes** la página revisa sola quién cumple: " + S.exemptMark + " o más en el primer periodo y " + S.exemptMark + " o más en cada rubro del segundo periodo (sin contar la última prueba). Creá la última prueba con su fecha y tocá **Eximir a los que cumplen**. La conducta se revisa aparte.\n\nTambién podés eximir a mano: escribí **E** en una actividad, o tocá 🎓 junto al nombre para eximir de un rubro completo o de la prueba de 6°. El peso de lo eximido se reparte entre los demás rubros. [[ir:students]]" },
    { t: "Cambiar los porcentajes", k: ["porcentaje", "peso", "rubro", "valor", "cotidiano", "extra clase", "asistencia", "proyecto"],
      a: () => "Cada grupo usa los porcentajes del MEP de su ciclo. **Primer ciclo (1° a 3°):** " + (RULES.componentesPorCiclo?.[1] || COMP_PRESETS).map((c) => `${c.name} ${c.weight}%`).join(", ") + ". **Segundo ciclo (4° a 6°):** " + (RULES.componentesPorCiclo?.[2] || COMP_PRESETS).map((c) => `${c.name} ${c.weight}%`).join(", ") + ". En **Porcentajes** podés cambiarlos (tienen que sumar 100%) o volver a los del MEP con un botón. [[ir:setup]]" },
    { t: "Calificar pruebas (valor y puntos)", k: ["prueba", "examen", "valor", "porcentaje de la prueba", "puntos obtenidos", "20%", "15%"],
      a: () => "Cada prueba tiene **puntos** y **valor (%)**. Al crearla con ＋ en Pruebas ponés, por ejemplo, 40 puntos y valor 20%; la segunda prueba lleva el resto (ej. 15%) para completar el " + ((RULES.componentesPorCiclo?.[1] || COMP_PRESETS).find((c) => c.key === "exa")?.weight ?? 35) + "%. Escribís los **puntos obtenidos** y la página saca la nota y el %: 36 de 40 → nota 90 → 18% de 20%. [[ir:grades]]" },
    { t: "Trabajo cotidiano por porcentaje", k: ["cotidiano", "trabajo cotidiano", "trabajo en clase", "indicador"],
      a: () => "El **Trabajo cotidiano** se califica igual que las pruebas: cada trabajo tiene **puntos** y **valor (%)**, y entre todos suman el " + ((RULES.componentesPorCiclo?.[1] || COMP_PRESETS).find((c) => c.key === "cot")?.weight ?? 50) + "% del periodo (ej. 5 trabajos de 10%). Escribís los puntos obtenidos y la página muestra la nota, el % ganado y el total de puntos (ej. 36 de 40). [[ir:grades]]" },
    { t: "Tareas con rúbrica", k: ["tarea", "rubrica", "inicial", "intermedio", "avanzado", "nivel"],
      a: "Las tareas se califican con rúbrica: **1 Inicial, 2 Intermedio, 3 Avanzado** (0 si no la entregó). Cada tarea vale 3 puntos; la página suma los puntos (ej. 6 de 9), saca la nota y el % del rubro Tareas. Creá cada tarea con ＋ en Tareas y elegí el nivel de cada estudiante. [[ir:grades]]" },
    { t: "Primer y Segundo ciclo", k: ["ciclo", "primer ciclo", "segundo ciclo", "1 a 3", "4 a 6"],
      a: "Los grupos se dividen por ciclo según el grado: **Primer ciclo** (1°, 2° y 3°) y **Segundo ciclo** (4°, 5° y 6°). Cada grupo usa los porcentajes del MEP de su ciclo. El grado se elige al crear el grupo o en **Porcentajes**. [[ir:setup]]" },
    { t: "Pasar lista y asistencia", k: ["asistencia", "lista", "ausencia", "ausente", "falto", "falta", "justificada", "injustificada", "tardia", "llego tarde"],
      a: () => { const at = RULES.asistencia || {}; return "En **Asistencia** (📋) pasás lista cada día: tocá **Todos presentes** y después marcá a quien faltó: ❌ ausencia injustificada, 📝 justificada, ⏰ tardía de menos de 10 min (media ausencia) o ⏰+ de más de 10 min. El calendario muestra los días con lista tomada. El rubro **Asistencia** de Calificaciones se llena solo (" + (at.articulo || "art. 37") + "): con menos de 10% de ausencias injustificadas tiene el 5% completo y baja por tramos. Las justificadas no rebajan. [[ir:attendance]]"; } },
    { t: "Cómo se calcula la nota", k: ["calcula", "como se saca", "formula", "por que tiene esa nota", "nota del periodo"],
      a: "En cada rubro se suman los puntos obtenidos y se dividen entre los puntos posibles. Ese porcentaje se multiplica por el peso del rubro. La **nota del periodo** es la suma de esos aportes y la **anual** es el promedio de los periodos. [[ir:setup]]" },
    { t: "Nota mínima para aprobar", k: ["nota minima", "aprobar con", "70", "minimo", "aprobado"],
      a: "La nota para aprobar (70 por defecto) se cambia en **Porcentajes**, en la parte de Curso lectivo. [[ir:setup]]" },
    { t: "Prueba de 6° grado", k: ["sexto", "6 grado", "prueba nacional", "faro"],
      a: () => "Si el grupo es de **6° grado** (se elige en Porcentajes), la prueba nacional cuenta en la nota final. Su nota (0 a 100) se escribe en el **Resumen anual**. Según el MEP pesa " + (RULES.pruebaNacional6?.peso ?? 40) + "% de la nota final; se puede cambiar en Porcentajes. [[ir:setup]] [[ir:grades:0]]" },
    { t: "Crear otro grupo", k: ["grupo nuevo", "otro grupo", "crear grupo", "seccion", "grado", "nombre del grupo", "borrar grupo", "cambiar de grupo"],
      a: "Tocá **+ Grupo** arriba, poné el nombre y el grado. Para cambiar de grupo, usá el selector **Grupo** de arriba. El **nombre** del grupo se cambia (o el grupo se borra) en **Estudiantes**, y el **grado** en **Porcentajes**. [[ir:students]] [[ir:setup]]" },
    { t: "Fechas de los periodos", k: ["fecha", "periodo", "calendario", "vacaciones", "periodo"],
      a: () => "Calendario MEP " + RULES.cursoLectivo + ": " + RULES.periodos.map((p, i) => `**${i + 1}° periodo** del ${p.start} al ${p.end}`).join(", ") + ". Las fechas se cambian en **Porcentajes**, en Curso lectivo. [[ir:setup]]" },
    { t: "Ver el resumen del año", k: ["promedio", "nota final", "anual", "resumen", "quien pasa", "quien aprueba"],
      a: "Tocá **⭐ Resumen anual** (junto a los periodos) para ver la nota de cada periodo, el promedio, la nota final y si aprueba. [[ir:grades:0]]" },
    { t: "Cuotas de materiales", k: ["cuota", "cobro", "hojas", "material", "fotocopias", "abono", "pago"],
      a: "En **Cuotas** creás un cobro (nombre, monto y fecha límite). Para cada estudiante anotás cuánto pagó (sirven abonos), tocás ✓ si pagó todo o marcás 📦 si trajo el material. Abajo ves **quiénes deben**. [[ir:fees]]" },
    { t: "Bitácora del día", k: ["bitacora", "diario", "anotar lo que paso", "observacion"],
      a: "En **Bitácora** escribís lo que pasó en clase con su fecha. Salen ordenadas de la más nueva a la más vieja. [[ir:log]]" },
    { t: "Recordatorios", k: ["recordatorio", "recordar", "avisar", "agenda"],
      a: "En **Recordatorios** podés anotar cosas con fecha (por ejemplo \"Entregar notas a dirección\"). Ahí también ves lo que falta, revisado automáticamente. [[ir:reminders]]" },
    { t: "Exportar a Excel", k: ["excel", "exportar", "descargar notas", "xlsx", "csv"],
      a: "En **Archivos** tocá **Descargar .xlsx**. Sale un Excel con una hoja por grupo y periodo, el resumen anual y las cuotas. [[ir:files]]" },
    { t: "Pasar cambios de Excel a la página", k: ["importar", "subir excel", "cambie en excel", "actualizar desde excel"],
      a: "En **Archivos** tocá **Importar desde Excel** y elegí el archivo. Se pasan las notas, estudiantes y actividades nuevas y los pagos de cuotas. No cambiés los nombres de las hojas ni la primera columna. [[ir:files]]" },
    { t: "Informe en Word o imprimir", k: ["word", "informe", "imprimir", "reporte", "papel"],
      a: "En **Archivos** tocá **Informe del grupo actual** para bajar un Word con notas, resumen anual, eximidos, cuotas y bitácora. En Calificaciones también está 🖨️ **Imprimir**. [[ir:files]]" },
    { t: "Respaldos y pasar datos al celular", k: ["respaldo", "celular", "otra compu", "pasar datos", "sincron", "perder", "backup", "txt", "guardar"],
      a: "Todo se guarda solo en este aparato. Para no perder nada, en **Archivos** descargá el **respaldo .txt** cada semana. Para pasar los datos a otro aparato, abrí la página allá y usá **Cargar respaldo .txt**. [[ir:files]]" },
    { t: "Instalar en el celular", k: ["instalar", "app", "pantalla de inicio", "icono"],
      a: "En el celular, abrí la página y en el menú del navegador elegí **Agregar a pantalla de inicio**. Queda como una app con tu caricatura." },
    { t: "Sonidos y Silvia en la esquina", k: ["sonido", "silencio", "ruido", "ocultar silvia", "quitar muñeca", "esconder", "perro", "perrito", "canelo"],
      a: "Arriba a la derecha: 🔊 apaga o prende los sonidos y 🚶‍♀️ muestra u oculta a Silvia y a Canelo, el perrito, en la esquina. Si tocás a Canelo, ladra." },
    { t: "Cambios del MEP", k: ["mep", "lineamiento", "reglamento", "actualiza", "cambio del mep", "norma", "oficial"],
      a: () => "La página revisa los lineamientos del MEP cada vez que se abre. Si cambian, **se actualiza sola**: porcentajes, notas recalculadas, fechas, prueba de 6° y nota para eximir. Te muestra un resumen de lo que cambió (con botón Deshacer). Última revisión: **" + (RULES.ultimaRevision || RULES.version) + "**. Lo ves en **Porcentajes**, en Lineamientos del MEP. [[ir:setup]]" },
    { t: "Empezar de cero", k: ["borrar todo", "empezar de cero", "reiniciar", "limpiar"],
      a: "En **Archivos**, al final, está **Borrar todo**. Descargá un respaldo antes, porque no se puede deshacer. [[ir:files]]" },
  ];

  /* ---------------- interfaz ---------------- */
  let panel, list, input, chips;
  function mount() {
    document.body.insertAdjacentHTML("beforeend", `
      <button id="aiFab" class="ai-fab" title="¿Tenés una duda?">❓<span>Ayuda</span></button>
      <section id="aiPanel" class="ai-panel hidden" aria-label="Ayuda">
        <header class="ai-head">
          <div class="avatar small pose-report"></div>
          <div class="ai-title"><b>Ayuda</b><span>Dudas sobre cómo usar la bitácora</span></div>
          <button class="icon-btn sm" id="aiClose" title="Cerrar">✕</button>
        </header>
        <div class="ai-list" id="aiList"></div>
        <div class="ai-chips" id="aiChips"></div>
        <form class="ai-form" id="aiForm">
          <input id="aiInput" autocomplete="off" placeholder="Escribí tu duda… (ej. cómo eximo)">
          <button class="btn" type="submit">Buscar</button>
        </form>
      </section>`);
    panel = $("#aiPanel"); list = $("#aiList"); input = $("#aiInput"); chips = $("#aiChips");
    $("#aiFab").onclick = () => toggle(true);
    $("#aiClose").onclick = () => toggle(false);
    $("#aiForm").onsubmit = (e) => { e.preventDefault(); ask(input.value); };
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]");
      if (b) {
        const [view, bim] = b.dataset.go.split(":");
        window.goToReminder({ view, bim: bim === undefined ? undefined : Number(bim) });
        if (window.innerWidth < 760) toggle(false);
        return;
      }
      const t = e.target.closest("[data-topic]");
      if (t) ask(TOPICS[+t.dataset.topic].t);
    });
    chips.addEventListener("click", (e) => { const c = e.target.closest("button"); if (c) ask(c.textContent); });
    welcome();
  }

  function toggle(open) {
    panel.classList.toggle("hidden", !open);
    $("#aiFab").classList.toggle("hidden", open);
    if (open) setTimeout(() => input.focus(), 50);
  }

  function welcome() {
    list.innerHTML = "";
    bubble("assistant", "Hola, maestra. Escribí tu duda o tocá uno de los temas de abajo.");
    chips.innerHTML = ["¿Qué me falta?", "¿Quiénes deben cuotas?", "¿Quiénes van bajo?", "Agregar una tarea o examen", "Eximir a un estudiante", "Respaldos y pasar datos al celular", "Ver todos los temas"]
      .map((q) => `<button type="button">${q}</button>`).join("");
  }

  function format(text) {
    let h = esc(text);
    const goes = [];
    h = h.replace(/\[\[ir:([a-z]+)(?::(\d))?\]\]/g, (_, v, b) => { if (VIEWS[v]) goes.push([v, b]); return ""; });
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/^\s*[-•]\s+(.*)$/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n/g, "")}</ul>`)
      .replace(/\n/g, "<br>");
    if (goes.length) h += `<div class="ai-go">${goes.slice(0, 2).map(([v, b]) => `<button class="btn small white" data-go="${v}${b !== undefined ? ":" + b : ""}">Ir a ${VIEWS[v]}${b !== undefined ? (b === "0" ? " · Resumen anual" : ` · ${perShort(b)}`) : ""} ➜</button>`).join("")}</div>`;
    return h;
  }

  function bubble(role, text, html) {
    const d = document.createElement("div");
    d.className = "ai-msg " + role;
    d.innerHTML = html ?? format(text);
    list.appendChild(d);
    list.scrollTop = list.scrollHeight;
  }

  function ask(q) {
    q = (q || "").trim();
    if (!q) return;
    input.value = "";
    bubble("user", q);
    const r = answer(q);
    bubble("assistant", r.text, r.html);
  }

  /* ---------------- buscar la respuesta ---------------- */
  function answer(q) {
    const t = normName(q);
    if (/todos los temas|temas|ayuda|menu/.test(t) && t.length < 25) return { html: topicList("Estos son los temas:") };
    // preguntas que miran los datos
    if (/(quien|quienes).*(debe|deben|pag)|debe.*cuota|cuotas pendientes|morosos/.test(t)) return { text: debtors() };
    if (/que (me )?falta|pendiente|por hacer|que tengo que hacer/.test(t)) return { text: pending() };
    if (/(quien|quienes).*(bajo|perdiendo|reprob|mal|no aprueba|no pasa)|van bajo/.test(t)) return { text: failing() };
    // manual
    let best = null, score = 0;
    const words = t.split(/\s+/).filter((w) => w.length > 3);
    TOPICS.forEach((f, i) => {
      let s = f.k.reduce((a, k) => a + (t.includes(normName(k)) ? 2 * k.length : 0), 0);
      if (normName(f.t) === t) s += 100;
      s += words.filter((w) => normName(f.t + " " + f.k.join(" ")).includes(w)).length;
      if (s > score) { score = s; best = f; }
    });
    if (best && score >= 3) return { text: typeof best.a === "function" ? best.a() : best.a };
    return { html: topicList("No encontré eso. ¿Es alguno de estos temas?") };
  }

  function topicList(title) {
    return `${esc(title)}<ul class="topic-list">${TOPICS.map((f, i) => `<li><button class="link-btn" data-topic="${i}">${esc(f.t)}</button></li>`).join("")}</ul>`;
  }

  function debtors() {
    if (!S.groups.some((g) => g.fees.length)) return "Todavía no hay cuotas. Las creás en **Cuotas**. [[ir:fees]]";
    const lines = [];
    for (const g of S.groups) for (const s of [...g.students].sort(sortByName)) {
      const owe = g.fees.map((f) => ({ f, i: feeInfo(g, f, s.id) })).filter((x) => x.i.owe > 0);
      if (owe.length) lines.push(`- **${s.name}** (${g.name}): ${owe.map((x) => `${x.f.name} ${money(x.i.owe)}`).join(", ")}`);
    }
    return lines.length ? `Deben:\n${lines.slice(0, 20).join("\n")}${lines.length > 20 ? `\n- …y ${lines.length - 20} más.` : ""} [[ir:fees]]` : "Nadie debe nada. 🎉 [[ir:fees]]";
  }

  function pending() {
    const r = getReminders();
    return r.length ? `Esto es lo que falta:\n${r.slice(0, 8).map((x) => "- " + x.text).join("\n")}${r.length > 8 ? `\n- …y ${r.length - 8} más.` : ""} [[ir:reminders]]` : "Todo está al día. 🌟 [[ir:reminders]]";
  }

  function failing() {
    const lines = [];
    for (const g of S.groups) for (const s of [...g.students].sort(sortByName)) {
      for (let b = 1; b <= S.bimestres; b++) {
        const t = bimGrade(g, s.id, b).total;
        if (t !== null && t < S.passMark) lines.push(`- **${s.name}** (${g.name}): ${fmt(t)} en el ${perLow(b)}`);
      }
    }
    return lines.length ? `Bajo ${S.passMark}:\n${lines.slice(0, 20).join("\n")} [[ir:grades:0]]` : `Nadie está bajo ${S.passMark} por ahora. 🌟 [[ir:grades:0]]`;
  }

  return { mount, toggle };
})();

Help.mount();
