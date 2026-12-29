import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { AdminSectionTitle, AdminShell } from "@/components/admin/AdminShell";
import { BookingListRow } from "@/components/admin/ops/BookingListRow";
import { Button } from "@/components/ui/button";
import { listOpsBookings } from "@/lib/bookingsOps.functions";
import { listPaymentRecords } from "@/lib/payments.functions";
import { AdminGuideCalendar } from "@/components/admin/ops/AdminGuideCalendar";
import { guideAssignmentAttention } from "@/lib/guide-access";

type List = Awaited<ReturnType<typeof listOpsBookings>>;
const day = (n = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date(Date.now() + n * 86400000));
export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Operations · YES Admin" }, { name: "description", content: "Today's tours and reservations needing attention." }, { property: "og:title", content: "Operations · YES Admin" }, { property: "og:description", content: "Today's tours and reservations needing attention." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: OperationsPage,
});
function OperationsPage() {
  const load = useServerFn(listOpsBookings);
  const loadPayments = useServerFn(listPaymentRecords);
  const [list, setList] = useState<List | null>(null);
  const [undated, setUndated] = useState<List | null>(null);
  const [paymentIssues, setPaymentIssues] = useState<Set<string>>(new Set());
  const [openPayments, setOpenPayments] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [paymentLimitReached, setPaymentLimitReached] = useState(false);
  const [view, setView] = useState<"list" | "calendar">("list");
  const today = day();
  useEffect(() => {
    let live = true;
    setLoading(true);
    setErrors([]);
    // A payment-service outage must not hide today's scheduled tours.
    Promise.allSettled([
      load({ data: { status: "all", dateFrom: today, operationsOnly: true, limit: 500 } }),
      load({ data: { status: "paid", undatedOnly: true, operationsOnly: true, limit: 500 } }),
      loadPayments(),
    ]).then(([dated, missing, payments]) => {
      if (!live) return;
      const failures: string[] = [];
      if (dated.status === "fulfilled") setList(dated.value);
      else { setList(null); failures.push("Scheduled tours could not be loaded."); }
      if (missing.status === "fulfilled") setUndated(missing.value);
      else { setUndated(null); failures.push("Undated paid bookings could not be loaded."); }
      if (payments.status === "fulfilled") {
        const records = payments.value.payments as Array<{ match_status: string; booking_id: string | null }>;
        const unresolved = records.filter((x) => x.match_status === "unmatched" || x.match_status === "needs_review");
        setPaymentIssues(new Set(unresolved.map((x) => x.booking_id).filter((id): id is string => Boolean(id))));
        setOpenPayments(unresolved.length);
        setPaymentLimitReached(records.length >= 1000);
      } else {
        setPaymentIssues(new Set()); setOpenPayments(null); setPaymentLimitReached(false);
        failures.push("Payment reconciliation could not be loaded.");
      }
      setErrors(failures);
      setLoading(false);
    });
    return () => { live = false; };
  }, [load, loadPayments, today, refresh]);
  const all = list?.bookings ?? [];
  const scheduled = all.filter((b) => b.status !== "cancelled" && b.status !== "refunded" && b.status !== "failed" && b.completeness.state !== "package_payment");
  const todayRows = scheduled.filter((b) => b.preferred_date === today);
  const upcoming = scheduled.filter((b) => b.preferred_date && b.preferred_date > today);
  const undatedTours = (undated?.bookings ?? []).filter((b) => b.completeness.state !== "package_payment" && b.status !== "failed" && b.status !== "cancelled" && b.status !== "refunded");
  const issues = [...scheduled, ...undatedTours].map((b) => {
    const reasons = [...guideAssignmentAttention(b, ((list?.guides ?? undated?.guides) as Array<{ id: string; active?: boolean | null; email?: string | null }> | undefined)?.find((g) => g.id === b.guide_id)), !b.preferred_date && "Tour date missing", b.completeness.state === "incomplete" && b.completeness_label, paymentIssues.has(b.id) && "Payment needs review", b.review_required && (b.review_reason || "Operational change to review")].filter(Boolean) as string[];
    return { row: b, reason: reasons.join(" · ") };
  }).filter((x) => x.reason);
  const incompleteResults = errors.length > 0 || (list?.total ?? 0) > 500 || (undated?.total ?? 0) > 500 || paymentLimitReached;
  return <AdminShell eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} title="Operations" actions={<div className="flex gap-1" role="group" aria-label="Operations view"><Button size="sm" variant={view === "list" ? "default" : "outline"} onClick={() => setView("list")}>List</Button><Button size="sm" variant={view === "calendar" ? "default" : "outline"} onClick={() => setView("calendar")}>Calendar</Button></div>}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-muted-foreground" aria-live="polite">{loading ? "Updating operations…" : errors.length ? "Some sections could not be loaded." : "Operations updated."}</p>
      <Button size="sm" variant="outline" disabled={loading} onClick={() => setRefresh((n) => n + 1)}>Refresh</Button>
    </div>
    {errors.length > 0 ? <div role="alert" className="mb-5 border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{errors.map((error) => <p key={error}>{error}</p>)}<p className="mt-1">Use Refresh to retry. Unknown counts are not zero.</p></div> : null}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Operations overview">
      {[
        { label: "Today's tours", value: loading || !list ? "—" : todayRows.length, preset: "today" as const },
        { label: "Upcoming tours", value: loading || !list ? "—" : upcoming.length, preset: "upcoming" as const },
        { label: "Paid without date", value: loading || !undated ? "—" : undatedTours.length, preset: "undated" as const },
        { label: "Payments to review", value: loading || openPayments === null ? "—" : openPayments, preset: null },
      ].map((item) => {
        const card = <><span className="block text-xs text-muted-foreground">{item.label}</span><span className="mt-1 block font-[family-name:var(--font-editorial)] text-2xl">{item.value}</span></>;
        const cls = "min-w-0 border border-border bg-background p-3 hover:border-primary focus-visible:ring-2 focus-visible:ring-primary";
        return item.preset ? <Link key={item.label} to="/admin/bookings" search={{ preset: item.preset }} className={cls}>{card}</Link> : <Link key={item.label} to="/admin/payments" className={cls}>{card}</Link>;
      })}
    </div>
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Quick actions">
      <Button asChild size="sm"><Link to="/admin/bookings/new">New booking</Link></Button>
      <Button asChild size="sm" variant="outline"><Link to="/admin/enquiries">Enquiries</Link></Button>
      <Button asChild size="sm" variant="outline"><Link to="/admin/studio-proposals">Studio proposals</Link></Button>
      <Button asChild size="sm" variant="outline"><Link to="/admin/pricing">Prices</Link></Button>
      <Button asChild size="sm" variant="outline"><Link to="/admin/availability">Availability</Link></Button>
    </div>
    {view === "list" ? <div className="mt-8 space-y-8">
      <section><AdminSectionTitle count={!loading && list ? todayRows.length : undefined}>Today</AdminSectionTitle>
        <ul className="mt-3 border-t border-border">{todayRows.map((row) => <BookingListRow key={row.id} row={row} guides={list?.guides ?? []} />)}</ul>
        {!loading && list && !todayRows.length ? <p className="mt-3 text-sm text-muted-foreground">No tours today.</p> : null}
      </section>
      <section><AdminSectionTitle count={!loading && list && undated && openPayments !== null ? issues.length : undefined}>Bookings needing attention</AdminSectionTitle>
        {openPayments !== null && openPayments > 0 ? <p className="mt-3 text-sm">{openPayments} unmatched or review-needed payment records · <Link to="/admin/payments" className="text-primary underline underline-offset-4">Open Payments →</Link></p> : null}
        <ul className="mt-3 border-t border-border">{issues.map(({ row, reason }) => <BookingListRow key={row.id} row={row} guides={list?.guides ?? undated?.guides ?? []} reason={reason} />)}</ul>
        {!loading && !incompleteResults && !issues.length && openPayments === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nothing needs attention.</p> : null}
        {!loading && incompleteResults ? <p className="mt-3 text-xs text-muted-foreground">This overview is partial. Check <Link to="/admin/bookings" className="underline">all bookings</Link> and <Link to="/admin/payments" className="underline">payments</Link> for the full picture.</p> : null}
      </section>
      <section><AdminSectionTitle count={!loading && list ? upcoming.length : undefined}>Upcoming</AdminSectionTitle>
        <ul className="mt-3 border-t border-border">{upcoming.map((row) => <BookingListRow key={row.id} row={row} guides={list?.guides ?? []} />)}</ul>
        {!loading && list && !upcoming.length ? <p className="mt-3 text-sm text-muted-foreground">No upcoming tours.</p> : null}
      </section>
    </div> : <div className="mt-8"><AdminGuideCalendar /></div>}
  </AdminShell>;
}
