import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { localDate } from "./dates";
import { applyAnswer, EMPTY_STATE, type QState, type Status } from "./mastery";
import { shuffle } from "./selection";

export type Rule = Pick<Tables<"rules">, "id" | "number" | "lesson_id" | "title" | "body" | "image_url">;
export type Segment = Tables<"segments">;
export type StateRow = Tables<"question_states">;
export type SessionRow = Tables<"sessions">;
export type QuestionFull = Pick<
  Tables<"questions">,
  "id" | "rule_id" | "stem" | "image_url" | "correct_index" | "hint" | "solution"
> & { choices: string[] };
export type ItemRow = Tables<"session_items"> & { question: QuestionFull };

export const CHAPTER = 1;

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
async function fetchAll<T>(page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const size = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < size) return out;
  }
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const overviewQuery = queryOptions({
  queryKey: ["overview"],
  queryFn: async () => {
    const [lessons, rules, questions, states, segments, openSessions] = await Promise.all([
      supabase.from("lessons").select("id, position, title").eq("chapter", CHAPTER).order("position").then(must),
      supabase
        .from("rules")
        .select("id, number, lesson_id, title, body, image_url")
        .eq("chapter", CHAPTER)
        .order("number")
        .then(must),
      fetchAll((from, to) =>
        supabase.from("questions").select("id, rule_id").eq("source", "book").order("id").range(from, to),
      ),
      fetchAll((from, to) => supabase.from("question_states").select("*").order("question_id").range(from, to)),
      supabase.from("segments").select("*").eq("chapter", CHAPTER).order("created_at").then(must),
      supabase
        .from("sessions")
        .select("id, kind, segment_id, status, created_at")
        .neq("status", "done")
        .order("created_at", { ascending: false })
        .then(must),
    ]);
    return { lessons, rules, questions, states, segments, openSessions };
  },
});
export type Overview = Awaited<ReturnType<NonNullable<(typeof overviewQuery)["queryFn"]>>>;

export function segmentRules(rules: Rule[], seg: Pick<Segment, "from_rule" | "to_rule">): Rule[] {
  return rules.filter((r) => r.number >= seg.from_rule && r.number <= seg.to_rule);
}

export interface Stats {
  total: number;
  solved: number;
  correct: number;
  wavering: number;
  wrong: number;
  mastered: number;
}

export function statsFor(questionIds: string[], states: Map<string, StateRow>): Stats {
  const s: Stats = { total: questionIds.length, solved: 0, correct: 0, wavering: 0, wrong: 0, mastered: 0 };
  for (const id of questionIds) {
    const st = states.get(id);
    if (!st) continue;
    s.solved++;
    s[st.status as Status]++;
  }
  return s;
}

export function segmentQuestionIds(o: Overview, seg: Segment): string[] {
  const ruleIds = new Set(segmentRules(o.rules, seg).map((r) => r.id));
  return o.questions.filter((q) => ruleIds.has(q.rule_id)).map((q) => q.id);
}

export const stateMap = (states: StateRow[]) => new Map(states.map((s) => [s.question_id, s]));

export const percent = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 100));

export const segmentDetailQuery = (segmentId: string) =>
  queryOptions({
    queryKey: ["segment", segmentId],
    queryFn: async () => {
      const sessions = must(
        await supabase
          .from("sessions")
          .select("id, status, local_date, created_at, timing_mode, session_items(count)")
          .eq("segment_id", segmentId)
          .order("created_at", { ascending: false }),
      );
      return { sessions };
    },
  });

export const questionStemsQuery = (ruleIds: string[]) =>
  queryOptions({
    queryKey: ["stems", ruleIds],
    queryFn: () =>
      ruleIds.length === 0
        ? Promise.resolve([])
        : fetchAll((from, to) =>
            supabase
              .from("questions")
              .select("id, rule_id, stem")
              .eq("source", "book")
              .in("rule_id", ruleIds)
              .order("id")
              .range(from, to),
          ),
  });

export const sessionQuery = (sessionId: string) =>
  queryOptions({
    queryKey: ["session", sessionId],
    queryFn: async () => {
      const res = await supabase.from("sessions").select("*").eq("id", sessionId).maybeSingle();
      if (res.error) throw new Error(res.error.message);
      const session: SessionRow | null = res.data;
      if (!session) return null;
      const items = must(
        await supabase
          .from("session_items")
          .select("*, question:questions(id, rule_id, stem, image_url, choices, correct_index, hint, solution)")
          .eq("session_id", sessionId)
          .order("position"),
      ) as unknown as ItemRow[];
      return { session, items };
    },
  });

