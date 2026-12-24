/* =====================================================================
   Bitácora de la Maestra Silvia Telleria — curso lectivo 2027
   Todo se guarda en el navegador (localStorage) y se puede respaldar en
   .txt, exportar a Excel (.xlsx / .csv) o Word (.doc), e importar de
   vuelta desde Excel para que los cambios hechos allá aparezcan aquí.
   ===================================================================== */

const STORE_KEY = "silvia-bitacora-v1";

// Primaria (I y II ciclos), asignaturas básicas, según el Reglamento de Evaluación 45509-MEP (2026)
let COMP_PRESETS = [
  { key: "cot", name: "Trabajo cotidiano", weight: 50 },
  { key: "ext", name: "Tareas", weight: 10 },
  { key: "exa", name: "Pruebas", weight: 35 },
  { key: "asi", name: "Asistencia", weight: 5 },
];
const OLD_PRESET = "cot:Trabajo cotidiano:40|ext:Extra clase:20|exa:Exámenes:40";
const presetSig = (cs) => cs.map((c) => `${c.key}:${c.name}:${c.weight}`).join("|");
const EXTRA_COMP_CHOICES = [
  { key: "asi", name: "Asistencia" },
  { key: "pro", name: "Proyecto" },
];

/* ---------------- utilidades ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const round = (n, d = 2) => (n === null ? null : Math.round(n * 10 ** d) / 10 ** d);
const fmt = (n, d = 2) => (n === null || n === undefined ? "—" : round(n, d).toLocaleString("es-CR", { maximumFractionDigits: d }));
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 86400000);
const sortByName = (a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" });
const PER_ORD = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto"];
const perName = (b) => `${PER_ORD[b - 1] || b + "°"} periodo`;
const perLow = (b) => perName(b).toLowerCase();
const perShort = (b) => `${["I", "II", "III", "IV", "V"][b - 1] || b} per.`;
const normName = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");

function toast(msg, sound = "ok") {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  if (sound) Sounds.play(sound);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------------- estado ---------------- */
function newGroup(name = "Mi grupo") {
  return {
    id: uid(),
    name,
    components: COMP_PRESETS.map((c) => ({ ...c })),
    students: [],
    activities: [], // {id, bim, comp, name, max, date}
    scores: {}, // scores[activityId][studentId] = número
    log: [], // {id, date, bim, text}
    grade: null, // 1..6 (grado que da la maestra en este grupo)
    nat: { name: RULES.pruebaNacional6?.name || "Prueba nacional", weight: RULES.pruebaNacional6?.peso ?? 40 }, // solo cuenta en 6° grado
    natScores: {}, // natScores[studentId] = nota 0–100 o "E" (eximido)
    fees: [], // cuotas: {id, name, amount, due, note, pays: {studentId: {paid, kind}}}
    attendance: {}, // asistencia diaria: { "AAAA-MM-DD": { studentId: "P" | "AI" | "AJ" | "T" | "TL" } }
  };
}

// Calendario MEP 2027: I periodo 1 mar – 2 jul, vacaciones 5–16 jul, II periodo 19 jul – 30 nov
let DEFAULT_PERIODS = [
  { start: "2027-03-01", end: "2027-07-02" },
  { start: "2027-07-19", end: "2027-11-30" },
];

/* ---------------- lineamientos del MEP ----------------
   Los valores oficiales viven en data/reglas-mep.json. Al abrir, la página lo lee; si cambió,
   le muestra a la maestra qué cambió y ella decide qué aplicar a sus grupos. */
const BUILTIN_RULES = {
  version: "2026-12-23", ultimaRevision: "2026-12-23", cursoLectivo: 2027,
  reglamento: "Reglamento de Evaluación de los Aprendizajes y de la Conducta, Decreto Ejecutivo 45509-MEP",
  periodos: DEFAULT_PERIODS, componentesPrimaria: COMP_PRESETS,
  componentesPorCiclo: { 1: COMP_PRESETS, 2: COMP_PRESETS }, // Primer ciclo (1°-3°) y Segundo ciclo (4°-6°)
  pruebaNacional6: { name: "Prueba nacional", peso: 40 }, eximir: { nota: 90, articulo: "Artículo 49" },
  asistencia: { articulo: "Artículo 37", base: 5, tramos: [{ hasta: 10, puntos: 5 }, { hasta: 20, puntos: 4 }, { hasta: 30, puntos: 3 }, { hasta: 40, puntos: 2 }, { hasta: 50, puntos: 1 }], resto: 0, tardiaMenos10: 0.5, tardiaMas10: 1, justificadasCuentan: false, minimoAmpliacion: 80 },
  notaMinima: null, pendienteConfirmar: [], novedades: [], fuentes: [],
};
let RULES = BUILTIN_RULES;
const mepSig = (r) => ({ comp: [1, 2].map((k) => presetSig(r.componentesPorCiclo?.[k] || r.componentesPrimaria)).join("||"), per: JSON.stringify(r.periodos), p6: r.pruebaNacional6?.peso, ex: r.eximir?.nota, min: r.notaMinima ?? null });

const cicloOf = (g) => (g.grade ? (Number(g.grade) <= 3 ? 1 : 2) : g.ciclo ? Number(g.ciclo) : null);
const GRADES_OF = { 1: [1, 2, 3], 2: [4, 5, 6] };
const CICLO_NAME = { 1: "Primer ciclo", 2: "Segundo ciclo" };
const CICLO_LONG = { 1: "Primer ciclo (1°, 2° y 3° grado)", 2: "Segundo ciclo (4°, 5° y 6° grado)" };
const gradeLabel = (g) => (g.grade ? `${g.grade}° grado · ${CICLO_NAME[cicloOf(g)]}` : cicloOf(g) ? `${CICLO_NAME[cicloOf(g)]} · grado sin elegir` : "grado sin elegir");
/** Porcentajes del MEP que le tocan a un grupo según su ciclo. */
const presetFor = (g) => ((cicloOf(g) && RULES.componentesPorCiclo?.[cicloOf(g)]) || COMP_PRESETS).map((c) => ({ ...c }));

// Personalización: cada docente pone su nombre, cómo saludarle y su foto o personaje.
const DEFAULT_PROFILE = { title: "Bitácora de la Maestra Silvia Telleria", intro: "La Bitácora de la Maestra Silvia", greet: "maestra Silvia", photo: null };

function defaultState() {
  const g = newGroup("Grupo 1");
  return {
    version: 3,
    teacher: "Silvia Telleria",
    year: 2027,
    bimestres: 2,
    periods: DEFAULT_PERIODS.map((p) => ({ ...p })),
    passMark: 70,
    exemptMark: 90, // nota para eximirse de la última prueba (art. 49, 45509-MEP)
    profile: { ...DEFAULT_PROFILE },
    mepSeen: BUILTIN_RULES.version, // versión de lineamientos que la maestra ya revisó
    mepSeenSig: mepSig(BUILTIN_RULES),
    groups: [g],
    reminders: [], // {id, text, date, done}
    lastBackup: null,
    ui: { groupId: g.id, bim: 1, view: "grades", ciclo: 1 },
    savedAt: null,
  };
}

let S = load();
// al abrir, ir directo al periodo en el que estamos
{ const cs = calendarStatus(); if (cs.phase === "in" || cs.phase === "break") S.ui.bim = cs.bim; }

let loadFailed = false;
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {
    console.error(e);
    // nunca perder datos: se guarda una copia aparte y no se sobrescribe
    if (raw) { try { localStorage.setItem("silvia-respaldo-error-" + Date.now(), raw); } catch (_) {} loadFailed = true; }
  }
  return defaultState();
}

function migrate(d) {
  const base = defaultState();
  const s = { ...base, ...d, ui: { ...base.ui, ...(d.ui || {}) } };
  if (!Array.isArray(s.groups) || !s.groups.length) s.groups = base.groups;
  s.groups.forEach((g) => {
    g.components ||= COMP_PRESETS.map((c) => ({ ...c }));
    g.students ||= []; g.activities ||= []; g.scores ||= {}; g.log ||= [];
    g.nat ||= { name: "Prueba nacional", weight: 40 }; g.natScores ||= {}; g.fees ||= []; g.attendance ||= {};
    g.students.forEach((st) => { st.exempt ||= {}; });
    if (g.grade === undefined) g.grade = null;
  });
  if ((d.version || 1) < 2) { // curso 2027: 2 periodos
    s.version = 2; s.bimestres = 2; s.periods = DEFAULT_PERIODS.map((p) => ({ ...p }));
  }
  if ((d.version || 1) < 3) { // reglamento 45509-MEP y calendario oficial 2027
    s.version = 3;
    const oldP = JSON.stringify([{ start: "2027-03-01", end: "2027-07-09" }, { start: "2027-07-12", end: "2027-11-30" }]);
    if (JSON.stringify(s.periods) === oldP) s.periods = DEFAULT_PERIODS.map((p) => ({ ...p }));
    s.groups.forEach((g) => {
      // solo se actualizan los grupos que aún tenían los valores de ejemplo y ninguna actividad
      if (presetSig(g.components) === OLD_PRESET && !g.activities.length) g.components = COMP_PRESETS.map((c) => ({ ...c }));
      if (Number(g.nat?.weight) === 30 && !Object.keys(g.natScores || {}).length) g.nat.weight = 40;
    });
  }
  if (s.exemptMark === undefined) s.exemptMark = 90;
  s.profile = { ...DEFAULT_PROFILE, ...(d.profile || {}) };
  if (!d.ui?.ciclo) { const cg = s.groups.find((x) => x.id === s.ui.groupId); s.ui.ciclo = (cg && (cg.grade ? (cg.grade <= 3 ? 1 : 2) : cg.ciclo)) || 1; }
  if (!s.mepSeen) { s.mepSeen = BUILTIN_RULES.version; s.mepSeenSig = mepSig(BUILTIN_RULES); }
  s.groups.forEach((g) => { if (g.followMep === undefined) g.followMep = presetSig(g.components) === presetSig(presetFor(g)); });
  if (!Array.isArray(s.periods)) s.periods = DEFAULT_PERIODS.map((p) => ({ ...p }));
  fitPeriods(s);
  if (s.ui.bim > s.bimestres) s.ui.bim = 1;
  if (!Array.isArray(s.reminders)) s.reminders = [];
  if (!s.groups.find((g) => g.id === s.ui.groupId)) s.ui.groupId = s.groups[0].id;
  return s;
}

/** Asegura que haya una fecha de inicio/fin por cada periodo. */
function fitPeriods(s) {
  while (s.periods.length < s.bimestres) s.periods.push({ start: "", end: "" });
  s.periods.length = s.bimestres;
}

/** ¿En qué parte del curso estamos hoy? */
function calendarStatus(t = today()) {
  const ps = S.periods;
  const first = ps[0]?.start, last = ps[ps.length - 1]?.end;
  const longDate = (d) => new Date(d + "T12:00").toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric" });
  if (first && t < first) return { phase: "before", bim: 1, days: daysBetween(t, first), text: `Faltan ${daysBetween(t, first)} días para empezar clases (${longDate(first)})` };
  if (last && t > last) return { phase: "after", bim: S.bimestres, text: "¡Curso lectivo terminado! 🎉" };
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.start && p.end && t >= p.start && t <= p.end) {
      const left = daysBetween(t, p.end);
      return { phase: "in", bim: i + 1, days: left, text: `${perLow(i + 1)} · faltan ${left} día${left === 1 ? "" : "s"} para cerrarlo (${longDate(p.end)})` };
    }
  }
  const next = ps.findIndex((p) => p.start && t < p.start);
  if (next > 0) return { phase: "break", bim: next + 1, days: daysBetween(t, ps[next].start), text: `Vacaciones 🌴 · el ${perLow(next + 1)} empieza en ${daysBetween(t, ps[next].start)} días` };
  return { phase: "unknown", bim: 1, text: "" };
}

let fileHandle = null; // archivo .txt vinculado (Chrome/Edge)
let saveTimer = null;

function save() {
  if (loadFailed) { $("#saveStatus").textContent = "⚠️ no se guardó: hubo un problema al abrir tus datos (están respaldados)"; return; }
  S.savedAt = new Date().toISOString();
  localStorage.setItem(STORE_KEY, JSON.stringify(S));
  const st = $("#saveStatus");
  st.textContent = "guardando…"; st.classList.add("dirty");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    if (fileHandle) {
      try {
        const w = await fileHandle.createWritable();
        await w.write(JSON.stringify(S, null, 2));
        await w.close();
        st.textContent = `guardado ✓ (también en ${fileHandle.name})`;
      } catch (e) {
        st.textContent = "guardado ✓ (no se pudo escribir el .txt)";
      }
    } else {
      st.textContent = "guardado ✓";
    }
    st.classList.remove("dirty");
  }, 500);
}

const G = () => S.groups.find((g) => g.id === S.ui.groupId) || S.groups[0];
const compByKey = (g, k) => g.components.find((c) => c.key === k);
const compClass = (k) => (["cot", "ext", "exa", "asi", "pro"].includes(k) ? "c-" + k : "c-x");

/* ---------------- cálculos ---------------- */
/** "E", "EX" o "Eximido" = eximido */
const isEx = (v) => typeof v === "string" && /^\s*e(x|ximid[oa])?\s*$/i.test(v);
const money = (n) => "₡" + (Number(n) || 0).toLocaleString("es-CR", { maximumFractionDigits: 0 });
const stById = (g, id) => g.students.find((s) => s.id === id);

/** ¿Está eximido el estudiante de todo un rubro en un periodo? (marcado, o todas sus actividades con E) */
function compExempt(g, studentId, bim, compKey) {
  const st = stById(g, studentId);
  if (st?.exempt?.[`${bim}:${compKey}`]) return true;
  const acts = g.activities.filter((a) => a.bim === bim && a.comp === compKey);
  return acts.length > 0 && acts.every((a) => isEx(g.scores[a.id]?.[studentId]));
}
const natExempt = (g, studentId) => !!stById(g, studentId)?.exempt?.nat || isEx(g.natScores[studentId]);
/** Porcentaje logrado (0–100) en un componente para un estudiante en un periodo. null si no hay notas. */
/* ---------------- asistencia (art. 37, Reglamento 45509-MEP) ----------------
   Se cuentan las lecciones (días con lista) y las ausencias y llegadas tardías injustificadas.
   Las ausencias justificadas no rebajan. La tabla de tramos viene de data/reglas-mep.json. */
const ATT = {
  P: { label: "Presente", icon: "✅", short: "P" },
  AI: { label: "Ausencia injustificada", icon: "❌", short: "AI" },
  AJ: { label: "Ausencia justificada", icon: "📝", short: "AJ" },
  T: { label: "Llegada tardía (menos de 10 min)", icon: "⏰", short: "T" },
  TL: { label: "Llegada tardía (más de 10 min)", icon: "⏰+", short: "T+" },
};
function periodOfDate(d) {
  const i = S.periods.findIndex((p) => p.start && p.end && d >= p.start && d <= p.end);
  return i >= 0 ? i + 1 : null;
}
const attRules = () => RULES.asistencia || BUILTIN_RULES.asistencia;
const hasAttendance = (g, bim) => Object.keys(g.attendance || {}).some((d) => periodOfDate(d) === bim);
function attPoints(pctUnj) {
  const a = attRules();
  for (const t of a.tramos) if (pctUnj < t.hasta) return t.puntos;
  return a.resto ?? 0;
}
/** Resumen de asistencia de un estudiante en un periodo (bim = null para todo el año). */
function attStats(g, sid, bim) {
  const a = attRules();
  let days = 0, ai = 0, aj = 0, t = 0, tl = 0;
  for (const [d, marks] of Object.entries(g.attendance || {})) {
    if (bim && periodOfDate(d) !== bim) continue;
    const v = marks[sid]; if (!v) continue;
    days++;
    if (v === "AI") ai++; else if (v === "AJ") aj++; else if (v === "T") t++; else if (v === "TL") tl++;
  }
  const unj = ai + t * (a.tardiaMenos10 ?? 0.5) + tl * (a.tardiaMas10 ?? 1) + (a.justificadasCuentan ? aj : 0);
  const pctUnj = days ? (unj / days) * 100 : null;
  const pts = days ? attPoints(pctUnj) : null;
  const present = days ? ((days - ai - aj) / days) * 100 : null;
  return { days, ai, aj, t, tl, unj, pctUnj, pts, present, base: a.base || 5 };
}

const isRubric = (a) => a.type === "rubrica";
const RUBRIC = { 0: "No entregó", 1: "Inicial", 2: "Intermedio", 3: "Avanzado" };

/** Porcentaje logrado (0–100) en un rubro para un estudiante en un periodo. null si no hay notas.
 *  - Pruebas con "valor" (%): cada prueba pesa según su valor (ej. Prueba 1 = 20%, Prueba 2 = 15%).
 *  - Lo demás: puntos obtenidos ÷ puntos posibles (las tareas con rúbrica valen 3 puntos: 1 Inicial, 2 Intermedio, 3 Avanzado).
 *  excludeId: deja fuera una actividad (se usa para la regla de eximición). */
function compPercent(g, studentId, bim, compKey, excludeId) {
  // Asistencia: se llena sola con la lista diaria
  if (compKey === "asi" && hasAttendance(g, bim)) {
    const st = attStats(g, studentId, bim);
    return st.days ? (st.pts / st.base) * 100 : null;
  }
  const acts = g.activities.filter((a) => a.bim === bim && a.comp === compKey && a.id !== excludeId);
  const byValor = acts.some((a) => Number(a.valor) > 0);
  let top = 0, den = 0, any = false;
  for (const a of acts) {
    const raw = g.scores[a.id]?.[studentId];
    if (isEx(raw)) continue; // actividad eximida: no cuenta
    const v = num(raw);
    if (v === null) continue;
    const max = Number(a.max) || 0;
    if (max <= 0) continue;
    any = true;
    if (byValor) { const w = Number(a.valor) || 0; top += (v / max) * w; den += w; }
    else { top += v; den += max; }
  }
  if (!any || den <= 0) return null;
  return (top / den) * 100;
}

