"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
  useId,
} from "react";
import Icon from "../shared/Icon";
import { dayName, localDay } from "../../lib/agenda/model";
import {
  monthGrid,
  monthName,
  shiftDay,
  shiftMonth,
  weekdayIndex,
} from "../../lib/agenda/calendar";

export default function DayCalendar({
  value,
  dates,
  onChange,
}: {
  value: string;
  dates: string[];
  onChange: (date: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [cursor, setCursor] = useState(value);
  const trigger = useRef<HTMLButtonElement>(null),
    root = useRef<HTMLDivElement>(null),
    focusDay = useRef(false);
  const id = useId(),
    marked = useMemo(() => new Set(dates), [dates]),
    today = localDay();
  function close(restore: boolean) {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  function choose(date: string) {
    onChange(date);
    close(true);
  }
  useLayoutEffect(() => {
    if (open && focusDay.current) {
      focusDay.current = false;
      root.current
        ?.querySelector<HTMLButtonElement>('[data-date="' + cursor + '"]')
        ?.focus({ preventScroll: true });
    }
  }, [cursor, open]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const cells = monthGrid(cursor);
  return (
    <div
      ref={root}
      className="ag-calendar"
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget as Node)
        )
          setOpen(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close(true);
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="ag-cal-trigger"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={"Día del plan: " + dayName(value, true)}
        onClick={() => {
          if (open) {
            close(false);
            return;
          }
          setCursor(value);
          focusDay.current = true;
          setOpen(true);
        }}
      >
        <Icon name="agenda" size={18} />
        <span>{dayName(value, true)}</span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div
          id={id}
          role="group"
          aria-label="Calendario del plan"
          className="ag-cal-panel"
        >
          <div className="ag-cal-month">
            <button
              type="button"
              aria-label="Mes anterior"
              disabled={cursor.startsWith("0000-01")}
              onClick={() => setCursor(shiftMonth(cursor, -1))}
            >
              <Icon name="back" size={18} />
            </button>
            <strong aria-live="polite">{monthName(cursor)}</strong>
            <button
              type="button"
              aria-label="Mes siguiente"
              disabled={cursor.startsWith("9999-12")}
              onClick={() => setCursor(shiftMonth(cursor, 1))}
            >
              <Icon name="chevron" size={18} />
            </button>
          </div>
          <div className="ag-cal-grid">
            {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((x) => (
              <span key={x} className="ag-cal-weekday" aria-hidden="true">
                {x}
              </span>
            ))}
            {cells.map((d, i) =>
              d ? (
                <button
                  type="button"
                  key={d}
                  data-date={d}
                  data-marked={marked.has(d) || undefined}
                  aria-label={
                    dayName(d, true) + (marked.has(d) ? ", con bloques" : "")
                  }
                  aria-current={d === today ? "date" : undefined}
                  aria-pressed={d === value}
                  tabIndex={d === cursor ? 0 : -1}
                  onClick={() => choose(d)}
                  onKeyDown={(e) => {
                    const keys: Record<string, () => string> = {
                      ArrowLeft: () => shiftDay(d, -1),
                      ArrowRight: () => shiftDay(d, 1),
                      ArrowUp: () => shiftDay(d, -7),
                      ArrowDown: () => shiftDay(d, 7),
                      Home: () => shiftDay(d, -weekdayIndex(d)),
                      End: () => shiftDay(d, 6 - weekdayIndex(d)),
                      PageUp: () => shiftMonth(d, -1),
                      PageDown: () => shiftMonth(d, 1),
                    };
                    if (!Object.hasOwn(keys, e.key)) return;
                    e.preventDefault();
                    const next = keys[e.key]();
                    if (d !== next) {
                      focusDay.current = true;
                      setCursor(next);
                    }
                  }}
                >
                  {Number(d.slice(8))}
                </button>
              ) : (
                <span aria-hidden="true" key={"empty" + i} />
              ),
            )}
          </div>
          <div className="ag-cal-foot">
            <small>
              <i aria-hidden="true" /> Con bloques
            </small>
            <button type="button" onClick={() => choose(today)}>
              Ir a hoy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
