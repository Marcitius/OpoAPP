import type { LearningMark } from "../../lib/memory/acquisition";
export default function LearningActions({
  onMark,
  busy,
}: {
  onMark: (mark: LearningMark) => void;
  busy?: boolean;
}) {
  return (
    <>
      <div
        className="learning-actions"
        role="group"
        aria-label="Estado de aprendizaje"
      >
        <button
          className="secondary-button"
          disabled={busy}
          onClick={() => onMark("learning")}
        >
          Aprendiendo
        </button>
        <button
          className="primary-button"
          disabled={busy}
          onClick={() => onMark("learned")}
        >
          Aprendida
        </button>
      </div>
      <small className="score-help">
        Aprendiendo: volver a practicar. Aprendida: terminar esta tarjeta por
        hoy. Sin nota.
      </small>
    </>
  );
}
