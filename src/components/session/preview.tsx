import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useMemo } from "react";
import { MathText } from "@/components/math-text";
import { Button } from "@/components/ui/button";
import { previewSignalsQuery, type Overview, type Rule, type Segment, segmentRules } from "@/lib/data";
import { rankRules, type RuleSignals } from "@/lib/selection";

/** Rules of the segment shown before a test: the important ones first, the rest in a new order each time. */
export function RulesPreview({
  overview,
  segment,
  onStart,
  busy,
}: {
  overview: Overview;
  segment: Segment;
  onStart: () => void;
  busy: boolean;
}) {
  const { data } = useQuery(previewSignalsQuery(segment.id));
  const ordered = useMemo(() => {
    const rules = segmentRules(overview.rules, segment);
    const ruleOf = new Map(overview.questions.map((q) => [q.id, q.rule_id]));
    const sig = new Map<string, RuleSignals & { n: number; ms: number }>();
    const get = (id: string) => {
      let s = sig.get(id);
      if (!s) sig.set(id, (s = { starred: false, wrong: 0, wavering: 0, avgMs: 0, n: 0, ms: 0 }));
      return s;
    };
    for (const st of overview.states) {
      const rule = ruleOf.get(st.question_id);
      if (!rule) continue;
      const s = get(rule);
      s.wrong += st.wrong_count;
      if (st.status === "wavering") s.wavering++;
    }
    for (const m of data?.marks ?? []) get(m.rule_id).starred = m.starred;
    for (const t of data?.times ?? []) {
      const s = get(t.question.rule_id);
      s.n++;
      s.ms += t.time_spent_ms;
      s.avgMs = s.ms / s.n;
    }
    return rankRules<Rule>(rules, get).map((r) => ({ rule: r, sig: get(r.id) }));
    // A fresh order on every visit is intended; recompute only when the inputs change.
  }, [overview, segment, data]);
  const notes = new Map((data?.marks ?? []).map((m) => [m.rule_id, m.note]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">قواعد المقطع</h1>
          <p className="text-sm text-muted-foreground">استرجعها قبل أن تبدأ. الوقت لا يُحسب الآن.</p>
        </div>
        <Button variant="outline" onClick={onStart} disabled={busy}>
          تخطي
        </Button>
      </div>
      <ol className="space-y-3">
        {ordered.map(({ rule, sig }) => (
          <li key={rule.id} className="rounded-2xl border bg-card p-4 shadow-soft">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-primary px-2.5 py-0.5 font-semibold text-primary-foreground">
                قاعدة {rule.number}
              </span>
              {rule.title && <span className="font-medium">{rule.title}</span>}
              {sig.starred && <Star className="size-4 fill-highlight text-highlight" aria-label="مهمة" />}
              {sig.wrong > 0 && <span className="text-xs text-destructive">أخطاء: {sig.wrong}</span>}
            </div>
            <MathText text={rule.body} />
            {rule.image_url && <img src={rule.image_url} alt="" className="mt-3 max-h-56 rounded-xl border" />}
            {notes.get(rule.id) && (
              <p className="mt-3 rounded-xl bg-warning-soft p-3 text-sm">ملاحظتي: {notes.get(rule.id)}</p>
            )}
          </li>
        ))}
      </ol>
      <Button size="lg" className="h-12 w-full text-base" onClick={onStart} disabled={busy}>
        ابدأ الاختبار
      </Button>
    </div>
  );
}
