import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MathText } from "@/components/math-text";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { ProgressPair, StatusCounts } from "@/components/status";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createSegmentSession,
  deleteSegment,
  overviewQuery,
  questionStemsQuery,
  segmentDetailQuery,
  segmentQuestionIds,
  segmentRules,
  stateMap,
  statsFor,
} from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { STATUS_LABEL, type Status } from "@/lib/mastery";
import { pickQuestions } from "@/lib/selection";

export const Route = createFileRoute("/_authenticated/segments/$segmentId")({
  head: () => ({ meta: [{ title: "المقطع – محاكي القدرات" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SegmentPage,
});

const SECTIONS: Status[] = ["correct", "wavering", "wrong", "mastered"];

function SegmentPage() {
  const { segmentId } = Route.useParams();
  const { data: o } = useSuspenseQuery(overviewQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const segment = o.segments.find((s) => s.id === segmentId);
  const detail = useQuery(segmentDetailQuery(segmentId));
  const rules = segment ? segmentRules(o.rules, segment) : [];
  const stems = useQuery(questionStemsQuery(rules.map((r) => r.id)));

  const [count, setCount] = useState("");
  const [timing, setTiming] = useState<"per_question" | "total" | "">("");
  const [time, setTime] = useState("");
  const [hideMastered, setHideMastered] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!segment) return <RouteNotFound />;

  const states = stateMap(o.states);
  const ids = segmentQuestionIds(o, segment);
  const stats = statsFor(ids, states);
  const available = hideMastered ? stats.total - stats.mastered : stats.total;
  const open = o.openSessions.find((s) => s.segment_id === segment.id);
  const ruleNumber = new Map(rules.map((r) => [r.id, r.number]));

  const start = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(count);
    const t = Number(time);
    if (!Number.isInteger(n) || n < 1 || n > available) {
      return void toast.error(`اختر عدد أسئلة من 1 إلى ${available}.`);
    }
    if (timing === "") return void toast.error("اختر نوع التوقيت.");
    if (!(t > 0)) return void toast.error("حدّد الوقت.");
    setBusy(true);
    try {
      const picked = pickQuestions(
        ids.map((id) => ({ id, status: (states.get(id)?.status as Status | undefined) ?? null })),
        n,
        hideMastered,
      );
      const sessionId = await createSegmentSession({
        segmentId: segment.id,
        questionIds: picked.map((p) => p.id),
        timingMode: timing,
        secondsLimit: Math.round(timing === "total" ? t * 60 : t),
      });
      await queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
      await navigate({ to: "/sessions/$sessionId", params: { sessionId } });
    } catch {
      toast.error("تعذّر بدء الاختبار. حاول مرة أخرى.");
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await deleteSegment(segment.id);
      await queryClient.invalidateQueries();
      toast.success("حُذف المقطع");
      await navigate({ to: "/home" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حذف المقطع.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{segment.title}</h1>
        <p className="text-sm text-muted-foreground">
          من قاعدة {segment.from_rule} إلى قاعدة {segment.to_rule} · {rules.length} قاعدة · {stats.total} سؤالًا ·{" "}
          {formatDay(segment.studied_on)}
        </p>
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <ProgressPair stats={stats} />
        <StatusCounts stats={stats} />
      </section>

      {open ? (
        <Button asChild className="h-12 w-full text-base">
          <Link to="/sessions/$sessionId" params={{ sessionId: open.id }}>
            {open.status === "review" ? "أكمل مراجعة الاختبار" : "أكمل الاختبار من حيث توقفت"}
          </Link>
        </Button>
      ) : (
        <form onSubmit={start} className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="text-lg font-bold">اختبار جديد</h2>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="hide-mastered">إخفاء الأسئلة المتقنة</Label>
            <Switch id="hide-mastered" checked={hideMastered} onCheckedChange={setHideMastered} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="count">عدد الأسئلة (المتاح {available})</Label>
            <Input id="count" type="number" inputMode="numeric" min={1} max={available} value={count} onChange={(e) => setCount(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>التوقيت</Label>
            <RadioGroup dir="rtl" value={timing} onValueChange={(v) => setTiming(v as "per_question" | "total")} className="grid grid-cols-2 gap-2">
              {(
                [
                  ["per_question", "وقت لكل سؤال"],
                  ["total", "وقت للاختبار كاملًا"],
                ] as const
              ).map(([value, label]) => (
                <Label key={value} htmlFor={value} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
                  <RadioGroupItem id={value} value={value} />
                  {label}
                </Label>
              ))}
            </RadioGroup>
          </div>
          {timing !== "" && (
            <div className="space-y-1.5">
              <Label htmlFor="time">{timing === "total" ? "وقت الاختبار بالدقائق" : "وقت السؤال بالثواني"}</Label>
              <Input id="time" type="number" inputMode="numeric" min={1} value={time} onChange={(e) => setTime(e.target.value)} className="h-11" />
            </div>
          )}
          <Button type="submit" disabled={busy || available === 0} className="h-12 w-full text-base">
            التالي: عرض القواعد
          </Button>
        </form>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">أقسام المقطع</h2>
        <Tabs defaultValue="wavering" dir="rtl">
          <TabsList className="grid w-full grid-cols-4">
            {SECTIONS.map((s) => (
              <TabsTrigger key={s} value={s}>
                {STATUS_LABEL[s]} ({stats[s]})
              </TabsTrigger>
            ))}
          </TabsList>
          {SECTIONS.map((s) => {
            const list = (stems.data ?? []).filter((q) => states.get(q.id)?.status === s);
            return (
              <TabsContent key={s} value={s}>
                {list.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">لا توجد أسئلة في هذا القسم.</p>
                ) : (
                  <ul className="space-y-2">
                    {list.map((q) => (
                      <li key={q.id} className="rounded-xl border bg-card p-3">
                        <div className="mb-1 text-xs text-muted-foreground">قاعدة {ruleNumber.get(q.rule_id)}</div>
                        <MathText text={q.stem} />
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">سجل الاختبارات</h2>
        {(detail.data?.sessions ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">لم تُجرِ اختبارًا على هذا المقطع بعد.</p>
        ) : (
          <ul className="space-y-2">
            {detail.data?.sessions.map((s) => (
              <li key={s.id}>
                <Link to="/sessions/$sessionId" params={{ sessionId: s.id }} className="flex items-center justify-between rounded-xl border bg-card p-3 hover:border-primary/50">
                  <span>{formatDay(s.local_date)}</span>
                  <span className="text-sm text-muted-foreground">
                    {s.session_items[0]?.count ?? 0} سؤالًا · {s.status === "done" ? "مكتمل" : "لم يكتمل"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" className="w-full text-destructive hover:text-destructive">
            <Trash2 /> حذف المقطع
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف {segment.title}؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُحذف المقطع مع نتائجه وسجلات اختباراته وحالات أسئلته، ولا يمكن التراجع.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>نعم، احذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
