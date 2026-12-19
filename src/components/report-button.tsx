import { Flag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { reportQuestion } from "@/lib/data";

export function ReportButton({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await reportQuestion(questionId, note);
      toast.success("حُفظ البلاغ مع السؤال");
      setOpen(false);
      setNote("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر حفظ البلاغ.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Flag /> إبلاغ عن خطأ
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إبلاغ عن خطأ في السؤال</DialogTitle>
          <DialogDescription>اكتب ما الخطأ إن أحببت، وسيُحفظ البلاغ مرتبطًا بهذا السؤال.</DialogDescription>
        </DialogHeader>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="ملاحظتك (اختياري)"
          aria-label="ملاحظة البلاغ"
        />
        <DialogFooter>
          <Button onClick={send} disabled={busy}>
            إرسال البلاغ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
