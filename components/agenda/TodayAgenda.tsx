import { useMemo } from "react";
import { localDay, readAgenda, type Settings } from "../../lib/agenda/model";
import Icon from "../shared/Icon";
export default function TodayAgenda({
  settings,
  onOpen,
}: {
  settings: Settings;
  onOpen: () => void;
}) {
  const { plans, entries } = useMemo(() => readAgenda(settings), [settings]),
    day = localDay();
  const rows = entries.filter((b) => b.date === day),
    next = rows.find((b) => !b.done);
  return (
    <button type="button" className="ag-today" onClick={onOpen}>
      <span className="ag-today-icon">
        <Icon name="agenda" size={22} />
      </span>
      <span>
        <strong>Agenda</strong>
        <small>
          {next
            ? next.start + "–" + next.end + " · " + next.title
            : rows.length
              ? "Todos los bloques de hoy completados"
              : plans.length
                ? "Ver mi planificación"
                : "Organizar mis días de estudio"}
        </small>
      </span>
      <Icon name="chevron" size={18} />
    </button>
  );
}
