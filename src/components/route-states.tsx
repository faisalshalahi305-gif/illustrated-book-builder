import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="py-16 text-center">
      <p className="mb-4 text-muted-foreground">تعذّر تحميل البيانات.</p>
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        حاول مرة أخرى
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="py-16 text-center">
      <p className="mb-4 text-muted-foreground">هذا العنصر غير موجود أو حُذف.</p>
      <Button asChild>
        <Link to="/home">الرئيسية</Link>
      </Button>
    </div>
  );
}
