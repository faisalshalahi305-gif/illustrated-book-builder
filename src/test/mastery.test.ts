import { describe, expect, it } from "vitest";
import { applyAnswer, EMPTY_STATE, type QState } from "@/lib/mastery";
import { pickQuestions, rankRules } from "@/lib/selection";

const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;
const run = (answers: [boolean, boolean, number][], start: QState = EMPTY_STATE) =>
  answers.reduce((s, [correct, guessed, d]) => applyAnswer(s, { correct, guessed, date: day(d) }), start);

describe("mastery rules", () => {
  it("masters a question after 5 consecutive correct answers on 5 different days", () => {
    const four = run([[true, false, 1], [true, false, 2], [true, false, 3], [true, false, 4]]);
    expect(four.status).toBe("correct");
    expect(run([[true, false, 5]], four).status).toBe("mastered");
  });

  it("counts several correct answers on the same day once", () => {
    const s = run([[true, false, 1], [true, false, 1], [true, false, 1], [true, false, 1], [true, false, 1]]);
    expect(s.streak).toBe(1);
    expect(s.status).toBe("correct");
  });

  it("does not count a guessed correct answer towards mastery", () => {
    const s = run([[true, false, 1], [true, false, 2], [true, false, 3], [true, false, 4], [true, true, 5]]);
    expect(s.streak).toBe(4);
    expect(s.status).toBe("correct");
  });

  it("resets the streak on a wrong answer and marks the question wavering", () => {
    const s = run([[true, false, 1], [true, false, 2], [false, false, 3]]);
    expect(s).toMatchObject({ status: "wavering", streak: 0 });
    expect(run([[true, false, 4]], s)).toMatchObject({ status: "wavering", streak: 1 });
  });

  it("keeps a question wrong while every answer is wrong", () => {
    expect(run([[false, false, 1], [false, false, 2]]).status).toBe("wrong");
  });

  it("returns a mastered question to wavering after a mistake", () => {
    const mastered = run([1, 2, 3, 4, 5].map((d) => [true, false, d] as [boolean, boolean, number]));
    expect(mastered.status).toBe("mastered");
    expect(run([[false, false, 6]], mastered)).toMatchObject({ status: "wavering", streak: 0, masteredAt: null });
  });
});

describe("test question selection", () => {
  const pool = [
    { id: "m", status: "mastered" as const },
    { id: "c", status: "correct" as const },
    { id: "w", status: "wrong" as const },
    { id: "n", status: null },
  ];
  it("hides mastered questions when asked", () => {
    expect(pickQuestions(pool, 10, true).map((q) => q.id).sort()).toEqual(["c", "n", "w"]);
  });
  it("prefers unseen then wrong questions", () => {
    expect(pickQuestions(pool, 2, false).map((q) => q.id).sort()).toEqual(["n", "w"]);
  });
});

describe("rule order before a test", () => {
  it("puts starred, then most wrong, then most wavering, then slowest first", () => {
    const sig = {
      a: { starred: false, wrong: 3, wavering: 0, avgMs: 0 },
      b: { starred: true, wrong: 0, wavering: 0, avgMs: 0 },
      c: { starred: false, wrong: 3, wavering: 2, avgMs: 0 },
      d: { starred: false, wrong: 0, wavering: 0, avgMs: 9000 },
      e: { starred: false, wrong: 3, wavering: 2, avgMs: 5000 },
    };
    const rules = (Object.keys(sig) as (keyof typeof sig)[]).map((id) => ({ id }));
    const ranked = rankRules(rules, (id) => sig[id as keyof typeof sig]).map((r) => r.id);
    expect(ranked).toEqual(["b", "e", "c", "a", "d"]);
  });
});
