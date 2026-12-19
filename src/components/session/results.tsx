import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MathText } from "@/components/math-text";
import { ReportButton } from "@/components/report-button";
import { StatusBadge, StatusCounts } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateItem, updateSession, type ItemRow, type Rule, type SessionRow, type Stats } from "@/lib/data";
import { formatDay, formatDuration } from "@/lib/dates";
import type { Status } from "@/lib/mastery";
import { pickedPosition, QuestionView } from "./question-view";

function RuleCard({ rule }: { rule: Rule }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-primary px-2.5 py-0.5 font-semibold text-primary-foreground">قاعدة {rule.number}</span>
        {rule.title && <span className="font-medium">{rule.title}</span>}
      </div>
      <MathText text={rule.body} />
      {rule.image_url && <img src={rule.image_url} alt="" className="mt-3 max-h-56 rounded-xl border" />}
    </div>
  );
}

/** After the test: pick the rule from a list, get it checked, then see the rule and the short solution. */
function ReviewWalk({
  items,
  rules,
  onDone,
}: {
  items: ItemRow[];
  rules: Rule[];
  onDone: () => Promise<void>;
}) {
  const firstOpen = items.findIndex((i) => i.recall_correct === null);
  const [index, setIndex] = useState(firstOpen === -1 ? items.length - 1 : firstOpen);
  const [recalls, setRecalls] = useState(() => new Map(items.map((i) => [i.id, i.recall_correct])));
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const item = items[index];
  if (!item) return null;
  const rule = rules.find((r) => r.id === item.question.rule_id);
  const recall = recalls.get(item.id) ?? null;

  const check = async () => {
    setBusy(true);
    try {
      const ok = choice === item.question.rule_id;
      await updateItem(item.id, { recalled_rule_id: choice, recall_correct: ok });
      setRecalls(new Map(recalls).set(item.id, ok));
    } catch {
      toast.error("تعذّر الحفظ. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  };
  const next = async () => {
    if (index + 1 < items.length) {
      setIndex(index + 1);
      setChoice("");
      window.scrollTo({ top: 0 });
      return;
    }
    setBusy(true);
    await onDone();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">
          مراجعة السؤال {index + 1} من {items.length}
        </span>
        <span className={item.is_correct ? "font-semibold text-success" : "font-semibold text-destructive"}>
          {item.timed_out ? "انتهى الوقت" : item.is_correct ? "إجابتك صحيحة" : "إجابتك خاطئة"}
          {item.guessed && " · خمّنت"}
        </span>
      </div>
      <QuestionView item={item} selected={pickedPosition(item)} reveal />

      {recall === null ? (
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <p className="font-medium">ما القاعدة التي ينتمي إليها هذا السؤال؟</p>
          <Select value={choice} onValueChange={setChoice} dir="rtl">
            <SelectTrigger className="h-11" aria-label="رقم القاعدة">
              <SelectValue placeholder="اختر رقم القاعدة" />
            </SelectTrigger>
            <SelectContent>
              {rules.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  قاعدة {r.number}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button className="h-11 w-full" disabled={choice === "" || busy} onClick={check}>
            تحقّق
          </Button>
        </div>
      ) : (
        <>
          <p className={recall ? "rounded-xl bg-success-soft p-3 text-sm font-medium" : "rounded-xl bg-danger-soft p-3 text-sm font-medium"}>
            {recall ? "تذكّرت القاعدة الصحيحة." : `لم تكن هي. القاعدة الصحيحة: قاعدة ${rule?.number ?? ""}`}
          </p>
          {rule && <RuleCard rule={rule} />}
          {item.question.solution && (
            <div className="rounded-2xl border bg-card p-4">
              <h3 className="mb-2 font-semibold">الحل المختصر</h3>
              <MathText text={item.question.solution} />
            </div>
          )}
          <ReportButton questionId={item.question_id} />
          <Button className="h-12 w-full text-base" disabled={busy} onClick={() => void next()}>
            {index + 1 < items.length ? "السؤال التالي" : "إنهاء المراجعة"}
          </Button>
        </>
      )}
    </div>
  );
}

export function Results({
  session,
  items,
  rules,
  onChanged,
}: {
  session: SessionRow;
  items: ItemRow[];
  rules: Rule[];
  onChanged: () => Promise<unknown>;
}) {
  const [walking, setWalking] = useState(false);
  const correct = items.filter((i) => i.is_correct).length;
  const totalMs = items.reduce((a, i) => a + i.time_spent_ms, 0);
  const stats: Stats = { total: items.length, solved: items.length, correct: 0, wavering: 0, wrong: 0, mastered: 0 };
  for (const i of items) if (i.status_after) stats[i.status_after as Status]++;
  const ruleOf = new Map(rules.map((r) => [r.id, r]));
  const byRule = new Map<string, { ms: number; n: number }>();
  for (const i of items) {
    const e = byRule.get(i.question.rule_id) ?? { ms: 0, n: 0 };
    byRule.set(i.question.rule_id, { ms: e.ms + i.time_spent_ms, n: e.n + 1 });
  }
  const slow = [...byRule.entries()].map(([id, e]) => ({ id, avg: e.ms / e.n })).sort((a, b) => b.avg - a.avg);
  const done = session.status === "done";

  if (walking && !done) {
    return (
      <ReviewWalk
        items={items}
        rules={rules}
        onDone={async () => {
          await updateSession(session.id, { status: "done" });
          await onChanged();
          setWalking(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">نتيجة الاختبار</h1>
        <p className="text-sm text-muted-foreground">{formatDay(session.local_date)}</p>
      </div>
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-4xl font-bold tabular-nums">
              {correct} <span className="text-xl font-normal text-muted-foreground">من {items.length}</span>
            </div>
            <div className="text-sm text-muted-foreground">إجابات صحيحة</div>
          </div>
          <div className="text-end text-sm text-muted-foreground">
            الوقت الكلي
            <div className="text-lg font-semibold tabular-nums text-foreground">{formatDuration(totalMs)}</div>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs text-muted-foreground">حالات الأسئلة كما كانت عند هذا الاختبار</p>
          <StatusCounts stats={stats} />
        </div>
      </section>

      {!done && (
        <Button className="h-12 w-full text-base" onClick={() => setWalking(true)}>
          راجع الأسئلة واحدًا واحدًا
        </Button>
      )}

      {done && (
        <>
          <section>
            <h2 className="mb-2 text-lg font-bold">متوسط الوقت حسب القاعدة</h2>
            <ul className="divide-y rounded-2xl border bg-card">
              {slow.map((s) => (
                <li key={s.id} className="flex justify-between px-4 py-2.5 text-sm">
                  <span>قاعدة {ruleOf.get(s.id)?.number}</span>
                  <span className="tabular-nums text-muted-foreground">{formatDuration(s.avg)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="mb-2 text-lg font-bold">الأسئلة</h2>
            <ul className="space-y-2">
              {items.map((i, n) => (
                <li key={i.id} className="rounded-xl border bg-card p-3">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {i.is_correct ? <Check className="size-4 text-success" aria-label="صحيح" /> : <X className="size-4 text-destructive" aria-label="خطأ" />}
                    <span>
                      سؤال {n + 1} · قاعدة {ruleOf.get(i.question.rule_id)?.number} · {formatDuration(i.time_spent_ms)}
                    </span>
                    {i.guessed && <span>· خمّنت</span>}
                    {i.hint_used && <span>· تلميح</span>}
                    {i.timed_out && <span>· انتهى الوقت</span>}
                    {i.status_after && <StatusBadge status={i.status_after as Status} className="ms-auto" />}
                  </div>
                  <MathText text={i.question.stem} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <Button asChild variant="outline" className="h-11 w-full">
        {session.segment_id ? (
          <Link to="/segments/$segmentId" params={{ segmentId: session.segment_id }}>
            رجوع إلى المقطع
          </Link>
        ) : (
          <Link to="/home">الرئيسية</Link>
        )}
      </Button>
    </div>
  );
}
