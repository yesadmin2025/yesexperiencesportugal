/**
 * Read-only operational visibility. Explicit Stripe sandbox checkout sessions
 * and package payment shells do not represent real scheduled tours.
 * Never infer a test booking from a guest name, email or amount.
 */
import { isPackagePayment } from "./booking-state";

type Row = { stripe_session_id?: string | null; status?: string | null; metadata?: unknown; completeness?: { state?: string } };

export function isSandboxBooking(row: Row): boolean {
  return typeof row.stripe_session_id === "string" && row.stripe_session_id.startsWith("cs_test_");
}

export function isOperationalTour(row: Row): boolean {
  return !isSandboxBooking(row)
    && !["cancelled", "refunded", "failed"].includes(row.status ?? "")
    && row.completeness?.state !== "package_payment"
    && !isPackagePayment(row);
}
