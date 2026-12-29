/**
 * Operational booking hub: admin-only reads, quick edits, ingestion controls
 * and the Needs Review queue.
 *
 * Money is never recomputed here. Amounts, Stripe references and refunds stay
 * under the existing checkout and cancelAndRefundBooking paths; this file only
 * records operational truth (guide, pickup, timing, status labels, notes) and
 * audits every edit.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { canonicalize, canonicalizeAll, type ActiveAssignment, type RawBooking } from "@/lib/ops/booking-read-model";
import { buildBookingBriefSections, briefSectionsToText, type BriefBookingRow } from "@/lib/ops/booking-brief";
import { normalizeSnapshotItinerary } from "@/lib/booking-snapshot-contract";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || data !== true) throw new Error("Forbidden");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadActiveAssignments(admin: any, bookingIds: string[]): Promise<ActiveAssignment[]> {
  if (bookingIds.length === 0) return [];
  const out: ActiveAssignment[] = [];
  for (let i = 0; i < bookingIds.length; i += 200) {
    const { data, error } = await admin
      .from("tour_assignments")
      .select("id, booking_id, guide_id, status")
      .is("removed_at", null)
      .in("booking_id", bookingIds.slice(i, i + 200));
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as ActiveAssignment[]));
  }
  return out;
}

const notifyGuides = async (id: string) => { try { const { dispatchGuideAssignmentEmails } = await import("@/lib/guide-notify.server"); await dispatchGuideAssignmentEmails(id); } catch (e) { console.error("guide notify failed", e); } };

export const OPS_CHANNELS = ["WEBSITE", "DIRECT", "VIATOR", "GETYOURGUIDE", "BOKUN", "OTHER"] as const;

const LIST_COLUMNS = [
  "id", "created_at", "booking_type", "source", "source_channel", "source_tour_id", "tour_title",
  "external_booking_ref", "customer_name", "customer_email", "customer_phone", "guests",
  "preferred_date", "start_time", "pickup_location", "amount_total", "amount_paid", "currency",
  "status", "metadata", "payment_status", "assigned_guide_id", "review_required", "review_reason",
  "cancelled_at", "stripe_session_id", "booking_details",
].join(", ");

/** Party + stops summary derived from the frozen checkout snapshot, for list rows. */
export function listRowExtras(bookingDetails: Json | null | undefined): {
  adults: number | null; minors: number; stops: string[];
} {
  const details = bookingDetails && typeof bookingDetails === "object" && !Array.isArray(bookingDetails)
    ? (bookingDetails as Record<string, unknown>) : {};
  const snap = details.snapshot && typeof details.snapshot === "object" && !Array.isArray(details.snapshot)
    ? (details.snapshot as Record<string, unknown>) : null;
  if (!snap) return { adults: null, minors: 0, stops: [] };
  const composition = snap.composition && typeof snap.composition === "object" && !Array.isArray(snap.composition)
    ? (snap.composition as Record<string, unknown>) : {};
  const adults = Number(composition.adults);
  const minorAges = Array.isArray(composition.minorAges) ? composition.minorAges : [];
  return {
    adults: Number.isFinite(adults) && adults > 0 ? adults : null,
    minors: minorAges.length,
    stops: normalizeSnapshotItinerary(snap.itinerary).map((s) => s.label),
  };
}

const listInput = z.object({
  search: z.string().max(200).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  undatedOnly: z.boolean().optional(),
  operationsOnly: z.boolean().optional(),
  channels: z.array(z.enum(OPS_CHANNELS)).optional(),
  status: z.enum(["pending", "paid", "cancelled", "refunded", "failed", "all"]).default("all"),
  paymentStatus: z.enum(["PAID", "PENDING_PAYMENT", "REFUNDED", "UNKNOWN", "all"]).default("all"),
  guide: z.string().optional(), // uuid | "unassigned" | "all"
  paymentState: z.enum(["paid", "partially_paid", "paid_via_parent", "refunded", "cancelled", "awaiting_payment", "unknown", "all"]).default("all"),
  completenessState: z.enum(["complete", "incomplete", "package_payment", "all"]).default("all"),
  tour: z.string().max(200).optional(),
  reviewOnly: z.boolean().optional(),
  offset: z.number().int().min(0).default(0),
  limit: z.number().int().min(1).max(500).default(200),
});

