import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "محاكي القدرات – القسم الكمي" },
      { name: "description", content: "موقع خاص للمراجعة والتدريب على القسم الكمي من اختبار القدرات." },
      { property: "og:title", content: "محاكي القدرات – القسم الكمي" },
      { property: "og:description", content: "موقع خاص للمراجعة والتدريب على القسم الكمي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="rounded-full bg-accent px-4 py-1 text-sm text-accent-foreground">الباب الأول · الباب الحسابي</span>
      <h1 className="text-4xl font-bold leading-tight">محاكي القدرات</h1>
      <p className="max-w-xs text-muted-foreground">موقع خاص بصاحبه للمراجعة والتدريب على القسم الكمي.</p>
      <Button asChild size="lg" className="h-12 px-10 text-base">
        <Link to="/home">دخول</Link>
      </Button>
    </main>
  );
}
