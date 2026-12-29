import { describe, expect, it } from "vitest";
import { isOperationalTour, isSandboxBooking } from "@/lib/ops/operational-visibility";

describe("operational booking visibility", () => {
  it("excludes explicit test checkouts without deleting the booking", () => {
    const row = { status: "paid", stripe_session_id: "cs_test_synthetic" };
    expect(isSandboxBooking(row)).toBe(true);
    expect(isOperationalTour(row)).toBe(false);
    expect(row.status).toBe("paid");
  });
  it("retains live, direct manual and pending operational tours", () => {
    expect(isOperationalTour({ status: "paid", stripe_session_id: "cs_live_synthetic" })).toBe(true);
    expect(isOperationalTour({ status: "paid", stripe_session_id: null })).toBe(true);
    expect(isOperationalTour({ status: "pending" })).toBe(true);
  });
  it("does not mistake a package payment or cancelled/refunded booking for a tour", () => {
    expect(isOperationalTour({ status: "paid", metadata: { financial_parent: true } })).toBe(false);
    expect(isOperationalTour({ status: "paid", completeness: { state: "package_payment" } })).toBe(false);
    expect(isOperationalTour({ status: "cancelled" })).toBe(false);
    expect(isOperationalTour({ status: "refunded" })).toBe(false);
  });
});
