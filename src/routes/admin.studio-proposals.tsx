import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminSectionTitle, AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/studio-proposals")({
  head: () => ({
    meta: [
      { title: "Studio Proposals | YES Operations" },
      { name: "description", content: "Every private day proposal revealed in Studio." },
      { property: "og:title", content: "Studio Proposals | YES Operations" },
      { property: "og:description", content: "Every private day proposal revealed in Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StudioProposalsPage,
});

interface Row {
  id: string;
  created_at: string;
  title: string;
  duration: string | null;
  per_pax_eur: number | null;
  guests: number | null;
  date_label: string | null;
  pickup: string | null;
}

function StudioProposalsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    supabase
      .from("studio_proposals")
      .select("id, created_at, title, duration, per_pax_eur, guests, date_label, pickup")
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data, error }) => {
        if (error) { setRows(null); setError("Could not load proposals. Tap Refresh to retry."); }
        else setRows((data ?? []) as Row[]);
        setLoading(false);
      });
  }, []);
  useEffect(refresh, [refresh]);
  const term = query.trim().toLowerCase();
  const visible = (rows ?? []).filter((r) => !term || [r.title, r.date_label, r.pickup].some((value) => value?.toLowerCase().includes(term)));

  return (
    <AdminShell title="Studio proposals" eyebrow="Guests & bookings" actions={<Button variant="outline" size="sm" disabled={loading} onClick={refresh}>Refresh</Button>}>
      <label className="mb-5 block text-xs text-muted-foreground">Search proposals<input type="search" className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Experience, trip date or pickup" /></label>
      {rows && rows.length === 300 ? <p className="mb-3 text-xs text-muted-foreground">Searching the latest 300 proposals.</p> : null}
      <AdminSectionTitle count={rows ? visible.length : undefined}>Every day revealed in Studio</AdminSectionTitle>
      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
      {loading ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : null}
      {rows && visible.length === 0 && !loading ? (
        <p className="mt-4 text-sm text-muted-foreground">{query.trim() ? "No matching proposals." : "No proposals yet."}</p>
      ) : null}
      <ul className="mt-6 divide-y divide-border">
        {visible.map((r) => (
          <li key={r.id} className="py-4">
            <p className="font-medium text-foreground">{r.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {[
                r.duration,
                r.per_pax_eur ? `€${r.per_pax_eur} / person` : null,
                r.guests ? `${r.guests} guest${r.guests > 1 ? "s" : ""}` : null,
                r.date_label ? `Trip: ${r.date_label}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {r.pickup ? `${r.pickup} · ` : ""}Created{" "}
              {new Date(r.created_at).toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
