import {
  scoreGroups,
  type GradeBucket,
  type GradeFilter as Filter,
} from "../../lib/memory/grades";

const choices = [...scoreGroups, { id: "unrated", label: "Sin nota" }] as const;
export default function GradeFilter({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (value: Filter) => void;
}) {
  const groups =
    value.kind === "groups"
      ? (value.groups ?? [])
      : choices.filter((c) => c.id === value.kind).map((c) => c.id);
  function toggle(id: GradeBucket) {
    onChange({
      ...value,
      kind: "groups",
      groups: groups.includes(id)
        ? groups.filter((k) => k !== id)
        : [...groups, id],
    });
  }
  return (
    <fieldset className="grade-filter">
      <legend>Elegir por nota de recuerdo</legend>
      <div
        className="grade-choices"
        role="group"
        aria-label="Categorías de nota"
      >
        <button
          type="button"
          aria-pressed={value.kind === "all"}
          onClick={() => onChange({ ...value, kind: "all", groups: [] })}
        >
          Sin filtro
        </button>
        {choices.map((c) => (
          <button
            type="button"
            key={c.id}
            aria-pressed={groups.includes(c.id)}
            onClick={() => toggle(c.id)}
          >
            {c.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={value.kind === "range"}
          onClick={() => onChange({ ...value, kind: "range" })}
        >
          Intervalo exacto
        </button>
      </div>
      {value.kind === "range" ? (
        <>
          <div className="grade-range">
            {(["min", "max"] as const).map((key) => (
              <label key={key}>
                {key === "min" ? "Desde" : "Hasta"}
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="10"
                  step="any"
                  value={Number.isFinite(value[key]) ? value[key] : ""}
                  onChange={(e) =>
                    onChange({ ...value, [key]: e.currentTarget.valueAsNumber })
                  }
                />
              </label>
            ))}
          </div>
          <small>
            {value.min >= 0 && value.max <= 10 && value.min <= value.max
              ? "Se incluyen los dos extremos."
              : "Indica dos notas de 0 a 10, de menor a mayor."}
          </small>
        </>
      ) : (
        <small>
          {value.kind === "groups" && !groups.length
            ? "Marca al menos una categoría o pulsa Sin filtro."
            : "Puedes combinar varias categorías. Sin filtro incluye también las tarjetas sin nota."}
        </small>
      )}
      {!(groups.length === 1 && groups[0] === "unrated") && (
        <label>
          Usar
          <select
            aria-label="Criterio de nota"
            value={value.metric}
            onChange={(e) =>
              onChange({ ...value, metric: e.target.value as Filter["metric"] })
            }
          >
            <option value="average">Nota media de recuerdo</option>
            <option value="latest">Última nota de recuerdo</option>
          </select>
        </label>
      )}
    </fieldset>
  );
}
