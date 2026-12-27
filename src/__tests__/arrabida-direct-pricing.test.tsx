import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { HydrationBoundary, QueryClient, QueryClientProvider, dehydrate } from "@tanstack/react-query";
import { findTour } from "@/data/signatureTours";
import { VIATOR_META } from "@/data/signatureToursViator";
import { resolveJourneyPricing } from "@/data/signatureTourPricing";
import { GroupSizePriceRow } from "@/components/tours/GroupSizePriceRow";
import { TOUR_PRICE_TIERS_QUERY_KEY, useTourPriceTiers } from "@/hooks/use-tour-price-tiers";

const { select } = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select }) } }));
vi.mock("@/components/ui/PriceEur", () => ({ PriceEur: ({ amountEur }: { amountEur: number }) => <span>€{amountEur}</span> }));

const id = "arrabida-wine-allinclusive";
const tiers = { 2: 239, 3: 239, 4: 209, 5: 209, 6: 209, 7: 189, 8: 179 };
const tour = findTour(id)!;
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Approved Arrábida direct website prices", () => {
  it("keeps the fallback tiers and from-price equal to the approved row", () => {
    expect(VIATOR_META[id]?.priceTiersEUR).toEqual(tiers);
    expect(tour.priceFrom).toBe(179);
    expect(tour.contextParagraph).toContain("from €179 per person");
  });
  it.each([[2, 478], [7, 1323], [8, 1432]])("prices %i adults at €%i without changing the resolver", (adults, total) => {
    expect(resolveJourneyPricing(tour, adults, [])?.totalEur).toBe(total);
    expect(resolveJourneyPricing(tour, adults, [], { [id]: tiers })?.totalEur).toBe(total);
  });
  it("refreshes code defaults immediately, not after five minutes", async () => {
    select.mockResolvedValue({ data: [{ tour_id: id, tiers: { ...tiers, 2: 240 } }], error: null });
    function Probe() {
      const { data } = useTourPriceTiers();
      return <span data-testid="rate">{data?.[id]?.[2]}</span>;
    }
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>);
    await waitFor(() => expect(screen.getByTestId("rate").textContent).toBe("240"));
    expect(select).toHaveBeenCalledTimes(1);
    client.clear();
  });
  it("uses loader prices on first render and separates 7 and 8 travelers", () => {
    const server = new QueryClient();
    server.setQueryData(TOUR_PRICE_TIERS_QUERY_KEY, { [id]: tiers });
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><HydrationBoundary state={dehydrate(server)}><GroupSizePriceRow tour={tour} /></HydrationBoundary></QueryClientProvider>);
    const row = screen.getByTestId("group-size-price-row");
    expect(row.textContent).toContain("2–3 travelers · €239");
    expect(row.textContent).toContain("4–6 travelers · €209");
    expect(row.textContent).toContain("7 travelers · €189");
    expect(row.textContent).toContain("8 travelers · €179");
    expect(row.textContent).not.toContain("7–8");
    expect(select).not.toHaveBeenCalled();
    server.clear(); client.clear();
  });
});