export const listOpsBookings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => listInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const term = data.search?.trim();
    let paymentBookingIds: string[] = [];
    if (term && term.length >= 2) {
      const safeRef = term.replace(/[%,()]/g, " ").trim();
      if (safeRef) {
        const { data: payments, error: paymentError } = await supabaseAdmin.from("payment_records")
          .select("booking_id")
          .or(`external_reference.ilike.%${safeRef}%,provider_payment_id.ilike.%${safeRef}%`)
          .not("booking_id", "is", null).limit(500);
        if (paymentError) throw new Error(paymentError.message);
        paymentBookingIds = [...new Set((payments ?? []).map((p) => p.booking_id).filter((id): id is string => Boolean(id)))];
      }
    }

    let query = supabaseAdmin
      .from("bookings")
      .select(LIST_COLUMNS, { count: "exact" })
      .order("preferred_date", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true });

    if (data.status !== "all") query = query.eq("status", data.status);
    if (data.paymentStatus !== "all") query = query.eq("payment_status", data.paymentStatus);
    if (data.dateFrom) query = query.gte("preferred_date", data.dateFrom);
    if (data.dateTo) query = query.lte("preferred_date", data.dateTo);
    if (data.undatedOnly) query = query.is("preferred_date", null);
    if (data.channels && data.channels.length > 0) query = query.in("source_channel", data.channels);
    if (data.reviewOnly) query = query.eq("review_required", true);
    if (data.tour) {
      const safeTour = data.tour.replace(/[%,()]/g, " ").trim();
      if (safeTour) query = query.or(`source_tour_id.ilike.%${safeTour}%,tour_title.ilike.%${safeTour}%`);
    }

    if (term) {
      const safe = term.replace(/[%,()]/g, " ").trim();
      if (safe) {
        query = query.or(
          [
            ...(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safe) ? [`id.eq.${safe}`] : []),
            `customer_name.ilike.%${safe}%`,
            `customer_email.ilike.%${safe}%`,
            `customer_phone.ilike.%${safe}%`,
            `external_booking_ref.ilike.%${safe}%`,
            `stripe_session_id.ilike.%${safe}%`,
            `tour_title.ilike.%${safe}%`,
            `source_tour_id.ilike.%${safe}%`,
            ...(paymentBookingIds.length ? [`id.in.(${paymentBookingIds.join(",")})`] : []),
          ].join(","),
        );
      }
    }

    const postFilter = data.operationsOnly || (data.guide && data.guide !== "all") || data.paymentState !== "all" || data.completenessState !== "all";
    const list: RawBooking[] = [];
    let count = 0;
    if (postFilter) {
      for (let from = 0; ; from += 500) {
        const result = await query.range(from, from + 499);
        if (result.error) throw new Error(result.error.message);
        list.push(...((result.data ?? []) as unknown as RawBooking[]));
        if ((result.data ?? []).length < 500) break;
      }
    } else {
      const result = await query.range(data.offset, data.offset + data.limit - 1);
      if (result.error) throw new Error(result.error.message);
      list.push(...((result.data ?? []) as unknown as RawBooking[]));
      count = result.count ?? 0;
    }
    // Guide truth = active tour_assignments (never the mirror column).
    const assignments = await loadActiveAssignments(supabaseAdmin, list.map((r) => r.id));
    let rows = canonicalizeAll(list, assignments).map((r) => ({ ...r, ...listRowExtras(r.booking_details) }));
    if (data.operationsOnly) rows = rows.filter((r) => r.status !== "cancelled" && r.status !== "refunded" && r.status !== "failed" && r.completeness.state !== "package_payment");
    if (data.guide && data.guide !== "all") {
      rows = rows.filter((r) => (data.guide === "unassigned" ? r.guide_id === null : r.guide_id === data.guide));
    }
    if (data.paymentState !== "all") rows = rows.filter((r) => r.payment_state === data.paymentState);
    if (data.completenessState !== "all") rows = rows.filter((r) => r.completeness.state === data.completenessState);
    if (postFilter) { count = rows.length; rows = rows.slice(data.offset, data.offset + data.limit); }

    const { data: guides } = await supabaseAdmin
      .from("guides")
      .select("id, name, active, email")
      .order("name", { ascending: true });

    const { count: reviewCount } = await supabaseAdmin
      .from("booking_ingestion_candidates")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");

    return { bookings: rows, guides: guides ?? [], reviewCount: reviewCount ?? 0, total: count ?? 0 };
  });

