# Direct website price presentation — 29 December 2026

This change updates only static presentation/fallbacks to the direct `tour_price_tiers.tiers` read on 29 December. No production price, checkout, booking or marketplace write.

Eight stale fallback rows (nine exact tiers): 

| Tour | Guests | Old static EUR | Recorded direct EUR | Internal platform reference observed | Proposed policy-equivalent reference (not published) |
|---|---:|---:|---:|---:|---:|
| Arrábida Boat | 6 | 135 | 145 | 159 | 171 |
| Azeitão Cheese | 5 | 127 | 139 | 149 | 164 |
| Azeitão Cheese | 8 | 101 | 127 | 119 | 149 |
| Évora | 4 | 212 | 199 | 249 | 234 |
| P23 Pottery/Cork | 5 | 254 | 229 | 299 | 269 |
| Vicentina | 6 | 254 | 229 | 299 | 269 |
| Tiles | 7 | 135 | 145 | 159 | 171 |
| Tomar | 3 | 161 | 199 | 189 | 234 |
| Picnic | 2 | 135 | 155 | 159 | 182 |

The reference proposal is not evidence of live OTA rates and is not an approval to change internal references or external listings. The direct snapshot in the regression lock is independent of these projected references. No new party-total decreases exist in this snapshot; the monotonicity check remains strict.

Azeitão's 8-person anchor is €127, not €101. The minimum publicly listed anchor is €118 (picnic). Arrábida Wine's already-approved €179 anchor is now reflected in older editorial and LLM text. P23 remains deliberately hidden in `pendingSignatures.ts` until venues are verified by the owner; no release is implied by syncing its fallback.
