/**
 * Direct website price parity with the production DB snapshot (29 Dec 2026).
 * Preserve the owner-approved 15% policy as a separate pricing check:
 * POLICY_REFERENCE_TIERS are internal reference values, not verified live
 * Viator/GetYourGuide rates. Where legacy internal references diverge, the
 * proposed policy-equivalent numbers are recorded here ONLY for regression
 * testing; no price or reference is written to the DB or external platforms.
 * The direct data, independently observed in the DB, is the lock for fallback
 * amounts and public anchors. Do not edit the DB to make this test pass.
 */
import { describe, it, expect } from "vitest";
import { signatureTours } from "@/data/signatureTours";
import { VIATOR_META } from "@/data/signatureToursViator";
import { DIRECT_DISCOUNT_PCT } from "@/config/pricing";

type TierMap = Record<string, Partial<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, number>>>;
const DB_DIRECT_TIERS: TierMap = {
  "arrabida-boat": { 2: 178, 3: 178, 4: 169, 5: 169, 6: 145, 7: 135, 8: 135 },
  "arrabida-wine-allinclusive": { 2: 239, 3: 239, 4: 209, 5: 209, 6: 209, 7: 189, 8: 179 },
  "azeitao-cheese": { 2: 203, 3: 161, 4: 161, 5: 139, 6: 127, 7: 127, 8: 127 },
  "evora-alentejo": { 2: 237, 3: 212, 4: 199, 5: 169, 6: 169, 7: 169, 8: 169 },
  "fatima-nazare-obidos": { 1: 305, 2: 195, 3: 195, 4: 152, 5: 152, 6: 152, 7: 152, 8: 135 },
  "p23-artisan-pottery-cork": { 2: 288, 3: 254, 4: 254, 5: 229, 6: 203, 7: 203, 8: 203 },
  "roman-heritage-alentejo": { 2: 339, 3: 293, 4: 293, 5: 272, 6: 272, 7: 254, 8: 254 },
  "sintra-cascais": { 2: 183, 3: 183, 4: 169, 5: 169, 6: 169, 7: 161, 8: 161 },
  "southwest-vicentine-coast": { 2: 305, 3: 305, 4: 254, 5: 254, 6: 229, 7: 203, 8: 203 },
  "tiles-workshop": { 1: 237, 2: 183, 3: 183, 4: 161, 5: 161, 6: 161, 7: 145, 8: 135 },
  "tomar-coimbra": { 2: 270, 3: 199, 4: 161, 5: 161, 6: 161, 7: 161, 8: 152 },
  "troia-comporta": { 2: 242, 3: 200, 4: 200, 5: 166, 6: 166, 7: 166, 8: 157 },
  "wild-beaches-picnic": { 2: 155, 3: 135, 4: 135, 5: 135, 6: 135, 7: 118, 8: 118 },
};
const POLICY_REFERENCE_TIERS: TierMap = {
  "arrabida-boat": { 2: 209, 3: 209, 4: 199, 5: 199, 6: 171, 7: 159, 8: 159 },
  "arrabida-wine-allinclusive": { 2: 281, 3: 281, 4: 246, 5: 246, 6: 246, 7: 222, 8: 211 },
  "azeitao-cheese": { 2: 239, 3: 189, 4: 189, 5: 164, 6: 149, 7: 149, 8: 149 },
  "evora-alentejo": { 2: 279, 3: 249, 4: 234, 5: 199, 6: 199, 7: 199, 8: 199 },
  "fatima-nazare-obidos": { 1: 359, 2: 229, 3: 229, 4: 179, 5: 179, 6: 179, 7: 179, 8: 159 },
  "p23-artisan-pottery-cork": { 2: 339, 3: 299, 4: 299, 5: 269, 6: 239, 7: 239, 8: 239 },
  "roman-heritage-alentejo": { 2: 399, 3: 345, 4: 345, 5: 320, 6: 320, 7: 299, 8: 299 },
  "sintra-cascais": { 2: 215, 3: 215, 4: 199, 5: 199, 6: 199, 7: 189, 8: 189 },
  "southwest-vicentine-coast": { 2: 359, 3: 359, 4: 299, 5: 299, 6: 269, 7: 239, 8: 239 },
  "tiles-workshop": { 1: 279, 2: 215, 3: 215, 4: 189, 5: 189, 6: 189, 7: 171, 8: 159 },
  "tomar-coimbra": { 2: 318, 3: 234, 4: 189, 5: 189, 6: 189, 7: 189, 8: 179 },
  "troia-comporta": { 2: 285, 3: 235, 4: 235, 5: 195, 6: 195, 7: 195, 8: 185 },
  "wild-beaches-picnic": { 2: 182, 3: 159, 4: 159, 5: 159, 6: 159, 7: 139, 8: 139 },
};

describe("Direct-booking pricing — recorded DB parity and 15% reference policy", () => {
  it("DIRECT_DISCOUNT_PCT is exactly 0.15", () => expect(DIRECT_DISCOUNT_PCT).toBe(0.15));
  it("covers every catalog tour, including the pending P23 record", () => {
    expect(Object.keys(DB_DIRECT_TIERS).sort()).toEqual(signatureTours.map((t) => t.id).sort());
    expect(Object.keys(POLICY_REFERENCE_TIERS).sort()).toEqual(Object.keys(DB_DIRECT_TIERS).sort());
  });
  for (const [tourId, direct] of Object.entries(DB_DIRECT_TIERS)) {
    describe(tourId, () => {
      const meta = VIATOR_META[tourId];
      const tour = signatureTours.find((t) => t.id === tourId);
      const refs = POLICY_REFERENCE_TIERS[tourId];
      it("has exactly the recorded direct group size tiers (no missing or invented tier)", () => {
        expect(meta?.priceTiersEUR).toEqual(direct);
        expect(Object.keys(refs).sort()).toEqual(Object.keys(direct).sort());
      });
      for (const [tierKeyStr, value] of Object.entries(direct)) {
        const tier = Number(tierKeyStr) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
        it(`tier ${tier}: recorded direct €${value} agrees with the 15% reference policy`, () => {
          expect(meta?.priceTiersEUR?.[tier]).toBe(value);
          expect(Math.round(refs[tier]! * (1 - DIRECT_DISCOUNT_PCT))).toBe(value);
        });
      }
      it("priceFrom matches the full-group anchor and smallest direct tier", () => {
        expect(tour?.priceFrom).toBe(direct[8]);
        expect(tour?.priceFrom).toBe(Math.min(...Object.values(direct)));
      });
    });
  }
});