export const getOpsBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!booking) return { booking: null, guides: [], ingestion: [], brief: [], briefText: "", briefDraft: null };

    const { data: guides } = await supabaseAdmin
      .from("guides")
      .select("id, name, email, phone, active")
      .order("name", { ascending: true });

    const { data: ingestion } = await supabaseAdmin
      .from("booking_ingestion_log")
      .select("id, created_at, action, parse_status, parser, reason, confidence, subject, gmail_message_id")
      .eq("matched_booking_id", data.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const [active] = await loadActiveAssignments(supabaseAdmin, [booking.id]);
    const canonical = canonicalize(booking as unknown as RawBooking, active);
    const sections = buildBookingBriefSections(booking as unknown as BriefBookingRow);
    const metadata = (booking.metadata ?? {}) as Record<string, unknown>;
    const draft = typeof metadata["guide_brief_draft"] === "string" ? (metadata["guide_brief_draft"] as string) : null;

    return {
      booking: { ...booking, ...canonical } as typeof booking & typeof canonical,
      guides: guides ?? [],
      ingestion: ingestion ?? [],
      brief: sections,
      briefText: briefSectionsToText(sections),
      briefDraft: draft,
    };
  });

const editInput = z.object({
  id: z.string().uuid(),
  assignedGuideId: z.string().uuid().nullable().optional(),
  pickupLocation: z.string().trim().max(300).nullable().optional(),
  dropoffLocation: z.string().trim().max(300).nullable().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  startTime: z.string().trim().max(20).nullable().optional(),
  guests: z.number().int().min(1).max(200).optional(),
  language: z.string().trim().max(80).nullable().optional(),
  tourTitle: z.string().trim().max(200).nullable().optional(),
  paymentStatus: z.enum(["PAID", "PENDING_PAYMENT", "REFUNDED", "UNKNOWN"]).optional(),
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  appendOperationalNote: z.string().trim().max(2000).optional(),
  clientNotes: z.string().trim().max(2000).nullable().optional(),
  reviewRequired: z.boolean().optional(),
  reviewReason: z.string().trim().max(400).nullable().optional(),
});

/**
 * Operational edits only. It never touches amount_total, Stripe references or
 * refunds; `status` here is the operational label, money movement still goes
 * through cancelAndRefundBooking.
 */
export const updateOpsBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => editInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: booking, error: readError } = await supabaseAdmin
      .from("bookings")
      .select("id, status, payment_status, assigned_guide_id, guests, pickup_location, dropoff_location, preferred_date, start_time, language, tour_title, operational_notes, client_notes, review_required, review_reason, metadata")
      .eq("id", data.id)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!booking) throw new Error("Booking not found.");

    const patch: Record<string, unknown> = {};
    const changes: Record<string, { from: string | null; to: string | null }> = {};
    const set = (column: string, to: unknown) => {
      const from = (booking as Record<string, unknown>)[column];
      if (to === from) return;
      patch[column] = to;
      changes[column] = { from: from == null ? null : String(from), to: to == null ? null : String(to) };
    };

    // Guide changes go through the assignment RPCs (conflict guards, mirror
    // sync, activity log). The mirror column is never written directly.
    let guideChanged = false;
    if (data.assignedGuideId !== undefined) {
      const { error: rpcError } = data.assignedGuideId
        ? await context.supabase.rpc("ops_assign_guide", { _booking_id: data.id, _guide_id: data.assignedGuideId })
        : await context.supabase.rpc("ops_remove_assignment", { _booking_id: data.id });
      if (rpcError) throw new Error(rpcError.message);
      guideChanged = true;
    }
    if (data.pickupLocation !== undefined) set("pickup_location", data.pickupLocation || null);
    if (data.dropoffLocation !== undefined) set("dropoff_location", data.dropoffLocation || null);
    if (data.preferredDate !== undefined) set("preferred_date", data.preferredDate);
    if (data.startTime !== undefined) set("start_time", data.startTime || null);
    if (data.guests !== undefined) set("guests", data.guests);
    if (data.language !== undefined) set("language", data.language || null);
    if (data.tourTitle !== undefined) set("tour_title", data.tourTitle || null);
    if (data.paymentStatus !== undefined) set("payment_status", data.paymentStatus);
    if (data.clientNotes !== undefined) set("client_notes", data.clientNotes || null);
    if (data.reviewRequired !== undefined) set("review_required", data.reviewRequired);
    if (data.reviewReason !== undefined) set("review_reason", data.reviewReason || null);
    if (data.status !== undefined) {
      set("status", data.status);
      if (data.status === "cancelled") patch["cancelled_at"] = new Date().toISOString();
    }
    if (data.appendOperationalNote) {
      const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
      const next = [booking.operational_notes, `[${stamp}] ${data.appendOperationalNote}`]
        .filter(Boolean)
        .join("\n");
      set("operational_notes", next);
    }

    if (Object.keys(patch).length === 0) { if (guideChanged) await notifyGuides(data.id); return { ok: true, changed: guideChanged }; }

    const previousMetadata =
      booking.metadata && typeof booking.metadata === "object" && !Array.isArray(booking.metadata)
        ? (booking.metadata as Record<string, unknown>)
        : {};
    const priorEdits = Array.isArray(previousMetadata["ops_edits"]) ? (previousMetadata["ops_edits"] as Json[]) : [];
    patch["metadata"] = {
      ...previousMetadata,
      ops_edits: [...priorEdits.slice(-99), { at: new Date().toISOString(), by: context.userId, changes }],
    } as Json;

    const { error: updateError } = await supabaseAdmin
      .from("bookings")
      .update(patch as never)
      .eq("id", booking.id);
    if (updateError) throw new Error(updateError.message);
    await notifyGuides(booking.id);
    return { ok: true, changed: true, changes };
  });

