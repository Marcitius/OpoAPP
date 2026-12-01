"use client";
import { useMemo, useRef, useState } from "react";
import Icon from "../shared/Icon";
import BottomSheet from "../sheets/BottomSheet";
import BlockEditor from "./BlockEditor";
import AgendaImport from "./AgendaImport";
import DaySchedule from "./DaySchedule";
import {
  readAgenda,
  pickPlan,
  localDay,
  planKey,
  blockKey,
  installPlan,
  signature,
  minutes,
  type Settings,
  type Plan,
  type Block,
  type Entry,
  type Draft,
} from "../../lib/agenda/model";
type Save = (f: (s: Settings) => Settings) => Promise<boolean>;
type Sheet = "import" | "block" | "plans" | "choose" | "plan" | "delete" | null;
const id = () => crypto.randomUUID();
export default function AgendaPage({
  settings,
  save,
}: {
  settings: Settings;
  save: Save;
}) {
  const { plans, entries } = useMemo(() => readAgenda(settings), [settings]);
  const [selected, select] = useState(""),
    [date, setDate] = useState(""),
    [sheet, show] = useState<Sheet>(null),
    [draft, setDraft] = useState<Block | Entry | null>(null),
    [name, setName] = useState(""),
    [note, setNote] = useState(""),
    [editPlan, setEditPlan] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const lock = useRef(false),
    today = localDay();
  const p =
    plans.find((x) => x.id === selected) ??
    plans.find((x) => x.id === pickPlan(plans, entries, today));
  const rows = entries.filter((b) => b.planId === p?.id),
    dates = [...new Set(rows.map((b) => b.date))];
  if (!dates.length) dates.push(today);
  const day = dates.includes(date)
    ? date
    : (dates.find((x) => x >= today) ?? dates[dates.length - 1]);
  function choose(k: string) {
    select(k);
    setDate("");
    show(null);
    setNotice("");
  }
  function planForm(edit: boolean) {
    setEditPlan(edit);
    setName(edit && p ? p.title : "");
    setNote(edit && p ? p.note : "");
    show("plan");
  }
  async function persist(fn: (s: Settings) => Settings, after?: () => void) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const ok = await save(fn);
      if (ok) {
        after?.();
        return true;
      }
      setNotice("No se pudo guardar el cambio. Inténtalo otra vez.");
      return false;
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function newBlock() {
    const last = rows.filter((b) => b.date === day).at(-1)?.end;
    const start = last && last < "23:00" ? last : "07:00";
    const end = minutes(start) + 60;
    setDraft({
      title: "",
      detail: "",
      kind: "estudio",
      date: day,
      start,
      end:
        String(Math.floor(end / 60)).padStart(2, "0") +
        ":" +
        String(end % 60).padStart(2, "0"),
    });
    show("block");
  }
  async function importData(d: Draft) {
    const sig = await signature(d),
      exists = plans.find((plan) => plan.source === sig),
      key = exists?.id ?? id();
    if (exists) {
      choose(key);
      setNotice("Este plan ya estaba importado. Se conserva tu progreso.");
      return;
    }
    if (
      !(await persist(
        (s) => installPlan(s, d, sig, new Date().toISOString(), key),
        () => choose(key),
      ))
    )
      throw Error("No guardado");
  }
  return (
    <section className="ux-page agenda-page">
      {p ? (
        <>
          <div className="ag-plan-head">
            <div>
              <p className="ag-kicker">PLAN DE ESTUDIO</p>
              <h2>{p.title}</h2>
            </div>
            <button
              className="icon-button ag-menu"
              aria-label="Opciones de agenda"
              onClick={() => show("plans")}
            >
              <Icon name="more" />
            </button>
          </div>
          <DaySchedule
            entries={rows}
            day={day}
            dates={dates}
            onDay={setDate}
            busy={busy}
            onEdit={(b) => {
              setDraft(b);
              show("block");
            }}
            onToggle={(b) => {
              select(p.id);
              void persist((s) => {
                const k = blockKey(b.id);
                return s[k] ? { ...s, [k]: { ...s[k], done: !b.done } } : s;
              });
            }}
          />
          {p.note && <p className="ag-note">{p.note}</p>}
          <button type="button" className="ag-add" onClick={newBlock}>
            <Icon name="plus" size={18} /> Añadir bloque
          </button>
        </>
      ) : (
        <section className="ag-welcome">
          <span className="ag-calendar-icon">
            <Icon name="agenda" size={28} />
          </span>
          <p className="ag-kicker">TU TIEMPO DE ESTUDIO</p>
          <h2>Tu primera agenda</h2>
          <p>
            Elige qué estudiar y a qué hora. Marca cada bloque cuando lo
            termines, también si estudias en papel o en la academia.
          </p>
          <button
            className="primary-button full"
            onClick={() => planForm(false)}
          >
            Crear un plan
          </button>
          <button
            className="secondary-button full"
            onClick={() => show("import")}
          >
            Importar desde ChatGPT
          </button>
        </section>
      )}
      {notice && (
        <p role="status" className="ag-help">
          {notice}
        </p>
      )}
      {sheet === "plans" && p && (
        <BottomSheet title="Opciones de agenda" onClose={() => show(null)}>
          <button className="sheet-action" onClick={() => planForm(true)}>
            Editar título y nota
          </button>
          {plans.length > 1 && (
            <button className="sheet-action" onClick={() => show("choose")}>
              Mis planes ({plans.length})
            </button>
          )}
          <button className="sheet-action" onClick={() => planForm(false)}>
            Crear otro plan
          </button>
          <button className="sheet-action" onClick={() => show("import")}>
            Importar desde ChatGPT
          </button>
          <button
            className="sheet-action danger-text"
            onClick={() => show("delete")}
          >
            Eliminar este plan
          </button>
        </BottomSheet>
      )}
      {sheet === "choose" && (
        <BottomSheet title="Mis planes" onClose={() => show(null)}>
          {plans.map((plan) => (
            <button
              key={plan.id}
              className="sheet-action"
              onClick={() => choose(plan.id)}
            >
              {plan.title}
              {plan.id === p?.id ? " ✓" : ""}
            </button>
          ))}
        </BottomSheet>
      )}
      {sheet === "plan" && (
        <BottomSheet
          title={editPlan ? "Editar plan" : "Nuevo plan"}
          className="ag-sheet"
          onClose={() => show(null)}
          dismissible={!busy}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              const key = editPlan && p ? p.id : id();
              const plan: Plan = {
                id: key,
                title: name.trim(),
                note: note.trim(),
                created: new Date().toISOString(),
              };
              void persist(
                (s) =>
                  editPlan && !s[planKey(key)]
                    ? s
                    : {
                        ...s,
                        [planKey(key)]: {
                          ...plan,
                          ...s[planKey(key)],
                          title: plan.title,
                          note: plan.note,
                        },
                      },
                () => {
                  choose(key);
                },
              );
            }}
          >
            <label>
              Nombre del plan
              <input
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. De miércoles a lunes"
              />
            </label>
            <label>
              Nota del plan (opcional)
              <textarea
                rows={2}
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Un margen para descansar, un objetivo…"
              />
            </label>
            <button
              className="primary-button full"
              disabled={busy || !name.trim()}
            >
              {editPlan ? "Guardar cambios" : "Crear plan"}
            </button>
          </form>
        </BottomSheet>
      )}
      {sheet === "delete" && p && (
        <BottomSheet
          title="Eliminar plan"
          onClose={() => show(null)}
          dismissible={!busy}
        >
          <p>
            Se eliminarán «{p.title}» y sus {rows.length} bloques. Tu temario y
            tus tarjetas se conservan.
          </p>
          <button
            disabled={busy}
            className="sheet-action danger-text"
            onClick={() => {
              void persist(
                (s) => {
                  const next = { ...s };
                  delete next[planKey(p.id)];
                  for (const b of readAgenda(s).entries)
                    if (b.planId === p.id) delete next[blockKey(b.id)];
                  return next;
                },
                () => choose(""),
              );
            }}
          >
            Sí, eliminar plan
          </button>
        </BottomSheet>
      )}
      {sheet === "block" && draft && p && (
        <BlockEditor
          initial={draft}
          others={rows}
          busy={busy}
          onClose={() => show(null)}
          onSave={(b) => {
            const key = "id" in draft ? draft.id : id();
            void persist(
              (s) => {
                if (!s[planKey(p.id)] || ("id" in draft && !s[blockKey(key)]))
                  return s;
                return {
                  ...s,
                  [blockKey(key)]: {
                    ...b,
                    id: key,
                    planId: p.id,
                    done: s[blockKey(key)]?.done ?? false,
                  },
                };
              },
              () => {
                select(p.id);
                setDate(b.date);
                show(null);
              },
            );
          }}
          onRemove={
            "id" in draft
              ? () => {
                  void persist(
                    (s) => {
                      const next = { ...s };
                      delete next[blockKey(draft.id)];
                      return next;
                    },
                    () => show(null),
                  );
                }
              : undefined
          }
        />
      )}
      {sheet === "import" && (
        <AgendaImport
          busy={busy}
          onClose={() => show(null)}
          onImport={importData}
        />
      )}
    </section>
  );
}
