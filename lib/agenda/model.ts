export const kinds = {
  estudio: "Aprendizaje",
  repaso: "Repaso",
  academia: "Academia",
  psicotecnicos: "Psicotécnicos",
  descanso: "Descanso",
  otro: "Otro",
} as const;
export type Kind = keyof typeof kinds;
export type Block = {
  title: string;
  detail: string;
  date: string;
  start: string;
  end: string;
  kind: Kind;
};
export type Entry = Block & { id: string; planId: string; done: boolean };
export type Plan = {
  id: string;
  title: string;
  note: string;
  created: string;
  source?: string;
};
export type Draft = { title: string; note: string; blocks: Block[] };
export type Settings = import("../study/legacy").AppState["settings"];
export const planKey = (id: string) => "agendaPlan:" + id;
export const blockKey = (id: string) => "agendaBlock:" + id;
export const dateOk = (d: unknown): d is string =>
  typeof d === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d + "T12:00:00Z")) &&
  new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
export const clockOk = (t: unknown): t is string =>
  typeof t === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
export const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
export const duration = (n: number) =>
  (
    (n >= 60 ? Math.floor(n / 60) + " h " : "") +
    (n % 60 || n === 0 ? (n % 60) + " min" : "")
  ).trim();
export const localDay = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(now);
const shortDay = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
});
const fullDay = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
export function dayName(d: string, full = false) {
  const s = (full ? fullDay : shortDay)
    .format(new Date(d + "T12:00:00Z"))
    .replace(",", "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const ordered = (a: Block, b: Block) =>
  a.date.localeCompare(b.date) ||
  a.start.localeCompare(b.start) ||
  a.end.localeCompare(b.end) ||
  a.title.localeCompare(b.title);
export const orderBlocks = <T extends Block>(b: T[]) => [...b].sort(ordered);
export function dayTotal(items: Block[]) {
  const total = items.reduce(
    (n, b) =>
      n +
      (!["academia", "descanso"].includes(b.kind)
        ? minutes(b.end) - minutes(b.start)
        : 0),
    0,
  );
  return total
    ? duration(total) +
        (items.some((b) => b.kind === "academia") ? " + academia" : "")
    : items.some((b) => b.kind === "academia")
      ? "Academia"
      : items.length
        ? "Sin estudio"
        : "Sin bloques";
}
export function validateBlock(b: Block) {
  if (!b.title.trim() || b.title.trim().length > 180)
    throw Error("Escribe un título de entre 1 y 180 caracteres.");
  if (!dateOk(b.date)) throw Error("Elige una fecha válida (AAAA-MM-DD).");
  if (!clockOk(b.start) || !clockOk(b.end) || b.end <= b.start)
    throw Error(
      "La hora de fin debe ser posterior al inicio, en el mismo día.",
    );
  if (!Object.hasOwn(kinds, b.kind))
    throw Error("Elige un tipo de bloque válido.");
  if (b.detail.length > 2000)
    throw Error("El detalle supera los 2.000 caracteres.");
  return { ...b, title: b.title.trim(), detail: b.detail.trim() };
}
export function readAgenda(s: Settings) {
  const plans: Plan[] = [],
    entries: Entry[] = [];
  for (const [k, v] of Object.entries(s)) {
    if (
      k.startsWith("agendaPlan:") &&
      v &&
      k === planKey(v.id) &&
      typeof v.title === "string" &&
      typeof v.note === "string" &&
      typeof v.created === "string"
    )
      plans.push(v);
    if (
      k.startsWith("agendaBlock:") &&
      v &&
      k === blockKey(v.id) &&
      typeof v.title === "string" &&
      typeof v.detail === "string" &&
      typeof v.done === "boolean" &&
      dateOk(v.date) &&
      clockOk(v.start) &&
      clockOk(v.end) &&
      v.start < v.end &&
      Object.hasOwn(kinds, v.kind)
    )
      entries.push(v);
  }
  const ids = new Set(plans.map((p) => p.id));
  return {
    plans: plans.sort(
      (a, b) =>
        b.created.localeCompare(a.created) || a.title.localeCompare(b.title),
    ),
    entries: orderBlocks(entries.filter((b) => ids.has(b.planId))),
  };
}
export function pickPlan(plans: Plan[], entries: Entry[], today: string) {
  const todayBlocks = entries.filter((b) => b.date === today);
  return (
    (
      todayBlocks.find((b) => !b.done) ??
      todayBlocks[0] ??
      entries.find((b) => b.date > today)
    )?.planId ?? plans[0]?.id
  );
}
function str(x: unknown, name: string, max: number, optional = false) {
  if (x === undefined && optional) return "";
  if (
    typeof x !== "string" ||
    (!optional && !x.trim()) ||
    x.trim().length > max
  )
    throw Error("Revisa " + name + " (máximo " + max + " caracteres).");
  return x.trim();
}
export function parseAgenda(raw: string): Draft {
  if (raw.length > 1024 * 1024)
    throw Error("El plan supera 1 MB. Divídelo en varias agendas.");
  let d;
  try {
    d = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?\s*\n?/i, "")
        .replace(/\s*```$/, ""),
    );
  } catch {
    throw Error(
      "No se reconoce el JSON. Copia el bloque JSON completo de ChatGPT.",
    );
  }
  if (
    !d ||
    typeof d !== "object" ||
    !Array.isArray(d.dias) ||
    d.dias.length < 1 ||
    d.dias.length > 366
  )
    throw Error("Incluye una lista «dias» con entre 1 y 366 días.");
  const title = str(d.titulo, "el título del plan", 120),
    note = str(d.nota, "la nota", 2000, true),
    blocks: Block[] = [];
  for (const day of d.dias) {
    if (
      !day ||
      !dateOk(day.fecha) ||
      !Array.isArray(day.bloques) ||
      !day.bloques.length
    )
      throw Error("Cada día necesita una fecha válida y al menos un bloque.");
    for (const [i, b] of day.bloques.entries()) {
      try {
        if (!b || typeof b !== "object") throw Error("Falta el bloque.");
        blocks.push(
          validateBlock({
            title: str(b.titulo, "el título", 180),
            detail: str(b.detalle, "el detalle", 2000, true),
            date: day.fecha,
            start: b.inicio,
            end: b.fin,
            kind: b.tipo === undefined ? "estudio" : b.tipo,
          }),
        );
      } catch (e) {
        throw Error(
          day.fecha + ", bloque " + (i + 1) + ": " + (e as Error).message,
        );
      }
      if (blocks.length > 500)
        throw Error("El máximo por importación es de 500 bloques.");
    }
  }
  return { title, note, blocks: orderBlocks(blocks) };
}
export function agendaImportPrompt(reference = localDay()) {
  return [
    "Convierte mi plan de estudio en una agenda para el calendario de OpoGC. Devuelve un único bloque de código Markdown etiquetado json: abre con tres acentos graves seguidos de json y cierra con tres acentos graves. No añadas texto fuera del bloque. Dentro, escribe JSON válido con comillas dobles.",
    "Cada elemento de dias corresponde a un día real del calendario. Usa una fecha completa AAAA-MM-DD en dias[].fecha, nunca etiquetas como «jueves» o «Día 1». Agrupa los bloques de una misma fecha. El calendario ya muestra el día de la semana: no hace falta escribirlo en el título. Deja los días libres sin entradas.",
    "Fecha de referencia en España: " +
      reference +
      ". Conserva todas las fechas y horas del plan. Usa la referencia solo si el plan expresa fechas relativas; si una fecha es ambigua, no coincide con su día de la semana o faltan datos imprescindibles, pide aclaración antes de generar la agenda.",
    'Ejemplo de estructura (no sustituyas mis datos por los del ejemplo): {"titulo":"Mi planificación","nota":"","dias":[{"fecha":"2026-12-02","bloques":[{"inicio":"15:00","fin":"16:15","titulo":"Convenio de Roma","detalle":"Aprendizaje","tipo":"estudio"}]}]}.',
    "Conserva las materias y detalles. Horas HH:MM de 24 horas. Cada bloque termina el mismo día y después del inicio. Tipos: estudio, repaso, academia, psicotecnicos, descanso u otro. No inventes actividades ni rellenes los huecos libres.",
  ].join("\n\n");
}
export async function signature(d: Draft) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(d)),
      ),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export function installPlan(
  s: Settings,
  d: Draft,
  sig: string,
  at: string,
  id: string,
): Settings {
  if (readAgenda(s).plans.some((p) => p.source === sig) || s[planKey(id)])
    return s;
  const out = {
    ...s,
    [planKey(id)]: {
      id,
      title: d.title,
      note: d.note,
      created: at,
      source: sig,
    },
  };
  d.blocks.forEach((b, i) => {
    const key = id + "-" + i;
    out[blockKey(key)] = { ...b, id: key, planId: id, done: false };
  });
  return out;
}
