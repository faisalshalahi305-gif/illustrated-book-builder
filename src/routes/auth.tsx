import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول – محاكي القدرات" },
      { name: "description", content: "تسجيل الدخول إلى حسابك الخاص في محاكي القدرات." },
      { property: "og:title", content: "تسجيل الدخول – محاكي القدرات" },
      { property: "og:description", content: "تسجيل الدخول إلى حسابك الخاص." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return void toast.error("البريد أو كلمة المرور غير صحيحة.");
        await navigate({ to: "/home" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          return void toast.error(
            error.message.toLowerCase().includes("database")
              ? "لهذا الموقع حساب واحد فقط، وقد أُنشئ من قبل. سجّل الدخول به."
              : "تعذّر إنشاء الحساب. تأكد من البريد وأن كلمة المرور ٦ أحرف على الأقل.",
          );
        }
        if (data.session) await navigate({ to: "/home" });
        else setNotice("أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) return void toast.error("تعذّر إرسال الرابط. حاول لاحقًا.");
        setNotice("إن كان البريد مسجّلًا فسيصلك رابط لتغيير كلمة المرور.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">محاكي القدرات</h1>
        <ThemeToggle />
      </div>
      {mode !== "forgot" && (
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)} className="mb-5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">تسجيل الدخول</TabsTrigger>
            <TabsTrigger value="signup">إنشاء الحساب</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        {mode === "signup" && (
          <p className="text-sm text-muted-foreground">يُنشأ حساب واحد فقط لصاحب الموقع، ولا يُقبل بعده حساب آخر.</p>
        )}
        {mode === "forgot" && <p className="text-sm text-muted-foreground">اكتب بريدك ليصلك رابط تغيير كلمة المرور.</p>}
        <div className="space-y-1.5">
          <Label htmlFor="email">البريد الإلكتروني</Label>
          <Input id="email" type="email" dir="ltr" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <Label htmlFor="password">كلمة المرور</Label>
            <Input
              id="password"
              type="password"
              dir="ltr"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11"
            />
          </div>
        )}
        <Button type="submit" disabled={busy} className="h-11 w-full text-base">
          {mode === "signin" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال الرابط"}
        </Button>
        {notice && <p className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">{notice}</p>}
        <Button
          type="button"
          variant="link"
          className="w-full"
          onClick={() => {
            setNotice(null);
            setMode(mode === "forgot" ? "signin" : "forgot");
          }}
        >
          {mode === "forgot" ? "رجوع لتسجيل الدخول" : "نسيت كلمة المرور؟"}
        </Button>
      </form>
    </main>
  );
}
