import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSegment, overviewQuery, segmentRules } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/segments/new")({
  head: () => ({ meta: [{ title: "مقطع جديد – محاكي القدرات" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: NewSegment,
});

function NewSegment() {
  const { data: o } = useSuspenseQuery(overviewQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const hasContent = o.rules.length > 0;
  const range = { from_rule: Number(from), to_rule: Number(to) };
  const valid = from !== "" && to !== "" && range.from_rule >= 1 && range.from_rule <= range.to_rule;
  const found = valid ? segmentRules(o.rules, range).length : 0;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return void toast.error("اكتب نطاقًا صحيحًا: «من» لا تزيد على «إلى».");
    if (found === 0) return void toast.error("لا توجد قواعد مُدخلة في هذا النطاق.");
    setBusy(true);
    try {
      await createSegment({ title: `المقطع ${o.segments.length + 1}`, from: range.from_rule, to: range.to_rule });
      await queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
      toast.success("حُفظ المقطع");
      await navigate({ to: "/home" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ المقطع.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">مقطع جديد</h1>
        <p className="text-sm text-muted-foreground">حدّد القواعد التي غطّاها المقطع الذي شاهدته.</p>
      </div>
      {!hasContent && (
        <p className="rounded-xl bg-warning-soft p-4 text-sm leading-relaxed">
          لا يمكن حفظ مقطع قبل إدخال قواعد الكتاب. سيُفتح هذا بعد إضافة محتوى الباب الأول.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-5 shadow-soft">
        <div className="space-y-1.5">
          <Label htmlFor="from">من قاعدة رقم</Label>
          <Input id="from" inputMode="numeric" type="number" min={1} value={from} onChange={(e) => setFrom(e.target.value)} className="h-12 text-center text-lg" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="to">إلى قاعدة رقم</Label>
          <Input id="to" inputMode="numeric" type="number" min={1} value={to} onChange={(e) => setTo(e.target.value)} className="h-12 text-center text-lg" />
        </div>
        {valid && hasContent && (
          <p className="col-span-2 text-sm text-muted-foreground">عدد القواعد الموجودة في هذا النطاق: {found}</p>
        )}
      </div>
      <p className="text-sm text-muted-foreground">لا يُعدَّل النطاق بعد الحفظ؛ إن أخطأت فاحذف المقطع وأنشئه من جديد.</p>
      <Button type="submit" disabled={busy || !hasContent} className="h-12 w-full text-base">
        حفظ
      </Button>
    </form>
  );
}
