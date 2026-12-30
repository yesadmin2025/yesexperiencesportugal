import { describe, expect, it } from "vitest";
import { bookingMoneyDisplay, refundEvidence } from "@/lib/ops/admin-money-display";

describe("admin booking money display", () => {
  it("does not display the booking total as money received", () => {
    expect(bookingMoneyDisplay({ amount_total: 45000, amount_paid: null, currency: "EUR" })).toEqual({ paid: null, total: "€450.00", balance: null, refund: null });
  });
  it("displays the actual recorded deposit, total and outstanding balance in euros", () => {
    expect(bookingMoneyDisplay({ status: "paid", source_channel: "DIRECT", payment_state: "partially_paid", amount_paid: 16660, amount_total: 47600, currency: "EUR" })).toEqual({ paid: "€166.60", total: "€476.00", balance: "€309.40", refund: null });
  });
  it("does not infer a direct refund from a cancelled OTA booking", () => {
    expect(refundEvidence({ status: "cancelled", source_channel: "VIATOR", payment_state: "cancelled" })).toBe("Cancellation recorded — refund not verified here");
  });
  it("does not turn a pending Stripe refund into a successful refund", () => {
    expect(refundEvidence({ status: "refunded", payment_state: "refunded", metadata: { refund_status: "pending" } })).toBe("Refund not confirmed — pending");
    expect(refundEvidence({ status: "refunded", metadata: {} })).toBe("Refund marked on booking — provider status unverified");
    expect(refundEvidence({ status: "refunded", metadata: { refund_status: "succeeded" } })).toBe("Refund succeeded (recorded provider status)");
  });
  it("does not infer an outstanding balance for closed or OTA bookings", () => {
    const row = { amount_paid: 16660, amount_total: 47600, currency: "EUR", payment_state: "partially_paid" };
    expect(bookingMoneyDisplay({ ...row, source_channel: "VIATOR" }).balance).toBeNull();
    expect(bookingMoneyDisplay({ ...row, source_channel: "DIRECT", status: "cancelled" }).balance).toBeNull();
  });
});
