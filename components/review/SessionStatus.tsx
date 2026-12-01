import type { CardSession } from "../../lib/memory/session";
import type { ReactNode } from "react";
import { sessionSummary } from "../../lib/memory/session";
import Icon from "../shared/Icon";
export default function SessionStatus({
  session,
  readyAt,
  now,
  onClose,
  onFinish,
  onRetry,
  busy,
  queueControl,
  queueOpen,
}: {
  session: CardSession;
  readyAt?: number;
  now: number;
  onClose: () => void;
  onFinish: () => void;
  onRetry?: () => void;
  busy?: boolean;
  queueControl?: ReactNode;
  queueOpen?: boolean;
}) {
  const summary = sessionSummary(session),
    seconds = Math.max(1, Math.ceil(((readyAt ?? now) - now) / 1000));
  return (
    <div
      className={`review-overlay immersion session-result-v12 ${queueOpen ? "session-queue-open" : ""}`}
    >
      <header className="immersion-header">
        <button disabled={busy} className="exit-session" onClick={onClose}>
          <Icon name="back" size={20} />
          Salir
        </button>
        <small>{busy ? "Guardando…" : "Progreso guardado"}</small>
        {queueControl}
      </header>
      <div className="session-result-content">
        <span className="completion-mark">
          <Icon name={readyAt ? "review" : "check"} size={34} />
        </span>
        <span className="ux-label">
          {readyAt
            ? "DALE UN POCO DE ESPACIO"
            : summary.weak + summary.skipped > 0
              ? "VUELTA TERMINADA · QUEDAN PENDIENTES"
              : "VUELTA COMPLETADA"}
        </span>
        <h2>
          {readyAt ? "El refuerzo está preparado." : "Un paso más cerca."}
        </h2>
        <p>
          {session.learningEvents ? (summary.weak + summary.skipped ? "Quedan tarjetas por aprender. Puedes darles otra vuelta ahora o guardar la sesión para más tarde." : "Has marcado todas como aprendidas. En Repasar podrás comprobar qué recuerdas y poner nota.") : readyAt
            ? "Has terminado esta vuelta. Dejamos algo de tiempo antes de volver a preguntarte lo que necesita refuerzo."
            : summary.weak + summary.skipped > 0
              ? session.grading === "scores-v1" &&
                session.format !== "orthography"
                ? "Tus pendientes están guardadas. Una tarjeta queda para otra vuelta si falta espacio para repetirla o si ya la has suspendido tres veces. Puedes conservar la sesión o intentar las pendientes ahora."
                : "Hay tarjetas por reforzar en un próximo repaso. Tus respuestas y próximos repasos están guardados."
              : "Has recordado las tarjetas de esta sesión. Tus próximos repasos están guardados."}
        </p>
        <div className="session-result-counts">
          <div>
            <strong>{summary.seen}</strong>
            <span>Estudiadas</span>
          </div>
          <div>
            <strong>{summary.remembered}</strong>
            <span>{session.learningEvents ? "Aprendidas" : "Recordadas"}</span>
          </div>
          <div>
            <strong>{summary.weak + summary.skipped}</strong>
            <span>{session.learningEvents ? "Pendientes" : "A reforzar"}</span>
          </div>
        </div>
        {readyAt ? (
          <>
            <p className="session-wait-time" role="status">
              Próxima tarjeta en{" "}
              {seconds < 60 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`}
            </p>
            <button
              disabled={busy}
              className="primary-button full"
              onClick={onClose}
            >
              Salir y continuar después
            </button>
            <small>
              Si sigues aquí, aparecerá automáticamente cuando esté lista.
            </small>
          </>
        ) : (
          <>
            {onRetry && summary.weak + summary.skipped > 0 && (
              <button
                disabled={busy}
                className="primary-button full"
                onClick={onRetry}
              >
                Volver a intentar pendientes
              </button>
            )}
            <button
              disabled={busy}
              className="primary-button full"
              onClick={onFinish}
            >
              Finalizar sesión
            </button>
            <button
              disabled={busy}
              className="secondary-button full"
              onClick={onClose}
            >
              Salir y conservar sesión
            </button>
            <small>
              La sesión se conserva hasta que pulses Finalizar. Tus respuestas
              permanecen en el historial.
            </small>
          </>
        )}
      </div>
    </div>
  );
}