export const saveOpsBriefDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), draft: z.string().max(20000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("bookings").select("metadata").eq("id", data.id).maybeSingle();
    const metadata =
      row?.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const { error } = await supabaseAdmin
      .from("bookings")
      .update({
        metadata: {
          ...metadata,
          guide_brief_draft: data.draft,
          guide_brief_draft_at: new Date().toISOString(),
          guide_brief_draft_by: context.userId,
        } as NonNullable<Json>,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------------------------------------------------------------- review queue */

export const listOpsReviewCandidates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ status: z.enum(["pending", "approved", "ignored", "matched", "all"]).default("pending") }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin
      .from("booking_ingestion_candidates")
      .select("id, created_at, received_at, source, source_channel, subject, source_email_url, detected, missing_fields, confidence, reason, status, matched_booking_id, created_booking_id")
      .order("created_at", { ascending: false })
      .limit(100);
    if (data.status !== "all") query = query.eq("status", data.status);
    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    return { candidates: rows ?? [] };
  });

const resolveInput = z.object({
  id: z.string().uuid(),
  action: z.enum(["approve", "match", "ignore"]),
  bookingId: z.string().uuid().optional(),
  edits: z
    .object({
      customerName: z.string().trim().max(200).optional(),
      customerEmail: z.string().trim().email().max(200).optional(),
      customerPhone: z.string().trim().max(60).optional(),
      tourTitle: z.string().trim().max(200).optional(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      startTime: z.string().trim().max(20).optional(),
      pax: z.number().int().min(1).max(60).optional(),
      pickup: z.string().trim().max(300).optional(),
      language: z.string().trim().max(80).optional(),
      status: z.enum(["pending", "paid"]).optional(),
      paymentStatus: z.enum(["PAID", "PENDING_PAYMENT", "UNKNOWN"]).optional(),
    })
    .optional(),
});

/** Approve / match / ignore a reviewed email candidate. Never auto-confirms. */
export const resolveOpsReviewCandidate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => resolveInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: candidate, error } = await supabaseAdmin
      .from("booking_ingestion_candidates")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!candidate) throw new Error("Candidate not found.");
    if (candidate.status !== "pending") return { ok: true, alreadyResolved: true };

    const detected = (candidate.detected ?? {}) as Record<string, unknown>;
    const edits = data.edits ?? {};
    const stamp = new Date().toISOString();

    if (data.action === "ignore") {
      await supabaseAdmin
        .from("booking_ingestion_candidates")
        .update({ status: "ignored", resolved_by: context.userId, resolved_at: stamp })
        .eq("id", data.id);
      await supabaseAdmin.from("booking_ingestion_log").insert({
        source: candidate.source, source_channel: candidate.source_channel,
        gmail_message_id: candidate.gmail_message_id, subject: candidate.subject,
        parser: "manual", parse_status: "reviewed", action: "ignored",
        reason: "ignored_by_admin", actor_user_id: context.userId,
      });
      return { ok: true, action: "ignored" };
    }

    if (data.action === "match") {
      if (!data.bookingId) throw new Error("bookingId is required to match an existing reservation.");
      await supabaseAdmin
        .from("bookings")
        .update({
          source_message_id: candidate.gmail_message_id,
          source_thread_id: candidate.gmail_thread_id,
          source_email_url: candidate.source_email_url,
          source_channel: candidate.source_channel,
          sync_status: "synced",
          last_synced_at: stamp,
        })
        .eq("id", data.bookingId);
      await supabaseAdmin
        .from("booking_ingestion_candidates")
        .update({ status: "matched", matched_booking_id: data.bookingId, resolved_by: context.userId, resolved_at: stamp })
        .eq("id", data.id);
      await supabaseAdmin.from("booking_ingestion_log").insert({
        source: candidate.source, source_channel: candidate.source_channel,
        gmail_message_id: candidate.gmail_message_id, subject: candidate.subject,
        parser: "manual", parse_status: "reviewed", action: "updated",
        matched_booking_id: data.bookingId, reason: "matched_by_admin", actor_user_id: context.userId,
      });
      return { ok: true, action: "matched", bookingId: data.bookingId };
    }

    const email = (edits.customerEmail ?? (detected["customerEmail"] as string | null) ?? "").toLowerCase();
    const date = edits.date ?? (detected["date"] as string | null) ?? null;
    if (!email || !date) throw new Error("A customer email and a tour date are required before approving.");

    const row = {
      booking_type: "signature" as const,
      source: candidate.source,
      source_channel: candidate.source_channel,
      external_booking_ref: (detected["externalBookingRef"] as string | null) ?? null,
      external_product_ref: (detected["externalProductRef"] as string | null) ?? null,
      source_message_id: candidate.gmail_message_id,
      source_thread_id: candidate.gmail_thread_id,
      source_email_url: candidate.source_email_url,
      tour_title: edits.tourTitle ?? ((detected["tourTitle"] as string | null) ?? null),
      customer_name: edits.customerName ?? ((detected["customerName"] as string | null) ?? null),
      customer_email: email,
      customer_phone: edits.customerPhone ?? ((detected["customerPhone"] as string | null) ?? null),
      preferred_date: date,
      start_time: edits.startTime ?? ((detected["startTime"] as string | null) ?? null),
      guests: edits.pax ?? (typeof detected["pax"] === "number" ? (detected["pax"] as number) : 1),
      pickup_location: edits.pickup ?? ((detected["pickup"] as string | null) ?? null),
      language: edits.language ?? ((detected["language"] as string | null) ?? null),
      status: edits.status ?? "pending",
      payment_status: edits.paymentStatus ?? ((detected["paymentStatus"] as string | null) ?? "UNKNOWN"),
      amount_total: 0,
      amount_paid: typeof detected["amountPaid"] === "number" ? (detected["amountPaid"] as number) : null,
      currency: typeof detected["currency"] === "string" ? (detected["currency"] as string).toLowerCase() : "eur",
      inclusions: (detected["inclusions"] ?? null) as Json,
      exclusions: (detected["exclusions"] ?? null) as Json,
      extras: (detected["extras"] ?? null) as Json,
      client_notes: (detected["notes"] as string | null) ?? null,
      source_raw_payload: { approved_from_candidate: candidate.id } as unknown as Json,
      sync_status: "synced",
      last_synced_at: stamp,
      review_required: false,
    };

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("bookings")
      .insert(row)
      .select("id")
      .maybeSingle();
    if (insertError) throw new Error(insertError.message);

    await supabaseAdmin
      .from("booking_ingestion_candidates")
      .update({ status: "approved", created_booking_id: inserted?.id ?? null, resolved_by: context.userId, resolved_at: stamp })
      .eq("id", data.id);
    await supabaseAdmin.from("booking_ingestion_log").insert({
      source: candidate.source, source_channel: candidate.source_channel,
      gmail_message_id: candidate.gmail_message_id, subject: candidate.subject,
      parser: "manual", parse_status: "reviewed", action: "created",
      matched_booking_id: inserted?.id ?? null, reason: "approved_by_admin", actor_user_id: context.userId,
    });

    // Auto-assign the least busy free guide; conflicts and availability are
    // enforced by the database. The office can still reassign in Operations.
    let assignedGuideId: string | null = null;
    if (inserted?.id) {
      const { data: gid, error: autoErr } = await context.supabase.rpc("ops_auto_assign_guide", { _booking_id: inserted.id });
      if (autoErr) console.error("auto-assign failed", autoErr.message);
      assignedGuideId = (gid as string | null) ?? null;
      if (assignedGuideId) await notifyGuides(inserted.id);
    }

    return { ok: true, action: "created", bookingId: inserted?.id ?? null, assignedGuideId };
  });

