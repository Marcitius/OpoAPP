import { useState } from "react";
import {
  kinds,
  validateBlock,
  type Kind,
  type Block,
  type Entry,
} from "../../lib/agenda/model";
import BottomSheet from "../sheets/BottomSheet";
export default function BlockEditor({
  initial,
  busy,
  onClose,
  onRemove,
  onSave,
  others,
}: {
  initial: Block | Entry;
  busy: boolean;
  onClose: () => void;
  onSave: (b: Block) => void;
  onRemove?: () => void;
  others: Entry[];
}) {
  const [b, setB] = useState<Block>(initial),
    [error, setError] = useState(""),
    [del, setDel] = useState(false);
  function field(k: keyof Block, v: string) {
    setB((x) => ({ ...x, [k]: v }));
    setError("");
  }
  const overlaps = others.find(
    (x) =>
      x.date === b.date &&
      x.start < b.end &&
      x.end > b.start &&
      (!("id" in initial) || x.id !== initial.id),
  );
  return (
    <BottomSheet
      title={onRemove ? "Editar bloque" : "Añadir bloque"}
      onClose={onClose}
      dismissible={!busy}
      className="ag-sheet ag-block-editor"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            onSave(validateBlock(b));
          } catch (x) {
            setError((x as Error).message);
          }
        }}
      >
        <label>
          Materia o actividad
          <input
            value={b.title}
            placeholder="Ej. Ley 39/2015"
            maxLength={180}
            required
            onChange={(e) => field("title", e.target.value)}
          />
        </label>
        <label>
          Día
          <input
            type="date"
            value={b.date}
            required
            onChange={(e) => field("date", e.target.value)}
          />
        </label>
        <div className="ag-pair">
          <label>
            De
            <input
              type="time"
              value={b.start}
              required
              onChange={(e) => field("start", e.target.value)}
            />
          </label>
          <label>
            A
            <input
              type="time"
              value={b.end}
              required
              onChange={(e) => field("end", e.target.value)}
            />
          </label>
        </div>
        <label>
          Tipo de bloque
          <select
            value={b.kind}
            onChange={(e) => field("kind", e.target.value as Kind)}
          >
            {Object.entries(kinds).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Detalle (opcional)
          <textarea
            rows={2}
            maxLength={2000}
            value={b.detail}
            placeholder="Qué quieres trabajar en este bloque"
            onChange={(e) => field("detail", e.target.value)}
          />
        </label>
        {overlaps && (
          <p className="ag-help" role="status">
            Coincide con «{overlaps.title}» ({overlaps.start}–{overlaps.end}).
          </p>
        )}
        {error && (
          <p role="alert" className="ag-error">
            {error}
          </p>
        )}
        <button className="primary-button full" disabled={busy}>
          Guardar bloque
        </button>
      </form>
      {onRemove &&
        (del ? (
          <div className="ag-confirm">
            <p>¿Eliminar este bloque del plan?</p>
            <button
              className="ux-link"
              disabled={busy}
              onClick={() => setDel(false)}
            >
              Conservar
            </button>
            <button
              className="sheet-action danger-text"
              disabled={busy}
              onClick={onRemove}
            >
              Sí, eliminar bloque
            </button>
          </div>
        ) : (
          <button className="ag-delete" onClick={() => setDel(true)}>
            Eliminar bloque
          </button>
        ))}
    </BottomSheet>
  );
}
