import {
  dayName,
  dayTotal,
  kinds,
  type Block,
  type Entry,
} from "../../lib/agenda/model";
export default function DaySchedule({
  entries,
  dates,
  day,
  onDay,
  onEdit,
  onToggle,
  busy = false,
}: {
  entries: (Block | Entry)[];
  dates: string[];
  day: string;
  onDay: (d: string) => void;
  onEdit?: (b: Entry) => void;
  onToggle?: (b: Entry) => void;
  busy?: boolean;
}) {
  const rows = entries.filter((b) => b.date === day),
    done = entries.filter((b) => "done" in b && b.done).length;
  return (
    <section className="ag-card" aria-label="Horario del día">
      <label className="ag-day-picker">
        <span className="ag-sr">Día del plan</span>
        <select value={day} onChange={(e) => onDay(e.target.value)}>
          {dates.map((d) => (
            <option key={d} value={d}>
              {dayName(d, true)}
            </option>
          ))}
        </select>
        <span aria-hidden="true">⌄</span>
      </label>
      <div className="ag-day-head">
        <h3>{dayName(day)}</h3>
        <span>{dayTotal(rows)}</span>
      </div>
      <ol className="ag-list">
        {rows.map((b, i) => {
          const checked = "done" in b && b.done;
          const content = (
            <>
              <span className="ag-hours">
                {b.start}–{b.end}
              </span>
              <span className={"ag-subject ag-" + b.kind}>
                <strong>{b.title}</strong>
                <small>{b.detail || kinds[b.kind]}</small>
              </span>
            </>
          );
          return (
            <li key={"id" in b ? b.id : i} className={checked ? "is-done" : ""}>
              {onToggle && "id" in b ? (
                <button
                  type="button"
                  className="ag-toggle"
                  aria-pressed={checked}
                  aria-label={
                    (checked ? "Marcar pendiente: " : "Completar: ") + b.title
                  }
                  disabled={busy}
                  onClick={() => onToggle(b)}
                >
                  <i aria-hidden="true">{checked ? "✓" : ""}</i>
                </button>
              ) : (
                <span className="ag-toggle">
                  <i />
                </span>
              )}
              {onEdit && "id" in b ? (
                <button
                  type="button"
                  className="ag-row"
                  aria-label={"Editar: " + b.title}
                  onClick={() => onEdit(b)}
                >
                  {content}
                </button>
              ) : (
                <div className="ag-row">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
      {!rows.length && (
        <p className="ag-empty-day">
          Tienes este día libre. Añade tu primer bloque cuando quieras.
        </p>
      )}
      <footer className="ag-count">
        <span>Bloques completados</span>
        <strong aria-live="polite">
          {done}/{entries.length}
        </strong>
        <progress
          aria-label="Bloques completados del plan"
          value={done}
          max={entries.length || 1}
        />
      </footer>
    </section>
  );
}