/* ------------------------------------------------------------- ingestion runs */

export const getOpsIntegrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { gmailConfigured } = await import("@/lib/ingestion/gmail.server");
    const { bokunConfigured } = await import("@/lib/integrations/bokun.server");

    const { data: state } = await supabaseAdmin
      .from("integration_state")
      .select("id, enabled, cursor, last_run_at, last_status, last_error, detail");

    const { data: recent } = await supabaseAdmin
      .from("booking_ingestion_log")
      .select("id, created_at, action, parse_status, reason, subject, source_channel, matched_booking_id")
      .order("created_at", { ascending: false })
      .limit(30);

    return {
      gmail: { configured: gmailConfigured() },
      bokun: { configured: bokunConfigured() },
      state: state ?? [],
      recent: recent ?? [],
    };
  });

const runInput = z.object({
  days: z.number().int().min(1).max(365).default(120),
  dryRun: z.boolean().default(true),
  futureOnly: z.boolean().default(true),
  maxMessages: z.number().int().min(1).max(200).default(60),
});

/** Scans Gmail (inbox Bókun notifications + sent vouchers) and ingests. */
export const runOpsEmailIngestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => runInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { gmailConfigured, buildQueries, listMessageIds, getMessage } = await import("@/lib/ingestion/gmail.server");
    const { ingestEmailMessage } = await import("@/lib/ingestion/booking-ingest.server");

    if (!gmailConfigured()) {
      return { ok: false as const, configured: false as const, outcomes: [], summary: {} as Record<string, number> };
    }

    const outcomes: Array<{ action: string; subject: string; reason: string | null; bookingId: string | null }> = [];
    let scanned = 0;

    for (const { query, mailbox } of buildQueries(data.days)) {
      const ids = await listMessageIds(query, Math.ceil(data.maxMessages / 2));
      const messages = [] as Awaited<ReturnType<typeof getMessage>>[];
      for (const { id } of ids) {
        messages.push(await getMessage(id, mailbox));
      }
      // Oldest first, so a creation is recorded before its later cancellation.
      messages.sort((a, b) => (a.receivedAt ?? "").localeCompare(b.receivedAt ?? ""));
      for (const message of messages) {
        scanned += 1;
        if (mailbox === "INTERNAL") {
          // Our own booking notification: enrich the existing Stripe row only.
          const { enrichFromInternalNotification } = await import(
            "@/lib/ingestion/stripe-voucher-reconcile.server"
          );
          const outcome = await enrichFromInternalNotification(supabaseAdmin, message, {
            dryRun: data.dryRun,
          });
          outcomes.push({
            action: `internal_${outcome.action}`,
            subject: message.subject,
            reason: outcome.reason,
            bookingId: outcome.bookingId,
          });
          continue;
        }
        const results = await ingestEmailMessage(
          supabaseAdmin,
          {
            gmailMessageId: message.id,
            gmailThreadId: message.threadId,
            subject: message.subject,
            from: message.from,
            body: message.body,
            receivedAt: message.receivedAt,
            mailbox: message.mailbox as "INBOX" | "SENT",
          },
          { dryRun: data.dryRun, futureOnly: data.futureOnly },
        );
        for (const result of results) {
          outcomes.push({
            action: result.action,
            subject: message.subject,
            reason: result.reason,
            bookingId: result.bookingId,
          });
        }
      }
    }

    const summary = outcomes.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.action] = (acc[entry.action] ?? 0) + 1;
      return acc;
    }, {});

    if (!data.dryRun) {
      await supabaseAdmin.from("integration_state").upsert({
        id: "gmail_bookings",
        enabled: true,
        last_run_at: new Date().toISOString(),
        last_status: "ok",
        last_error: null,
        detail: { scanned, summary, days: data.days, by: context.userId } as unknown as NonNullable<Json>,
      });
    }

    return { ok: true as const, configured: true as const, scanned, dryRun: data.dryRun, outcomes, summary };
  });

