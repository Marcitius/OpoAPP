import { useRef, useState } from "react";
import BottomSheet from "../sheets/BottomSheet";
import {
  agendaImportPrompt,
  parseAgenda,
  type Draft,
} from "../../lib/agenda/model";
import DaySchedule from "./DaySchedule";
export default function AgendaImport({
  onClose,
  onImport,
  busy,
}: {
  onClose: () => void;
  onImport: (draft: Draft) => Promise<void>;
  busy: boolean;
}) {
  const [raw, setRaw] = useState(""),
    [draft, setDraft] = useState<Draft | null>(null),
    [day, setDay] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false),
    [fallback, setFallback] = useState(false);
  const importPrompt = agendaImportPrompt();
  const file = useRef<HTMLInputElement>(null);
  function preview(s: string) {
    try {
      const d = parseAgenda(s);
      setDraft(d);
      setDay(d.blocks[0].date);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <BottomSheet
      title={draft ? "Vista previa del plan" : "Importar agenda"}
      onClose={onClose}
      dismissible={!busy}
      className="ag-sheet"
      fullScreen
    >
      {draft ? (
        <>
          <p className="ag-kicker">ANTES DE GUARDAR</p>
          <h3>{draft.title}</h3>
          <p className="ag-help">
            {new Set(draft.blocks.map((b) => b.date)).size} días ·{" "}
            {draft.blocks.length} bloques. Tu agenda actual se conserva.
          </p>
          <DaySchedule
            entries={draft.blocks}
            dates={[...new Set(draft.blocks.map((b) => b.date))]}
            day={day}
            onDay={setDay}
          />
          {draft.note && <p className="ag-note">{draft.note}</p>}
          <button
            type="button"
            className="primary-button full"
            disabled={busy}
            onClick={async () => {
              try {
                await onImport(draft);
              } catch {
                setError(
                  "No se pudo guardar el plan. Puedes volver a intentarlo.",
                );
              }
            }}
          >
            Guardar plan
          </button>
          <button
            type="button"
            className="ux-link"
            disabled={busy}
            onClick={() => setDraft(null)}
          >
            Volver a editar el JSON
          </button>
        </>
      ) : (
        <>
          <p className="ag-help">
            Si ya tienes un plan en ChatGPT, copia estas instrucciones en esa
            conversación. Copia el bloque de código JSON que te devuelva y
            pégalo aquí, o abre su archivo JSON.
          </p>
          <button
            type="button"
            className="secondary-button full"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(importPrompt);
                setCopied(true);
              } catch {
                setFallback(true);
              }
            }}
          >
            {copied
              ? "Instrucciones copiadas"
              : "Copiar instrucciones para ChatGPT"}
          </button>
          {fallback && (
            <label>
              Instrucciones para copiar
              <textarea readOnly value={importPrompt} />
            </label>
          )}
          <label>
            Plan en JSON
            <textarea
              rows={8}
              spellCheck={false}
              value={raw}
              onChange={(e) => {
                setRaw(e.target.value);
                setError("");
              }}
              placeholder="Pega el bloque JSON de ChatGPT…"
            />
          </label>
          <input
            ref={file}
            hidden
            type="file"
            accept=".json,application/json,text/plain"
            aria-label="Archivo de agenda"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > 1048576) {
                setError("El archivo supera 1 MB.");
                return;
              }
              try {
                const s = await f.text();
                setRaw(s);
                preview(s);
              } catch {
                setError("No se ha podido abrir el archivo.");
              }
            }}
          />
          <div className="ag-import-actions">
            <button
              type="button"
              className="ux-link"
              onClick={() => file.current?.click()}
            >
              Abrir archivo JSON
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={!raw.trim()}
              onClick={() => preview(raw)}
            >
              Previsualizar
            </button>
          </div>
        </>
      )}
      {error && (
        <p className="ag-error" role="alert">
          {error}
        </p>
      )}
    </BottomSheet>
  );
}
