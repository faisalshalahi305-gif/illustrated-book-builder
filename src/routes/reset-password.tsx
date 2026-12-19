import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "كلمة مرور جديدة – محاكي القدرات" },
      { name: "description", content: "تعيين كلمة مرور جديدة لحسابك." },
      { property: "og:title", content: "كلمة مرور جديدة – محاكي القدرات" },
      { property: "og:description", content: "تعيين كلمة مرور جديدة لحسابك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error("تعذّر تغيير كلمة المرور. افتح الرابط من بريدك مرة أخرى.");
    toast.success("تم تغيير كلمة المرور");
    await navigate({ to: "/home" });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-5 text-2xl font-bold">كلمة مرور جديدة</h1>
      {ready ? (
        <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
          <div className="space-y-1.5">
            <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
            <Input id="new-password" type="password" dir="ltr" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full text-base">
            حفظ
          </Button>
        </form>
      ) : (
        <p className="text-muted-foreground">افتح هذه الصفحة من رابط تغيير كلمة المرور الذي وصلك على البريد.</p>
      )}
    </main>
  );
}
