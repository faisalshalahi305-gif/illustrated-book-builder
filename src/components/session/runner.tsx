import { Link } from "@tanstack/react-router";
import { Lightbulb, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MathText } from "@/components/math-text";
import { ReportButton } from "@/components/report-button";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { finalizeSession, updateItem, updateSession, type ItemRow, type SessionRow } from "@/lib/data";
import { formatDuration } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { QuestionView } from "./question-view";

/**
 * Runs a test. Time only advances while the page is visible and is saved as it goes,
 * so leaving mid-test pauses the clock and the test resumes where it stopped.
 * Whether an answer is right is never shown here.
 */
export function Runner({
  session,
  items,
  onFinished,
}: {
  session: SessionRow;
  items: ItemRow[];
  onFinished: () => Promise<unknown>;
}) {
  const [index, setIndex] = useState(Math.min(session.current_index, items.length - 1));
  const [selected, setSelected] = useState<number | null>(null);
  const [guessed, setGuessed] = useState(false);
  const [hintShown, setHintShown] = useState(items[index]?.hint_used ?? false);
  const [, setTick] = useState(0);
  const times = useRef(items.map((i) => i.time_spent_ms));
  const busy = useRef(false);
  const [working, setWorking] = useState(false);
  const item = items[index];
  const limitMs = (session.seconds_limit ?? 0) * 1000;
  const spent = times.current[index] ?? 0;
  const totalSpent = times.current.reduce((a, b) => a + b, 0);
  const remaining = session.timing_mode === "total" ? limitMs - totalSpent : limitMs - spent;

  const saveTime = useCallback(() => {
    const it = items[index];
    if (it && !busy.current) void updateItem(it.id, { time_spent_ms: times.current[index] ?? 0 }).catch(() => {});
  }, [items, index]);

  const finish = useCallback(async () => {
    await finalizeSession(session.id);
    await onFinished();
  }, [session.id, onFinished]);

  const submit = useCallback(
    async (timedOut: boolean) => {
      const it = items[index];
      if (!it || busy.current) return;
      busy.current = true;
      setWorking(true);
      try {
        const original = selected === null ? undefined : it.choice_order[selected];
        const answered = !timedOut && original !== undefined;
        await updateItem(it.id, {
          time_spent_ms: times.current[index] ?? 0,
          hint_used: hintShown,
          answered_at: new Date().toISOString(),
          ...(answered
            ? { selected_index: original, is_correct: original === it.question.correct_index, guessed }
            : { timed_out: true, is_correct: false }),
        });
        if (index + 1 >= items.length) return await finish();
        await updateSession(session.id, { current_index: index + 1 });
        setIndex(index + 1);
        setSelected(null);
        setGuessed(false);
        setHintShown(items[index + 1]?.hint_used ?? false);
      } catch {
        toast.error("تعذّر حفظ الإجابة. تحقق من الاتصال وحاول مرة أخرى.");
      } finally {
        busy.current = false;
        setWorking(false);
      }
    },
    [items, index, selected, guessed, hintShown, session.id, finish],
  );

  const endAll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setWorking(true);
    try {
      const it = items[index];
      if (it) await updateItem(it.id, { time_spent_ms: times.current[index] ?? 0 });
      await finish();
    } catch {
      toast.error("تعذّر إنهاء الاختبار. حاول مرة أخرى.");
      busy.current = false;
      setWorking(false);
    }
  }, [items, index, finish]);

  useEffect(() => {
    let last = performance.now();
    let sinceSave = 0;
    const timer = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(now - last, 1000);
      last = now;
      if (document.visibilityState !== "visible" || busy.current) return;
      times.current[index] = (times.current[index] ?? 0) + delta;
      sinceSave += delta;
      if (sinceSave >= 5000) {
        sinceSave = 0;
        saveTime();
      }
      setTick((t) => t + 1);
      if (session.timing_mode === "per_question" && (times.current[index] ?? 0) >= limitMs) void submit(true);
      if (session.timing_mode === "total" && times.current.reduce((a, b) => a + b, 0) >= limitMs) void endAll();
    }, 250);
    const onHide = () => document.visibilityState === "hidden" && saveTime();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [index, limitMs, session.timing_mode, saveTime, submit, endAll]);

  if (!item) return null;
  const last = index + 1 >= items.length;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            السؤال {index + 1} من {items.length}
          </span>
          <span
            className={cn("flex items-center gap-1.5 font-semibold tabular-nums", remaining < 10_000 && "text-destructive")}
            aria-label="الوقت المتبقي"
          >
            <Timer className="size-4" /> {formatDuration(remaining)}
          </span>
        </div>
        <Progress value={(index / items.length) * 100} className="h-1.5" />
      </div>

      <QuestionView item={item} selected={selected} onSelect={setSelected} />

      {hintShown && item.question.hint && (
        <div className="rounded-xl bg-warning-soft p-3 text-sm">
          <span className="font-semibold">تلميح: </span>
          <MathText text={item.question.hint} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {item.question.hint && !hintShown && (
          <Button variant="outline" onClick={() => setHintShown(true)}>
            <Lightbulb /> تلميح
          </Button>
        )}
        <Button
          variant={guessed ? "default" : "outline"}
          aria-pressed={guessed}
          disabled={selected === null}
          onClick={() => setGuessed((g) => !g)}
        >
          خمّنت
        </Button>
        <ReportButton questionId={item.question_id} />
      </div>

      <Button className="h-12 w-full text-base" disabled={selected === null || working} onClick={() => void submit(false)}>
        {last ? "إنهاء الاختبار" : "التالي"}
      </Button>
      <Button asChild variant="ghost" className="w-full text-muted-foreground" onClick={saveTime}>
        <Link to="/home">خروج مؤقت (يُحفظ تقدمك ويتوقف الوقت)</Link>
      </Button>
    </div>
  );
}
