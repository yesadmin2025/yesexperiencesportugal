import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { canonicalize } from "@/lib/ops/booking-read-model";
import { BookingListRow } from "@/components/admin/ops/BookingListRow";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

const base = {
  id: "synthetic-booking",
  status: "paid",
  payment_status: "PARTIAL",
  source_channel: "DIRECT",
  stripe_session_id: null,
  tour_title: "Synthetic experience",
  source_tour_id: "synthetic",
  customer_name: "Synthetic guest",
  preferred_date: "2027-03-02",
  pickup_location: "Synthetic pickup",
  guests: 4,
  amount_total: 47600,
  amount_paid: 16660,
  currency: "EUR",
};
const render = (overrides = {}) => renderToStaticMarkup(createElement(BookingListRow, {
  row: canonicalize({ ...base, ...overrides }, null),
  guides: [],
})).replace(/<!--.*?-->/g, "");

describe("admin booking row uses explicit labelled amounts", () => {
  it("renders a deposit and outstanding balance without cents inflation", () => {
    const markup = render();
    expect(markup).toContain("€166.60");
    expect(markup).toContain("€476.00");
    expect(markup).toContain("€309.40");
    expect(markup).not.toContain("€16,660");
  });
  it("does not imply a missing payment amount was received", () => {
    expect(render({ amount_paid: null })).toContain("Recorded paid: Not recorded");
  });
  it("exposes a pending refund and clearly identifies test checkout records", () => {
    expect(render({ status: "refunded", payment_status: "REFUNDED", metadata: { refund_status: "pending" } })).toContain("Refund not confirmed");
    expect(render({ stripe_session_id: "cs_test_synthetic" })).toContain("Test checkout (not an operational tour)");
  });
});