/** Puntos acumulados (ej. 36 de 40, o 6 de 9 en rúbrica) en un rubro. */
function rubricPts(g, studentId, bim, compKey) {
  let got = 0, max = 0;
  for (const a of g.activities) {
    if (a.bim !== bim || a.comp !== compKey) continue;
    const raw = g.scores[a.id]?.[studentId];
    if (isEx(raw)) continue;
    const v = num(raw); if (v === null) continue;
    got += v; max += isRubric(a) ? 3 : Number(a.max) || 0;
  }
  return { got, max };
}

/** Texto pequeño debajo de una nota: en pruebas, la nota (0-100) y el % obtenido; en rúbrica, el nivel. */
function cellNote(a, raw) {
  if (isEx(raw)) return "eximido";
  const v = num(raw);
  if (v === null) return "";
  if (isRubric(a)) return RUBRIC[v] || "";
  if (Number(a.valor) > 0 && Number(a.max) > 0) return `nota ${fmt((v / a.max) * 100, 0)} · ${fmt((v / a.max) * a.valor, 1)}%`;
  return "";
}

/** Nota del periodo: suma de los aportes (porcentaje × peso).
 *  Si el estudiante está eximido de un rubro, ese peso se reparte entre los demás rubros. */
function bimGrade(g, studentId, bim) {
  let total = 0, any = false, exW = 0;
  const parts = {};
  for (const c of g.components) {
    const w = Number(c.weight) || 0;
    if (compExempt(g, studentId, bim, c.key)) { parts[c.key] = { percent: null, aporte: null, exempt: true }; exW += w; continue; }
    const p = compPercent(g, studentId, bim, c.key);
    let aporte = p === null ? null : (p * w) / 100;
    // Rubros con valor por actividad (pruebas): se suma lo ganado hasta ahora (ej. 18% de la Prueba 1),
    // y el valor de una prueba eximida se reparte entre las demás.
    const valued = g.activities.filter((a) => a.bim === bim && a.comp === c.key && Number(a.valor) > 0);
    if (valued.length && p !== null) {
      let acc = 0, exV = 0;
      for (const a of valued) {
        const raw = g.scores[a.id]?.[studentId];
        if (isEx(raw)) { exV += Number(a.valor); continue; }
        const v = num(raw);
        if (v !== null && Number(a.max) > 0) acc += (v / a.max) * a.valor;
      }
      aporte = acc * (w > exV && exV > 0 ? w / (w - exV) : 1);
    }
    parts[c.key] = { percent: p, aporte };
    if (aporte !== null) { any = true; total += aporte; }
  }
  const scale = exW > 0 && exW < 100 ? 100 / (100 - exW) : 1;
  if (scale !== 1) for (const k in parts) if (parts[k].aporte !== null) parts[k].aporte *= scale;
  return { total: any ? total * scale : null, parts, exW };
}

const isSixth = (g) => Number(g.grade) === 6;

/** Nota final del año. En 6° grado se combina el promedio de periodos con la prueba nacional. */
function finalGrade(g, studentId) {
  const avg = yearGrade(g, studentId);
  if (!isSixth(g) || !(Number(g.nat.weight) > 0)) return { avg, prueba: null, final: avg, pending: false };
  if (natExempt(g, studentId)) return { avg, prueba: null, final: avg, pending: false, natEx: true };
  const prueba = num(g.natScores[studentId]);
  if (avg === null) return { avg, prueba, final: null, pending: false };
  if (prueba === null) return { avg, prueba, final: null, pending: true };
  const w = Number(g.nat.weight) / 100;
  return { avg, prueba, final: avg * (1 - w) + prueba * w, pending: false };
}

function condition(fg) {
  if (fg.pending) return "⏳ Falta la prueba";
  if (fg.final === null) return "—";
  const ok = fg.final >= S.passMark ? "✅ Aprobado" : "📚 No aprueba aún";
  return fg.natEx ? `${ok} (eximido de la prueba)` : ok;
}

function yearGrade(g, studentId) {
  const vals = [];
  for (let b = 1; b <= S.bimestres; b++) {
    const t = bimGrade(g, studentId, b).total;
    if (t !== null) vals.push(t);
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

function pill(n) {
  if (n === null || n === undefined) return `<span class="pill none">—</span>`;
  const cls = n >= S.passMark ? "ok" : n >= S.passMark - 5 ? "warn" : "fail";
  return `<span class="pill ${cls}">${fmt(n)}</span>`;
}

/* =====================================================================
   INTRO
   ===================================================================== */
function initIntro() {
  const intro = $("#intro"), wrap = $("#houseWrap");
  // título letra por letra
  const t = $("#introTitle");
  t.textContent = S.profile.intro;
  let k = 0;
  t.innerHTML = t.textContent.split(" ").map((w) => `<span class="word">${[...w].map((ch) => `<span style="animation-delay:${0.2 + k++ * 0.04}s">${esc(ch)}</span>`).join("")}</span>`).join(" ");
  // Silvia lista adentro de la casita
  $("#introSilvia").innerHTML = S.profile.photo ? `<div class="maestra foto"><img class="cuerpo" src="${S.profile.photo}" alt=""><span class="saludo-lineas"><i></i><i></i><i></i></span><span class="brillo">✨</span></div>` : `<div class="maestra">
      <img class="cuerpo" src="assets/maestra-cuerpo.png?v=2" alt="Maestra Silvia">
      <img class="brazo" src="assets/maestra-brazo.png?v=2" alt="">
      <span class="saludo-lineas"><i></i><i></i><i></i></span>
      <span class="brillo">✨</span>
    </div>`;
  // "toc toc" para invitar a abrir
  const knock = $("#knock");
  let knocks = 0;
  const knockLoop = setInterval(() => {
    if (wrap.classList.contains("open") || ++knocks > 2) return clearInterval(knockLoop);
    wrap.classList.remove("knocking"); void wrap.offsetWidth; wrap.classList.add("knocking");
    knock.classList.add("show"); setTimeout(() => knock.classList.remove("show"), 1300);
  }, 3500);
  setTimeout(() => knock.classList.add("show"), 1600);

  const open = () => {
    if (wrap.classList.contains("open")) return;
    clearInterval(knockLoop);
    Sounds.play("creak");
    wrap.classList.add("wiggle");
    setTimeout(() => wrap.classList.add("open"), 250);
    const silvia = $("#introSilvia");
    setTimeout(() => { silvia.classList.add("walking"); Sounds.play("boing"); }, 950);
    setTimeout(() => {
      silvia.classList.remove("walking"); silvia.classList.add("waving");
      Sounds.play("jingle"); confetti();
      typeSpeech(welcomeText());
    }, 3200);
    setTimeout(() => $("#welcomeCard")?.classList.add("show"), 3600);
    $("#btnOpen").classList.add("hidden");
    setTimeout(() => $("#btnEnter").classList.remove("hidden"), 3400);
  };
  const enter = (fast) => {
    if (!fast) Sounds.play("pop");
    intro.classList.add("zoom-out");
    setTimeout(() => { intro.classList.add("hidden"); $("#app").classList.remove("hidden"); document.body.classList.add("in-app"); Walker.start(); if (pendingReport) setTimeout(() => { render(); showRulesReport(); }, 600); }, fast ? 0 : 900);
  };
  $("#btnOpen").onclick = open;
  wrap.onclick = open;
  $("#btnEnter").onclick = () => enter(false);
  $("#btnSkip").onclick = () => enter(true);
  // fecha y hora en la portada (se actualiza sola)
  const clock = () => {
    const d = new Date();
    const fecha = d.toLocaleDateString("es-CR", { weekday: "long", day: "numeric", month: "long" });
    const hora = d.toLocaleTimeString("es-CR", { hour: "numeric", minute: "2-digit" });
    $("#introClock").textContent = `${fecha.charAt(0).toUpperCase() + fecha.slice(1)} · ${hora}`;
    const wc = $("#wcClock"); if (wc) wc.textContent = hora;
  };
  clock();
  const clockTimer = setInterval(() => { if (intro.classList.contains("hidden")) clearInterval(clockTimer); else clock(); }, 10000);
  // tarjeta de bienvenida con la caricatura
  $(".intro-actions").insertAdjacentHTML("afterbegin", `<div class="panel welcome-card" id="welcomeCard"><div class="avatar pose-teacher"></div>
    <div><b>${new Date().toLocaleDateString("es-CR", { weekday: "long", day: "numeric", month: "long" })}</b> · <span id="wcClock">${new Date().toLocaleTimeString("es-CR", { hour: "numeric", minute: "2-digit" })}</span><br>${S.groups.reduce((a, g) => a + g.students.length, 0)} estudiantes · ${S.groups.length} grupo(s)</div></div>`);
}

function welcomeText() {
  const h = new Date().getHours();
  const saludo = h < 12 ? "¡Buenos días" : h < 18 ? "¡Buenas tardes" : "¡Buenas noches";
  const n = getReminders().length;
  return `${saludo}, ${S.profile.greet}! 🍎 Bienvenida a tu bitácora. ${n ? `Hoy tenés ${n} recordatorio${n > 1 ? "s" : ""}.` : "¡Todo está al día!"}`;
}

function typeSpeech(text) {
  const sp = $("#introSpeech");
  sp.classList.add("typing");
  let i = 0;
  const chars = [...text];
  const tick = () => {
    sp.innerHTML = esc(chars.slice(0, i).join("")) + '<span class="caret"></span>';
    if (i++ < chars.length) setTimeout(tick, 38);
    else sp.innerHTML = esc(text);
  };
  tick();
}

function confetti() {
  const colors = ["#ffd84d", "#ff8b7e", "#7cc6f2", "#9fe08f", "#c5a8ff", "#ffffff"];
  for (let i = 0; i < 24; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.borderRadius = i % 3 === 0 ? "50%" : "2px";
    c.style.animationDuration = 2.2 + Math.random() * 2 + "s";
    c.style.animationDelay = Math.random() * 0.8 + "s";
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5500);
  }
}

/* =====================================================================
   RECORDATORIOS (los que ella escribe + los automáticos de lo que falta)
   ===================================================================== */

function getReminders() {
  const out = [];
  const t = today();
  for (const r of S.reminders) {
    if (r.done) continue;
    const go = { view: "reminders" };
    if (r.date && r.date < t) out.push({ pri: 0, text: `⏰ Se pasó la fecha (${r.date}): ${r.text}`, go });
    else if (r.date === t) out.push({ pri: 0, text: `📌 Hoy: ${r.text}`, go });
    else if (r.date && daysBetween(t, r.date) <= 3) out.push({ pri: 1, text: `🗓️ Pronto (${r.date}): ${r.text}`, go });
    else if (!r.date) out.push({ pri: 2, text: `📝 Pendiente: ${r.text}`, go });
  }
  const cs = calendarStatus();
  const bim = cs.phase === "in" || cs.phase === "break" ? cs.bim : S.ui.bim || 1;
  if (cs.phase === "before" && cs.days <= 30) out.push({ pri: 1, text: `🎒 ${cs.text}. ¡A preparar listas y grupos!`, go: { view: "students" } });
  if (cs.phase === "in" && cs.days <= 10) out.push({ pri: 0, text: `⏳ Faltan ${cs.days} días para cerrar el ${perLow(cs.bim)}. ¡Revisá que estén todas las notas!`, go: { view: "grades", bim: cs.bim } });
  for (const g of S.groups) {
    if (!g.grade) out.push({ pri: 1, text: `🎒 Elegí qué grado da en el grupo ${g.name} (si es 6°, cuenta la prueba nacional).`, go: { view: "setup", groupId: g.id } });
    if (isSixth(g) && g.students.length && (bim === S.bimestres || cs.phase === "after")) {
      const sin = g.students.filter((s) => num(g.natScores[s.id]) === null).length;
      if (sin) out.push({ pri: 2, text: `🎓 Faltan ${sin} nota${sin > 1 ? "s" : ""} de ${g.nat.name.toLowerCase()} en ${g.name} (6° grado).`, go: { view: "grades", groupId: g.id, bim: 0 } });
    }
    if (!g.students.length) { out.push({ pri: 1, text: `🧒 El grupo ${g.name} todavía no tiene estudiantes.`, go: { view: "students", groupId: g.id } }); continue; }
    const total = g.components.reduce((a, c) => a + (Number(c.weight) || 0), 0);
    if (total !== 100) out.push({ pri: 1, text: `⚖️ Los porcentajes de ${g.name} suman ${fmt(total)}%, no 100%.`, go: { view: "setup", groupId: g.id } });
    for (const a of g.activities.filter((a) => a.bim === bim)) {
      const missing = g.students.filter((s) => num(g.scores[a.id]?.[s.id]) === null).length;
      if (missing) out.push({ pri: 1, text: `✏️ Faltan ${missing} nota${missing > 1 ? "s" : ""} en “${a.name}” (${g.name}, ${perShort(bim)}).`, go: { view: "grades", groupId: g.id, bim } });
    }
    for (const c of g.components) {
      if (Number(c.weight) > 0 && !g.activities.some((a) => a.bim === bim && a.comp === c.key))
        out.push({ pri: 3, text: `📌 Todavía no hay actividades de ${c.name} en el ${perLow(bim)} de ${g.name}.`, go: { view: "grades", groupId: g.id, bim } });
    }
  }
  for (const g of S.groups) {
    if (!compByKey(g, "exa") || !g.students.length) continue;
    const r = art49(g);
    const n = r.rows.filter((x) => x.ok && !x.applied).length;
    if (r.lastTest && n) out.push({ pri: 1, text: `🎓 ${n} estudiante${n > 1 ? "s" : ""} de ${g.name} cumple${n > 1 ? "n" : ""} para eximirse de “${r.lastTest.name}” (art. 49).`, go: { view: "students", groupId: g.id } });
  }
  for (const g of S.groups) for (const f of g.fees) {
    const tt = feeTotals(g, f);
    if (!tt.debtors || !f.due) continue;
    const go = { view: "fees", groupId: g.id };
    if (f.due < t) out.push({ pri: 1, text: `💰 Ya venció “${f.name}” (${g.name}): ${tt.debtors > 1 ? `${tt.debtors} estudiantes deben` : "1 estudiante debe"} ${money(tt.owed)}.`, go });
    else if (daysBetween(t, f.due) <= 3) out.push({ pri: 2, text: `💰 “${f.name}” vence el ${f.due}: faltan ${tt.debtors} por pagar.`, go });
  }
  const wd = new Date().getDay();
  if (wd >= 1 && wd <= 5 && periodOfDate(t)) for (const g of S.groups) {
    if (g.students.length && !g.attendance?.[t]) out.push({ pri: 0, text: `📋 Todavía no pasaste lista hoy en ${g.name}.`, go: { view: "attendance", groupId: g.id } });
  }
  const hasData = S.groups.some((g) => g.students.length);
  if (hasData && (!S.lastBackup || daysBetween(S.lastBackup.slice(0, 10), t) >= 7))
    out.push({ pri: 2, text: "💾 Hace rato no hacés un respaldo. ¡Descargá el .txt o el Excel!", go: { view: "files" } });
  const dow = new Date().getDay();
  if (hasData && dow >= 1 && dow <= 5 && !G().log.some((e) => e.date === t))
    out.push({ pri: 3, text: "📝 ¿Anotamos algo en la bitácora de hoy?", go: { view: "log" } });
  return out.sort((a, b) => a.pri - b.pri);
}
window.getReminders = getReminders;

window.goToReminder = (go) => {
  if (go.groupId) S.ui.groupId = go.groupId;
  if (go.bim !== undefined) S.ui.bim = go.bim;
  if (go.view) S.ui.view = go.view;
  if (go.feeId) S.ui.feeId = go.feeId;
  save(); render(); window.scrollTo({ top: 0, behavior: "smooth" });
};

function viewReminders() {
  const t = today();
  const mine = [...S.reminders].sort((a, b) => (a.done - b.done) || (a.date || "9999").localeCompare(b.date || "9999"));
  const auto = getReminders().filter((r) => r.go.view !== "reminders");
  return `
  <div class="strip two">
    <div class="panel box">
      <div class="hello"><div class="avatar mid pose-teacher"></div>
        <div><h2>⏰ Mis recordatorios</h2><div class="bubble">Escribilos aquí y yo te los voy diciendo mientras camino por la pantalla 😉</div></div></div>
      <div class="row" style="margin-top:12px">
        <input id="remText" placeholder="Ej. Entregar notas a dirección" style="flex:1;min-width:200px">
        <input id="remDate" type="date">
        <button class="btn" data-act="add-rem">Agregar</button>
      </div>
      ${mine.length ? `<ul class="rem-list">${mine.map((r) => {
        const cls = !r.date ? "" : r.date < t ? "late" : r.date === t ? "today" : "";
        return `<li class="${r.done ? "done" : ""}"><input type="checkbox" data-act="toggle-rem" data-id="${r.id}" ${r.done ? "checked" : ""}>
          <span class="rt">${esc(r.text)}</span>${r.date ? `<span class="due ${cls}">${esc(r.date)}</span>` : ""}
          <button class="x-btn" data-act="del-rem" data-id="${r.id}">🗑️</button></li>`;
      }).join("")}</ul>` : `<p class="hint">Todavía no hay recordatorios.</p>`}
    </div>
    <div class="panel box">
      <h2>🔎 Lo que falta (automático)</h2>
      <p class="hint">Revisa notas vacías, porcentajes, respaldos y la bitácora del ${perLow(S.ui.bim || 1)}.</p>
      ${auto.length ? `<ul class="rem-list">${auto.map((r, i) => `<li><span class="rt">${esc(r.text)}</span>
        <button class="btn small white" data-act="go-auto" data-i="${i}">Ir ➜</button></li>`).join("")}</ul>`
        : `<div class="empty"><div class="avatar pose-beach"></div><p>¡Todo al día! A disfrutar 🌴</p></div>`}
    </div>
  </div>`;
}

function updateRemCount() {
  const n = getReminders().length;
  const el = $("#remCount");
  if (!el) return;
  el.textContent = n; el.classList.toggle("hidden", !n);
}

/* =====================================================================
   APP: barra, periodos, pestañas
   ===================================================================== */
function applyProfile() {
  const P = S.profile;
  document.title = `${P.title} · ${S.year}`;
  const h = $(".who h1"); if (h) h.textContent = P.title;
  const f = $(".foot"); if (f) f.innerHTML = `Hecho con cariño para ${esc(P.greet)} · los datos se guardan solos en este navegador. Usá <b>Archivos</b> para respaldar en .txt, Excel o Word.`;
  let st = $("#profStyle");
  if (!st) { st = document.createElement("style"); st.id = "profStyle"; document.head.appendChild(st); }
  st.textContent = P.photo ? `.avatar{background-image:url("${P.photo}")!important;background-size:cover!important;background-position:center top!important}` : "";
  if (window.Walker?.setPhoto) Walker.setPhoto(P.photo);
}

function renderChrome() {
  applyProfile();
  $("#yearLabel").textContent = S.year;
  $("#calStatus").textContent = calendarStatus().text;
  const gs = $("#groupSelect");
  const opt = (g) => `<option value="${g.id}" ${g.id === S.ui.groupId ? "selected" : ""}>${esc(g.name)}${g.grade ? ` · ${g.grade}°` : ""}</option>`;
  const mine = S.groups.filter((g) => cicloOf(g) === S.ui.ciclo);
  const loose = S.groups.filter((g) => !cicloOf(g));
  gs.innerHTML = (mine.length ? mine.map(opt).join("") : `<option value="">(sin grupos)</option>`) + (loose.length ? `<optgroup label="Sin ciclo">${loose.map(opt).join("")}</optgroup>` : "");
  $("#cicloTabs").innerHTML = [1, 2].map((c) => `<button class="ciclo-b ${S.ui.ciclo === c ? "on" : ""}" data-ciclo="${c}">${CICLO_NAME[c]}<small>${GRADES_OF[c].map((n) => n + "°").join(" ")}</small></button>`).join("");
  const tabs = [];
  for (let b = 1; b <= S.bimestres; b++) tabs.push(`<button class="bim ${S.ui.bim === b ? "active" : ""}" data-bim="${b}">${perName(b)}</button>`);
  tabs.push(`<button class="bim anual ${S.ui.bim === 0 ? "active" : ""}" data-bim="0">⭐ Resumen anual</button>`);
  $("#bimTabs").innerHTML = tabs.join("");
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === S.ui.view));
  $("#btnSound").textContent = Sounds.on ? "🔊" : "🔇";
}

