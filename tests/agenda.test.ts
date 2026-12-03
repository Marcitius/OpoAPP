import { test } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {
  dayTotal,
  localDay,
  parseAgenda,
  signature,
  installPlan,
  readAgenda,
  blockKey,
} from "../lib/agenda/model";
import type { Settings } from "../lib/agenda/model";
import { emptyState, emptyAccount } from "../lib/data/models";
import {
  differences,
  applyLocal,
  project,
  flatten,
  mergeRemote,
} from "../lib/data/projection";
import { parseLegacy, validateState } from "../lib/data/legacy";
import { transact, readAccount } from "../lib/data/local";
import { dailyReport } from "../lib/reports/daily";
import type { AppState } from "../lib/study/legacy";
const sample = {
  titulo: "Mi semana",
  nota: "Margen por las tardes",
  dias: [
    {
      fecha: "2026-12-02",
      bloques: [
        {
          inicio: "15:00",
          fin: "16:15",
          titulo: "Convenio de Roma",
          tipo: "estudio",
        },
        { inicio: "08:00", fin: "13:00", titulo: "Academia", tipo: "academia" },
        { inicio: "16:30", fin: "18:30", titulo: "TEDH", tipo: "repaso" },
      ],
    },
    {
      fecha: "2026-12-03",
      bloques: [{ inicio: "07:00", fin: "07:30", titulo: "Vocabulario" }],
    },
  ],
};
const d = parseAgenda(JSON.stringify(sample));
const base = emptyState();
const installed = installPlan(
  base.settings as Settings,
  d,
  "source",
  "2026-12-01T10:00:00Z",
  "p",
);
test("Agenda: el día ordena las filas y cuenta academia aparte, con días civiles de Madrid", () => {
  assert.equal(d.blocks[0].title, "Academia");
  assert.equal(dayTotal(d.blocks.slice(0, 3)), "3 h 15 min + academia");
  assert.equal(localDay(new Date("2026-12-01T23:10:00Z")), "2026-12-02");
});
test("Vista previa no escribe; admite bloque de código, rechaza fechas imposibles, tipos y rangos inválidos", async () => {
  assert.deepEqual(
    parseAgenda("```json\n" + JSON.stringify(sample) + "\n```"),
    d,
  );
  for (const patch of [
    { inicio: "99:00" },
    { fin: "06:30" },
    { tipo: "__proto__" },
    { titulo: "" },
  ]) {
    const s = structuredClone(sample);
    Object.assign(s.dias[0].bloques[0], patch);
    assert.throws(() => parseAgenda(JSON.stringify(s)), /bloque 1/);
  }
  const s = structuredClone(sample);
  s.dias[0].fecha = "2026-02-31";
  assert.throws(() => parseAgenda(JSON.stringify(s)), /fecha/);
  assert.equal(
    await signature(d),
    await signature(parseAgenda(JSON.stringify(sample, null, 4))),
  );
  assert.equal(readAgenda(base.settings as Settings).plans.length, 0);
});
test("Reimportar no duplica el plan ni deshace su edición y sus marcas", () => {
  const k = blockKey("p-0"),
    changed = {
      ...installed,
      [k]: { ...installed[k], done: true, title: "Título propio" },
    };
  assert.equal(
    installPlan(changed, d, "source", "2027-01-02", "other"),
    changed,
  );
});
test("Cada bloque usa una fila propia: persistencia offline, backup, eliminación y cuenta separada", async () => {
  const state = { ...base, settings: installed };
  await transact("agenda-A", (a) => applyLocal(a, differences(base, state, a)));
  const local = await readAccount("agenda-A"),
    projected = project(local.rows);
  assert.equal(
    local.queue.filter(
      (o) => o.kind === "settings" && o.id.startsWith("agenda"),
    ).length,
    5,
  );
  const backup = parseLegacy(JSON.stringify(projected))!;
  validateState(backup);
  assert.deepEqual(flatten(backup), flatten(projected));
  assert.equal(
    readAgenda(
      project((await readAccount("agenda-B")).rows).settings as Settings,
    ).entries.length,
    0,
  );
  const updated = { ...projected, settings: { ...projected.settings } };
  delete updated.settings[blockKey("p-2")];
  applyLocal(local, differences(projected, updated, local));
  assert.equal(
    readAgenda(project(local.rows).settings as Settings).entries.length,
    3,
  );
});
test("El informe diferencia los bloques previstos y las marcas de la actividad de tarjetas", () => {
  const s = { ...base, settings: installed } as AppState;
  const r = dailyReport(s, "2026-12-02", "Europe/Madrid", true);
  assert.equal(r.agendaDelDia.length, 3);
  assert.equal(r.attempts.length, 0);
  assert.equal(r.planningContext?.agenda.bloquesPrevistos.length, 4);
  assert.equal(
    dailyReport(s, "2026-12-04", "Europe/Madrid").agendaDelDia.length,
    0,
  );
});

