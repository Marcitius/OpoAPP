import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createCardSession,
  nextSessionCard,
  answerSession,
  skipSessionCard,
  sessionSummary,
  type CardSession,
} from "../lib/memory/session";
import { confirmationGap, failureGap } from "../lib/memory/reinforcement";
import { previewSessionQueue } from "../lib/memory/queuePreview";
import { gradeIndex, scoreRating, orderByGrade } from "../lib/memory/grades";
import { orderedDueCards } from "../lib/memory/performance";
import { suggestFocusedPractice } from "../lib/memory/recurrence";
import type { Card, Review, StudyMode } from "../lib/study/legacy";
const time = Date.parse("2026-11-25T10:00:00Z");
const cards = Array.from(
  { length: 69 },
  (_, i) =>
    ({
      id: String(i),
      type: "basic",
      dueAt: new Date(time - 1000).toISOString(),
      reviewCount: 1,
      lastReviewedAt: null,
    }) as Card,
);
const start = (deck: Card[], mode: StudyMode = "learn"): CardSession => ({
  ...createCardSession(deck, mode, "q", time),
  grading: "scores-v1",
});
const answer = (s: CardSession, id: string, score: number) =>
  answerSession(
    s,
    cards[+id],
    scoreRating(score),
    "r" + s.turn,
    time + s.turn,
    score,
  );
