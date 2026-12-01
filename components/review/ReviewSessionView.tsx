"use client";
import LearningActions from "./LearningActions";
import type { LearningMark } from "../../lib/memory/acquisition";
import { memo, useState, type ReactNode } from "react";
import type { Card, Rating, WrittenAnswerResult } from "../../lib/study/legacy";
import {
  isMultipleChoiceCard,
  isMultipleAnswerTest,
  isWrittenCard,
  cardCorrectOptions,
} from "../../lib/study/legacy";
import { RichContent, plainRichText } from "../../app/RichTextEditor";
import { AnnotatedCardImage } from "../../app/CardImage";
import Icon from "../shared/Icon";
import { formatScore } from "../../lib/memory/grades";
import { selfReviewLabel } from "../../lib/cards/selfReview";
import ScorePicker from "./ScorePicker";
import BottomSheet from "../sheets/BottomSheet";
const CardContent = memo(RichContent);
export interface ReviewSessionProps {
  queueControl?: ReactNode;
  onNotes?: () => void;
  noteCount?: number;
  onDerive?: () => void;
  suggestPractice?: boolean;
  learnMode?: boolean;
  onLearningMark?: (mark:LearningMark)=>void;
  confirmationTurn?: boolean;
  exerciseReviewed?: boolean;
  onConnections?: () => void;
  onDelete?: () => void;
  onAcceptWritten?: () => void;
  queueOpen?: boolean;
  tableAttempt?: import("../../lib/tables/learning").TableAttempt | null;
  tablePercentage?: import("../../lib/tables/model").TablePercentage;
  onTableChange?: (
    attempt: import("../../lib/tables/learning").TableAttempt,
  ) => void;
  onTableGrade?: (
    evaluation: import("../../lib/tables/learning").TableEvaluation,
    selfAccepted?: boolean,
  ) => void;
  exercise?: ReactNode;
  controls?: ReactNode;
  exerciseLabel?: string;
  card: Card;
  folder: string;
  position: number;
  total: number;
  passedCount: number;
  weakCount: number;
  onFinish: () => void;
  continuous: boolean;
  doneCount: number;
  status: string;
  revealed: boolean;
  completed: boolean;
  unknown: boolean;
  selectedOption: number | null;
  selectedOptions: number[];
  writtenAnswer: string;
  writtenResult: WrittenAnswerResult | null;
  onExit: () => void;
  onReveal: () => void;
  onQuestion: () => void;
  onOption: (index: number) => void;
  onWritten: (text: string) => void;
  onCheckWritten: () => void;
  onRate: (score: number, result?: WrittenAnswerResult | null) => void;
  gradeHint: string;
  averageScore: number | null;
  latestScore: number | null;
  onNext: () => void;
  onPrevious: () => void;
  onUnknown: () => void;
  onSchedule: () => void;
  onSave: () => void;
  onEdit: () => void;
  onRemove?: () => void;
  collectionName?: string;
  savedCount: number;
  onImage: () => void;
  correct: boolean;
  busy?: boolean;
  canGoBack?: boolean;
}
export default function ReviewSessionView(props: ReviewSessionProps) {
  const [writtenAnswer, setWrittenAnswer] = useState(props.writtenAnswer);
  const [selectedOption, setSelectedOption] = useState(props.selectedOption);
  const [selectedOptions, setSelectedOptions] = useState(props.selectedOptions);
  const p = { ...props, writtenAnswer, selectedOption, selectedOptions };
  const [more, setMore] = useState(false);
  const written = isWrittenCard(p.card),
    choice = isMultipleChoiceCard(p.card),
    multi = isMultipleAnswerTest(p.card);
  const action = (fn: () => void) => {
    setMore(false);
    fn();
  };
  return (
    <div
      className={
        "review-overlay review-v11 immersion" +
        (p.queueOpen ? " session-queue-open" : "") +
        (p.card.type === "table" ? " review-table" : "")
      }
    >
      <header className="immersion-header">
        <button className="exit-session" onClick={p.onExit} disabled={p.busy}>
          <Icon name="back" size={20} />
          Salir
        </button>
        <span>
          {p.continuous ? (
            `${p.doneCount} repasos`
          ) : (
            <>
              {p.passedCount}
              <small>
                {" "}
                / {p.total} {p.onLearningMark ? "aprendidas" : "aprobadas"} · {p.position} vistas
              </small>
            </>
          )}
        </span>
        <small className="session-save" role="status">
          {p.status}
        </small>
      </header>
      <div className="session-progress-line">
        <i
          style={{
            width: `${p.continuous ? 100 : Math.min(100, Math.round((p.passedCount / Math.max(1, p.total)) * 100))}%`,
          }}
        />
      </div>
      <div
        className="review-stage"
        key={p.card.id + ":" + p.position + ":" + p.revealed}
      >
        <div className="review-context">
          {p.queueControl}
          <span>
            {p.folder}
            {p.onLearningMark ? <small>Aprendizaje sin nota</small> : <small className="recall-score">
              Media {formatScore(p.averageScore)} · Última{" "}
              {formatScore(p.latestScore)}
            </small>}
          </span>
          {p.weakCount > 0 && <small>{p.weakCount} por reforzar</small>}
          <button
            className="icon-button"
            aria-label="Opciones del repaso"
            onClick={() => setMore(true)}
          >
            <Icon name="more" />
          </button>
        </div>
        <button
          className="save-review-action"
          onClick={p.onSave}
          disabled={p.busy}
        >
          {p.savedCount
            ? `✓ Guardada en ${p.savedCount} colección${p.savedCount === 1 ? "" : "es"}`
            : "Guardar para repasar"}
        </button>
        {p.onRemove && (
          <button
            className="ux-link remove-review-action"
            disabled={p.busy}
            onClick={p.onRemove}
          >
            Quitar de «{p.collectionName}» y continuar
          </button>
        )}
        <div className="review-card-tools">
          {p.onNotes && (
            <button className="ux-link" disabled={p.busy} onClick={p.onNotes}>
              {p.noteCount ? `Notas · ${p.noteCount}` : "Añadir nota"}
            </button>
          )}
          {p.suggestPractice && (p.revealed || p.exerciseReviewed) && p.onDerive && (
            <button className="ux-link" disabled={p.busy} onClick={p.onDerive}>Practicar solo la parte que olvido</button>
          )}
          {p.onConnections && (
            <button
              className="ux-link"
              disabled={p.busy}
              onClick={p.onConnections}
            >
              Tarjetas relacionadas
            </button>
          )}
        </div>
        <article
          className={`review-question ${p.revealed ? "answer-side" : "question-side"}`}
        >
          <span className="ux-label">
            {p.confirmationTurn && "Comprobación de Suficiente · "}
            {p.exerciseLabel ??
              (p.revealed
                ? written
                  ? "CORRECCIÓN"
                  : "RESPUESTA"
                : written
                  ? "RESPUESTA ESCRITA"
                  : choice
                    ? multi
                      ? "TEST · VARIAS RESPUESTAS"
                      : "ELIGE UNA RESPUESTA"
                    : "RECUERDA")}
          </span>
          <CardContent html={p.card.front} className="review-prompt" />
          {p.exercise !== undefined ? (
            p.exercise
          ) : (
            <>
              {!p.revealed && written && (
                <label className="written-entry">
                  <span className="sr-only">Tu respuesta</span>
                  <textarea
                    value={p.writtenAnswer}
                    onChange={(e) => {
                      setWrittenAnswer(e.target.value);
                      p.onWritten(e.target.value);
                    }}
                    placeholder="Escribe tu respuesta…"
                    rows={5}
                  />
                </label>
              )}
              {!p.revealed && choice && (
                <div className="review-options">
                  {p.card.options.map((option, index) => {
                    const selected = multi
                      ? p.selectedOptions.includes(index)
                      : p.selectedOption === index;
                    return (
                      <button
                        key={index}
                        className={selected ? "selected" : ""}
                        aria-pressed={selected}
                        onClick={() => {
                          if (multi)
                            setSelectedOptions((values) =>
                              values.includes(index)
                                ? values.filter((v) => v !== index)
                                : [...values, index],
                            );
                          else setSelectedOption(index);
                          p.onOption(index);
                        }}
                      >
                        <span>
                          {multi
                            ? selected
                              ? "✓"
                              : "○"
                            : String.fromCharCode(65 + index)}
                        </span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {p.revealed && (
                <div className="review-answer">
                  {written && p.writtenResult ? (
                    <>
                      <div
                        className={`written-result-summary ${p.writtenResult.rating}`}
                      >
                        <strong>{p.writtenResult.accuracy}%</strong>
                        <span>
                          {p.unknown
                            ? "No recordada"
                            : "De la respuesta esperada"}
                        </span>
                      </div>
                      {p.writtenAnswer && (
                        <details className="review-detail">
                          <summary>Tu respuesta</summary>
                          <p>{p.writtenAnswer}</p>
                        </details>
                      )}
                      <div className="written-criteria-list">
                        {p.writtenResult.criteria.map((c) => (
                          <div
                            className={c.cumplido ? "ok" : "miss"}
                            key={c.id}
                          >
                            <span>{c.cumplido ? "✓" : "×"}</span>
                            <div>
                              <strong>{c.esperado}</strong>
                              <small>
                                {Math.round(c.conseguido * 10) / 10} /{" "}
                                {c.puntos} puntos
                              </small>
                            </div>
                          </div>
                        ))}
                      </div>
                      {!p.completed &&
                        !p.onLearningMark && p.onAcceptWritten &&
                        !!p.writtenAnswer.trim() && (
                          <div className="self-review-action">
                            <button
                              className="secondary-button full"
                              disabled={p.busy}
                              onClick={p.onAcceptWritten}
                            >
                              {selfReviewLabel}
                            </button>
                            <small>
                              Guarda 10/10 como revisión manual y continúa. La
                              corrección automática se conserva en el informe.
                            </small>
                          </div>
                        )}
                      {plainRichText(p.card.back) && (
                        <details className="review-detail">
                          <summary>Respuesta modelo</summary>
                          <CardContent html={p.card.back} />
                        </details>
                      )}
                    </>
                  ) : (
                    <>
                      {choice && (
                        <>
                          <p
                            className={`choice-feedback ${p.correct ? "correct" : "incorrect"}`}
                          >
                            {p.correct ? "✓ Correcto" : "Repásala una vez más"}
                          </p>
                          <div className="choice-solution">
                            {cardCorrectOptions(p.card).map((i) => (
                              <p key={i}>
                                <strong>{String.fromCharCode(65 + i)}.</strong>{" "}
                                {p.card.options[i]}
                              </p>
                            ))}
                          </div>
                        </>
                      )}
                      {plainRichText(p.card.back) && (
                        <CardContent
                          html={p.card.back}
                          className="review-answer-text"
                        />
                      )}
                      {p.card.attachment && (
                        <AnnotatedCardImage
                          attachment={p.card.attachment}
                          onOpen={p.onImage}
                        />
                      )}
                      <button className="ux-link" onClick={p.onQuestion}>
                        Ver pregunta
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </article>
      </div>
      <footer className="review-controls" aria-busy={p.busy}>
        {p.controls ??
          (!p.revealed && !p.completed ? (
            <>
              <button
                className="primary-button full"
                disabled={
                  p.busy ||
                  (written
                    ? !p.writtenAnswer.trim()
                    : choice
                      ? multi
                        ? p.selectedOptions.length === 0
                        : p.selectedOption === null
                      : false)
                }
                onClick={written ? p.onCheckWritten : p.onReveal}
              >
                {written
                  ? "Comprobar respuesta"
                  : choice
                    ? "Comprobar"
                    : "Mostrar respuesta"}
              </button>
              <div className="review-secondary-actions">
                {(!p.onLearningMark || written || choice) && <button disabled={p.busy} onClick={p.onLearningMark ? p.onReveal : p.onUnknown}>
                  {p.onLearningMark ? "Ver solución" : "No me la sé"}
                </button>}
                <button disabled={p.busy} onClick={p.onNext}>
                  Pasar <Icon name="arrow" size={15} />
                </button>
              </div>
            </>
          ) : p.completed ? (
            <button
              className="primary-button full"
              disabled={p.busy}
              onClick={p.onNext}
            >
              Continuar <Icon name="arrow" size={18} />
            </button>
          ) : p.onLearningMark ? (
            <LearningActions onMark={p.onLearningMark} busy={p.busy}/>
          ) : (
            <ScorePicker
              learnMode={p.learnMode}
              disabled={p.busy}
              incorrect={choice && !p.correct}
              hint={p.gradeHint}
              onScore={(score) => p.onRate(score, p.writtenResult)}
            />
          ))}
      </footer>
      {more && (
        <BottomSheet title="En este repaso" onClose={() => setMore(false)}>
          <button
            className="sheet-action"
            disabled={p.busy}
            onClick={() => action(p.onFinish)}
          >
            Finalizar sesión
          </button>
          <button
            className="sheet-action"
            disabled={p.busy}
            onClick={() => action(p.onEdit)}
          >
            Editar tarjeta
          </button>
          {p.onDerive && (
            <button
              className="sheet-action"
              disabled={p.busy}
              onClick={() => action(p.onDerive!)}
            >
              Crear tarjeta derivada
            </button>
          )}
          {p.onNotes && (
            <button
              className="sheet-action"
              disabled={p.busy}
              onClick={() => action(p.onNotes!)}
            >
              Notas de la tarjeta
            </button>
          )}
          {p.onDelete && (
            <button
              className="sheet-action danger-text"
              disabled={p.busy}
              onClick={() => action(p.onDelete!)}
            >
              Eliminar tarjeta
            </button>
          )}
          {p.onRemove && (
            <button
              className="sheet-action"
              disabled={p.busy}
              onClick={() => action(p.onRemove!)}
            >
              Quitar de «{p.collectionName}» y continuar
            </button>
          )}

          <button
            className="sheet-action"
            disabled={p.busy || !p.canGoBack}
            onClick={() => action(p.onPrevious)}
          >
            Volver a la tarjeta anterior
          </button>
          <button className="sheet-action" onClick={() => action(p.onSchedule)}>
            Añadir repaso de temario o nota
          </button>
          <button className="sheet-action" onClick={() => action(p.onNext)}>
            Pasar esta tarjeta
          </button>
          <button className="sheet-action" onClick={() => action(p.onExit)}>
            Salir y continuar después
          </button>
        </BottomSheet>
      )}
    </div>
  );
}
