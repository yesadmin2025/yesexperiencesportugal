import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ADMIN_GROUPS } from "@/components/admin/AdminNavIndex";
export const Route = createFileRoute("/admin/more")({
  component: MorePage,
  head: () => ({ meta: [{ title: "More · YES Admin" }, { name: "description", content: "Occasional operations and website tools." }, { property: "og:title", content: "More · YES Admin" }, { property: "og:description", content: "Occasional operations and website tools." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
});
const groups = [
  { title: "Operations tools", links: [
    { to: "/admin/bookings/new", label: "New booking" },
    { to: "/admin/availability", label: "Experience availability" },
    { to: "/admin/enquiries", label: "Enquiries" },
    { to: "/admin/activity", label: "Activity" },
    { to: "/admin/settings", label: "Connections & automation" },
    { to: "/admin/studio-proposals", label: "Studio proposals" },
    { to: "/admin/emails", label: "Email delivery" },
    { to: "/admin/webhook-events", label: "Payment events" },
    { to: "/admin/payments-env", label: "Payment settings" },
  ] },
  { title: "Experience content", links: [
    { to: "/admin/experiences", label: "Tour details" },
    ...ADMIN_GROUPS.find((g) => g.title === "Prices")?.links ?? [],
    ...(ADMIN_GROUPS.find((g) => g.title === "Experiences & content")?.links ?? []).filter((l) => l.to !== "/admin/experiences"),
  ] },
  { title: "Website & checks", links: ADMIN_GROUPS.filter((g) => ["Reviews", "Search & visibility", "Health & diagnostics"].includes(g.title)).flatMap((g) => g.links) },
];
function MorePage() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const visible = groups.map((group) => ({ ...group, links: group.links.filter((link) => !term || `${group.title} ${link.label} ${link.to}`.toLowerCase().includes(term)) })).filter((group) => group.links.length);
  return <AdminShell eyebrow="Occasional tools" title="More">
  <label className="block text-xs text-muted-foreground">Find a management tool<input className="mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Prices, enquiries, SEO, email…" /></label>
  {!visible.length ? <p className="mt-4 text-sm text-muted-foreground">No tools match your search.</p> : null}
  <div className="mt-6 space-y-9">{visible.map((g) => <section key={g.title}><h2 className="font-[family-name:var(--font-editorial)] text-xl">{g.title}</h2><ul className="mt-3 divide-y divide-border border-t border-border">{g.links.map((l) => <li key={l.to}><Link to={l.to} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm text-primary"><span>{l.label}</span><span aria-hidden>→</span></Link></li>)}</ul></section>)}</div>
</AdminShell>; }