const next = (s: CardSession, deck: Card[] = cards) => {
  const n = nextSessionCard(s, deck, time + 1e10);
  return n.kind === "card" ? n.id : n.kind;
};
function history(
  cardId: string,
  day: number,
  session: number,
  step: number,
  score: number,
): Review {
  return {
    id: [cardId, day, session, step].join("-"),
    cardId,
    cardSessionId: "S" + session,
    reviewedAt: new Date(time + day * 864e5 + step * 1000).toISOString(),
    score,
    correct: score >= 5,
    rating: scoreRating(score),
    scoreKind: step ? "reinforcement" : "recall",
  };
}
test("Días distintos pesan más que una tarde, con límite por día; una recuperación al primer intento reduce prioridad", () => {
  const one = Array.from({ length: 12 }, (_, i) => history("0", 2, 3, i, 2.5));
  const many = [0, 1, 2].map((n) => history("1", n, n, 0, 2.5));
  const rows = [...one, ...many];
  const idx = gradeIndex(rows);
  assert.deepEqual(
    orderByGrade(cards.slice(0, 2), idx, "average", true).map((c) => c.id),
    ["1", "0"],
  );
  assert.deepEqual(
    orderByGrade(cards.slice(0, 2), idx).map((c) => c.id),
    ["0", "1"],
  );
  const weight = (r: Review[]) => gradeIndex(r).get("0")!.recurrence!.weight;
  assert.ok(weight(one) > weight(one.slice(0, 1)));
  assert.equal(weight(one), weight(one.slice(0, 3)));
  assert.equal(weight([...one, ...one]), weight(one));
  assert.equal(idx.get("0")!.average, 2.5);
  assert.equal(suggestFocusedPractice(idx.get("0")?.recurrence), false);
  assert.equal(suggestFocusedPractice(idx.get("1")?.recurrence), true);
  assert.equal(
    gradeIndex([...many, history("1", 2, 2, 2, 9.5)]).get("1")!.recurrence!
      .weight,
    idx.get("1")!.recurrence!.weight,
  );
  const recovered = gradeIndex([
    ...many,
    history("1", 3, 3, 0, 9.5),
    history("1", 4, 4, 0, 7.5),
  ]).get("1")!;
  assert.ok(recovered.recurrence!.weight < idx.get("0")!.recurrence!.weight);
  assert.equal(suggestFocusedPractice(recovered.recurrence), false);
});
test("Medianoche de Madrid, duplicados y prácticas sin una nota independiente", () => {
  const a = { ...history("0", 0, 0, 0, 3), reviewedAt: "2026-11-25T22:59:00Z" };
  const b = { ...history("0", 1, 0, 1, 3), reviewedAt: "2026-11-25T23:01:00Z" };
  const s = gradeIndex([
    b,
    a,
    b,
    { ...b, id: "guided", learningContext: "derived-guided" },
    { ...b, id: "check", score: 9, learningContext: "sufficient-check" },
  ]).get("0")!;
  const scored = gradeIndex([
    a,
    { ...b, cardSessionId: "independent", score: 5.5 },
    {
      ...b,
      id: "post-check",
      cardSessionId: "independent",
      reviewedAt: "2026-11-25T23:15:00Z",
      score: 9.5,
      learningContext: "sufficient-check",
    },
  ]).get("0")!;
  assert.equal(scored.average, 4.25);
  assert.equal(scored.latestRecall, 5.5);
  assert.equal(scored.recallCount, 2);
  assert.equal(s.recurrence!.failedDays, 2);
  assert.equal(s.recallCount, 1);
  assert.equal(s.average, 3);
});
test("Entre las vencidas se antepone la recurrente sin adelantar tarjetas futuras ni modificar el mazo", () => {
  const deck = [
    cards[0],
    cards[1],
    { ...cards[2], dueAt: new Date(time + 10000).toISOString() },
    { ...cards[3], reviewCount: 0 },
  ];
  const rs = [
    history("0", 0, 0, 0, 2.5),
    history("1", 0, 0, 0, 2.5),
    history("1", 1, 1, 0, 2.5),
    history("2", 0, 0, 0, 1),
  ];
  const before = JSON.stringify(deck);
  assert.deepEqual(
    orderedDueCards(
      deck,
      rs,
      { samples: 0, calibration: 1 },
      new Date(time),
      gradeIndex(rs),
    ).map((c) => c.id),
    ["1", "0"],
  );
  assert.equal(JSON.stringify(deck), before);
});
test("Suficiente sigue aprobada: una sola comprobación a distancia doble, incluso al reabrir", () => {
  for (const size of [10, 17, 40, 69]) {
    const d = cards.slice(0, size);
    let s = answer(start(d), "0", 5.5);
    assert.equal(sessionSummary(s).remembered, 1);
    let seen = 0,
      checks = 0;
    while (true) {
      s = JSON.parse(JSON.stringify(s));
      const id = next(s, d);
      if (id === "complete") break;
      if (id === "0") {
        assert.equal(seen, confirmationGap(size));
        checks++;
      } else seen++;
      s = answer(s, id, id === "0" ? 5.5 : 7.5);
      assert.ok(s.turn <= size + 1);
    }
    assert.equal(checks, Number(size > confirmationGap(size)));
    assert.equal(sessionSummary(s).weak, 0);
  }
});
test("No se fuerza la comprobación al final, ni por esperar, ni pasando otras tarjetas; pasar la comprobación conserva el aprobado", () => {
  const d = cards.slice(0, 25);
  let s = start(d);
  for (let n = 0; n < 12; n++) s = answer(s, String(n), 8);
  s = answer(s, "12", 5.5);
  for (let n = 13; n < 25; n++) s = skipSessionCard(s, String(n), time);
  assert.equal(next(s, d), "complete");
  assert.equal(sessionSummary(s).remembered, 13);
  let v = answer(start(d), "0", 5);
  for (let n = 1; n <= confirmationGap(d.length); n++)
    v = answer(v, String(n), 8);
  assert.equal(next(v, d), "0");
  v = skipSessionCard(v, "0", time);
  assert.equal(v.items[0].status, "remembered");
  assert.equal(v.items[0].confirmation, "done");
});
test("Un suspenso elegible va antes que la comprobación; fallarla entra en el circuito sin encadenarla", () => {
  const d = cards.slice(0, 29);
  let s = answer(start(d), "0", 5.5);
  for (let n = 1; n <= 16; n++) s = answer(s, String(n), n === 3 ? 2.5 : 7.5);
  assert.equal(next(s, d), "3");
  s = answer(s, "3", 9);
  for (let n = 17; n <= 19; n++) s = answer(s, String(n), 9);
  assert.equal(next(s, d), "0");
  assert.equal(previewSessionQueue(s, d, time, []).upcoming[0].id, "0");
  s = answer(s, "0", 2);
  assert.equal(s.items[0].status, "reinforce");
  assert.equal(s.items[0].gap, failureGap(d.length, 1));
  assert.equal(s.items[0].confirmation, "done");
  for (let n = 20; n <= 27; n++) {
    assert.notEqual(next(s, d), "0");
    s = answer(s, String(n), 8);
  }
  assert.equal(next(s, d), "0");
  s = answer(s, "0", 5.5);
  assert.equal(s.items[0].status, "remembered");
  assert.equal(s.items[0].confirmation, "done");
});
test("Los demás modos y los notables/sobresalientes en Aprender no adquieren comprobaciones", () => {
  for (const mode of [
    "learn",
    "all",
    "random",
    "weakest",
    "grades",
    "recommended",
  ] as StudyMode[]) {
    for (const score of mode === "learn" ? [7, 9.5] : [5, 6.99, 7, 9.5]) {
      const s = answer(start(cards, mode), "0", score);
      assert.equal(s.items[0].confirmation, undefined);
      assert.equal(s.items[0].status, "remembered");
    }
  }
});
