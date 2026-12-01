import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createCardSession,
  nextSessionCard,
  answerSession,
  retryPendingSession,
  skipSessionCard,
} from "../lib/memory/session";
import { markLearning, isAcquisition } from "../lib/memory/acquisition";
import { previewSessionQueue } from "../lib/memory/queuePreview";
import { closeCardSession, storeCardSession } from "../lib/memory/checkpoint";
import { emptyState } from "../lib/data/models";
import { dailyReport } from "../lib/reports/daily";
import type { Card, AppState } from "../lib/study/legacy";
const time = Date.parse("2026-12-01T10:00:00Z");
const cards = Array.from(
  { length: 69 },
  (_, i) => ({ id: String(i), front: "Pregunta " + i }) as Card,
);
function fresh(n: number) {
  return {
    ...createCardSession(cards.slice(0, n), "learn", "study", time),
    learningEvents: [],
    grading: "scores-v1" as const,
  };
}
test("Una tarjeta aprendiendo vuelve tras 14 distintas en un mazo de 69. Una aprendida termina sin nota", () => {
  let s = markLearning(fresh(69), "0", "learning", 0, time);
  for (let i = 1; i <= 14; i++) {
    assert.deepEqual(nextSessionCard(s, cards, time + 10 ** 8), {
      kind: "card",
      id: String(i),
    });
    s = markLearning(s, String(i), "learned", s.turn, time + i);
  }
  assert.deepEqual(
    nextSessionCard(JSON.parse(JSON.stringify(s)), cards, time),
    { kind: "card", id: "0" },
  );
  assert.equal(previewSessionQueue(s, cards, time).upcoming[0].id, "0");
  const next = markLearning(s, "0", "learned", s.turn, time + 100);
  assert.equal(markLearning(next, "0", "learning", s.turn, time + 150), next);
  assert.equal(next.history.length, 0);
  assert.equal(next.items[0].lastScore, undefined);
  assert.ok(!next.items.some((i) => i.failures));
  assert.equal(next.learningEvents?.length, 16);
});
test("Una pausa o pasar tarjetas no acorta la espera; una sola pendiente se puede practicar por elección", () => {
  let s = markLearning(fresh(3), "0", "learning", 0, time);
  s = skipSessionCard(s, "1", time);
  s = skipSessionCard(s, "2", time);
  assert.equal(nextSessionCard(s, cards, time + 5 * 864e5).kind, "complete");
  const small = markLearning(fresh(1), "0", "learning", 0, time);
  assert.equal(
    nextSessionCard(retryPendingSession(small, time + 1), cards, time + 1).kind,
    "card",
  );
});
test("La política nueva no reinterpreta sesiones previas, otras modalidades ni Ortografía", () => {
  const s = fresh(20);
  for (const other of [
    { ...s, learningEvents: undefined },
    { ...s, mode: "recommended" as const },
    { ...s, format: "orthography" as const },
  ]) {
    assert.ok(!isAcquisition(other));
    assert.equal(markLearning(other, "0", "learned", 0, time), other);
  }
  assert.equal(answerSession(s, cards[0], "again", "x", time, 1), s);
});
test("El informe separa aprender y repasar antes y después del cierre y corta por la medianoche local", () => {
  let s = markLearning(fresh(3), "0", "learning", 0, time);
  s = markLearning(
    s,
    "1",
    "learned",
    s.turn,
    Date.parse("2026-12-01T23:10:00Z"),
  );
  const state = {
    ...emptyState(),
    cards,
    settings: storeCardSession({} as AppState["settings"], s, true),
  } as AppState;
  for (const v of [state, closeCardSession(state, s.id, time + 864e5)]) {
    for (const [date, id] of [
      ["2026-12-01", "0"],
      ["2026-12-02", "1"],
    ]) {
      const r = dailyReport(v, date, "Europe/Madrid");
      assert.equal(r.attempts.length, 0);
      assert.equal(r.summary.learningActions, 1);
      assert.equal(r.learningActivity[0].cardId, id);
    }
  }
});
