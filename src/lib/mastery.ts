// Question status rules agreed in the site plan (section 05).
export type Status = "correct" | "wavering" | "wrong" | "mastered";

export const MASTERY_STREAK = 5;

export interface QState {
  status: Status | null; // null = never answered
  streak: number;
  lastStreakDate: string | null; // yyyy-MM-dd, local day of the last counted correct answer
  correctCount: number;
  wrongCount: number;
  masteredAt: string | null;
}

export const EMPTY_STATE: QState = {
  status: null,
  streak: 0,
  lastStreakDate: null,
  correctCount: 0,
  wrongCount: 0,
  masteredAt: null,
};

export interface Answer {
  correct: boolean; // a timed-out question is passed as correct: false
  guessed: boolean;
  date: string; // yyyy-MM-dd, the user's local day
}

export function applyAnswer(prev: QState, a: Answer): QState {
  if (!a.correct) {
    return {
      status: prev.correctCount > 0 || prev.status === "mastered" ? "wavering" : "wrong",
      streak: 0,
      lastStreakDate: null,
      correctCount: prev.correctCount,
      wrongCount: prev.wrongCount + 1,
      masteredAt: null,
    };
  }
  const correctCount = prev.correctCount + 1;
  if (prev.status === "mastered") return { ...prev, correctCount };
  // A guessed correct answer is recorded but never counts towards the streak;
  // several correct answers on the same day count once.
  const counts = !a.guessed && prev.lastStreakDate !== a.date;
  const streak = counts ? prev.streak + 1 : prev.streak;
  const mastered = streak >= MASTERY_STREAK;
  return {
    status: mastered ? "mastered" : prev.wrongCount > 0 ? "wavering" : "correct",
    streak,
    lastStreakDate: counts ? a.date : prev.lastStreakDate,
    correctCount,
    wrongCount: prev.wrongCount,
    masteredAt: mastered ? a.date : null,
  };
}

export const STATUS_LABEL: Record<Status, string> = {
  correct: "صحيح",
  wavering: "متذبذب",
  wrong: "خطأ",
  mastered: "متقن",
};