/* -------------------------------------------------------- reconciliation report */

export type ReconciliationGroup =
  | "enriched"
  | "created"
  | "duplicate"
  | "skipped"
  | "conflict";

const RECON_GROUP: Record<string, ReconciliationGroup> = {
  updated: "enriched",
  created: "created",
  cancelled: "enriched",
  duplicate: "duplicate",
  ignored: "skipped",
  needs_review: "conflict",
};

const reconInput = z.object({
  days: z.number().int().min(1).max(365).default(30),
  limit: z.number().int().min(1).max(500).default(200),
});

/**
 * What the last reconciliation passes actually did: which reservations were
 * enriched, which were newly created, which were skipped as duplicates or as
 * cancelled/past/unconfirmed, and which need a human decision. Also lists the
 * Stripe-paid reservations still missing operational detail.
 */
export const listOpsReconciliation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reconInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const since = new Date(Date.now() - data.days * 86_400_000).toISOString();
    const { data: log } = await supabaseAdmin
      .from("booking_ingestion_log")
      .select(
        "id, created_at, source, source_channel, subject, parser, parse_status, action, reason, matched_booking_id, confidence",
      )
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(data.limit);

    const rows = (log ?? []).map((entry) => ({
      ...entry,
      group: RECON_GROUP[entry.action ?? ""] ?? ("skipped" as ReconciliationGroup),
    }));

    const summary = rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.group] = (acc[row.group] ?? 0) + 1;
      return acc;
    }, {});

    // Stripe-paid reservations that still read as shells in the diary.
    const today = new Date().toISOString().slice(0, 10);
    const { data: shells } = await supabaseAdmin
      .from("bookings")
      .select("id, created_at, customer_name, customer_email, tour_title, preferred_date, guests, pickup_location, amount_total, currency, stripe_session_id")
      .not("stripe_session_id", "is", null)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(100);

    const incompleteStripe = (shells ?? []).filter((row) => {
      const future = !row.preferred_date || row.preferred_date >= today;
      const missing = !row.preferred_date || !row.pickup_location || !row.tour_title || !row.customer_name;
      return future && missing;
    });

    return { ok: true as const, days: data.days, rows, summary, incompleteStripe };
  });