export const previewSignalsQuery = (segmentId: string) =>
  queryOptions({
    queryKey: ["preview-signals", segmentId],
    queryFn: async () => {
      const [marks, times] = await Promise.all([
        supabase.from("rule_marks").select("rule_id, starred, note").then(must),
        supabase
          .from("session_items")
          .select("time_spent_ms, question:questions(rule_id)")
          .eq("segment_id", segmentId)
          .not("answered_at", "is", null)
          .order("answered_at", { ascending: false })
          .limit(1000)
          .then(must),
      ]);
      return { marks, times: times as unknown as { time_spent_ms: number; question: { rule_id: string } }[] };
    },
  });

export async function createSegment(input: { title: string; from: number; to: number }) {
  const { error } = await supabase.from("segments").insert({
    title: input.title,
    from_rule: input.from,
    to_rule: input.to,
    chapter: CHAPTER,
    studied_on: localDate(),
  });
  if (error) {
    throw new Error(
      error.message.includes("segment_range_overlap")
        ? "هذا النطاق يتداخل مع مقطع محفوظ. احذف المقطع السابق أو غيّر النطاق."
        : "تعذّر حفظ المقطع. حاول مرة أخرى.",
    );
  }
}

export async function deleteSegment(id: string) {
  const { error } = await supabase.from("segments").delete().eq("id", id);
  if (error) throw new Error("تعذّر حذف المقطع.");
}

export async function createSegmentSession(input: {
  segmentId: string;
  questionIds: string[];
  timingMode: "per_question" | "total";
  secondsLimit: number;
}): Promise<string> {
  const created = await supabase
      .from("sessions")
      .insert({
        kind: "segment",
        segment_id: input.segmentId,
        timing_mode: input.timingMode,
        seconds_limit: input.secondsLimit,
        local_date: localDate(),
      })
      .select("id")
      .single();
  const session: { id: string } | null = created.data;
  if (!session) throw new Error("session_not_created");
  const { error } = await supabase.from("session_items").insert(
    input.questionIds.map((question_id, position) => ({
      session_id: session.id,
      question_id,
      segment_id: input.segmentId,
      position,
      choice_order: shuffle([0, 1, 2, 3]),
    })),
  );
  if (error) {
    await supabase.from("sessions").delete().eq("id", session.id);
    throw new Error(error.message);
  }
  return session.id;
}

export async function updateItem(id: string, patch: Partial<Tables<"session_items">>) {
  const { error } = await supabase.from("session_items").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateSession(id: string, patch: Partial<SessionRow>) {
  const { error } = await supabase.from("sessions").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

const toQState = (r: StateRow | undefined): QState =>
  r
    ? {
        status: r.status as Status,
        streak: r.streak,
        lastStreakDate: r.last_streak_date,
        correctCount: r.correct_count,
        wrongCount: r.wrong_count,
        masteredAt: r.mastered_at,
      }
    : EMPTY_STATE;

/**
 * Ends a test: unanswered questions count as timed out, every question's current
 * status is updated, and the status before/after is frozen on the test's record.
 */
export async function finalizeSession(sessionId: string) {
  const items = must(
    await supabase.from("session_items").select("*").eq("session_id", sessionId).order("position"),
  );
  const pending = items.filter((i) => i.status_after === null);
  if (pending.length > 0) {
    const ids = pending.map((i) => i.question_id);
    const states = stateMap(must(await supabase.from("question_states").select("*").in("question_id", ids)));
    const date = localDate();
    const now = new Date().toISOString();
    const nextStates: Omit<StateRow, "user_id">[] = [];
    const patches: { id: string; patch: Partial<Tables<"session_items">> }[] = [];
    for (const item of pending) {
      const answered = item.answered_at !== null;
      const correct = answered && item.is_correct === true;
      const prev = toQState(states.get(item.question_id));
      const next = applyAnswer(prev, { correct, guessed: item.guessed, date });
      if (!item.segment_id || !next.status) continue;
      nextStates.push({
        question_id: item.question_id,
        segment_id: item.segment_id,
        status: next.status,
        streak: next.streak,
        last_streak_date: next.lastStreakDate,
        correct_count: next.correctCount,
        wrong_count: next.wrongCount,
        mastered_at: next.masteredAt,
        updated_at: now,
      });
      patches.push({
        id: item.id,
        patch: {
          status_before: prev.status,
          status_after: next.status,
          ...(answered ? {} : { timed_out: true, is_correct: false, answered_at: now }),
        },
      });
    }
    const { error } = await supabase.from("question_states").upsert(nextStates);
    if (error) throw new Error(error.message);
    await Promise.all(patches.map((p) => updateItem(p.id, p.patch)));
  }
  await updateSession(sessionId, { status: "review", finished_at: new Date().toISOString() });
}

export async function reportQuestion(questionId: string, note: string) {
  const { error } = await supabase
    .from("question_reports")
    .insert({ question_id: questionId, note: note.trim() || null });
  if (error) throw new Error("تعذّر حفظ البلاغ.");
}
