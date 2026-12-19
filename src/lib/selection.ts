import type { Status } from "./mastery";

export function shuffle<T>(list: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

const PRIORITY: (Status | null)[] = [null, "wrong", "wavering", "correct", "mastered"];

/** Picks questions for a segment test: unseen first, then wrong, wavering, correct, mastered. */
export function pickQuestions<T extends { status: Status | null }>(
  candidates: readonly T[],
  count: number,
  hideMastered: boolean,
  rng: () => number = Math.random,
): T[] {
  const pool = hideMastered ? candidates.filter((c) => c.status !== "mastered") : candidates;
  const ordered = PRIORITY.flatMap((p) =>
    shuffle(
      pool.filter((c) => c.status === p),
      rng,
    ),
  );
  return shuffle(ordered.slice(0, Math.max(0, count)), rng);
}

export interface RuleSignals {
  starred: boolean;
  wrong: number; // total wrong answers on the rule's questions
  wavering: number; // questions currently wavering
  avgMs: number; // average solving time
}

/** Important rules first (star, then errors, then wavering, then slowness); the rest shuffled. */
export function rankRules<T extends { id: string }>(
  rules: readonly T[],
  signals: (id: string) => RuleSignals,
  rng: () => number = Math.random,
): T[] {
  const important = rules.filter((r) => {
    const s = signals(r.id);
    return s.starred || s.wrong > 0 || s.wavering > 0;
  });
  const rest = rules.filter((r) => !important.includes(r));
  important.sort((x, y) => {
    const a = signals(x.id);
    const b = signals(y.id);
    return (
      Number(b.starred) - Number(a.starred) ||
      b.wrong - a.wrong ||
      b.wavering - a.wavering ||
      b.avgMs - a.avgMs
    );
  });
  return [...important, ...shuffle(rest, rng)];
}