/* --------------------------------------------- one-time Stripe voucher repair */

const voucherReconInput = z.object({
  dryRun: z.boolean().default(true),
  maxRows: z.number().int().min(1).max(120).default(60),
  maxMessagesPerGuest: z.number().int().min(1).max(20).default(8),
  includeInternalNotifications: z.boolean().default(true),
  notificationDays: z.number().int().min(1).max(365).default(365),
  maxNotifications: z.number().int().min(1).max(300).default(150),
});

/**
 * Historical repair pass: matches Stripe-paid reservations that still lack
 * operational detail against the confirmation/voucher emails already sent to
 * the same guest. Never creates reservations, never rewrites payment truth.
 */
export const runOpsVoucherReconciliation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => voucherReconInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { reconcileStripeVouchers } = await import("@/lib/ingestion/stripe-voucher-reconcile.server");
    const report = await reconcileStripeVouchers(supabaseAdmin, {
      dryRun: data.dryRun,
      maxRows: data.maxRows,
      maxMessagesPerGuest: data.maxMessagesPerGuest,
      includeInternalNotifications: data.includeInternalNotifications,
      notificationDays: data.notificationDays,
      maxNotifications: data.maxNotifications,
    });
    return { ok: true as const, report };
  });

/** Last stored result of the voucher reconciliation pass. */
export const getOpsVoucherReconciliationReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: state } = await supabaseAdmin
      .from("integration_state")
      .select("last_run_at, last_status, last_error, detail")
      .eq("id", "stripe_voucher_reconcile")
      .maybeSingle();
    return { ok: true as const, state: state ?? null };
  });


/* ----------------------------------------------------- WhatsApp evidence source */

