import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { RulesPreview } from "@/components/session/preview";
import { Results } from "@/components/session/results";
import { Runner } from "@/components/session/runner";
import { overviewQuery, segmentRules, sessionQuery, updateSession } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/sessions/$sessionId")({
  head: () => ({ meta: [{ title: "اختبار – محاكي القدرات" }] }),
  loader: async ({ context, params }) => {
    const [, session] = await Promise.all([
      context.queryClient.ensureQueryData(overviewQuery),
      context.queryClient.fetchQuery(sessionQuery(params.sessionId)),
    ]);
    if (!session) throw notFound();
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SessionPage,
});

function SessionPage() {
  const { sessionId } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: o } = useSuspenseQuery(overviewQuery);
  const { data } = useSuspenseQuery(sessionQuery(sessionId));
  const [busy, setBusy] = useState(false);
  if (!data) return <RouteNotFound />;
  const { session, items } = data;
  const segment = o.segments.find((s) => s.id === session.segment_id);
  const rules = segment ? segmentRules(o.rules, segment) : [];
  const refresh = () => queryClient.invalidateQueries();

  if (session.status === "preview" && segment) {
    return (
      <RulesPreview
        overview={o}
        segment={segment}
        busy={busy}
        onStart={async () => {
          setBusy(true);
          try {
            await updateSession(session.id, { status: "in_progress" });
            await refresh();
          } catch {
            toast.error("تعذّر بدء الاختبار.");
          } finally {
            setBusy(false);
          }
        }}
      />
    );
  }
  if (session.status === "in_progress") return <Runner session={session} items={items} onFinished={refresh} />;
  return <Results session={session} items={items} rules={rules} onChanged={refresh} />;
}
