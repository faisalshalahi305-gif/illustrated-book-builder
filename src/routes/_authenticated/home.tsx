import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Plus } from "lucide-react";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { ProgressPair } from "@/components/status";
import { Button } from "@/components/ui/button";
import { overviewQuery, percent, segmentQuestionIds, stateMap, statsFor } from "@/lib/data";
import { formatDay } from "@/lib/dates";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "الرئيسية – محاكي القدرات" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Home,
});

function Home() {
  const { data: o } = useSuspenseQuery(overviewQuery);
  const states = stateMap(o.states);
  const chapter = statsFor(
    o.questions.map((q) => q.id),
    states,
  );
  const hasContent = o.rules.length > 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-card p-5 shadow-soft">
        <p className="text-sm text-muted-foreground">الباب الأول</p>
        <h1 className="mb-4 text-2xl font-bold">الباب الحسابي</h1>
        {hasContent ? (
          <>
            <ProgressPair stats={chapter} />
            <p className="mt-3 text-xs text-muted-foreground">
              {o.lessons.length} دروس · {o.rules.length} قاعدة · {o.questions.length} سؤالًا
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-warning-soft p-4 text-sm leading-relaxed">
            محتوى الكتاب لم يُدخل بعد. بعد رفع صفحات الباب الأول المصوّرة تُضاف القواعد والأسئلة هنا، وعندها تستطيع حفظ
            المقاطع وبدء الاختبارات.
          </p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">مقاطعي</h2>
          <Button asChild size="sm">
            <Link to="/segments/new">
              <Plus /> مقطع جديد
            </Link>
          </Button>
        </div>
        {o.segments.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            لا توجد مقاطع محفوظة. بعد مشاهدة مقطع في موقع الدورة، أضفه هنا بتحديد قواعده.
          </p>
        ) : (
          <ul className="space-y-3">
            {o.segments.map((s) => {
              const st = statsFor(segmentQuestionIds(o, s), states);
              return (
                <li key={s.id}>
                  <Link
                    to="/segments/$segmentId"
                    params={{ segmentId: s.id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-colors hover:border-primary/50"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">{s.title}</div>
                      <div className="text-sm text-muted-foreground">
                        من قاعدة {s.from_rule} إلى قاعدة {s.to_rule} · {formatDay(s.studied_on)}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        حُلّ {percent(st.solved, st.total)}% · أُتقن {percent(st.mastered, st.total)}%
                      </div>
                    </div>
                    <ChevronLeft className="size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