/** Connection state, health counters and the last inbound/history events. */
export const getOpsWhatsAppStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { whatsappConfigured, getWhatsAppNumber } = await import("@/lib/whatsapp/client.server");

    const configured = whatsappConfigured();
    let number: Awaited<ReturnType<typeof getWhatsAppNumber>> = null;
    let numberError: string | null = null;
    if (configured) {
      try {
        number = await getWhatsAppNumber();
      } catch (error) {
        numberError = error instanceof Error ? error.message : "unknown_error";
      }
    }

    const { data: state } = await supabaseAdmin
      .from("integration_state")
      .select("id, enabled, last_run_at, last_status, last_error, detail")
      .in("id", ["whatsapp_inbound", "whatsapp_reconcile", "whatsapp_history"]);

    const { count: messageCount } = await supabaseAdmin
      .from("whatsapp_messages")
      .select("id", { count: "exact", head: true });
    const { count: conversationCount } = await supabaseAdmin
      .from("whatsapp_conversations")
      .select("id", { count: "exact", head: true });
    const { count: matchedCount } = await supabaseAdmin
      .from("whatsapp_messages")
      .select("id", { count: "exact", head: true })
      .not("matched_booking_id", "is", null);
    const { count: reviewCount } = await supabaseAdmin
      .from("whatsapp_messages")
      .select("id", { count: "exact", head: true })
      .not("review_reason", "is", null);
    const { count: unprocessedCount } = await supabaseAdmin
      .from("whatsapp_messages")
      .select("id", { count: "exact", head: true })
      .is("processed_at", null);

    const { data: lastInbound } = await supabaseAdmin
      .from("whatsapp_messages")
      .select("sent_at, created_at, direction")
      .eq("direction", "inbound")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: lastEvent } = await supabaseAdmin
      .from("whatsapp_webhook_events")
      .select("event, received_at, processed_at, processing_error")
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return {
      ok: true as const,
      configured,
      number,
      numberError,
      state: state ?? [],
      counts: {
        messages: messageCount ?? 0,
        conversations: conversationCount ?? 0,
        matched: matchedCount ?? 0,
        needsReview: reviewCount ?? 0,
        unprocessed: unprocessedCount ?? 0,
      },
      lastInboundAt: lastInbound?.sent_at ?? lastInbound?.created_at ?? null,
      lastEvent: lastEvent ?? null,
    };
  });

const whatsappRunInput = z.object({
  dryRun: z.boolean().default(true),
  limit: z.number().int().min(1).max(500).default(200),
  onlyUnprocessed: z.boolean().default(false),
});

/** Re-reads stored WhatsApp messages and reconciles them against reservations. */
export const runOpsWhatsAppReconciliation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => whatsappRunInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { reconcileStoredWhatsAppMessages } = await import("@/lib/whatsapp/reconcile.server");
    const report = await reconcileStoredWhatsAppMessages(supabaseAdmin, {
      dryRun: data.dryRun,
      limit: data.limit,
      onlyUnprocessed: data.onlyUnprocessed,
    });
    return { ok: true as const, report };
  });

/**
 * Asks WhatsApp for past chats and contacts (when Meta's post-connection window
 * allows it) and reconciles everything already stored.
 */
export const runOpsWhatsAppHistoryImport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        dryRun: z.boolean().default(true),
        requestSync: z.boolean().default(true),
        limit: z.number().int().min(1).max(500).default(300),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { importWhatsAppHistory } = await import("@/lib/whatsapp/reconcile.server");
    const result = await importWhatsAppHistory(supabaseAdmin, {
      dryRun: data.dryRun,
      requestSync: data.requestSync,
      limit: data.limit,
    });
    return { ok: true as const, ...result };
  });

/** The WhatsApp conversation linked to one reservation, newest message last. */
export const listOpsWhatsAppForBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ bookingId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { normalizePhone, phoneTail } = await import("@/lib/whatsapp/phone");

    const { data: booking } = await supabaseAdmin
      .from("bookings")
      .select("customer_phone, metadata")
      .eq("id", data.bookingId)
      .maybeSingle();

    const metadata = (booking?.metadata ?? {}) as Record<string, unknown>;
    const evidenceRaw = (metadata["whatsapp_evidence"] ?? null) as Record<string, unknown> | null;
    const evidence = (evidenceRaw ?? null) as Json;
    const evidencePhone =
      evidenceRaw && typeof evidenceRaw["phone"] === "string" ? (evidenceRaw["phone"] as string) : null;
    const phone = normalizePhone(evidencePhone ?? booking?.customer_phone ?? null);

    let query = supabaseAdmin
      .from("whatsapp_messages")
      .select("id, provider_message_id, phone_e164, direction, sent_at, body, delivery_status, match_rule, match_confidence, review_reason, matched_booking_id, parsed")
      .order("sent_at", { ascending: true })
      .limit(80);

    const tail = phoneTail(phone);
    query = tail
      ? query.or(`matched_booking_id.eq.${data.bookingId},phone_e164.ilike.%${tail}%`)
      : query.eq("matched_booking_id", data.bookingId);

    const { data: messages } = await query;

    const { data: conversation } = phone
      ? await supabaseAdmin
          .from("whatsapp_conversations")
          .select("phone_e164, display_name, message_count, first_message_at, last_message_at, review_reason")
          .eq("phone_e164", phone)
          .maybeSingle()
      : { data: null };

    return {
      ok: true as const,
      phone,
      evidence,
      conversation: conversation ?? null,
      messages: messages ?? [],
    };
  });
