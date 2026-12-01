import type { CardSession, SessionItem } from "./session";
import { failureGap } from "./reinforcement";

export type LearningMark = "learning" | "learned";
export interface LearningEvent {
  cardId: string;
  turn: number;
  at: string;
  mark: LearningMark;
}

// Opt in at session creation. Never reinterpret an old scored session.
export function isAcquisition(s?: CardSession | null) {
  return (
    s?.mode === "learn" &&
    s.format !== "orthography" &&
    Array.isArray(s.learningEvents)
  );
}

export function nextLearningItem(s: CardSession, items: SessionItem[]) {
  const fresh = items.find((i) => i.status === "new");
  const turns = items
    .filter((i) => i.attempts)
    .map((i) => i.lastTurn)
    .sort((a, b) => b - a);
  const lastRepeat = s.lastReinforcementStep;
  if (fresh && lastRepeat !== undefined && !(turns[2] > lastRepeat))
    return fresh;
  let best: SessionItem | undefined;
  for (const i of items) {
    if (
      i.status !== "reinforce" ||
      (i.gap > 0 && (i.id === s.lastId || !(turns[i.gap - 1] > i.lastTurn)))
    )
      continue;
    if (!best || i.lastTurn < best.lastTurn) best = i;
  }
  return best ?? fresh;
}

export function markLearning(
  s: CardSession,
  id: string,
  mark: LearningMark,
  turn: number,
  now: number,
): CardSession {
  if (!isAcquisition(s) || s.turn !== turn) return s;
  const item = s.items.find((i) => i.id === id);
  if (!item || (item.status !== "new" && item.status !== "reinforce")) return s;
  const at = new Date(now).toISOString(),
    nextTurn = turn + 1;
  const gap = Math.max(
    3,
    Math.min(s.items.length - 1, failureGap(s.items.length, 1)),
  );
  return {
    ...s,
    turn: nextTurn,
    updatedAt: at,
    lastId: id,
    trail: [...(s.trail ?? []), id],
    ...(item.attempts ? { lastReinforcementStep: nextTurn } : {}),
    learningEvents: [
      ...s.learningEvents!,
      { cardId: id, turn: nextTurn, at, mark },
    ],
    items: s.items.map((i) =>
      i !== item
        ? i
        : {
            ...i,
            seen: true,
            attempts: i.attempts + 1,
            lastTurn: nextTurn,
            lastStep: nextTurn,
            gap: mark === "learning" ? gap : 0,
            status: mark === "learned" ? "remembered" : "reinforce",
            remembered: mark === "learned" ? 1 : 0,
          },
    ),
  };
}