function render() {
  renderChrome();
  const v = $("#view");
  const views = { grades: viewGrades, students: viewStudents, setup: viewSetup, log: viewLog, files: viewFiles, reminders: viewReminders, fees: viewFees, attendance: viewAttendance };
  const cur = G();
  v.innerHTML = cicloOf(cur) && cicloOf(cur) !== S.ui.ciclo
    ? emptyCard("pose-teacher", `Todavía no tenés grupos de ${CICLO_NAME[S.ui.ciclo].toLowerCase()} (${GRADES_OF[S.ui.ciclo].map((n) => n + "°").join(", ")}).`, `<button class="btn" data-act="new-group" data-ciclo="${S.ui.ciclo}">＋ Crear grupo de ${CICLO_NAME[S.ui.ciclo].toLowerCase()}</button>`)
    : (views[S.ui.view] || viewGrades)();
  afterRender();
}

function afterRender() {
  updateRemCount();
  if (S.ui.view === "grades" && S.ui.bim !== 0) refreshCalcs();
}

function initApp() {
  $("#groupSelect").onchange = (e) => { if (!e.target.value) return; S.ui.groupId = e.target.value; save(); render(); Sounds.play("pop"); };
  $("#cicloTabs").onclick = (e) => {
    const b = e.target.closest("[data-ciclo]"); if (!b) return;
    S.ui.ciclo = Number(b.dataset.ciclo);
    const first = S.groups.find((g) => cicloOf(g) === S.ui.ciclo);
    if (first) S.ui.groupId = first.id;
    save(); render(); Sounds.play("pop");
    if (!first) groupModal(S.ui.ciclo);
  };
  $("#btnNewGroup").onclick = () => groupModal();
  $("#btnWalker").onclick = () => { const on = Walker.toggle(); toast(on ? "De vuelta en la esquina 👋" : "A descansar un rato 😴", "pop"); };
  $("#btnSound").onclick = () => { const on = Sounds.toggle(); $("#btnSound").textContent = on ? "🔊" : "🔇"; if (on) Sounds.play("ok"); };
  $("#bimTabs").onclick = (e) => {
    const b = e.target.closest("[data-bim]"); if (!b) return;
    S.ui.bim = Number(b.dataset.bim);
    if (S.ui.bim === 0 && !["grades", "files", "students", "setup", "reminders"].includes(S.ui.view)) S.ui.view = "grades";
    save(); render(); Sounds.play("pop");
  };
  $(".tabs").onclick = (e) => {
    const t = e.target.closest("[data-view]"); if (!t) return;
    S.ui.view = t.dataset.view; save(); render(); Sounds.play("pop");
  };
  const view = $("#view");
  view.addEventListener("click", onViewClick);
  view.addEventListener("input", onViewInput);
  view.addEventListener("change", onViewChange);
  view.addEventListener("keydown", onViewKey);
  render();
}

/* =====================================================================
   VISTA: CALIFICACIONES
   ===================================================================== */
function viewGrades() {
  const g = G();
  if (S.ui.bim === 0) return viewAnnual();
  const bim = S.ui.bim;
  if (!g.students.length) {
    return emptyCard("pose-teacher", "¡Primero agreguemos a los estudiantes!", `<button class="btn" data-act="goto" data-view="students">🧒 Agregar estudiantes</button>`);
  }
  const students = [...g.students].sort(sortByName);
  const comps = g.components;
  const actsBy = Object.fromEntries(comps.map((c) => [c.key, g.activities.filter((a) => a.bim === bim && a.comp === c.key)]));

  let h1 = `<tr><th class="name" rowspan="2">Estudiante</th>`;
  let h2 = `<tr>`;
  const attMode = hasAttendance(g, bim);
  for (const c of comps) {
    const acts = actsBy[c.key];
    if (c.key === "asi" && attMode) {
      h1 += `<th class="comp blk ${compClass(c.key)}" colspan="5">${esc(c.name)} · ${fmt(c.weight)}% <span class="mx">(de la lista diaria)</span></th>`;
      h2 += `<th class="act-h sumh">Días</th><th class="act-h sumh">Aus.<br>injust.</th><th class="act-h sumh">Aus.<br>just.</th><th class="act-h sumh">Nota</th><th class="act-h sumh pcth">%<br><span class="mx">de ${fmt(c.weight)}%</span></th>`;
      continue;
    }
    const hasRub = acts.length > 0; // columna de puntos cuando hay actividades
    const span = acts.length + 1 + (hasRub ? 3 : 2); // actividades + botón + resumen
    h1 += `<th class="comp blk ${compClass(c.key)}" colspan="${span}">${esc(c.name)} · ${fmt(c.weight)}%</th>`;
    for (const a of acts) {
      h2 += `<th class="act-h ${compClass(c.key)}"><div>${esc(a.name)}</div><div class="mx">${isRubric(a) ? "rúbrica 1-3" : Number(a.valor) > 0 ? `${fmt(a.max)} pts · vale ${fmt(a.valor)}%` : `/${fmt(a.max)} pts`}</div>
        <button class="x-btn" data-act="edit-activity" data-id="${a.id}" title="Editar">✏️</button><button class="x-btn" data-act="del-activity" data-id="${a.id}" title="Borrar">🗑️</button></th>`;
    }
    h2 += `<th class="act-h addcol"><button class="btn small" data-act="add-activity" data-comp="${c.key}" title="Agregar ${esc(c.name)}">＋</button></th>`;
    if (hasRub) h2 += `<th class="act-h sumh">Puntos</th>`;
    h2 += `<th class="act-h sumh">Nota</th><th class="act-h sumh pcth">%<br><span class="mx">de ${fmt(c.weight)}%</span></th>`;
  }
  h1 += `<th rowspan="2" class="comp" style="background:#e6dcff">Nota<br>${perShort(bim)}</th></tr>`;
  h2 += `</tr>`;

  const rows = students.map((s) => {
    const exList = Object.keys(s.exempt || {}).filter((k) => k.startsWith(bim + ":"));
    let r = `<tr data-sid="${s.id}"><td class="name">${esc(s.name)}${exList.length ? ' <span class="ex-badge" title="Tiene eximiciones">EX</span>' : ""}</td>`;
    for (const c of comps) {
      if (c.key === "asi" && attMode) {
        r += `<td class="calc sumc" data-calc="asi:days">—</td><td class="calc sumc" data-calc="asi:ai">—</td><td class="calc sumc" data-calc="asi:aj">—</td><td class="calc sumc" data-calc="asi:nota">—</td><td class="calc sumc pct" data-calc="asi:pct">—</td>`;
        continue;
      }
      const flagged = s.exempt?.[`${bim}:${c.key}`];
      for (const a of actsBy[c.key]) {
        const v = g.scores[a.id]?.[s.id];
        r += flagged ? `<td class="ex-cell" title="Eximido de ${esc(c.name)}">EX</td>`
          : isRubric(a)
            ? `<td><select class="score rub ${isEx(v) ? "ex" : ""}" data-aid="${a.id}" data-sid="${s.id}" data-max="3">${["", "3", "2", "1", "0", "E"].map((o) => `<option value="${o}" ${String(v ?? "") === o ? "selected" : ""}>${o === "" ? "—" : o === "E" ? "E · Eximido" : `${o} · ${RUBRIC[o]}`}</option>`).join("")}</select></td>`
            : `<td><input class="score ${isEx(v) ? "ex" : ""}" inputmode="text" data-aid="${a.id}" data-sid="${s.id}" data-max="${a.max}" value="${v ?? ""}">${Number(a.valor) > 0 ? `<div class="cnote">${cellNote(a, v)}</div>` : ""}</td>`;
      }
      r += `<td class="addcol"></td>`;
      if (actsBy[c.key].length) r += `<td class="calc sumc" data-calc="${c.key}:pts">—</td>`;
      r += `<td class="calc sumc" data-calc="${c.key}:nota">—</td><td class="calc sumc pct" data-calc="${c.key}:pct">—</td>`;
    }
    r += `<td class="final calc" data-calc="final">—</td></tr>`;
    return r;
  }).join("");

  const totalW = comps.reduce((a, c) => a + (Number(c.weight) || 0), 0);
  // pruebas con valor: deben sumar el peso del rubro
  const warns = comps.map((c) => {
    const vs = actsBy[c.key].filter((a) => Number(a.valor) > 0);
    if (!vs.length) return "";
    const sum = vs.reduce((t, a) => t + Number(a.valor), 0);
    return Math.abs(sum - Number(c.weight)) > 0.01 ? `<p class="total-bad">⚠️ Las actividades de ${esc(c.name)} de este periodo valen ${fmt(sum)}% y deberían sumar ${fmt(c.weight)}%. Ajustalo con ✏️.</p>` : "";
  }).join("");
  return `
  <div class="strip">
    <div class="panel box hello">
      <div class="avatar mid pose-report"></div>
      <div>
        <h2>${esc(g.name)} · ${perName(bim)}</h2>
        <div class="bubble">Agregá una actividad con <b>＋</b> en cada columna y escribí los puntos obtenidos. ¡La nota se calcula sola!</div>
        ${warns}
        ${totalW !== 100 ? `<p class="total-bad">⚠️ Los porcentajes suman ${fmt(totalW)}%, no 100%. Revisalos en <a href="#" data-act="goto" data-view="setup">Porcentajes</a>.</p>` : ""}
      </div>
    </div>
    <div class="table-wrap"><table class="grades"><thead>${h1}${h2}</thead><tbody>${rows}</tbody></table></div>
    <div class="row no-print">
      <span class="hint">Tip: usá <b>Enter</b> o las flechas ↑ ↓ para moverte. Escribí <b>E</b> para eximir de una actividad, o usá 🎓 en Estudiantes para eximir de un rubro completo. Aprobado desde ${S.passMark}.</span>
      <span class="spacer"></span>
      <button class="btn white small" onclick="window.print()">🖨️ Imprimir</button>
      <button class="btn green small" data-act="export-xlsx">📗 Exportar Excel</button>
    </div>
  </div>`;
}

function refreshCalcs() {
  const g = G(), bim = S.ui.bim;
  $$("#view tr[data-sid]").forEach((tr) => {
    const sid = tr.dataset.sid;
    const res = bimGrade(g, sid, bim);
    for (const c of g.components) {
      const p = res.parts[c.key];
      const set = (k, html) => { const el = $(`[data-calc="${c.key}:${k}"]`, tr); if (el) el.innerHTML = html; };
      if (p.exempt) { set("pts", "—"); set("nota", '<span class="ex-badge">Eximido</span>'); set("pct", "—"); continue; }
      if (c.key === "asi" && hasAttendance(g, bim)) {
        const at = attStats(g, sid, bim);
        set("days", at.days || "—"); set("ai", at.days ? fmt(at.ai + at.t * 0.5 + at.tl, 1) : "—"); set("aj", at.days ? at.aj : "—");
      }
      const rp = rubricPts(g, sid, bim, c.key);
      set("pts", rp.max ? `${fmt(rp.got)} de ${fmt(rp.max)}` : "—");
      set("nota", p.percent === null ? "—" : fmt(p.percent, 1));
      set("pct", p.aporte === null ? "—" : `${fmt(p.aporte, 1)}%`);
    }
    $(`[data-calc="final"]`, tr).innerHTML = pill(res.total);
  });
}

function viewAnnual() {
  const g = G();
  if (!g.students.length) return emptyCard("pose-beach", "Todavía no hay estudiantes en este grupo.", `<button class="btn" data-act="goto" data-view="students">🧒 Agregar estudiantes</button>`);
  const six = isSixth(g) && Number(g.nat.weight) > 0;
  const w = Number(g.nat.weight) || 0;
  const students = [...g.students].sort(sortByName);
  let head = `<tr><th class="name">Estudiante</th>`;
  for (let b = 1; b <= S.bimestres; b++) head += `<th class="comp" style="background:var(--yellow)">${perShort(b)}</th>`;
  head += `<th class="comp" style="background:#fff3c4">Promedio<br>periodos${six ? ` (${fmt(100 - w)}%)` : ""}</th>`;
  if (six) head += `<th class="comp" style="background:#ffc9a8">${esc(g.nat.name)}<br>(${fmt(w)}%)</th>`;
  head += `<th class="comp" style="background:#e6dcff">Nota final</th><th class="comp">Condición</th></tr>`;
  let aprob = 0, conNota = 0, suma = 0, pend = 0;
  const rows = students.map((s) => {
    let r = `<tr data-sid="${s.id}"><td class="name">${esc(s.name)}</td>`;
    for (let b = 1; b <= S.bimestres; b++) r += `<td>${pill(bimGrade(g, s.id, b).total)}</td>`;
    const fg = finalGrade(g, s.id);
    if (fg.final !== null) { conNota++; suma += fg.final; if (fg.final >= S.passMark) aprob++; }
    if (fg.pending) pend++;
    r += `<td>${fmt(fg.avg)}</td>`;
    if (six && s.exempt?.nat) r += `<td class="ex-cell">EX</td>`;
    else if (six) r += `<td><input class="score nat ${isEx(g.natScores[s.id]) ? "ex" : ""}" inputmode="text" data-sid="${s.id}" data-max="100" value="${g.natScores[s.id] ?? ""}" placeholder="0–100"></td>`;
    r += `<td class="final" data-fin="final">${pill(fg.final)}</td><td data-fin="cond">${condition(fg)}</td></tr>`;
    return r;
  }).join("");
  const explain = six
    ? `Grupo de <b>6° grado</b>: la nota final es ${fmt(100 - w)}% del promedio de los periodos + ${fmt(w)}% de la ${esc(g.nat.name.toLowerCase())}. Escribí la nota de la prueba (0 a 100) en su columna.`
    : g.grade ? `Grupo de <b>${g.grade}° grado</b>: no hay prueba nacional, la nota final es el promedio de los ${S.bimestres} periodos.`
    : `Elegí el grado de este grupo en <a href="#" data-act="goto" data-view="setup">Porcentajes</a>. Si es 6° grado, se agrega la prueba nacional a la nota final.`;
  return `
  <div class="strip">
    <div class="strip two">
      <div class="panel box hello"><div class="avatar mid pose-beach"></div>
        <div><h2>Resumen anual · ${esc(g.name)} · ${gradeLabel(g)}</h2><div class="bubble">${explain}</div></div></div>
      <div class="panel box row" style="justify-content:space-around;text-align:center">
        <div><div class="big-num">${students.length}</div>estudiantes</div>
        <div><div class="big-num">${conNota ? fmt(suma / conNota, 1) : "—"}</div>promedio final</div>
        <div><div class="big-num">${aprob}/${conNota}</div>aprueban</div>
        ${six ? `<div><div class="big-num">${pend}</div>sin nota de prueba</div>` : ""}
      </div>
    </div>
    <div class="table-wrap"><table class="grades"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
    <div class="row no-print"><span class="hint">Aprueba con ${S.passMark} o más.</span><span class="spacer"></span>
      <button class="btn white small" onclick="window.print()">🖨️ Imprimir</button>
      <button class="btn blue small" data-act="export-doc">📘 Exportar a Word</button>
      <button class="btn green small" data-act="export-xlsx">📗 Exportar Excel</button></div>
  </div>`;
}

