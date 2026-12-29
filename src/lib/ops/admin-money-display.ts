/** Admin display only. Amounts are stored in minor units; do not infer payment
 * from the booking total, a voucher, or a cancellation email. */
type BookingMoney = {
  status?: string | null;
  source_channel?: string | null;
  payment_state?: string | null;
  payment_label?: string | null;
  amount_paid?: number | null;
  amount_total?: number | null;
  currency?: string | null;
  metadata?: unknown;
};

const validAmount = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
export function formatBookingMoney(amount: number | null | undefined, currency: string | null | undefined): string | null {
  if (!validAmount(amount) || !currency) return null;
  try { return new Intl.NumberFormat("en-GB", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100); }
  catch { return null; }
}

export function refundEvidence(row: BookingMoney): string | null {
  const m = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
    ? row.metadata as Record<string, unknown> : {};
  const recorded = typeof m.refund_status === "string" ? m.refund_status.toLowerCase() : "";
  if (recorded === "succeeded") return "Refund succeeded (recorded provider status)";
  if (recorded === "pending" || recorded === "submitted" || recorded === "requires_action") return "Refund not confirmed — " + recorded.replaceAll("_", " ");
  if (recorded === "failed" || recorded === "canceled" || recorded === "cancelled") return "Refund " + recorded + " — review";
  if (row.payment_state === "refunded" || row.status === "refunded") return "Refund marked on booking — provider status unverified";
  if (row.status === "cancelled") return "Cancellation recorded — refund not verified here";
  return null;
}

export function bookingMoneyDisplay(row: BookingMoney) {
  const paid = formatBookingMoney(row.amount_paid, row.currency);
  const total = formatBookingMoney(row.amount_total, row.currency);
  const closed = ["cancelled", "refunded", "failed"].includes(row.status ?? "") || ["cancelled", "refunded"].includes(row.payment_state ?? "");
  const direct = ["DIRECT", "WEBSITE"].includes((row.source_channel ?? "").toUpperCase());
  const balance = !closed && direct && row.payment_state === "partially_paid" && validAmount(row.amount_total) && validAmount(row.amount_paid)
    ? formatBookingMoney(Math.max(0, row.amount_total - row.amount_paid), row.currency) : null;
  return { paid, total, balance, refund: refundEvidence(row) };
}
