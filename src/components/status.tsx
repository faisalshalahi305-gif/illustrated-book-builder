import { Progress } from "@/components/ui/progress";
import { percent, type Stats } from "@/lib/data";
import { STATUS_LABEL, type Status } from "@/lib/mastery";
import { cn } from "@/lib/utils";

const TONE: Record<Status, string> = {
  mastered: "bg-success text-primary-foreground",
  correct: "bg-success-soft text-foreground",
  wavering: "bg-warning-soft text-foreground",
  wrong: "bg-danger-soft text-foreground",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[status], className)}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** The two agreed progress figures: questions solved, and questions mastered. */
export function ProgressPair({ stats }: { stats: Stats }) {
  const rows = [
    { label: "ما حُلّ من الأسئلة", value: stats.solved },
    { label: "ما أُتقن من الأسئلة", value: stats.mastered },
  ];
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">{r.label}</span>
            <span className="font-semibold tabular-nums">
              {percent(r.value, stats.total)}%{" "}
              <span className="font-normal text-muted-foreground">
                ({r.value} من {stats.total})
              </span>
            </span>
          </div>
          <Progress value={percent(r.value, stats.total)} className="h-2" />
        </div>
      ))}
    </div>
  );
}

export function StatusCounts({ stats }: { stats: Stats }) {
  const cells: { label: string; value: number; tone: string }[] = [
    { label: "متقن", value: stats.mastered, tone: "bg-success text-primary-foreground" },
    { label: "صحيح", value: stats.correct, tone: "bg-success-soft" },
    { label: "متذبذب", value: stats.wavering, tone: "bg-warning-soft" },
    { label: "خطأ", value: stats.wrong, tone: "bg-danger-soft" },
  ];
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      {cells.map((c) => (
        <div key={c.label} className={cn("rounded-xl px-1 py-2.5", c.tone)}>
          <div className="text-lg font-bold tabular-nums">{c.value}</div>
          <div className="text-xs">{c.label}</div>
        </div>
      ))}
    </div>
  );
}