function groupModal(ciclo) {
  ciclo = ciclo || S.ui.ciclo || 1;
  const gradeOpts = (c) => GRADES_OF[c].map((n) => `<option value="${n}">${n}° grado</option>`).join("");
  openModal(`<h2>Nuevo grupo</h2>
    <label class="field">Nombre del grupo<input id="gName" autocomplete="off" placeholder="ej. 6-1, Sección B…"></label>
    <div class="row">
      <label class="field" style="flex:1">Ciclo<select id="gCiclo">${[1, 2].map((c) => `<option value="${c}" ${c === ciclo ? "selected" : ""}>${CICLO_LONG[c]}</option>`).join("")}</select></label>
      <label class="field">Grado<select id="gGrade">${gradeOpts(ciclo)}</select></label>
    </div>
    <p class="hint" id="gHint"></p>
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>Cancelar</button><button class="btn" id="mOk">Crear</button></div>`, (c) => {
    const hint = () => { const gr = num($("#gGrade").value); $("#gHint").textContent = gr === 6 ? "En 6° grado la prueba nacional cuenta en la nota final." : `Usa los porcentajes del MEP del ${CICLO_NAME[num($("#gCiclo").value)].toLowerCase()}.`; };
    $("#gCiclo", c).onchange = () => { $("#gGrade").innerHTML = gradeOpts(num($("#gCiclo").value)); hint(); };
    $("#gGrade", c).onchange = hint; hint();
    const ok = () => {
      const name = $("#gName").value.trim();
      if (!name) { $("#gName").focus(); return toast("Escribí el nombre del grupo", "oops"); }
      const g = newGroup(name); g.grade = num($("#gGrade").value); g.ciclo = cicloOf(g); syncGroupToRules(g);
      S.groups.push(g); S.ui.groupId = g.id; S.ui.ciclo = g.ciclo; closeModal(); save(); render(); toast(`Grupo “${name}” creado ✨`);
    };
    $("#mOk", c).onclick = ok;
    $("#gName", c).addEventListener("keydown", (e) => { if (e.key === "Enter") ok(); });
  });
}

const gradeOptions = (sel) => `<option value="" ${!sel ? "selected" : ""}>— elegir —</option>` +
  [[1, [1, 2, 3]], [2, [4, 5, 6]]].map(([c, ns]) => `<optgroup label="${CICLO_NAME[c]}">${ns.map((n) => `<option value="${n}" ${Number(sel) === n ? "selected" : ""}>${n}° grado</option>`).join("")}</optgroup>`).join("");

/* =====================================================================
   VISTA: ESTUDIANTES
   ===================================================================== */
function viewStudents() {
  const g = G();
  const list = [...g.students].sort(sortByName).map((s) => `
    <li><input value="${esc(s.name)}" data-act="rename-student" data-id="${s.id}">
      ${Object.keys(s.exempt || {}).length ? '<span class="ex-badge">EX</span>' : ""}
      <button class="x-btn" data-act="exempt-student" data-id="${s.id}" title="Eximir">🎓</button>
      <button class="x-btn" data-act="del-student" data-id="${s.id}" title="Quitar">🗑️</button></li>`).join("");
  return `
  <div class="strip two">
    <div class="panel box">
      <h2>🧒 Estudiantes de ${esc(g.name)} (${g.students.length})</h2>
      ${g.students.length ? `<ol class="st-list">${list}</ol>` : `<p class="hint">Aún no hay estudiantes. ¡Agregalos a la derecha!</p>`}
    </div>
    <div class="strip">
      <div class="panel box">
        <h3>Agregar uno</h3>
        <div class="row"><input id="newStudent" placeholder="Nombre y apellidos" style="flex:1"><button class="btn" data-act="add-student">Agregar</button></div>
        <h3>Pegar una lista</h3>
        <p class="hint">Copiá la columna de nombres desde Excel o Word y pegala aquí (un nombre por línea).</p>
        <textarea id="bulkStudents" placeholder="Ana Rodríguez Mora&#10;Luis Pérez Solano&#10;…"></textarea>
        <button class="btn blue" data-act="bulk-students">Agregar todos</button>
      </div>
      ${art49Card(g)}
      <div class="panel box">
        <h3>🎓 Eximidos</h3>
        ${exemptSummary(g)}
        <p class="hint">Tocá 🎓 junto a un estudiante para eximirlo de un rubro (por ejemplo Exámenes) en un periodo${isSixth(g) ? " o de la prueba nacional" : ""}. Su peso se reparte entre los demás rubros.</p>
      </div>
      <div class="panel box">
        <h3>Grupo</h3>
        <div class="row"><label class="field" style="flex:1">Nombre del grupo<input id="groupName" value="${esc(g.name)}"></label>
          <label class="field">Grado<select data-act="set-grade">${gradeOptions(g.grade)}</select></label></div>
        <div class="row" style="margin-top:10px">
          <button class="btn white small" data-act="rename-group">💾 Guardar nombre</button>
          <button class="btn red small" data-act="del-group">🗑️ Borrar grupo</button>
        </div>
      </div>
    </div>
  </div>`;
}

function exemptLabel(g, key) {
  if (key === "nat") return g.nat.name;
  const [b, k] = key.split(":");
  return `${compByKey(g, k)?.name || k} (${perShort(b)})`;
}
/** Artículo 49 (45509-MEP): exención de la última prueba del último periodo.
 *  Requisitos: al menos dos pruebas en el último periodo; nota >= exemptMark en los periodos anteriores;
 *  y >= exemptMark en cada componente del último periodo (sin contar la última prueba). La conducta se revisa aparte. */
function art49(g) {
  const last = S.bimestres;
  const testKey = (compByKey(g, "exa") ? "exa" : null);
  const tests = testKey ? g.activities.filter((a) => a.bim === last && a.comp === testKey)
    .map((a, i) => ({ a, i })).sort((x, y) => (x.a.date || "").localeCompare(y.a.date || "") || x.i - y.i).map((x) => x.a) : [];
  const lastTest = tests.length >= 2 ? tests[tests.length - 1] : null;
  const M = Number(S.exemptMark) || 90;
  const rows = [...g.students].sort(sortByName).map((s) => {
    const why = [];
    for (let b = 1; b < last; b++) {
      const t = bimGrade(g, s.id, b).total;
      if (t === null) why.push(`sin nota en el ${perShort(b)}`);
      else if (t < M) why.push(`${fmt(t)} en el ${perShort(b)}`);
    }
    for (const c of g.components) {
      if (!(Number(c.weight) > 0) || s.exempt?.[`${last}:${c.key}`]) continue;
      const pc = compPercent(g, s.id, last, c.key, lastTest?.id);
      if (pc === null) why.push(`sin notas de ${c.name} en el ${perLow(last)}`);
      else if (pc < M) why.push(`${fmt(pc, 1)}% en ${c.name}`);
    }
    const applied = lastTest ? isEx(g.scores[lastTest.id]?.[s.id]) : false;
    return { s, ok: !why.length, why, applied };
  });
  return { lastTest, tests: tests.length, rows, M };
}

function art49Card(g) {
  if (!compByKey(g, "exa")) return "";
  const r = art49(g);
  const ok = r.rows.filter((x) => x.ok);
  const pend = ok.filter((x) => !x.applied).length;
  return `<div class="panel box">
    <h3>📋 Eximirse de la última prueba (art. 49)</h3>
    <p class="hint">Se calcula solo: ${r.M} o más en el primer periodo y ${r.M} o más en cada rubro del ${perLow(S.bimestres)}, sin contar la última prueba. La conducta revisala aparte.</p>
    ${!r.lastTest ? `<p class="total-bad">${r.tests === 0 ? "Todavía no hay pruebas" : "Hay solo 1 prueba"} en el ${perLow(S.bimestres)}. Creá la última prueba (con su fecha) para poder marcar a los eximidos.</p>` : `<p>Última prueba: <b>${esc(r.lastTest.name)}</b>${r.lastTest.date ? ` (${esc(r.lastTest.date)})` : ""}</p>`}
    ${g.students.length ? `<ul class="rem-list">${r.rows.map((x) => `<li><span class="rt"><b>${esc(x.s.name)}</b>: ${x.applied ? "🎓 Eximido" : x.ok ? "✅ Cumple" : `<span class="hint">no cumple (${esc(x.why.slice(0, 2).join(", "))}${x.why.length > 2 ? "…" : ""})</span>`}</span></li>`).join("")}</ul>` : `<p class="hint">Primero agregá estudiantes.</p>`}
    ${r.lastTest && pend ? `<button class="btn" data-act="apply-art49">${pend === 1 ? "Eximir al estudiante que cumple" : `Eximir a los ${pend} que cumplen`}</button>` : ""}
  </div>`;
}

function exemptSummary(g) {
  const rows = [...g.students].sort(sortByName).filter((s) => Object.keys(s.exempt || {}).length);
  if (!rows.length) return `<p class="hint">Nadie está eximido.</p>`;
  return `<ul class="rem-list">${rows.map((s) => `<li><span class="rt"><b>${esc(s.name)}</b>: ${Object.keys(s.exempt).map((k) => exemptLabel(g, k)).join(", ")}
    ${s.exemptNote ? `<br><span class="hint">${esc(s.exemptNote)}</span>` : ""}</span>
    <button class="btn small white" data-act="exempt-student" data-id="${s.id}">Editar</button></li>`).join("")}</ul>`;
}

function exemptModal(s) {
  const g = G();
  const comps = g.components.filter((c) => Number(c.weight) > 0);
  let boxes = "";
  for (let b = 1; b <= S.bimestres; b++) {
    boxes += `<div><b>${perLow(b)}</b><div class="row">${comps.map((c) => `<label class="chk"><input type="checkbox" data-k="${b}:${c.key}" ${s.exempt?.[`${b}:${c.key}`] ? "checked" : ""}> ${esc(c.name)}</label>`).join("")}</div></div>`;
  }
  if (isSixth(g)) boxes += `<div><b>6° grado</b><div class="row"><label class="chk"><input type="checkbox" data-k="nat" ${s.exempt?.nat ? "checked" : ""}> ${esc(g.nat.name)}</label></div></div>`;
  openModal(`<h2>🎓 Eximir a ${esc(s.name)}</h2>
    <p class="hint">Marcá de qué está eximido. Ese rubro no cuenta y su porcentaje se reparte entre los demás.</p>
    ${boxes}
    <label class="field">Motivo (opcional)<input id="exNote" value="${esc(s.exemptNote || "")}" placeholder="ej. buen promedio, adecuación, dictamen médico…"></label>
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>Cancelar</button><button class="btn" id="mOk">Guardar</button></div>`, (c) => {
    $("#mOk", c).onclick = () => {
      s.exempt = {};
      $$("input[data-k]", c).forEach((i) => { if (i.checked) s.exempt[i.dataset.k] = true; });
      s.exemptNote = $("#exNote").value.trim();
      closeModal(); save(); render();
      toast(Object.keys(s.exempt).length ? `${s.name}: eximiciones guardadas 🎓` : `${s.name} ya no está eximido`);
    };
  });
}

/* =====================================================================
   VISTA: CUOTAS (materiales, hojas, fotocopias…)
   ===================================================================== */
function feeInfo(g, f, sid) {
  const p = f.pays[sid] || {};
  const paid = Number(p.paid) || 0, amount = Number(f.amount) || 0;
  if (p.kind) return { state: "kind", owe: 0, paid, label: "📦 Trajo el material" };
  if (paid >= amount && amount > 0) return { state: "ok", owe: 0, paid, label: "✅ Pagó" };
  if (paid > 0) return { state: "part", owe: amount - paid, paid, label: `🟡 Abonó, debe ${money(amount - paid)}` };
  return { state: "owe", owe: amount, paid, label: `🔴 Debe ${money(amount)}` };
}
function feeTotals(g, f) {
  let collected = 0, owed = 0, done = 0, kind = 0, debtors = 0;
  for (const s of g.students) {
    const i = feeInfo(g, f, s.id);
    collected += i.paid; owed += i.owe;
    if (i.state === "ok") done++; if (i.state === "kind") { kind++; done++; }
    if (i.owe > 0) debtors++;
  }
  return { collected, owed, done, kind, debtors, n: g.students.length };
}

function viewFees() {
  const g = G();
  const t = today();
  if (!g.fees.find((f) => f.id === S.ui.feeId)) S.ui.feeId = g.fees[0]?.id || null;
  const sel = g.fees.find((f) => f.id === S.ui.feeId);
  const cards = g.fees.map((f) => {
    const tt = feeTotals(g, f);
    const pct = tt.n ? Math.round((tt.done / tt.n) * 100) : 0;
    const late = f.due && f.due < t && tt.debtors;
    return `<div class="fee-card ${f.id === S.ui.feeId ? "active" : ""}" data-act="pick-fee" data-id="${f.id}">
      <div class="row"><b class="fee-name">${esc(f.name)}</b><span class="spacer"></span><span class="pill none">${money(f.amount)}</span></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <div class="hint">${tt.done}/${tt.n} al día · recogido ${money(tt.collected)}${tt.kind ? ` · ${tt.kind} trajeron material` : ""}${f.due ? ` · <span class="${late ? "total-bad" : ""}">vence ${esc(f.due)}</span>` : ""}</div>
    </div>`;
  }).join("");

  let detail = "";
  if (sel) {
    const tt = feeTotals(g, sel);
    const rows = [...g.students].sort(sortByName).map((s) => {
      const p = sel.pays[s.id] || {};
      const i = feeInfo(g, sel, s.id);
      return `<tr data-sid="${s.id}" class="fee-${i.state}"><td class="name">${esc(s.name)}</td>
        <td><input class="fee-paid" inputmode="decimal" data-sid="${s.id}" value="${p.paid ?? ""}" placeholder="₡0" ${p.kind ? "disabled" : ""}></td>
        <td><button class="btn small white" data-act="fee-full" data-sid="${s.id}" title="Pagó todo">✓</button></td>
        <td><label class="chk"><input type="checkbox" data-act="fee-kind" data-sid="${s.id}" ${p.kind ? "checked" : ""}> 📦</label></td>
        <td class="fee-state">${i.label}</td></tr>`;
    }).join("");
    detail = `<div class="panel box">
      <div class="row"><h2>${esc(sel.name)}</h2><span class="spacer"></span>
        <button class="x-btn" data-act="edit-fee" data-id="${sel.id}" title="Editar">✏️</button>
        <button class="x-btn" data-act="del-fee" data-id="${sel.id}" title="Borrar">🗑️</button></div>
      <p class="hint">${money(sel.amount)} por estudiante${sel.due ? ` · fecha límite ${esc(sel.due)}` : ""}${sel.note ? ` · ${esc(sel.note)}` : ""}</p>
      <div class="row fee-sum">
        <div><div class="big-num">${money(tt.collected)}</div>recogido</div>
        <div><div class="big-num">${money(tt.owed)}</div>falta</div>
        <div><div class="big-num">${tt.debtors}</div>deben</div>
      </div>
      ${g.students.length ? `<div class="table-wrap"><table class="grades fees"><thead><tr><th class="name">Estudiante</th><th>Pagó (₡)</th><th>Todo</th><th>Trajo<br>material</th><th>Estado</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="hint">Primero agregá estudiantes al grupo.</p>`}
    </div>`;
  }

  // quiénes deben (todas las cuotas)
  const debt = [...g.students].sort(sortByName).map((s) => {
    const items = g.fees.map((f) => ({ f, i: feeInfo(g, f, s.id) })).filter((x) => x.i.owe > 0);
    return { s, items, total: items.reduce((a, x) => a + x.i.owe, 0) };
  }).filter((x) => x.total > 0);

  return `
  <div class="strip two">
    <div class="strip">
      <div class="panel box">
        <div class="hello"><div class="avatar mid pose-cook"></div>
          <div><h2>💰 Cuotas y materiales</h2><div class="bubble">Para hojas, fotocopias, materiales… Anotá quién pagó, quién trajo el material y quién debe.</div></div></div>
        <h3>Nueva cuota</h3>
        <div class="row">
          <input id="feeName" placeholder="ej. Hojas blancas" style="flex:2;min-width:150px">
          <input id="feeAmount" inputmode="decimal" placeholder="Monto ₡" style="width:110px">
          <input id="feeDue" type="date" title="Fecha límite">
          <button class="btn" data-act="add-fee">Agregar</button>
        </div>
        <input id="feeNote" placeholder="Nota (opcional): ej. o traer un paquete de hojas" style="width:100%;margin-top:8px">
      </div>
      ${g.fees.length ? `<div class="fee-list">${cards}</div>` : ""}
      <div class="panel box">
        <h3>🔴 Quiénes deben</h3>
        ${debt.length ? `<ul class="rem-list">${debt.map((d) => `<li><span class="rt"><b>${esc(d.s.name)}</b>: ${d.items.map((x) => `${esc(x.f.name)} (${money(x.i.owe)})`).join(", ")}</span><b>${money(d.total)}</b></li>`).join("")}</ul>`
          : `<p class="hint">${g.fees.length ? "¡Nadie debe nada! 🎉" : "Todavía no hay cuotas."}</p>`}
      </div>
    </div>
    ${detail || `<div class="panel box empty"><div class="avatar pose-cook"></div><p>Creá una cuota para empezar a anotar los pagos.</p></div>`}
  </div>`;
}