test("Dos copias de una cuenta intercambian bloques y una reimportación posterior a un borrado usa registros nuevos", () => {
  const a = emptyAccount(),
    b = emptyAccount();
  applyLocal(a, differences(base, { ...base, settings: installed }, a));
  a.queue = [];
  mergeRemote(
    b,
    Object.values(structuredClone(a.rows)).map((r) => ({ ...r, revision: 1 })),
    1,
  );
  const first = project(b.rows),
    key = blockKey("p-0");
  applyLocal(
    b,
    differences(
      first,
      {
        ...first,
        settings: {
          ...first.settings,
          [key]: { ...first.settings[key], done: true },
        },
      },
      b,
    ),
  );
  const change = Object.values(b.rows)
    .filter((r) => r.id === key)
    .map((r) => ({ ...structuredClone(r), revision: 2 }));
  mergeRemote(a, change, 2);
  assert.equal(
    readAgenda(project(a.rows).settings as Settings).entries.filter(
      (e) => e.done,
    ).length,
    1,
  );
  const active = project(a.rows),
    removed = { ...active, settings: { ...active.settings } };
  for (const k of Object.keys(removed.settings))
    if (k.startsWith("agenda")) delete removed.settings[k];
  applyLocal(a, differences(active, removed, a));
  const empty = project(a.rows);
  assert.equal(readAgenda(empty.settings as Settings).entries.length, 0);
  const fresh = installPlan(
    empty.settings as Settings,
    d,
    "source",
    "2026-12-03",
    "new-plan",
  );
  applyLocal(a, differences(empty, { ...empty, settings: fresh }, a));
  const back = readAgenda(project(a.rows).settings as Settings);
  assert.equal(back.plans.length, 1);
  assert.equal(back.entries.length, 4);
  assert.ok(back.entries.every((x) => !x.done && x.planId === "new-plan"));
});

import {
  monthGrid,
  shiftDay,
  shiftMonth,
  weekdayIndex,
} from "../lib/agenda/calendar";
import { agendaImportPrompt } from "../lib/agenda/model";
test("Calendario civil: lunes primero, febrero bisiesto y cruce de mes, año y cambios de hora", () => {
  const feb = monthGrid("2028-02-14");
  assert.equal(feb[0], null);
  assert.equal(feb[1], "2028-02-01");
  assert.equal(feb.filter(Boolean).length, 29);
  assert.equal(feb.length % 7, 0);
  assert.equal(shiftMonth("2028-01-31", 1), "2028-02-29");
  assert.equal(shiftMonth("2027-01-31", 1), "2027-02-28");
  assert.equal(shiftMonth("2027-01-01", -1), "2026-12-01");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(weekdayIndex("2026-12-07"), 0);
  assert.equal(shiftDay("2026-03-28", 2), "2026-03-30");
  assert.equal(shiftDay("2026-10-24", 2), "2026-10-26");
});
test("ChatGPT recibe una fecha de referencia y el bloque JSON se interpreta igual que el archivo anterior", () => {
  const prompt = agendaImportPrompt("2026-12-03");
  assert.match(prompt, /único bloque de código Markdown etiquetado json/);
  assert.match(prompt, /2026-12-03/);
  assert.match(prompt, /dias\[\]\.fecha/);
  const plain = JSON.stringify(sample);
  assert.deepEqual(
    parseAgenda(" \`\`\`json\r\n" + plain + "\r\n\`\`\` "),
    parseAgenda(plain),
  );
});
