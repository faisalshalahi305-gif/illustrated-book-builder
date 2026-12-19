import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Layout,
});

function Layout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="mx-auto min-h-screen max-w-xl">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-background/90 px-4 py-2 backdrop-blur">
        <Link to="/home" className="font-display text-lg font-bold text-primary">
          محاكي القدرات
        </Link>
        <div className="flex items-center">
          <ThemeToggle />
          <Button variant="ghost" size="icon-lg" onClick={signOut} aria-label="تسجيل الخروج">
            <LogOut />
          </Button>
        </div>
      </header>
      <main className="px-4 pb-16 pt-5">
        <Outlet />
      </main>
    </div>
  );
}