function feeModal(f) {
  openModal(`<h2>Editar cuota</h2>
    <label class="field">Nombre<input id="mfName" value="${esc(f.name)}"></label>
    <div class="row"><label class="field">Monto por estudiante (₡)<input id="mfAmount" inputmode="decimal" value="${f.amount}"></label>
    <label class="field">Fecha límite<input id="mfDue" type="date" value="${f.due || ""}"></label></div>
    <label class="field">Nota<input id="mfNote" value="${esc(f.note || "")}"></label>
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>Cancelar</button><button class="btn" id="mOk">Guardar</button></div>`, (c) => {
    $("#mOk", c).onclick = () => {
      f.name = $("#mfName").value.trim() || f.name; f.amount = num($("#mfAmount").value) ?? f.amount;
      f.due = $("#mfDue").value; f.note = $("#mfNote").value.trim();
      closeModal(); save(); render(); toast("Cuota actualizada");
    };
  });
}

async function loadRules(manual = false) {
  try {
    const res = await fetch("data/reglas-mep.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const r = await res.json();
    if (!Array.isArray(r.componentesPrimaria) || !Array.isArray(r.periodos)) throw new Error("formato");
    const lists = [r.componentesPrimaria, ...Object.values(r.componentesPorCiclo || {})];
    if (lists.some((l) => !Array.isArray(l) || Math.abs(l.reduce((t, c) => t + (Number(c.weight) || 0), 0) - 100) > 0.01)) throw new Error("pesos");
    RULES = { ...BUILTIN_RULES, ...r };
    COMP_PRESETS = RULES.componentesPrimaria.map((c) => ({ ...c }));
    if (!r.componentesPorCiclo) RULES.componentesPorCiclo = { 1: COMP_PRESETS, 2: COMP_PRESETS };
    if (Number(RULES.cursoLectivo) === Number(S.year)) DEFAULT_PERIODS = RULES.periodos.map((p) => ({ ...p }));
  } catch (e) {
    if (manual) toast("No se pudo revisar ahora (¿sin internet?)", "oops");
    return;
  }
  // Los cambios se aplican solos de una vez (aunque la maestra esté en la bienvenida)
  const report = RULES.version !== S.mepSeen ? applyRules() : null;
  if (report && (report.changes.length || report.news.length)) {
    pendingReport = report;
    if (document.body.classList.contains("in-app")) { render(); showRulesReport(); }
  } else if (manual) toast("Los lineamientos del MEP están al día ✓");
  if (S.ui.view === "setup" && document.body.classList.contains("in-app") && !report) render();
}
let pendingReport = null;

/** Pone los rubros de un grupo como los del MEP sin perder actividades:
 *  mismo rubro (misma clave) → cambia nombre y peso; un rubro reemplazado por otro → sus actividades se pasan al nuevo;
 *  un rubro que el MEP quitó y tiene actividades → se queda con 0% (ya no cuenta) para no perder notas. */
function syncGroupToRules(g) {
  const before = presetSig(g.components);
  const PRE = presetFor(g);
  const newKeys = new Set(PRE.map((c) => c.key));
  const oldKeys = new Set(g.components.map((c) => c.key));
  const removed = g.components.filter((c) => !newKeys.has(c.key));
  const added = PRE.filter((c) => !oldKeys.has(c.key));
  if (removed.length === 1 && added.length === 1) {
    // un rubro se reemplazó por otro: se pasan sus actividades y eximiciones
    const from = removed[0].key, to = added[0].key;
    g.activities.forEach((a) => { if (a.comp === from) a.comp = to; });
    g.students.forEach((st) => Object.keys(st.exempt || {}).forEach((k) => {
      const [bm, ck] = k.split(":"); if (ck === from) { st.exempt[`${bm}:${to}`] = true; delete st.exempt[k]; }
    }));
    removed.length = 0;
  }
  const keepOld = removed.filter((c) => g.activities.some((a) => a.comp === c.key)).map((c) => ({ ...c, weight: 0, name: c.name.replace(/ \(ya no cuenta\)$/, "") + " (ya no cuenta)" }));
  g.components = [...PRE, ...keepOld];
  g.followMep = true;
  return before !== presetSig(g.components);
}

function gradeSnapshot() {
  const m = {};
  for (const g of S.groups) for (const st of g.students) {
    for (let b = 1; b <= S.bimestres; b++) m[`${g.id}|${st.id}|${b}`] = bimGrade(g, st.id, b).total;
    m[`${g.id}|${st.id}|F`] = finalGrade(g, st.id).final;
  }
  return m;
}

/** Aplica los lineamientos nuevos a toda la bitácora y devuelve un resumen de lo que cambió. */
function applyRules() {
  try { localStorage.setItem("silvia-antes-mep", JSON.stringify(S)); } catch (_) {}
  const before = gradeSnapshot();
  const changes = [], skipped = [];
  const now = mepSig(RULES);
  for (const g of S.groups) {
    if (g.followMep === false) { if (presetSig(g.components) !== presetSig(presetFor(g))) skipped.push(g.name); continue; }
    if (syncGroupToRules(g)) changes.push(`Porcentajes de ${g.name}${cicloOf(g) ? ` (${CICLO_NAME[cicloOf(g)].toLowerCase()})` : ""}: ${presetFor(g).map((c) => `${c.name} ${c.weight}%`).join(", ")}.`);
  }
  if (Number(RULES.cursoLectivo) === Number(S.year) && JSON.stringify(S.periods) !== now.per) {
    const used = Math.max(0, ...S.groups.flatMap((g) => g.activities.map((a) => a.bim)));
    S.periods = RULES.periodos.map((p) => ({ ...p }));
    S.bimestres = Math.max(S.periods.length, used);
    fitPeriods(S);
    if (S.ui.bim > S.bimestres) S.ui.bim = 1;
    changes.push(`Fechas de los periodos: ${RULES.periodos.map((p, i) => `${perLow(i + 1)} del ${p.start} al ${p.end}`).join("; ")}.`);
  }
  if (now.p6 != null) for (const g of S.groups.filter((x) => isSixth(x) && Number(x.nat.weight) !== Number(now.p6))) {
    g.nat.weight = Number(now.p6); changes.push(`Prueba nacional de 6° en ${g.name}: ${now.p6}% de la nota final.`);
  }
  if (now.ex != null && Number(S.exemptMark) !== Number(now.ex)) { S.exemptMark = Number(now.ex); changes.push(`Nota para eximirse de la última prueba: ${now.ex}.`); }
  if (now.min != null && Number(S.passMark) !== Number(now.min)) { S.passMark = Number(now.min); changes.push(`Nota mínima para aprobar: ${now.min}.`); }
  const after = gradeSnapshot();
  const moved = [];
  for (const k in after) {
    const a = before[k], z = after[k];
    if (a === undefined || a === null || z === null || Math.abs(a - z) < 0.005) continue;
    const [gid, sid, b] = k.split("|");
    const g = S.groups.find((x) => x.id === gid), st = g?.students.find((x) => x.id === sid);
    if (st) moved.push({ g, st, b, a, z, flip: (a >= S.passMark) !== (z >= S.passMark) });
  }
  const news = (RULES.novedades || []).filter((n) => n.fecha > (S.mepSeen || ""));
  S.mepSeen = RULES.version; S.mepSeenSig = now; S.mepLastReport = { at: today(), version: RULES.version, changes, moved: moved.length, skipped };
  save();
  return { changes, moved, skipped, news };
}

function showRulesReport() {
  const r = pendingReport; pendingReport = null;
  if (!r) return;
  const flips = r.moved.filter((m) => m.flip);
  const label = (m) => `${m.st.name} (${m.g.name}, ${m.b === "F" ? "nota final" : perShort(Number(m.b))}): ${fmt(m.a)} → ${fmt(m.z)}`;
  openModal(`<h2>📢 El MEP actualizó lineamientos</h2>
    <p>Ya dejé tu bitácora al día. No tenés que hacer nada.</p>
    ${r.news.length ? `<h3>Novedades</h3><ul class="rem-list">${r.news.map((n) => `<li><span class="rt">${esc(n.texto)}</span></li>`).join("")}</ul>` : ""}
    ${r.changes.length ? `<h3>Lo que actualicé</h3><ul class="rem-list">${r.changes.map((c) => `<li><span class="rt">✓ ${esc(c)}</span></li>`).join("")}</ul>` : ""}
    ${r.moved.length ? `<p>Se recalcularon <b>${r.moved.length}</b> nota${r.moved.length > 1 ? "s" : ""}.${flips.length ? "" : " Nadie cambió de condición (aprobado o no)."}</p>` : ""}
    ${flips.length ? `<h3>⚠️ Cambian de condición</h3><ul class="rem-list">${flips.slice(0, 12).map((m) => `<li><span class="rt">${esc(label(m))}</span></li>`).join("")}</ul>` : ""}
    ${r.skipped.length ? `<p class="hint">No cambié los porcentajes de ${esc(r.skipped.join(", "))} porque ahí usás porcentajes propios. Podés volver a los del MEP en Porcentajes.</p>` : ""}
    <div class="row"><button class="btn white small" id="mUndo">Deshacer</button><span class="spacer"></span><button class="btn" id="mOk">Entendido</button></div>`, (c) => {
    $("#mOk", c).onclick = () => { closeModal(); toast("Todo al día ✓"); };
    $("#mUndo", c).onclick = () => {
      try {
        const prev = JSON.parse(localStorage.getItem("silvia-antes-mep"));
        const ver = S.mepSeen, sig = S.mepSeenSig;
        S = migrate(prev); S.mepSeen = ver; S.mepSeenSig = sig;
        S.groups.forEach((g) => { if (presetSig(g.components) !== sig.comp) g.followMep = false; });
        save(); closeModal(); render(); toast("Listo, quedó como antes", "pop");
      } catch (_) { toast("No se pudo deshacer", "oops"); }
    };
  });
}

function profileCard() {
  const P = S.profile;
  return `<div class="panel box">
    <h2>🎨 Personalizar</h2>
    <p class="hint">Cada docente adapta la bitácora a su gusto.</p>
    <div class="row" style="align-items:flex-start">
      <div class="avatar mid"></div>
      <div class="strip" style="flex:1">
        <label class="field">Título de la bitácora<input data-act="prof-title" value="${esc(P.title)}"></label>
        <label class="field">Título de la portada<input data-act="prof-intro" value="${esc(P.intro)}"></label>
        <label class="field">¿Cómo te saludamos?<input data-act="prof-greet" value="${esc(P.greet)}" placeholder="ej. maestra Ana, profe Carlos"></label>
      </div>
    </div>
    <div class="row" style="margin-top:8px">
      <label class="btn white small">📷 Subir foto o personaje<input type="file" accept="image/*" data-act="prof-photo" hidden></label>
      ${P.photo ? `<button class="btn white small" data-act="prof-photo-clear">Quitar foto</button>` : ""}
    </div>
  </div>`;
}

function rulesCard() {
  const r = RULES;
  return `<div class="panel box">
    <h2>📘 Lineamientos del MEP</h2>
    <p class="hint">${esc(r.reglamento || "")}</p>
    <p>Última revisión: <b>${esc(r.ultimaRevision || r.version)}</b></p>
    <table class="weights"><tbody>${[1, 2].map((c) => `<tr><td><b>${CICLO_LONG[c]}</b></td><td class="hint">${(r.componentesPorCiclo?.[c] || COMP_PRESETS).map((x) => `${esc(x.name)} ${x.weight}%`).join(" · ")}</td></tr>`).join("")}</tbody></table>
    <p class="hint">Cuando el MEP cambia algo, la bitácora se actualiza sola (porcentajes, notas, fechas, prueba de 6° y eximición) y te muestra un resumen.${S.mepLastReport ? ` Última actualización aplicada: ${esc(S.mepLastReport.at)}.` : ""}</p>
    ${(r.novedades || []).length ? `<h3>Novedades</h3><ul class="rem-list">${r.novedades.slice(-6).reverse().map((n) => `<li><span class="rt">${esc(n.texto)}</span><span class="due">${esc(n.fecha)}</span></li>`).join("")}</ul>` : ""}
    ${(r.pendienteConfirmar || []).length ? `<h3>Por confirmar con la dirección</h3><ul>${r.pendienteConfirmar.map((t) => `<li class="hint">${esc(t)}</li>`).join("")}</ul>` : ""}
    ${(r.fuentes || []).length ? `<p class="hint">Fuentes: ${r.fuentes.map((f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nombre)}</a>`).join(" · ")}</p>` : ""}
    <button class="btn white small" data-act="check-rules">🔄 Revisar actualizaciones</button>
  </div>`;
}

/* =====================================================================
   VISTA: ASISTENCIA (pasar lista)
   ===================================================================== */
const dayName = (d) => new Date(d + "T12:00").toLocaleDateString("es-CR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const addDays = (d, n) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + n); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

function viewAttendance() {
  const g = G();
  const d = S.ui.attDate || today();
  if (!g.students.length) return emptyCard("pose-teacher", "Primero agregá a los estudiantes para pasar lista.", `<button class="btn" data-act="goto" data-view="students">🧒 Agregar estudiantes</button>`);
  const marks = g.attendance[d] || {};
  const per = periodOfDate(d);
  const dow = new Date(d + "T12:00").getDay();
  const students = [...g.students].sort(sortByName);
  const counts = Object.keys(ATT).map((k) => [k, students.filter((s) => marks[s.id] === k).length]);
  const missing = students.filter((s) => !marks[s.id]).length;
  const bimSum = per || S.ui.bim || 1;
  const a = attRules();

  const rows = students.map((s, i) => {
    const st = attStats(g, s.id, bimSum);
    return `<li class="att-row ${marks[s.id] ? "done m-" + marks[s.id] : ""}">
      <span class="att-n">${i + 1}.</span><span class="att-name">${esc(s.name)}<br><span class="hint">${st.days ? `${st.ai} AI · ${st.aj} AJ · ${st.t + st.tl} T · asistencia ${fmt(st.pts)}/${st.base}` : "sin registros en este periodo"}</span></span>
      <span class="att-btns">${Object.entries(ATT).map(([k, v]) => `<button class="att-b b-${k} ${marks[s.id] === k ? "on" : ""}" data-act="att" data-sid="${s.id}" data-code="${k}" title="${v.label}">${v.icon}<small>${v.short}</small></button>`).join("")}</span>
    </li>`;
  }).join("");

  // calendario del mes
  const m = S.ui.attMonth || d.slice(0, 7);
  const first = new Date(m + "-01T12:00");
  const startDow = (first.getDay() + 6) % 7; // lunes primero
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  let cal = ["L", "K", "M", "J", "V", "S", "D"].map((x) => `<span class="cal-h">${x}</span>`).join("") + "<span></span>".repeat(startDow);
  for (let i = 1; i <= daysIn; i++) {
    const ds = `${m}-${String(i).padStart(2, "0")}`;
    const mk = g.attendance[ds];
    const abs = mk ? Object.values(mk).filter((v) => v === "AI" || v === "AJ").length : 0;
    const wd = new Date(ds + "T12:00").getDay();
    cal += `<button class="cal-d ${ds === d ? "sel" : ""} ${ds === today() ? "hoy" : ""} ${mk ? "tomada" : ""} ${wd === 0 || wd === 6 ? "fin" : ""} ${periodOfDate(ds) ? "" : "fuera"}" data-act="att-pick" data-date="${ds}" title="${mk ? `Lista tomada${abs ? ` · ${abs} ausente(s)` : ""}` : ""}">${i}${mk ? `<i>${abs || "✓"}</i>` : ""}</button>`;
  }
  const monthLabel = first.toLocaleDateString("es-CR", { month: "long", year: "numeric" });

  // resumen del periodo
  const sumRows = students.map((s) => {
    const st = attStats(g, s.id, bimSum);
    const low = st.days && st.present < (a.minimoAmpliacion ?? 80);
    return `<tr><td class="name">${esc(s.name)}</td><td>${st.days || "—"}</td><td>${st.days ? st.ai : "—"}</td><td>${st.days ? st.aj : "—"}</td><td>${st.days ? st.t + st.tl : "—"}</td>
      <td>${st.days ? fmt(st.pctUnj, 1) + "%" : "—"}</td><td><b>${st.days ? `${fmt(st.pts)} de ${st.base}` : "—"}</b></td><td>${low ? `<span class="pill fail" title="Para pruebas de ampliación se pide al menos ${a.minimoAmpliacion}% de asistencia">${fmt(st.present, 0)}%</span>` : st.days ? fmt(st.present, 0) + "%" : "—"}</td></tr>`;
  }).join("");

  return `
  <div class="strip">
    <div class="att-grid">
      <div class="strip">
      <div class="panel box">
        <h2>📋 Pasar lista · ${esc(g.name)}</h2>
        <div class="row att-date">
          <button class="btn white small" data-act="att-day" data-n="-1" title="Día anterior">◀</button>
          <input type="date" data-act="att-date" value="${d}">
          <button class="btn white small" data-act="att-day" data-n="1" title="Día siguiente">▶</button>
          ${d !== today() ? `<button class="btn small" data-act="att-today">Hoy</button>` : ""}
        </div>
        <p class="att-day-label"><b>${esc(dayName(d))}</b> · ${per ? perName(per) : `<span class="total-bad">fuera de los periodos del curso</span>`}${dow === 0 || dow === 6 ? ' · <span class="total-bad">fin de semana</span>' : ""}</p>
        <div class="row">
          <button class="btn green" data-act="att-all">✅ Todos presentes${missing && missing < students.length ? ` (los ${missing} sin marcar)` : ""}</button>
          ${Object.keys(marks).length ? `<button class="btn white small" data-act="att-clear">Borrar la lista de este día</button>` : ""}
        </div>
        <p class="hint">${counts.filter(([, n]) => n).map(([k, n]) => `${ATT[k].icon} ${ATT[k].label}: <b>${n}</b>`).join(" · ") || "Todavía no pasaste lista este día."}${missing && Object.keys(marks).length ? ` · sin marcar: <b>${missing}</b>` : ""}</p>
      </div>
      <div class="panel box">
        <ul class="att-list">${rows}</ul>
        <p class="hint">✅ Presente · ❌ Ausencia injustificada · 📝 Ausencia justificada (no rebaja) · ⏰ Tardía de menos de 10 min (media ausencia) · ⏰+ Tardía de más de 10 min (una ausencia).</p>
      </div>
      </div>
      <div class="panel box att-cal">
        <div class="row"><button class="btn white small" data-act="att-month" data-n="-1">◀</button><h3 class="cal-title">${esc(monthLabel)}</h3><button class="btn white small" data-act="att-month" data-n="1">▶</button></div>
        <div class="cal">${cal}</div>
        <p class="hint">Verde: lista tomada (el número es la cantidad de ausentes). Tocá un día para verlo o corregirlo.</p>
      </div>
    </div>
    <div class="panel box">
      <h3>Resumen del ${perLow(bimSum)}</h3>
      <div class="table-wrap"><table class="grades"><thead><tr><th class="name">Estudiante</th><th>Días</th><th>Aus. injust.</th><th>Aus. just.</th><th>Tardías</th><th>% ausencias injust.</th><th>Asistencia</th><th>% asistió</th></tr></thead><tbody>${sumRows}</tbody></table></div>
      <p class="hint">Según el ${esc(a.articulo || "artículo 37")} del reglamento: ${a.tramos.map((t, i) => `${i ? `${a.tramos[i - 1].hasta}%` : "0%"} a menos de ${t.hasta}% de ausencias injustificadas = ${t.puntos}%`).join("; ")}; ${a.tramos[a.tramos.length - 1].hasta}% o más = ${a.resto ?? 0}%. Las ausencias justificadas no rebajan. Esto llena solo el rubro Asistencia en Calificaciones.</p>
    </div>
  </div>`;
}

/* =====================================================================
   VISTA: PORCENTAJES
   ===================================================================== */
function viewSetup() {
  const g = G();
  const total = g.components.reduce((a, c) => a + (Number(c.weight) || 0), 0);
  const rows = g.components.map((c, i) => `
    <tr><td><span class="pill ${compClass(c.key)}" style="background:var(--c)">&nbsp;</span></td>
      <td><input data-act="comp-name" data-i="${i}" value="${esc(c.name)}"></td>
      <td><input type="number" min="0" max="100" step="0.5" data-act="comp-weight" data-i="${i}" value="${c.weight}"> %</td>
      <td>${g.components.length > 1 ? `<button class="x-btn" data-act="del-comp" data-i="${i}">🗑️</button>` : ""}</td></tr>`).join("");
  const missing = EXTRA_COMP_CHOICES.filter((x) => !compByKey(g, x.key));
  return `
  <div class="strip two setup-grid">
    <div class="panel box">
      <h2>⚖️ Porcentajes de ${esc(g.name)}</h2>
      <p class="hint">Estos valores se usan en todos los periodos de este grupo.</p>
      <label class="field inline" style="margin:6px 0 10px">🎒 Grado que da en este grupo: <select data-act="set-grade">${gradeOptions(g.grade)}</select>${cicloOf(g) ? ` <span class="pill none">${CICLO_LONG[cicloOf(g)]}</span>` : ""}</label>
      <table class="weights"><tbody>${rows}</tbody></table>
      <p id="totalLine" class="${total === 100 ? "total-ok" : "total-bad"}">Total: <b>${fmt(total)}%</b> ${total === 100 ? "✓" : "(debería ser 100%)"}</p>
      <div class="row">
        ${missing.map((m) => `<button class="btn small white" data-act="add-comp" data-key="${m.key}" data-name="${m.name}">＋ ${m.name}</button>`).join("")}
        <button class="btn small white" data-act="add-comp-custom">＋ Otro rubro</button>
      </div>
      ${g.followMep === false || presetSig(g.components.filter((c) => Number(c.weight) > 0)) !== presetSig(presetFor(g)) ? `<p class="hint" style="margin-top:10px">Este grupo usa <b>porcentajes propios</b> y no se actualiza solo. Porcentajes del MEP${cicloOf(g) ? ` para ${CICLO_NAME[cicloOf(g)].toLowerCase()}` : ""}: ${presetFor(g).map((c) => `${esc(c.name)} ${c.weight}%`).join(", ")}.
        <button class="btn small" data-act="apply-mep">Usar porcentajes del MEP</button></p>` : `<p class="hint total-ok" style="margin-top:10px">✓ Porcentajes del MEP${cicloOf(g) ? ` para ${CICLO_NAME[cicloOf(g)].toLowerCase()}` : ""}. Se actualizan solos si el MEP los cambia.</p>`}
      ${isSixth(g) ? `<div class="nat-box">
        <h3>🎓 Prueba nacional de 6° grado</h3>
        <p class="hint">En 6° la prueba cuenta para la nota final del año. Las notas de la prueba se escriben en el <b>Resumen anual</b>.</p>
        <div class="row">
          <label class="field">Nombre<input data-act="nat-name" value="${esc(g.nat.name)}"></label>
          <label class="field">Peso en la nota final<span><input type="number" min="0" max="100" step="0.5" data-act="nat-weight" value="${g.nat.weight}" style="width:90px"> %</span></label>
        </div>
        <p class="hint">Nota final = promedio de periodos × ${fmt(100 - g.nat.weight)}% + prueba × ${fmt(g.nat.weight)}%</p>
      </div>` : g.grade ? `<p class="hint">📘 ${g.grade}° grado: no lleva prueba nacional. La nota final es el promedio de los periodos.</p>`
        : `<p class="total-bad">Elegí el grado del grupo para saber si lleva prueba nacional (solo 6°).</p>`}
    </div>
    <div class="panel box">
      <h2>🗓️ Curso lectivo ${S.year}</h2>
      <div class="strip">
        <div class="row">
          <label class="field">Año<input type="number" data-act="set-year" value="${S.year}" style="width:100px"></label>
          <label class="field">Periodos en el año
            <select data-act="set-bims">${[1, 2, 3, 4].map((n) => `<option ${n === S.bimestres ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="field">Nota para aprobar<input type="number" data-act="set-pass" value="${S.passMark}" style="width:90px"></label>
        </div>
        <table class="weights"><tbody>${S.periods.map((p, i) => `<tr><td><b>${perName(i + 1)}</b></td>
          <td>del <input type="date" data-act="set-period" data-i="${i}" data-k="start" value="${p.start}"></td>
          <td>al <input type="date" data-act="set-period" data-i="${i}" data-k="end" value="${p.end}"></td></tr>`).join("")}</tbody></table>
        <p class="hint">Calendario MEP ${esc(RULES.cursoLectivo)}: ${RULES.periodos.map((p, i) => `${perLow(i + 1)} del ${esc(p.start)} al ${esc(p.end)}`).join(", ")}.</p>
        <label class="field">Nota para eximirse de la última prueba<input type="number" data-act="set-exempt" value="${S.exemptMark}" style="width:90px"></label>
        <p class="hint">${esc(RULES.eximir?.articulo || "Artículo 49")} del reglamento del MEP: puede eximirse de la última prueba del último periodo quien tenga ${S.exemptMark} o más en el primer periodo y ${S.exemptMark} o más en cada componente del último periodo (en materias con al menos dos pruebas por periodo), y además la nota mínima de conducta.</p>
      </div>
      <p class="hint">¿Cómo se calcula? En cada rubro se suman los puntos obtenidos y se dividen entre los puntos posibles. Ese porcentaje se multiplica por el peso del rubro. La nota del periodo es la suma de los aportes.</p>
    </div>
    ${profileCard()}
    ${rulesCard()}
  </div>`;
}

/* =====================================================================
   VISTA: BITÁCORA
   ===================================================================== */
function viewLog() {
  const g = G();
  const bim = S.ui.bim;
  const entries = g.log.filter((e) => bim === 0 || e.bim === bim).sort((a, b) => b.date.localeCompare(a.date));
  return `
  <div class="strip two">
    <div class="panel box">
      <div class="hello"><div class="avatar mid pose-cook"></div>
        <div><h2>📝 Bitácora · ${esc(g.name)}</h2><div class="bubble">¿Qué pasó hoy en clase?</div></div></div>
      <div class="row" style="margin-top:10px"><label class="field">Fecha<input type="date" id="logDate" value="${today()}"></label></div>
      <textarea id="logText" placeholder="Hoy vimos fracciones… Juan ayudó a sus compañeros… Recordar enviar circular…"></textarea>
      <button class="btn" data-act="add-log">Anotar en la bitácora</button>
    </div>
    <div>
      ${entries.length ? entries.map((e) => `<div class="log-entry"><div class="date">${esc(e.date)}<span class="tag">${perShort(e.bim)}</span></div>
        <div class="txt">${esc(e.text)}</div><button class="x-btn" data-act="del-log" data-id="${e.id}">🗑️</button></div>`).join("")
        : `<div class="panel box empty"><p>La bitácora de este periodo está vacía.</p></div>`}
    </div>
  </div>`;
}

/* =====================================================================
   VISTA: ARCHIVOS
   ===================================================================== */
function viewFiles() {
  const canLink = "showSaveFilePicker" in window;
  return `
  <div class="strip two">
    <div class="panel box file-card">
      <h2>📗 Excel</h2>
      <p>Exporta <b>todos los grupos y periodos</b> en un solo libro de Excel (una hoja por grupo y periodo, más el resumen anual).</p>
      <div class="row">
        <button class="btn green" data-act="export-xlsx">Descargar .xlsx</button>
        <button class="btn white" data-act="export-csv">Descargar .csv (periodo actual)</button>
      </div>
      <h3>¿Hiciste cambios en Excel?</h3>
      <p class="hint">Subí el archivo aquí y los cambios (notas, estudiantes nuevos, actividades nuevas) se pasan a la página. Funciona con .xlsx, .xls, .ods y .csv. No cambies el nombre de las hojas ni la primera columna.</p>
      <label class="btn blue">📥 Importar desde Excel<input type="file" accept=".xlsx,.xls,.ods,.csv" data-act="import-xlsx" hidden></label>
    </div>

    <div class="panel box file-card">
      <h2>📘 Word</h2>
      <p>Crea un informe con las notas de cada periodo y el resumen anual, listo para imprimir o editar en Word.</p>
      <div class="row">
        <button class="btn blue" data-act="export-doc">Informe del grupo actual</button>
        <button class="btn white" data-act="export-doc-all">Informe de todos los grupos</button>
      </div>
    </div>

    <div class="panel box file-card">
      <h2>💾 Respaldo en .txt</h2>
      <p>Todo se guarda solo en este navegador. Igual, ¡hacé respaldos! El archivo .txt guarda <b>todo</b> (grupos, notas, bitácora) y se puede volver a cargar en cualquier compu.</p>
      <div class="row">
        <button class="btn" data-act="backup-txt">Descargar respaldo .txt</button>
        <label class="btn white">📂 Cargar respaldo .txt<input type="file" accept=".txt,.json" data-act="restore-txt" hidden></label>
      </div>
      ${canLink ? `<h3>Guardado automático en un archivo</h3>
      <p class="hint">Elegí un archivo .txt (por ejemplo en tu carpeta de Documentos o Google Drive) y la página lo va a actualizar sola en cada cambio.</p>
      <button class="btn white" data-act="link-file">${fileHandle ? `🔗 Vinculado a ${esc(fileHandle.name)}` : "🔗 Vincular archivo .txt"}</button>` : ""}
      <p class="hint">Último guardado: ${S.savedAt ? new Date(S.savedAt).toLocaleString("es-CR") : "—"}</p>
    </div>

    <div class="panel box file-card">
      <h2>🧹 Empezar de cero</h2>
      <p class="hint">Borra todo lo que hay en este navegador. Descargá un respaldo antes.</p>
      <button class="btn red" data-act="reset-all">Borrar todo</button>
    </div>
  </div>`;
}

function emptyCard(pose, msg, actions = "") {
  return `<div class="panel box empty"><div class="avatar ${pose}"></div><h2>${msg}</h2><div class="row" style="justify-content:center;margin-top:10px">${actions}</div></div>`;
}

/* =====================================================================
   EVENTOS
   ===================================================================== */
function onViewClick(e) {
  const el = e.target.closest("[data-act]");
  if (!el || el.tagName === "INPUT" || el.tagName === "SELECT") return;
  const act = el.dataset.act;
  const g = G();
  const fn = {
    "prof-photo-clear"() { S.profile.photo = null; save(); render(); toast("Listo, se usa la caricatura original"); },
    "new-group"() { groupModal(Number(el.dataset.ciclo)); },
    goto() { e.preventDefault(); S.ui.view = el.dataset.view; save(); render(); },
    "add-activity"() { activityModal(null, el.dataset.comp); },
    "edit-activity"() { activityModal(g.activities.find((a) => a.id === el.dataset.id)); },
    "del-activity"() {
      const a = g.activities.find((x) => x.id === el.dataset.id);
      confirmModal(`¿Borrar la actividad “${a.name}” y sus notas?`, () => {
        g.activities = g.activities.filter((x) => x.id !== a.id); delete g.scores[a.id]; save(); render(); toast("Actividad borrada", "pop");
      });
    },
    "add-student"() {
      const inp = $("#newStudent"); const name = inp.value.trim(); if (!name) return;
      g.students.push({ id: uid(), name }); save(); render(); $("#newStudent").focus(); toast(`¡Bienvenido/a ${name}!`);
    },
    "bulk-students"() {
      const names = $("#bulkStudents").value.split(/\r?\n/).map((s) => s.replace(/^\s*\d+[.)-]?\s*/, "").trim()).filter(Boolean);
      const existing = new Set(g.students.map((s) => normName(s.name)));
      let n = 0;
      names.forEach((name) => { if (!existing.has(normName(name))) { g.students.push({ id: uid(), name }); existing.add(normName(name)); n++; } });
      save(); render(); toast(`${n} estudiante(s) agregados`);
    },
    "del-student"() {
      const s = g.students.find((x) => x.id === el.dataset.id);
      confirmModal(`¿Quitar a ${s.name} del grupo? Se borran sus notas.`, () => {
        g.students = g.students.filter((x) => x.id !== s.id);
        Object.values(g.scores).forEach((m) => delete m[s.id]);
        save(); render(); toast("Estudiante quitado", "pop");
      });
    },
    "rename-group"() { const v = $("#groupName").value.trim(); if (v) { g.name = v; save(); render(); toast("Nombre guardado"); } },
    "del-group"() {
      if (S.groups.length === 1) return toast("Tiene que quedar al menos un grupo", "oops");
      confirmModal(`¿Borrar el grupo “${g.name}” con todas sus notas?`, () => {
        S.groups = S.groups.filter((x) => x.id !== g.id); S.ui.groupId = S.groups[0].id; save(); render(); toast("Grupo borrado", "pop");
      });
    },
    "add-comp"() { g.followMep = false; g.components.push({ key: el.dataset.key, name: el.dataset.name, weight: 0 }); save(); render(); },
    "add-comp-custom"() {
      g.followMep = false;
      promptModal("Nuevo rubro", "Nombre del rubro", "", (name) => {
        if (!name) return; g.components.push({ key: "x" + uid().slice(0, 4), name, weight: 0 }); save(); render();
      });
    },
    "del-comp"() {
      g.followMep = false;
      const c = g.components[+el.dataset.i];
      confirmModal(`¿Quitar el rubro “${c.name}”? Se borran sus actividades y notas.`, () => {
        g.activities.filter((a) => a.comp === c.key).forEach((a) => delete g.scores[a.id]);
        g.activities = g.activities.filter((a) => a.comp !== c.key);
        g.components.splice(+el.dataset.i, 1); save(); render();
      });
    },
    "add-log"() {
      const text = $("#logText").value.trim(); if (!text) return;
      const date = $("#logDate").value || today();
      g.log.push({ id: uid(), date, bim: S.ui.bim || 1, text }); save(); render(); toast("Anotado ✍️", "tweet");
    },
    "del-log"() { confirmModal("¿Borrar esta nota de la bitácora?", () => { g.log = g.log.filter((x) => x.id !== el.dataset.id); save(); render(); }); },
    "add-rem"() {
      const text = $("#remText").value.trim(); if (!text) return;
      S.reminders.push({ id: uid(), text, date: $("#remDate").value, done: false }); save(); render(); toast("Recordatorio guardado ⏰", "tweet");
    },
    "del-rem"() { S.reminders = S.reminders.filter((r) => r.id !== el.dataset.id); save(); render(); },
    "go-auto"() { const r = getReminders().filter((r) => r.go.view !== "reminders")[+el.dataset.i]; if (r) window.goToReminder(r.go); },
    "check-rules"() { toast("Revisando…", "pop"); loadRules(true); },
    "apply-mep"() {
      confirmModal(`¿Usar los porcentajes del MEP en este grupo (${presetFor(g).map((c) => `${c.name} ${c.weight}%`).join(", ")})? Las notas se recalculan solas y desde ahora se actualiza solo cuando el MEP cambie algo.`, () => {
        syncGroupToRules(g); save(); render(); toast("Porcentajes del MEP aplicados ✓");
      });
    },
    "apply-art49"() {
      const res = art49(g);
      if (!res.lastTest) return toast("Primero creá la última prueba del periodo", "oops");
      const ok = res.rows.filter((r) => r.ok && !r.applied);
      if (!ok.length) return toast("No hay estudiantes nuevos para eximir", "oops");
      confirmModal(`¿Eximir a ${ok.length} estudiante(s) de “${res.lastTest.name}”? Recordá revisar que tengan la nota mínima de conducta.`, () => {
        g.scores[res.lastTest.id] ||= {};
        ok.forEach((r) => { g.scores[res.lastTest.id][r.s.id] = "E"; });
        save(); render(); toast(`${ok.length} eximido(s) de ${res.lastTest.name} 🎓`);
      });
    },
    "exempt-student"() { exemptModal(g.students.find((x) => x.id === el.dataset.id)); },
    "add-fee"() {
      const name = $("#feeName").value.trim(); const amount = num($("#feeAmount").value);
      if (!name) return toast("Ponele nombre a la cuota", "oops");
      const f = { id: uid(), name, amount: amount ?? 0, due: $("#feeDue").value, note: $("#feeNote").value.trim(), pays: {} };
      g.fees.push(f); S.ui.feeId = f.id; save(); render(); toast("Cuota creada 💰");
    },
    att() {
      const d = S.ui.attDate || today();
      g.attendance[d] ||= {};
      const cur = g.attendance[d][el.dataset.sid];
      if (cur === el.dataset.code) delete g.attendance[d][el.dataset.sid]; else g.attendance[d][el.dataset.sid] = el.dataset.code;
      if (!Object.keys(g.attendance[d]).length) delete g.attendance[d];
      save(); const y = window.scrollY; render(); window.scrollTo(0, y); Sounds.play("pop");
    },
    "att-all"() {
      const d = S.ui.attDate || today();
      g.attendance[d] ||= {};
      g.students.forEach((st) => { if (!g.attendance[d][st.id]) g.attendance[d][st.id] = "P"; });
      save(); render(); toast("Lista lista ✅ Marcá solo a quien faltó");
    },
    "att-clear"() { const d = S.ui.attDate || today(); confirmModal(`¿Borrar la lista del ${dayName(d)}?`, () => { delete g.attendance[d]; save(); render(); }); },
    "att-day"() { S.ui.attDate = addDays(S.ui.attDate || today(), +el.dataset.n); S.ui.attMonth = S.ui.attDate.slice(0, 7); save(); render(); },
    "att-today"() { S.ui.attDate = today(); S.ui.attMonth = today().slice(0, 7); save(); render(); },
    "att-pick"() { S.ui.attDate = el.dataset.date; save(); render(); },
    "att-month"() {
      const [y, mo] = (S.ui.attMonth || today().slice(0, 7)).split("-").map(Number);
      const dt = new Date(y, mo - 1 + Number(el.dataset.n), 1);
      S.ui.attMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`; save(); render();
    },
    "pick-fee"() { S.ui.feeId = el.dataset.id; save(); render(); },
    "edit-fee"() { feeModal(g.fees.find((f) => f.id === el.dataset.id)); },
    "del-fee"() {
      const f = g.fees.find((x) => x.id === el.dataset.id);
      confirmModal(`¿Borrar la cuota “${f.name}” con todos sus pagos?`, () => { g.fees = g.fees.filter((x) => x.id !== f.id); save(); render(); });
    },
    "fee-full"() {
      const f = g.fees.find((x) => x.id === S.ui.feeId); if (!f) return;
      f.pays[el.dataset.sid] = { ...(f.pays[el.dataset.sid] || {}), paid: Number(f.amount) || 0, kind: false };
      save(); render(); toast("¡Pagado! ✅");
    },
    "export-xlsx"() { exportXlsx(); },
    "export-csv"() { exportCsv(); },
    "export-doc"() { exportDoc([G()]); },
    "export-doc-all"() { exportDoc(S.groups); },
    "backup-txt"() { S.lastBackup = new Date().toISOString(); save(); download(`bitacora-silvia-${S.year}-${today()}.txt`, JSON.stringify(S, null, 2), "text/plain"); toast("Respaldo descargado 💾"); },
    async "link-file"() {
      try {
        fileHandle = await window.showSaveFilePicker({ suggestedName: `bitacora-silvia-${S.year}.txt`, types: [{ description: "Texto", accept: { "text/plain": [".txt"] } }] });
        save(); render(); toast(`Vinculado a ${fileHandle.name} 🔗`);
      } catch (_) { /* cancelado */ }
    },
    "reset-all"() {
      confirmModal("¿Seguro? Se borra TODO lo guardado en este navegador.", () => {
        S = defaultState(); fileHandle = null; save(); render(); toast("Listo, todo en blanco", "pop");
      });
    },
  }[act];
  if (fn) fn();
}

function onViewInput(e) {
  const el = e.target;
  if (el.classList.contains("fee-paid")) {
    const g = G(), f = g.fees.find((x) => x.id === S.ui.feeId); if (!f) return;
    const v = num(el.value);
    if (el.value.trim() === "") { if (f.pays[el.dataset.sid]) delete f.pays[el.dataset.sid].paid; }
    else if (v !== null) f.pays[el.dataset.sid] = { ...(f.pays[el.dataset.sid] || {}), paid: v };
    save();
    const tr = el.closest("tr"), i = feeInfo(g, f, el.dataset.sid);
    tr.className = "fee-" + i.state; $(".fee-state", tr).textContent = i.label;
    updateRemCount();
    return;
  }
  if (el.classList.contains("nat")) {
    const g = G(), v = num(el.value);
    el.classList.toggle("bad", el.value !== "" && (v === null || v < 0 || v > 100));
    el.classList.toggle("ex", isEx(el.value));
    if (isEx(el.value)) { el.classList.remove("bad"); g.natScores[el.dataset.sid] = "E"; }
    else if (el.value.trim() === "") delete g.natScores[el.dataset.sid]; else if (v !== null) g.natScores[el.dataset.sid] = v;
    save();
    const tr = el.closest("tr"), fg = finalGrade(g, el.dataset.sid);
    $('[data-fin="final"]', tr).innerHTML = pill(fg.final);
    $('[data-fin="cond"]', tr).textContent = condition(fg);
    updateRemCount();
    return;
  }
  if (el.classList.contains("score")) {
    const g = G();
    const v = num(el.value);
    const max = Number(el.dataset.max);
    el.classList.toggle("bad", el.value !== "" && (v === null || v < 0 || v > max));
    g.scores[el.dataset.aid] ||= {};
    el.classList.toggle("ex", isEx(el.value));
    if (isEx(el.value)) { el.classList.remove("bad"); g.scores[el.dataset.aid][el.dataset.sid] = "E"; }
    else if (el.value.trim() === "") delete g.scores[el.dataset.aid][el.dataset.sid];
    else if (v !== null) g.scores[el.dataset.aid][el.dataset.sid] = v;
    const act = g.activities.find((x) => x.id === el.dataset.aid);
    const note = el.parentElement.querySelector(".cnote");
    if (act && note) note.textContent = cellNote(act, g.scores[el.dataset.aid][el.dataset.sid]);
    save(); refreshCalcs(); updateRemCount();
  }
  if (el.dataset.act === "comp-weight" || el.dataset.act === "comp-name") {
    const g = G(); const c = g.components[+el.dataset.i];
    g.followMep = false;
    if (el.dataset.act === "comp-weight") c.weight = num(el.value) ?? 0; else c.name = el.value;
    save();
    const total = g.components.reduce((a, c) => a + (Number(c.weight) || 0), 0);
    const tl = $("#totalLine");
    tl.className = total === 100 ? "total-ok" : "total-bad";
    tl.innerHTML = `Total: <b>${fmt(total)}%</b> ${total === 100 ? "✓" : "(debería ser 100%)"}`;
  }
}

function onViewChange(e) {
  const el = e.target, act = el.dataset.act, g = G();
  if (act === "prof-title" || act === "prof-intro" || act === "prof-greet") {
    S.profile[act.slice(5)] = el.value.trim() || DEFAULT_PROFILE[act.slice(5)]; save(); applyProfile(); toast("Guardado ✓"); return;
  }
  if (act === "prof-photo" && el.files[0]) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 600 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      S.profile.photo = cv.toDataURL("image/png"); save(); render(); toast("Foto guardada 📷");
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(el.files[0]); el.value = ""; return;
  }
  if (act === "att-date" && el.value) { S.ui.attDate = el.value; S.ui.attMonth = el.value.slice(0, 7); save(); render(); return; }
  if (act === "fee-kind") {
    const f = g.fees.find((x) => x.id === S.ui.feeId);
    if (f) { f.pays[el.dataset.sid] = { ...(f.pays[el.dataset.sid] || {}), kind: el.checked }; save(); render(); if (el.checked) toast("Trajo el material 📦"); }
    return;
  }
  if (act === "toggle-rem") {
    const r = S.reminders.find((x) => x.id === el.dataset.id); if (r) { r.done = el.checked; save(); render(); if (r.done) toast("¡Listo! ✅"); }
  } else if (act === "rename-student") {
    const s = g.students.find((x) => x.id === el.dataset.id); if (s && el.value.trim()) { s.name = el.value.trim(); save(); }
  } else if (act === "set-year") { S.year = num(el.value) || S.year; save(); renderChrome(); }
  else if (act === "set-bims") { S.bimestres = +el.value; fitPeriods(S); if (S.ui.bim > S.bimestres) S.ui.bim = 1; save(); render(); }
  else if (act === "set-period") { S.periods[+el.dataset.i][el.dataset.k] = el.value; save(); renderChrome(); }
  else if (act === "set-grade") {
    const before = cicloOf(g); g.grade = num(el.value); g.ciclo = cicloOf(g) || g.ciclo; if (g.ciclo) S.ui.ciclo = g.ciclo;
    if (g.followMep !== false && before !== cicloOf(g)) syncGroupToRules(g);
    save(); render(); toast(isSixth(g) ? "6° grado: se agregó la prueba nacional 🎓" : `Grado guardado`); }
  else if (act === "nat-name") { g.nat.name = el.value.trim() || "Prueba nacional"; save(); }
  else if (act === "nat-weight") { g.nat.weight = Math.min(100, Math.max(0, num(el.value) ?? 0)); save(); render(); }
  else if (act === "set-exempt") { S.exemptMark = num(el.value) ?? 90; save(); }
  else if (act === "set-pass") { S.passMark = num(el.value) ?? 70; save(); }
  else if (act === "import-xlsx" && el.files[0]) { importSpreadsheet(el.files[0]); el.value = ""; }
  else if (act === "restore-txt" && el.files[0]) { restoreTxt(el.files[0]); el.value = ""; }
}

function onViewKey(e) {
  const el = e.target;
  if (e.key === "Enter" && el.id === "remText") { e.preventDefault(); $("[data-act=add-rem]").click(); return; }
  if (e.key === "Enter" && el.id === "newStudent") { e.preventDefault(); $("[data-act=add-student]").click(); return; }
  if (!el.classList.contains("score")) return;
  if (["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    const col = $$(`input.score[data-aid="${el.dataset.aid}"]`);
    const i = col.indexOf(el);
    const next = col[e.key === "ArrowUp" ? i - 1 : i + 1];
    if (next) { next.focus(); next.select(); }
  }
}

/* ---------------- modales ---------------- */
function openModal(html, onReady) {
  $("#modalCard").innerHTML = html;
  $("#modal").classList.remove("hidden");
  onReady && onReady($("#modalCard"));
  const first = $("#modalCard input, #modalCard select");
  first && first.focus();
}
function closeModal() { $("#modal").classList.add("hidden"); }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.dataset.close !== undefined) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

function promptModal(title, label, value, cb) {
  openModal(`<h2>${esc(title)}</h2><label class="field">${esc(label)}<input id="mIn" value="${esc(value)}"></label>
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>Cancelar</button><button class="btn" id="mOk">Listo</button></div>`, (c) => {
    const ok = () => { const v = $("#mIn").value.trim(); closeModal(); cb(v); };
    $("#mOk", c).onclick = ok;
    $("#mIn", c).addEventListener("keydown", (e) => { if (e.key === "Enter") ok(); });
  });
}
function confirmModal(msg, cb) {
  Sounds.play("oops");
  openModal(`<h2>¡Ojo!</h2><p>${esc(msg)}</p>
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>No</button><button class="btn red" id="mOk">Sí</button></div>`, (c) => {
    $("#mOk", c).onclick = () => { closeModal(); cb(); };
  });
}
function activityModal(a, compKey) {
  const g = G();
  const isNew = !a;
  const key = a ? a.comp : compKey;
  const c = compByKey(g, key);
  const isTest = key === "exa";
  const isTask = key === "ext";
  const isDaily = key === "cot";
  const valued = isTest || isDaily; // se califican por puntos y por valor (%)
  const bim = a ? a.bim : S.ui.bim;
  const others = g.activities.filter((x) => x.bim === bim && x.comp === key && (!a || x.id !== a.id));
  const used = others.reduce((t, x) => t + (Number(x.valor) || 0), 0);
  const left = Math.max(0, (Number(c?.weight) || 0) - used);
  // la primera prueba suele valer más (ej. 20% de 35%) y la segunda el resto
  const suggest = isTest ? (!others.length ? Math.round((Number(c?.weight) || 0) * 4 / 7) : left) : left;
  a ||= { id: uid(), bim, comp: key, name: "", max: isTest ? 40 : 10, date: today(), ...(valued ? { valor: suggest } : {}), ...(isTask ? { type: "rubrica", max: 3 } : {}) };
  const n = others.length + 1;
  const defName = isTest ? `Prueba ${n}` : isTask ? `Tarea ${n}` : `${c?.name?.split(" ")[0] || "Actividad"} ${n}`;
  openModal(`<h2>${isNew ? "Nueva" : "Editar"} ${isTest ? "prueba" : isTask ? "tarea" : "actividad"} · ${esc(c?.name || "")}</h2>
    <label class="field">Nombre<input id="aName" value="${esc(a.name || (isNew ? defName : ""))}"></label>
    ${isTask ? `<label class="field">Forma de calificar<select id="aType"><option value="rubrica" ${isRubric(a) ? "selected" : ""}>Rúbrica: 1 Inicial · 2 Intermedio · 3 Avanzado</option><option value="puntos" ${!isRubric(a) ? "selected" : ""}>Por puntos</option></select></label>` : ""}
    <div class="row">
      <label class="field" id="aMaxBox" ${isRubric(a) ? 'style="display:none"' : ""}>${isTest ? "Puntos de la prueba" : "Puntos totales"}<input id="aMax" type="number" min="0.5" step="0.5" value="${a.max}"></label>
      ${valued ? `<label class="field">Valor (%)<input id="aValor" type="number" min="0" step="0.5" value="${a.valor ?? suggest}"></label>` : ""}
      <label class="field">Fecha<input id="aDate" type="date" value="${a.date || ""}"></label>
    </div>
    ${isTest ? `<p class="hint">Las pruebas del periodo deben sumar ${fmt(c?.weight)}%. ${others.length ? `Las otras ya suman ${fmt(used)}%, quedan ${fmt(left)}%.` : "Por lo general la primera vale más (ej. 20%) y la segunda el resto (ej. 15%)."} Ejemplo: si saca 36 de 40 puntos → nota 90 → 90% del valor.</p>` : ""}
    ${isDaily ? `<p class="hint">Los trabajos cotidianos del periodo deben sumar ${fmt(c?.weight)}%. ${others.length ? `Los otros ya suman ${fmt(used)}%, quedan ${fmt(left)}%.` : `Si vas a tener varios, repartí el ${fmt(c?.weight)}% entre ellos (ej. 5 trabajos de 10%).`} Escribís los puntos obtenidos y la página saca la nota y el %: 18 de 20 puntos → nota 90 → 90% del valor.</p>` : ""}
    ${isTask ? `<p class="hint">Con rúbrica, cada tarea vale 3 puntos. El rubro se calcula con los puntos acumulados (ej. 6 de 9 → 66,7% del ${fmt(c?.weight)}%). Si no la entregó, elegí 0.</p>` : ""}
    <div class="row"><span class="spacer"></span><button class="btn white" data-close>Cancelar</button><button class="btn" id="mOk">Guardar</button></div>`, (cEl) => {
    const typeSel = $("#aType", cEl);
    if (typeSel) typeSel.onchange = () => { $("#aMaxBox", cEl).style.display = typeSel.value === "rubrica" ? "none" : ""; };
    const ok = () => {
      a.name = $("#aName").value.trim() || defName;
      if (typeSel) a.type = typeSel.value;
      a.max = isRubric(a) ? 3 : num($("#aMax").value) || 10;
      if (valued) a.valor = num($("#aValor").value) ?? 0;
      a.date = $("#aDate").value;
      if (isNew) g.activities.push(a);
      closeModal(); save(); render(); toast(isNew ? "Agregada 📌" : "Actualizada");
    };
    $("#mOk", cEl).onclick = ok;
    $("#aName", cEl).addEventListener("keydown", (e) => { if (e.key === "Enter") ok(); });
  });
}

/* =====================================================================
   ARCHIVOS: descarga / respaldo
   ===================================================================== */
function download(filename, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

function restoreTxt(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d.groups) throw new Error("formato");
      confirmModal("Esto reemplaza lo que hay ahora con el respaldo. ¿Continuar?", () => {
        S = migrate(d); save(); render(); toast("Respaldo cargado 📂");
      });
    } catch (e) { toast("Ese archivo no parece un respaldo de la bitácora", "oops"); }
  };
  r.readAsText(file);
}

/* ---------------- Excel ---------------- */
const sheetName = (g, b) => `P${b} - ${g.name}`.replace(/[\\/?*[\]:]/g, "-").slice(0, 31);
const actHeader = (g, a) => `${compByKey(g, a.comp)?.name || a.comp}: ${a.name} /${a.max}${Number(a.valor) > 0 ? ` (${a.valor}%)` : ""}${isRubric(a) ? " [rúbrica]" : ""}`;
const HEAD_RE = /^(.+?):\s*(.+?)\s*\/\s*([\d.,]+)\s*(?:\(([\d.,]+)\s*%\))?\s*(\[rúbrica\])?\s*$/i;

function bimSheetRows(g, bim) {
  const comps = g.components;
  const acts = comps.flatMap((c) => g.activities.filter((a) => a.bim === bim && a.comp === c.key));
  const header = ["Estudiante", ...acts.map((a) => actHeader(g, a)), ...comps.map((c) => `% ${c.name} (${c.weight}%)`), "Nota periodo"];
  const rows = [...g.students].sort(sortByName).map((s) => {
    const res = bimGrade(g, s.id, bim);
    return [
      s.name,
      ...acts.map((a) => (s.exempt?.[`${bim}:${a.comp}`] ? "EX" : g.scores[a.id]?.[s.id] ?? "")),
      ...comps.map((c) => (res.parts[c.key].aporte === null ? "" : round(res.parts[c.key].aporte))),
      res.total === null ? "" : round(res.total),
    ];
  });
  return { header, rows, acts };
}

function exportXlsx() {
  const wb = XLSX.utils.book_new();
  const meta = [["sheet", "col", "groupId", "activityId", "bim"]];
  for (const g of S.groups) {
    for (let b = 1; b <= S.bimestres; b++) {
      const { header, rows, acts } = bimSheetRows(g, b);
      const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
      ws["!cols"] = [{ wch: 30 }, ...header.slice(1).map((h) => ({ wch: Math.min(28, Math.max(10, h.length)) }))];
      const name = uniqueSheet(wb, sheetName(g, b));
      XLSX.utils.book_append_sheet(wb, ws, name);
      acts.forEach((a, i) => meta.push([name, i + 1, g.id, a.id, b]));
      meta.push([name, 0, g.id, "", b]);
    }
    // anual
    const six = isSixth(g);
    const head = ["Estudiante", ...Array.from({ length: S.bimestres }, (_, i) => `${perName(i + 1)}`), "Promedio periodos",
      ...(six ? [`Prueba: ${g.nat.name} (${g.nat.weight}%)`] : []), "Nota final", "Condición"];
    const cell = (v) => (v === null || v === undefined ? "" : round(v));
    const rows = [...g.students].sort(sortByName).map((s) => {
      const fg = finalGrade(g, s.id);
      return [s.name, ...Array.from({ length: S.bimestres }, (_, i) => cell(bimGrade(g, s.id, i + 1).total)), cell(fg.avg),
        ...(six ? [natExempt(g, s.id) ? "E" : g.natScores[s.id] ?? ""] : []), cell(fg.final), condition(fg).replace(/^\S+\s/, "")];
    });
    const ws = XLSX.utils.aoa_to_sheet([head, ...rows]);
    ws["!cols"] = [{ wch: 30 }, ...head.slice(1).map(() => ({ wch: 14 }))];
    const an = uniqueSheet(wb, `Anual - ${g.name}`.replace(/[\\/?*[\]:]/g, "-").slice(0, 31));
    XLSX.utils.book_append_sheet(wb, ws, an);
    meta.push([an, 0, g.id, "", 0]);
    // asistencia
    const dates = Object.keys(g.attendance || {}).sort();
    if (dates.length) {
      const ah = ["Estudiante", ...dates, ...Array.from({ length: S.bimestres }, (_, i) => `Asistencia ${perShort(i + 1)} (de 5)`), "Aus. injust. (año)", "Aus. just. (año)", "Tardías (año)"];
      const ar = [...g.students].sort(sortByName).map((st) => {
        const y = attStats(g, st.id, null);
        return [st.name, ...dates.map((d) => (g.attendance[d][st.id] ? ATT[g.attendance[d][st.id]].short : "")),
          ...Array.from({ length: S.bimestres }, (_, i) => { const x = attStats(g, st.id, i + 1); return x.days ? x.pts : ""; }), y.ai, y.aj, y.t + y.tl];
      });
      const aws = XLSX.utils.aoa_to_sheet([ah, ...ar]);
      aws["!cols"] = [{ wch: 30 }, ...dates.map(() => ({ wch: 11 })), ...ah.slice(dates.length + 1).map(() => ({ wch: 16 }))];
      XLSX.utils.book_append_sheet(wb, aws, uniqueSheet(wb, `Asistencia - ${g.name}`.replace(/[\\/?*[\]:]/g, "-").slice(0, 31)));
    }
    // cuotas
    if (g.fees.length) {
      const fh = ["Estudiante", ...g.fees.map((f) => `${f.name} (₡${f.amount})`), "Debe en total"];
      const fr = [...g.students].sort(sortByName).map((s) => [s.name,
        ...g.fees.map((f) => { const p = f.pays[s.id] || {}; return p.kind ? "Trajo material" : p.paid ?? ""; }),
        g.fees.reduce((a, f) => a + feeInfo(g, f, s.id).owe, 0)]);
      const fws = XLSX.utils.aoa_to_sheet([fh, ...fr]);
      fws["!cols"] = [{ wch: 30 }, ...fh.slice(1).map((h) => ({ wch: Math.max(14, h.length) }))];
      const cn = uniqueSheet(wb, `Cuotas - ${g.name}`.replace(/[\\/?*[\]:]/g, "-").slice(0, 31));
      XLSX.utils.book_append_sheet(wb, fws, cn);
      g.fees.forEach((f, i) => meta.push([cn, i + 1, g.id, f.id, -1]));
      meta.push([cn, 0, g.id, "", -1]);
    }
  }
  const metaWs = XLSX.utils.aoa_to_sheet(meta);
  XLSX.utils.book_append_sheet(wb, metaWs, "_no_tocar");
  wb.Workbook = { Sheets: wb.SheetNames.map((n) => ({ name: n, Hidden: n === "_no_tocar" ? 1 : 0 })) };
  XLSX.writeFile(wb, `notas-silvia-${S.year}.xlsx`);
  S.lastBackup = new Date().toISOString(); save();
  toast("Excel descargado 📗");
}

function uniqueSheet(wb, name) {
  let n = name, i = 2;
  while (wb.SheetNames.includes(n)) n = name.slice(0, 28) + " " + i++;
  return n;
}

function exportCsv() {
  const g = G();
  const bim = S.ui.bim || 1;
  const { header, rows } = bimSheetRows(g, bim);
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  const csv = XLSX.utils.sheet_to_csv(ws, { FS: ";" });
  download(`notas-${g.name}-${bim}B-${S.year}.csv`, "\ufeff" + csv, "text/csv;charset=utf-8");
  toast("CSV descargado");
}

/** Importa un libro de Excel/CSV y aplica cambios: notas, estudiantes nuevos y actividades nuevas. */
function importSpreadsheet(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const wb = XLSX.read(r.result, { type: "array" });
      const meta = {};
      if (wb.Sheets["_no_tocar"]) {
        XLSX.utils.sheet_to_json(wb.Sheets["_no_tocar"]).forEach((m) => {
          (meta[m.sheet] ||= { cols: {} });
          meta[m.sheet].groupId = m.groupId; meta[m.sheet].bim = Number(m.bim);
          if (m.activityId) meta[m.sheet].cols[m.col] = m.activityId;
        });
      }
      let changed = 0, newSt = 0, newAct = 0, sheetsUsed = 0;
      for (const name of wb.SheetNames) {
        if (name === "_no_tocar" || /^Asistencia/i.test(name)) continue;
        if (/^Cuotas/i.test(name)) {
          const g = S.groups.find((x) => x.id === meta[name]?.groupId) || S.groups.find((x) => normName(`Cuotas - ${x.name}`.slice(0, 31)) === normName(name));
          if (!g) continue;
          sheetsUsed++;
          const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "" });
          const head = (aoa[0] || []).map(String);
          head.forEach((h, ci) => {
            if (ci === 0 || /^Debe/i.test(h) || !h.trim()) return;
            let f = g.fees.find((x) => x.id === meta[name]?.cols[ci]) || g.fees.find((x) => normName(`${x.name} (₡${x.amount})`) === normName(h));
            if (!f) { const m = h.match(/^(.+?)\s*\(₡?\s*([\d.,]+)\)\s*$/); f = { id: uid(), name: m ? m[1] : h, amount: m ? num(m[2]) : 0, due: "", note: "", pays: {} }; g.fees.push(f); }
            for (const row of aoa.slice(1)) {
              const st = g.students.find((s) => normName(s.name) === normName(row[0])); if (!st) continue;
              const raw = row[ci], prev = JSON.stringify(f.pays[st.id] || {});
              if (/trajo|material/i.test(String(raw))) f.pays[st.id] = { kind: true };
              else if (raw === "") delete f.pays[st.id];
              else if (num(raw) !== null) f.pays[st.id] = { paid: num(raw) };
              if (JSON.stringify(f.pays[st.id] || {}) !== prev) changed++;
            }
          });
          continue;
        }
        if (/^Anual/i.test(name)) {
          const g = S.groups.find((x) => x.id === meta[name]?.groupId) || S.groups.find((x) => normName(`Anual - ${x.name}`.slice(0, 31)) === normName(name));
          if (!g || !isSixth(g)) continue;
          const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "" });
          const ci = (aoa[0] || []).findIndex((h) => /^Prueba/i.test(String(h)));
          if (ci < 0) continue;
          sheetsUsed++;
          for (const row of aoa.slice(1)) {
            const st = g.students.find((s) => normName(s.name) === normName(row[0]));
            if (!st) continue;
            const v = num(row[ci]), prev = g.natScores[st.id];
            if (isEx(row[ci])) { if (!st.exempt?.nat && prev !== "E") { g.natScores[st.id] = "E"; changed++; } }
            else if (row[ci] === "" && prev !== undefined) { delete g.natScores[st.id]; changed++; }
            else if (v !== null && v !== prev) { g.natScores[st.id] = v; changed++; }
          }
          continue;
        }
        // ¿a qué grupo y periodo pertenece la hoja?
        let g, bim;
        if (meta[name]) { g = S.groups.find((x) => x.id === meta[name].groupId); bim = meta[name].bim; }
        if (!g) {
          const m = name.match(/^(?:(\d+)B|P(\d+))\s*-\s*(.+)$/);
          if (m) { bim = +(m[1] || m[2]); m[2] = m[3]; g = S.groups.find((x) => normName(sheetName(x, bim)) === normName(name)) || S.groups.find((x) => normName(x.name) === normName(m[2])); }
        }
        if (!g && wb.SheetNames.length === 1) { g = G(); bim = S.ui.bim || 1; } // CSV suelto → grupo y periodo actuales
        if (!g || !bim) continue;
        sheetsUsed++;
        const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "" });
        if (!aoa.length) continue;
        const header = aoa[0].map(String);
        // columnas → actividades
        const colAct = {};
        header.forEach((h, ci) => {
          if (ci === 0 || !h.trim()) return;
          if (/^%|^Nota (periodo|bimestre)/i.test(h)) return;
          let aid = meta[name]?.cols[ci];
          let act = aid && g.activities.find((a) => a.id === aid);
          if (!act) act = g.activities.find((a) => a.bim === bim && normName(actHeader(g, a)) === normName(h));
          if (!act) {
            // columna nueva: “Rubro: Nombre /max”
            const m = h.match(HEAD_RE);
            const comp = m && g.components.find((c) => normName(c.name) === normName(m[1]));
            if (!comp) return;
            act = { id: uid(), bim, comp: comp.key, name: m[2], max: num(m[3]) || 10, date: "", ...(m[4] ? { valor: num(m[4]) } : {}), ...(m[5] ? { type: "rubrica", max: 3 } : {}) };
            g.activities.push(act); newAct++;
          } else {
            // ¿cambió el nombre o los puntos en Excel?
            const m = h.match(HEAD_RE);
            if (m) { act.name = m[2]; if (!isRubric(act)) act.max = num(m[3]) || act.max; if (m[4]) act.valor = num(m[4]); }
          }
          colAct[ci] = act;
        });
        for (const row of aoa.slice(1)) {
          const sname = String(row[0] || "").trim();
          if (!sname) continue;
          let st = g.students.find((s) => normName(s.name) === normName(sname));
          if (!st) { st = { id: uid(), name: sname }; g.students.push(st); newSt++; }
          for (const [ci, act] of Object.entries(colAct)) {
            const raw = row[ci];
            const v = num(raw);
            g.scores[act.id] ||= {};
            const prev = g.scores[act.id][st.id];
            if (isEx(raw)) { if (!st.exempt?.[`${bim}:${act.comp}`] && prev !== "E") { g.scores[act.id][st.id] = "E"; changed++; } }
            else if (raw === "" || raw === null) { if (prev !== undefined) { delete g.scores[act.id][st.id]; changed++; } }
            else if (v !== null && v !== prev) { g.scores[act.id][st.id] = v; changed++; }
          }
        }
      }
      if (!sheetsUsed) return toast("No encontré hojas de periodo en ese archivo", "oops");
      save(); render();
      toast(`Importado: ${changed} nota(s) cambiadas, ${newSt} estudiante(s) y ${newAct} actividad(es) nuevas`);
    } catch (e) {
      console.error(e); toast("No pude leer ese archivo de Excel", "oops");
    }
  };
  r.readAsArrayBuffer(file);
}

/* ---------------- Word (.doc en HTML, Word lo abre directo) ---------------- */
function exportDoc(groups) {
  const css = `body{font-family:Calibri,Arial,sans-serif;font-size:11pt}h1{font-size:20pt;color:#c8261c}h2{font-size:15pt;margin-top:18pt}
    table{border-collapse:collapse;width:100%;margin:6pt 0}th,td{border:1px solid #555;padding:3pt 5pt;text-align:center;font-size:9.5pt}
    th{background:#ffe68a}td.n{text-align:left}.log{border-left:3px solid #e0362a;padding-left:8pt;margin:4pt 0}`;
  let body = `<h1>${esc(S.profile.title)}</h1><p>Curso lectivo ${S.year} · generado el ${new Date().toLocaleDateString("es-CR")}</p>`;
  for (const g of groups) {
    body += `<h2>Grupo ${esc(g.name)} · ${gradeLabel(g)}</h2>`;
    body += `<p>Rubros: ${g.components.map((c) => `${esc(c.name)} ${c.weight}%`).join(" · ")}</p>`;
    for (let b = 1; b <= S.bimestres; b++) {
      const { header, rows, acts } = bimSheetRows(g, b);
      if (!acts.length) continue;
      body += `<h3>${perName(b)}</h3><table><tr>${header.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>
        ${rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 0 ? ' class="n"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
    }
    const six = isSixth(g);
    if (six) body += `<p>6° grado: nota final = promedio de periodos × ${fmt(100 - g.nat.weight)}% + ${esc(g.nat.name)} × ${fmt(g.nat.weight)}%</p>`;
    body += `<h3>Resumen anual</h3><table><tr><th>Estudiante</th>${Array.from({ length: S.bimestres }, (_, i) => `<th>${perShort(i + 1)}</th>`).join("")}<th>Promedio periodos</th>${six ? `<th>${esc(g.nat.name)}</th>` : ""}<th>Nota final</th><th>Condición</th></tr>`;
    [...g.students].sort(sortByName).forEach((s) => {
      const fg = finalGrade(g, s.id);
      body += `<tr><td class="n">${esc(s.name)}</td>${Array.from({ length: S.bimestres }, (_, i) => `<td>${fmt(bimGrade(g, s.id, i + 1).total)}</td>`).join("")}
        <td>${fmt(fg.avg)}</td>${six ? `<td>${fmt(fg.prueba)}</td>` : ""}<td><b>${fmt(fg.final)}</b></td><td>${condition(fg).replace(/^\S+\s/, "")}</td></tr>`;
    });
    body += `</table>`;
    if (Object.keys(g.attendance || {}).length) {
      body += `<h3>Asistencia</h3><table><tr><th>Estudiante</th>${Array.from({ length: S.bimestres }, (_, i) => `<th>${perName(i + 1)}</th>`).join("")}<th>Aus. injust.</th><th>Aus. just.</th><th>Tardías</th></tr>`;
      [...g.students].sort(sortByName).forEach((st) => {
        const y = attStats(g, st.id, null);
        body += `<tr><td class="n">${esc(st.name)}</td>${Array.from({ length: S.bimestres }, (_, i) => { const x = attStats(g, st.id, i + 1); return `<td>${x.days ? `${fmt(x.pts)} de ${x.base} (${x.days} días)` : "—"}</td>`; }).join("")}<td>${y.ai}</td><td>${y.aj}</td><td>${y.t + y.tl}</td></tr>`;
      });
      body += `</table>`;
    }
    const exs = g.students.filter((st) => Object.keys(st.exempt || {}).length);
    if (exs.length) body += `<h3>Eximidos</h3><ul>${exs.map((st) => `<li><b>${esc(st.name)}</b>: ${Object.keys(st.exempt).map((k) => esc(exemptLabel(g, k))).join(", ")}${st.exemptNote ? ` — ${esc(st.exemptNote)}` : ""}</li>`).join("")}</ul>`;
    if (g.fees.length) {
      body += `<h3>Cuotas y materiales</h3><table><tr><th>Estudiante</th>${g.fees.map((f) => `<th>${esc(f.name)} (${money(f.amount)})</th>`).join("")}<th>Debe</th></tr>`;
      [...g.students].sort(sortByName).forEach((st) => {
        body += `<tr><td class="n">${esc(st.name)}</td>${g.fees.map((f) => `<td>${feeInfo(g, f, st.id).label.replace(/^\S+\s/, "")}</td>`).join("")}<td><b>${money(g.fees.reduce((a, f) => a + feeInfo(g, f, st.id).owe, 0))}</b></td></tr>`;
      });
      body += `</table>`;
    }
    if (g.log.length) {
      body += `<h3>Bitácora</h3>` + [...g.log].sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => `<div class="log"><b>${esc(e.date)}</b> (${perShort(e.bim)}) — ${esc(e.text).replace(/\n/g, "<br>")}</div>`).join("");
    }
  }
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>Bitácora</title><style>${css}</style></head><body>${body}</body></html>`;
  const name = groups.length === 1 ? `informe-${groups[0].name}-${S.year}.doc` : `informe-todos-${S.year}.doc`;
  download(name, "\ufeff" + html, "application/msword");
  toast("Informe de Word descargado 📘");
}

/* ---------------- arranque ---------------- */
initIntro();
initApp();
loadRules();
