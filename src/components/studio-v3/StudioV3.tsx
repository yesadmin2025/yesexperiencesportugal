import { trackBookingStart } from "@/lib/site-visit-beacon";
import { studioFromPriceEur } from "./regionFromPrice";
import { composedDayInclusions } from "./composedDayInclusions";
import { StudioDayWhatsApp } from "./StudioDayWhatsApp";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { trackEvent } from "@/lib/analytics-events";
import {
  buildWineryDisplayLabels,
  dedupePublicSwapPool,
  publicMomentAltText,
  publicSafeText,
  studioDisplayLabel,
  studioComposedSupplementFromMoments,
  studioExtraWineryCountFromMoments,
  studioTradedBlueprintStopIds,
} from "./studioWineryPresentation";
import { composableStopLine, composableStopLineFromRows } from "@/lib/studio-v3/composableStopAuthority";
import { useComposableStops } from "@/hooks/use-composable-stops";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

import { useServerFn } from "@tanstack/react-start";
import { CtaButton } from "@/components/ui/CtaButton";
import { BookingCtaSkeleton } from "@/components/ui/BookingCtaSkeleton";
import { saveStudioV3Signature } from "@/lib/studio-v3/save-signature.functions";
import { loadStudioV3Signature } from "@/lib/studio-v3/load-signature.functions";
import { ChoiceGrid } from "./ChoiceGrid";
import {
  BackLink,
  ContinueCta,
  FooterHint,
  NextTeaser,
  PhaseHeader,
} from "./PhaseChrome";
import { LogisticsPhase } from "./LogisticsPhase";
import { composeDirectorsRead } from "./directorsRead";

import { InvestmentTierPicker } from "./InvestmentTierPicker";
import { PhaseShell } from "./PhaseShell";
import { MobileBeatReveal } from "./MobileBeatReveal";
import type { StudioV3BeatId } from "./StudioV3ProgressStepper";
import { AtmosphereBeat, MapBeat, type MapBeatMode } from "./CreationBeat";
import { StudioV3SignatureMap } from "./StudioV3SignatureMap";
import { validateResolvedSignature } from "./validateReveal";
import { recordStudioV3RevealValidation } from "@/lib/studio-v3-telemetry";
import { StudioV3ProgressStepper } from "./StudioV3ProgressStepper";
// P9 — Price after value: no pre-reveal money surface in the main funnel.
// RunningInvestmentRibbon is intentionally NOT mounted here; the canonical
// SignaturePriceCard inside Your Day is the first numeric price the
// traveller sees. The component itself is kept for legacy/component tests.
import { CurtainRise } from "./CurtainRise";
import { SignaturePriceCard, type SelectedAddOnSummary } from "./SignaturePriceCard";
import { useResolvedJourney } from "./useResolvedJourney";
// QualityScore removed from reveal — now surfaced only in debug overlay.
import { StudioV3DebugOverlay } from "./StudioV3DebugOverlay";
import { safeDateForReveal } from "./dateGuards";
import { trackStep } from "@/lib/studio-v3-funnel";
import {
  gaAddPaymentInfo,
  gaAddToCartStudioTier,
  gaBeginCheckout,
  gaStudioStep,
  buildTourItem,
} from "@/lib/analytics-ga4";
import { computeQualityScore } from "@/lib/studio-v3-quality";
import { inferKind, summarizeDay } from "@/lib/studio/timing";
import { PartialReveal } from "./PartialReveal";

import { useIsMobile } from "@/hooks/use-mobile";
import { whatsappHref } from "@/components/WhatsAppFab";
import {
  composeJourneyTitle,
  composeSuggestedRoute,
  customerStopBlurb,
  filterCompanions,
  filterFeelings,
  filterConsiderations,
  filterDestinationIntents,
  filterInterests,
  filterOccasions,
  getNextPhase,
  isPhaseRelevant,
  getOptionLabel,
  inferGuests,
  pickupCityLabel,
  pickupOriginCoord,
  pickupRegionKey,
  resolveStudioV3Route,
  selectReplacementCandidates,
  STUDIO_V3_PHASE_ORDER,
} from "./curation";
import { hasSeenFirstRouteBeat } from "./studioFirstRouteBeat";
import { resolveHighSignalConflict } from "./highSignalConflict";

import { UnifiedYourDayRoute } from "./UnifiedYourDayRoute";
import {
  isProvablyUntouchedCanonicalAnchor,
  resolveAuthoritativeRouteStops,
  resolveStudioRouteFromState,
  studioRouteShapingInput,
} from "./studioRouteAuthority";
import { findTour, signatureTours } from "@/data/signatureTours";
import { getTourContent } from "@/lib/tourContent";
import {
  composeFromState,
  adaptStateToComposeInput,
  STUDIO_V3_COMPOSER_REVEAL,
} from "@/lib/studio-v3/composerAdapter";
import { priceComposedJourney } from "@/lib/studio-v3/composerPricing";
import { getViatorMeta } from "@/data/signatureToursViator";
import {
  resolveStudioAddOnAnchorEur,
  resolveStudioStrictJourneyPricing,
  resolveStudioStrictPerPaxEur,
} from "@/lib/studio-v3/studioStrictTier";

import { addOnPartyAmount, addOnsPartyTotal } from "@/lib/checkout/studio-charge";

import { useTourPriceTiers } from "@/hooks/use-tour-price-tiers";
import type { ComposableStopRow } from "@/lib/studio-v3/composableStopAuthority";
import { invokeSignatureCheckout } from "@/lib/checkout/session-request";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/** Real minimum priceFrom across every Signature in the catalog. Used as
 *  the anchor for indicative per-tier price hints — never invented. */
const SIGNATURE_MIN_PRICE_EUR: number = (() => {
  let min = Infinity;
  for (const t of signatureTours) {
    if (typeof t.priceFrom === "number" && t.priceFrom > 0 && t.priceFrom < min) {
      min = t.priceFrom;
    }
  }
  return Number.isFinite(min) ? min : 0;
})();
import { regionalVoiceFor } from "./regionalVoice";
import { REGION_STOP_POOL } from "@/data/regionStopPool";
import { isStopClosedOn } from "@/data/stopOperational";
import { TAILOR_BLUEPRINTS } from "@/data/tailorBlueprints";
import { nextOpenDatesForDay } from "@/lib/studio-v3/nextOpenDates";
import { admitBookableStudioRoutes } from "./bookableRouteAdmission";
import { REGION_ORIGIN, type RegionKey } from "@/data/regionStops";
import { lookupStopGeo } from "@/lib/studio/stop-lookup";
import { useRouteLegMinutes, type RouteLegStop } from "@/hooks/use-route-leg-minutes";
import { RouteLegend } from "@/components/studio-v3/RouteLegend";
import { YourDayFrame } from "@/components/studio-v3/YourDayFrame";
import { ApprovalBadge } from "@/components/studio-v3/ApprovalBadge";
import { validateItinerary, type ValidationStatus } from "@/lib/studio-v3/itinerary-validation";
import { alignRouteLegsToItinerary } from "@/lib/studio-v3/itineraryLegAlignment";
import type { DwellSource, TimingConflict } from "@/lib/studio-v3/timeDomain";
import { judgeRouteTimeFit } from "@/lib/studio-v3/timeAuthority";
import { describeDayRepair, repairDayToBookable } from "@/lib/studio-v3/dayRepair";
import { describeRouteIdentity, judgeFinalDayTime } from "@/lib/studio-v3/finalTimeGate";
import { resolveEligibleTours } from "@/lib/studio-v3/resolveEligibleTours";
import {
  isEligibilityStale,
  isSupportedStudioParty,
  isSupportedStudioPickup,
} from "@/lib/studio-v3/instantBookableEligibility";
import { SELF_SERVICE_MAX_PARTY } from "@/lib/studio-v3/selfServiceParty";
import {
  certifyFrozenDayFromPickup,
  describePickupDoorToDoorConflict,
  frozenDayAllowsCheckout,
} from "@/lib/studio-v3/pickupDoorToDoor";

import {
  requiresCuratorParty,
  curatorPartyMessage,
} from "@/lib/studio-v3/selfServiceParty";

// Lazy — Leaflet ships only when the reveal mounts.
const BuilderMap = lazy(() =>
  import("@/components/builder/BuilderMap").then((m) => ({
    default: m.BuilderMap,
  })),
);

/** Map a Signature tour region string to the canonical RegionKey used by
 *  BuilderMap / REGION_ORIGIN. Defaults to arrabida — the most common. */
function tourRegionToRegionKey(region: string | undefined | null): RegionKey {
  const r = (region ?? "").toLowerCase();
  if (
    r.includes("alentejo") ||
    r.includes("comporta") ||
    r.includes("évora") ||
    r.includes("evora")
  )
    return "alentejo";
  if (
    r.includes("centro") ||
    r.includes("coimbra") ||
    r.includes("fátima") ||
    r.includes("nazaré") ||
    r.includes("óbidos")
  )
    return "centro";
  if (
    r.includes("sintra") ||
    r.includes("cascais") ||
    r.includes("cabo da roca") ||
    r.includes("lisbon coast")
  )
    return "lisbon-coast";
  return "arrabida";
}

// Bible alignment Phase 1 — automatic map-led creation beats fired after
// Pickup / Interests / Rhythm. Disable to fall back to the previous
// (image-led) reaction beats site-wide.
const STUDIO_V3_MAP_BEATS_ENABLED = true;

// Atmospheric images — already shipping in the project. We reuse the
// existing /src/assets library, no new files, no external URLs.
import atmCoastal from "@/assets/studio/atm-coastal-cinematic.jpg";
import atmFood from "@/assets/studio/atm-food-local.jpg";
import atmScenic from "@/assets/studio/atm-relaxed-scenic.jpg";
import atmRomantic from "@/assets/studio/atm-romantic-intimate.jpg";
import atmSocial from "@/assets/studio/atm-social-celebratory.jpg";
import atmCultural from "@/assets/studio/atm-elegant-cultural.jpg";
import expWine from "@/assets/exp-wine.jpg";
import expGastronomy from "@/assets/exp-gastronomy.jpg";
import expNature from "@/assets/exp-nature.jpg";
import expCoastal from "@/assets/exp-coastal.jpg";
import expStreet from "@/assets/exp-street.jpg";
import editViewpoint from "@/assets/edit-viewpoint.jpg";
import editMarket from "@/assets/edit-market.jpg";

const FEELING_IMAGE: Record<string, string> = {
  coastal: atmCoastal,
  "wine-food": atmFood,
  hidden: atmScenic,
  romance: atmRomantic,
  family: atmSocial,
  culture: atmCultural,
  adventure: atmCoastal,
  "slow-luxury": atmScenic,
  faith: atmCultural,
  "hands-on": atmCultural,
};

const INTEREST_IMAGE: Record<string, string> = {
  wine: expWine,
  gastronomy: expGastronomy,
  nature: expNature,
  coast: expCoastal,
  heritage: atmCultural,
  photography: editViewpoint,
  wellness: atmScenic,
  "local-life": editMarket,
  street: expStreet, // safety fallback (unused id, kept defensively)
};

import {
  STUDIO_SCENE_CLIPS,
  preloadStudioClips,
  videoForCompanions,
  videoForDestination,
  videoForFeeling,
  videoForInterest,
} from "@/content/studio-scene-clips";

import {
  COMPANIONS,
  CONSIDERATIONS,
  DESTINATION_INTENTS,
  FEELINGS,
  INITIAL_STATE,
  INTERESTS,
  INVESTMENT_TIERS,
  LANGUAGES,
  OCCASIONS,
  PICKUPS,
  RHYTHMS,
  type AdaptiveRefinementId,
  type ChoiceOption,
  type Companions,
  type Consideration,
  type AuthoredRoutePoint,
  type DateMode,
  type DestinationIntent,
  type Feeling,
  type Interest,
  type InvestmentTier,
  type Language,
  type Occasion,
  type Pickup,
  type Rhythm,
  type StudioV3Phase,
  type StudioV3State,
} from "./types";
import { canonicalStudioPhase } from "./studioPhaseCanonical";
import {
  countableInterests,
  deriveInheritedIntent,
  pruneInheritedInterests,
} from "./studioInheritedIntent";
import {
  acknowledgementSummaryFor,
  type AcknowledgementContext,
} from "./studioAcknowledgement";
import {
  availableAdaptiveQuestionKinds,
  refinementSummaryLabel,
} from "@/components/studio-v3/adaptiveQuestions";
import { useStudioIntentAdvisor } from "./useStudioIntentAdvisor";
import { prioritiseResolvedRefineIntents } from "./studioIntentAdvisor";
import { RefineAccordion } from "./RefineAccordion";
import { RefineStopCard } from "./RefineStopCard";
import {
  applyGesture,
  describeStructuralDelta,
  genericiseWineryText,
  resolveMomentReason,
  type StructuralDelta,
} from "./momentAuthorship";
import { DatePhaseControls, dateNextTeaser } from "./DatePhase";
import {
  decideFeeling,
  decideInterests,
  decideRhythm,
  decisionWhisper,
  type DecidedForMeKey,
} from "./letYesDecide";
import {
  applyDelegation,
  delegationAcknowledgement,
  isDelegationActive,
  isDelegationEligible,
  isDelegationOffered,
  recomputeActiveDelegationAfterExplicitChange,
  releaseDelegatedTaste,
  takeBackDelegatedDimension,
  takeBackDelegatedInterests,
} from "./studioDelegation";
import { StudioDelegationCard } from "./StudioDelegationCard";

import { trackStudio } from "@/lib/studio-analytics";
import { getPredictionSessionId } from "@/lib/studio-v2/predictionSessionClient";
import { loadPredictions, recordSignal } from "@/lib/studio-v2/predictions.functions";
import {
  moodScoreForPriorities,
  type GestureSignal,
  type MoodVector,
} from "@/lib/studio-v2/predictions";
import type { PriorityKey } from "@/lib/studio-v2/profile";
import { prioritiesForInterests, prioritiesForStopName } from "./tasteSignals";
import {
  resolveRefineIntents,
  REFINE_MIN_STOPS,
  type RefineIntentCandidate,
} from "./refineIntents";

import { GuestStepper, guestBucketLabel } from "./GuestStepper";
import { Composition } from "./Composition";
import { type GuestDetails } from "@/components/checkout/FinalDetailsDialog";
import { FinalRevealStory } from "./FinalRevealStory";
import { YourDayReserveBar } from "./YourDayReserveBar";
import { WhyRouteWorks } from "./WhyRouteWorks";
import { OtherDirections } from "./OtherDirections";
import { deriveStudioIntelligence } from "@/lib/studio-v3/livingAtlasBridge";
import {
  appendLiveDirectorAnswer,
  hydrateStudioQuestionHistory,
} from "@/lib/studio-v3/studioQuestionHistoryBridge";
import { adaptDirectorQuestion } from "@/lib/studio-v3/questionPresentationAdapter";
import { useDirectorVoice } from "@/lib/studio-v3/useDirectorVoice";
import { useBuilderSessionId } from "@/hooks/useBuilderSessionId";
import { deriveStudioDirectorRuntime } from "@/lib/studio-v3/studioDirectorRuntime";
import { LivingCanvas } from "@/components/studio-v3/LivingCanvas";
import { ForkChoiceCards } from "@/components/studio-v3/ForkChoiceCards";
import { resolveForkMedia } from "@/lib/studio-v3/forkMedia";
import { useBuilderRouteImages } from "@/hooks/useBuilderImages";
import { StudioFreeTextNote } from "@/components/studio-v3/StudioFreeTextNote";
import { deriveLivingCanvas, type LivingCanvasModel } from "@/lib/studio-v3/livingCanvasModel";
import {
  canOfferAdditionalMoment,
  resolveMomentOptionality,
} from "@/lib/studio-v3/momentOptionality";
import { evaluateCandidateFit, evaluatePoolFit, fitByLabel } from "@/lib/studio-v3/candidateFit";
import { resolveCheckoutCommercialState } from "@/lib/studio-v3/checkoutCommercialState";
import { rebuildLiveCommercialAuthority } from "@/lib/studio-v3/liveCommercialAuthority";
import { resolveYourDayVisuals, yourDayMediaFor } from "@/lib/studio-v3/yourDayCanvasContinuity";

/**
 * FINAL CLOSURE §8 — the phases where a resolved composition is legitimately
 * part of the traveler's journey. A fallback resolver being *able* to
 * produce a route earlier is never a reason to show one.
 */
const COMPOSITION_READY_PHASES: ReadonlySet<string> = new Set([
  "map",
  "storyboard",
  // PASS 4.1 — the day has already been shown and frozen before logistics;
  // the Canvas must stay present during "Make it real", never blink away.
  "logistics",
  "confirmation",
  "guestDetails",
  "checkout",
]);

import { upsertFreeTextAnswer } from "@/lib/studio-v3/freeTextAnswer";
import { interpretFreeText } from "@/lib/studio-v3/freeTextInterpreter";
import { interpretFreeTextWithAi } from "@/lib/studio-v3/interpret-free-text.functions";
import type { SemanticSourceEvent } from "@/lib/studio-v3/semanticSourceEvents";

const CheckoutSummaryStep = lazy(() =>
  import("./CheckoutSummary").then((module) => ({ default: module.CheckoutSummary })),
);
import { GuestDetailsStep } from "./GuestDetailsStep";
import { buildSignatureStorySnapshot } from "./signatureStorySnapshot";
import { INSTANT_CONFIRMATION, CTA_MAKE_IT_REAL } from "@/content/signature-day-copy";
import { sendSignatureStoryEmail } from "@/lib/emails/sendSignatureStoryEmail.functions";

/**
 * StudioV3 — Cinematic Journey Composer (Phase 1A: Operational Spine).
 *
 * Chain (13 internal phases — never surfaced as a "long form"):
 *   feeling → who → occasion → date → pickup → guests → investment
 *   → interests → rhythm → considerations → language → map → storyboard
 *
 * Phase 1B will: wire curation soft-hints from the new fields, show pickup
 * in the map eyebrow, and render the Journey Summary block in the
 * storyboard handoff. Those are intentionally not touched here.
 */

const TOTAL_STEPS = 14;

// Single source of truth — imported from curation.ts so the advance() guard
// and getNextPhase() can never disagree about ordering (that disagreement
// used to silently drop valid transitions and dead-end the funnel).
const PHASE_ORDER: StudioV3Phase[] = STUDIO_V3_PHASE_ORDER;

function stepOf(phase: StudioV3Phase): number {
  return PHASE_ORDER.indexOf(phase) + 1;
}
function prevPhase(phase: StudioV3Phase): StudioV3Phase | null {
  const i = PHASE_ORDER.indexOf(phase);
  return i > 0 ? PHASE_ORDER[i - 1] : null;
}

/** Rotate through 3 teaser variants per phase so returning to a step and
 *  choosing a different answer feels distinct, not robotic. */
const NEXT_TEASERS: Record<StudioV3Phase, string[]> = {
  intro: [""],
  who: [
    "Next, the mood of the day",
    "Next, the feeling we shape around you",
    "Next, how Portugal should feel",
  ],
  feeling: [
    "Next, where Portugal calls you",
    "Next, a direction begins to emerge",
    "Next, the region takes shape",
  ],
  destination: [
    "Next, we shape the beginning",
    "Next, where it starts",
    "Next, the starting point",
  ],
  occasion: ["Next, the when", "Next, your timing", "Next, the season"],
  logistics: [
    "Next, we compose your day",
    "Next, the route takes shape",
    "Next, your day is drawn",
  ],
  date: ["Next, we choose the route", "Next, the map awakens", "Next, the journey forms"],
  pickup: ["Next, the party size", "Next, your group", "Next, how many guests"],
  guests: ["Next, the investment", "Next, the comfort", "Next, how it's held"],
  interests: ["Next, we refine the rhythm", "Next, the pace", "Next, how it flows"],
  rhythm: ["Next, the occasion", "Next, the reason", "Next, what brings you here"],
  refinement: [
    "Next, the route takes shape",
    "Next, the map awakens",
    "Next, your day is composed",
  ],
  considerations: ["Next, the voice", "Next, your language", "Next, how you hear it"],
  language: ["Next, the route takes shape", "Next, the map awakens", "Next, the journey forms"],
  investment: ["Next, we choose the moments", "Next, what draws you", "Next, the experiences"],
  map: ["Next, your draft"],
  storyboard: [""],
  confirmation: [""],
  guestDetails: [""],
  checkoutSummary: [""],
};

function pickTeaser(phase: StudioV3Phase, seed: string): string {
  const arr = NEXT_TEASERS[phase] ?? [""];
  if (arr.length <= 1) return arr[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i)) % arr.length;
  return arr[hash];
}

/* ---------- Adaptive intelligence helpers (deterministic, local) ---------- */

/**
 * contextualTeaser — replaces the generic per-phase teaser with one that
 * reacts to what the traveler has already said. Falls back to the
 * existing rotating teaser whenever no context-aware line applies.
 */
function contextualTeaser(phase: StudioV3Phase, state: StudioV3State): string {
  const { feeling, companions, occasion } = state;
  const isSolo = companions === "solo";
  switch (phase) {
    case "feeling": {
      if (isSolo) return "Next, we shape a quieter day.";
      if (feeling === "wine-food") return "Next, the table starts to matter.";
      if (feeling === "coastal" || feeling === "adventure")
        return "Next, the route moves toward open air.";
      if (feeling === "slow-luxury") return "Next, we keep the rhythm spacious.";
      if (feeling === "romance") return "Next, we shape the beginning for two.";
      break;
    }
    case "who": {
      if (isSolo) return "Next, we shape a quieter day.";
      if (companions === "couple" || companions === "proposal")
        return "Next, we shape the beginning for two.";
      if (companions === "family") return "Next, we make the day easy for everyone.";
      if (companions === "corporate") return "Next, we shape the group flow.";
      if (companions === "celebration") return "Next, we shape the celebration.";
      break;
    }
    case "occasion": {
      if (isSolo) return "A private rhythm, built around you.";
      if (occasion === "honeymoon" || occasion === "anniversary" || occasion === "proposal")
        return "Next, we shape the beginning for two.";
      break;
    }
    case "pickup": {
      if (isSolo) return "The route can stay light and personal.";
      if (companions === "family") return "Next, we make the day easy for everyone.";
      if (companions === "corporate") return "Next, we shape the group flow.";
      break;
    }
    case "interests": {
      if (isSolo) return "The route can stay light and personal.";
      if (feeling === "wine-food") return "Next, the table starts to matter.";
      if (feeling === "coastal" || feeling === "adventure")
        return "Next, the route moves toward open air.";
      if (feeling === "slow-luxury") return "Next, we keep the rhythm spacious.";
      break;
    }
    case "rhythm": {
      if (isSolo) return "A private rhythm, built around you.";
      if (feeling === "slow-luxury") return "Next, we keep the rhythm spacious.";
      break;
    }
    default:
      break;
  }
  return pickTeaser(phase, [feeling, companions, occasion, state.pickup].filter(Boolean).join(","));
}

/** Stable prioritised reorder: priority ids first (in order), then the rest. */
function prioritiseOptions<T extends string>(
  options: ReadonlyArray<ChoiceOption<T>>,
  priorityIds: ReadonlyArray<T>,
): ChoiceOption<T>[] {
  if (priorityIds.length === 0) return [...options];
  const map = new Map(options.map((o) => [o.id, o]));
  const seen = new Set<T>();
  const head: ChoiceOption<T>[] = [];
  for (const id of priorityIds) {
    const opt = map.get(id);
    if (opt && !seen.has(id)) {
      head.push(opt);
      seen.add(id);
    }
  }
  const tail = options.filter((o) => !seen.has(o.id));
  return [...head, ...tail];
}

/** Per-feeling reaction copy — used in the feeling beat. */
function feelingReactionMessage(id: Feeling): string {
  switch (id) {
    case "wine-food":
      return "Long tables, local bottles, and time to stay.\nThe day begins around the table.";
    case "romance":
      return "Soft light, slower moves, and space for two.\nThe day begins quietly.";
    case "hidden":
      return "Quiet roads, small doors, places that do not perform.\nThe route begins away from the obvious.";
    case "adventure":
      return "Open edges, movement, and air in the day.\nThe route begins with energy.";
    case "slow-luxury":
      return "Fewer stops, deeper moments, nothing rushed.\nThe route begins with space.";
    case "coastal":
      return "Atlantic light, salt on the wind, the cliffs ahead.\nThe route begins facing the sea.";
    case "faith":
      return "Sanctuaries, candlelight, and space to simply stand there.\nThe day begins in silence.";
    case "hands-on":
      return "Local hands, a workshop table, something made with you.\nThe day begins by doing.";
    case "culture":
      return "Old stones, long stories, footsteps that linger.\nThe day begins with depth.";
    default:
      return "Light, space, and a slower rhythm.\nThis is where it begins.";
  }
}

/**
 * Paraphrased beat copy — deterministic, local, and deliberately NOT the
 * option label the traveler just tapped. Repeating the button back reads as
 * a form confirming a click; naming what we now hold reads as authorship.
 */
function feelingCaptionLine(id: Feeling): string {
  switch (id) {
    case "wine-food":
      return "The table leads";
    case "romance":
      return "Two, unhurried";
    case "hidden":
      return "Off the obvious road";
    case "adventure":
      return "Air and movement";
    case "slow-luxury":
      return "Space kept open";
    case "coastal":
      return "Facing the Atlantic";
    case "faith":
      return "A reflective day";
    case "hands-on":
      return "Made with local hands";
    case "culture":
      return "Old stones, long stories";
    default:
      return "The tone is set";
  }
}

/** Paraphrased direction copy — never echoes the destination label. */
function destinationReactionMessage(id: DestinationIntent): string {
  switch (id) {
    case "no-preference":
    case "anywhere-special":
      return "No fixed direction. The route can find its own.";
    case "lisbon-sintra-cascais":
      return "Palace air and Atlantic edge. The shape begins to lean west.";
    case "arrabida-setubal-azeitao":
      return "Coves, cellars and a quieter coast. The shape begins to lean south.";
    case "alentejo-evora-wine":
      return "Open plains and long lunches. The shape begins to slow down.";
    case "alentejo-roman-talha":
      return "Clay, cellars and a very old way of making wine. The shape begins to deepen.";
    case "vicentine-coast":
      return "Wild cliffs and untouched shore. The shape begins to open.";
    case "spiritual-coast":
      return "Sanctuaries, walls and sea light. The shape begins to settle.";
    case "central-portugal":
      return "Templar stone and scholarly streets. The shape begins inland.";
    case "comporta-troia":
      return "Pine, rice fields and white sand. The shape begins to soften.";
    default:
      return "A direction begins to emerge.";
  }
}

/** Paraphrased tone copy for the investment beat — no tier label, no price. */
function investmentReactionLine(id: InvestmentTier): string {
  switch (id) {
    case "considered":
      return "It refines around what matters, and lets the rest go.";
    case "elevated":
      return "It refines around fewer, better moments.";
    case "bespoke":
      return "It refines around access most days never get.";
    case "open":
      return "We'll shape it around everything else you've told us.";
    default:
      return "Its shape is becoming yours.";
  }
}

/** Inferred-guests note shown subtly on the final reveal. */
function inferredGuestsNote(state: StudioV3State): string | null {
  if (!state.guestsInferred || state.guests == null) return null;
  if (state.guests === 1) return "Assumed for this draft: solo traveler";
  if (state.guests === 2) return "Assumed for this draft: 2 guests";
  return `Assumed for this draft: ${state.guests} guests`;
}

/** Investment shaping direction — shown in the final reveal when selected.
 *  Exported so the Studio V3 test suite can lock the exact copy per tier. */
// eslint-disable-next-line react-refresh/only-export-components
export function investmentShapingLine(tier: InvestmentTier | null): string | null {
  switch (tier) {
    case "considered":
      return "Shaped with clarity, comfort and restraint — private, beautiful, without unnecessary extras.";
    case "elevated":
      return "Shaped with stronger curated moments, smoother pacing and a more polished private flow.";
    case "bespoke":
      return "Shaped for a more distinctive day — fewer generic choices, stronger character and more memorable details.";
    case "open":
      return "Shaped around the strongest fit for your route, rhythm and interests.";
    default:
      return null;
  }
}

/** ConfirmationPause summary strip — one honest line: region · rhythm · guests.
 *  Purely presentational: never invents facts, uses only what state already
 *  carries. Returns undefined when there's nothing meaningful to show. */
function buildConfirmationSummary(state: StudioV3State): string | undefined {
  const tour = state.tourId ? findTour(state.tourId) : null;
  const parts: string[] = [];
  const region = tour?.region ?? null;
  if (region) {
    parts.push(region.charAt(0).toUpperCase() + region.slice(1));
  }
  if (state.rhythm) {
    const rhythmLabel =
      state.rhythm === "slow"
        ? "Gentle rhythm"
        : state.rhythm === "balanced"
          ? "Balanced rhythm"
          : state.rhythm === "full"
            ? "Full rhythm"
            : state.rhythm === "immersive"
              ? "Immersive rhythm"
              : null;
    if (rhythmLabel) parts.push(rhythmLabel);
  }
  if (typeof state.guests === "number" && state.guests > 0) {
    parts.push(state.guests === 1 ? "1 guest" : `${state.guests} guests`);
  }
  return parts.length ? parts.join(" · ") : undefined;
}

/**
 * Adaptive progress whisper — emotional milestone + soft percent.
 *
 * Driven by the user's *answered fields*, not the position in a phase list,
 * so skipped phases (date undecided, guests inferred, considerations none,
 * etc.) never penalise progress. The phrase always corresponds to the most
 * recent meaningful checkpoint reached; the percent always advances.
 *
 * firstName is used at the 78% mark only (rhythm reached) — never elsewhere.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function studioV3Progress(
  state: StudioV3State,
  currentPhase: StudioV3Phase,
): { percent: number; phrase: string } | null {
  // Hidden on intro and the final reveal.
  if (currentPhase === "intro" || currentPhase === "storyboard" || currentPhase === "map") {
    return null;
  }

  const name = state.firstName?.trim() || null;
  const hasFeeling = state.feeling != null;
  const hasCompanions = state.companions != null;
  const hasPickup = state.pickup != null;
  const hasInterests = state.interests.length > 0;
  const hasRhythm = state.rhythm != null;
  const hasGuests = state.guests != null;
  const hasDate = state.dateExact != null || state.dateMode != null;

  // Walk milestones from highest reached down. Each milestone owns a
  // phrase + percent. The first match wins, so progress is monotonic with
  // user effort regardless of which phases got skipped.
  //
  // Studio reform (2026-08): the ladder follows the new order — desire
  // first (feeling → destination → who → interests → rhythm), logistics
  // last (date → pickup → guests). Investment is no longer asked, so it
  // no longer appears as a milestone.
  if (hasGuests && hasPickup) {
    return { percent: 92, phrase: "The shape is almost complete." };
  }
  if (hasPickup) {
    return { percent: 86, phrase: "Your starting point is placed on the map." };
  }
  if (hasDate) {
    return { percent: 82, phrase: "The day has a place in the calendar." };
  }
  if (hasRhythm) {
    return {
      percent: 74,
      phrase: name
        ? `${name}, your private Portugal is coming into focus.`
        : "Your private Portugal is coming into focus.",
    };
  }
  if (hasInterests) {
    return { percent: 60, phrase: "The route begins to find its rhythm." };
  }
  if (hasCompanions) {
    return { percent: 44, phrase: "The company is set." };
  }
  const hasDestination =
    state.destinationIntent != null && state.destinationIntent !== "no-preference";
  if (hasDestination) {
    return { percent: 30, phrase: "A direction begins to emerge." };
  }
  if (hasFeeling) {
    return { percent: 22, phrase: "A direction settles in." };
  }
  return { percent: 8, phrase: "The day begins to take shape." };
}

/**
 * Reaction beat — a short cinematic punctuation shown between phases.
 * It overlays the next phase, holds for ~1.1s (or ~0.35s for
 * reduced-motion users) and then dissolves on its own. The user never
 * has to click through it. It exists to break the "form-feeling" by
 * acknowledging each choice before the next question appears.
 */
type ReactionKind =
  | "feeling"
  | "pickup"
  | "interests"
  | "rhythm"
  | "considerations"
  | "investment"
  | "atmosphere"
  | "map-beat";

type Reaction = {
  /** Which of the priority beats — drives the postcard visual. */
  kind: ReactionKind;
  eyebrow: string;
  /** Message body. Use "\n" to render a second line for poetic pacing. */
  message: string;
  /** Small detail line under the message (e.g. "From Lisbon"). */
  detail?: string | null;
  /** Optional chips rendered as selected moments (e.g. interests). */
  chips?: string[];
  /** Optional label above the chips (e.g. "Chosen moments"). */
  chipsLabel?: string;
  /** Optional trailing line under the chips (e.g. "and more to refine"). */
  chipsTail?: string;
  /** Origin label for the pickup postcard (e.g. "Lisbon"). */
  originLabel?: string;
  /** Quiet caption rendered inside the postcard (varies per kind). */
  postcardCaption?: string;
  /** Quiet line rendered under the postcard, bridging into the next phase. */
  postcardSubline?: string;
  /** Phase the user lands on once the beat dissolves. */
  nextPhase: StudioV3Phase;
  /**
   * Anticipation line for the beat — the already-computed `contextualTeaser`
   * for the phase just answered, resolved by the handler from the FORWARD
   * state. Rendered once inside the beat, so anticipation lives in the
   * existing transition instead of a second persistent copy layer
   * (NextTeaser stays silent — P4).
   */
  contextLine?: string | null;
  /** How long the beat holds before auto-dissolving. Capped at 3400ms. */
  holdMs?: number;
  /** Optional atmospheric background image rendered inside the postcard. */
  bgImage?: string;
  /** Optional cinematic scene clip for the beat canvas (auto-loops, muted). */
  bgVideo?: string;
  /** Map-beat metadata (kind === "map-beat" only). */
  mapMode?: MapBeatMode;
  /** Real route labels from resolveStudioV3Route — never invented. */
  routeLabels?: ReadonlyArray<string>;
  /** Rhythm bucket used by the pace beat. */
  rhythmBucket?: "slow" | "balanced" | "full" | "immersive";
  /** Region key — drives origin coords for geographic map projection. */
  regionKey?: RegionKey;
  /** Explicit origin lat/lng — overrides regionKey-derived origin. */
  originCoord?: { lat: number; lng: number } | null;
  /**
   * Suppress the abstract map/postcard panel. Used by short acknowledgement
   * beats ("Noted") where an empty schematic card reads as a loading state
   * rather than a cinematic moment — copy alone is stronger there.
   */
  hidePanel?: boolean;
};

/** Context-aware atmosphere copy for the Who step. Sentence case, no superlatives. */
function companionsAtmosphereLine(id: Companions): string {
  switch (id) {
    case "solo":
      return "A day shaped around you — and the light you arrived with.";
    case "couple":
      return "Two of you, one rhythm, room to slow down together.";
    case "family":
      return "Easy timing, gentle pauses, space for everyone.";
    case "friends":
      return "A shared table, an open road, time to linger.";
    case "celebration":
      return "A day quietly built around the reason to gather.";
    case "proposal":
      return "One moment held with care, the rest left to feel real.";
    case "corporate":
      return "Considered, private, calmly hosted from start to end.";
    default:
      return "A day shaped around the people in it.";
  }
}

/** Atmospheric image for the Who beat — reuses Studio V3 images already imported above. */
function companionsAtmosphereImage(id: Companions, feeling: Feeling | null): string | undefined {
  switch (id) {
    case "couple":
    case "proposal":
      return atmRomantic;
    case "family":
    case "friends":
    case "celebration":
      return atmSocial;
    case "corporate":
      return atmCultural;
    case "solo":
    default:
      return feeling ? FEELING_IMAGE[feeling] : atmScenic;
  }
}

/** Context-aware atmosphere copy for the Occasion step. */
function occasionAtmosphereLine(id: Occasion, companions: Companions | null): string {
  switch (id) {
    case "proposal":
      return "We hold the moment. You stay present.";
    case "anniversary":
      return "A year worth marking, quietly and well.";
    case "honeymoon":
      return "First days, slowly lived, nothing rushed.";
    case "birthday":
      return "A day that earns the candles, without the staging.";
    case "family-day":
      return "Everyone gently together, at one rhythm.";
    case "corporate":
      return "Considered, private, elegantly hosted.";
    case "celebration":
      return "Something worth raising a glass to — held with care.";
    case "none":
    default:
      return companions === "corporate"
        ? "No occasion needed — just a day that runs well."
        : "No reason needed — just a day that belongs to you.";
  }
}

/** Atmospheric image for the Occasion beat. */
function occasionAtmosphereImage(id: Occasion, feeling: Feeling | null): string | undefined {
  switch (id) {
    case "proposal":
    case "anniversary":
    case "honeymoon":
      return atmRomantic;
    case "birthday":
    case "family-day":
    case "celebration":
      return atmSocial;
    case "corporate":
      return atmCultural;
    case "none":
    default:
      return feeling ? FEELING_IMAGE[feeling] : atmScenic;
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Session persistence — a refresh mid-composition must not throw the
 * traveller back to the intro. Stored in sessionStorage (tab-scoped, cleared
 * when the tab closes), never localStorage, and never used for anything but
 * restoring the answers already given. Payment and guest-detail data is NOT
 * part of StudioV3State and is never written here.
 */
const STUDIO_V3_SESSION_KEY = "yes.studio-v3.session.v1";

/** Phases we never restore into — they depend on live checkout state. */
const NON_RESTORABLE_PHASES: ReadonlySet<StudioV3Phase> = new Set<StudioV3Phase>([
  "guestDetails",
  "checkoutSummary",
]);

function readPersistedStudioState(): StudioV3State | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STUDIO_V3_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioV3State> & { phase?: StudioV3Phase };
    if (!parsed || typeof parsed !== "object") return null;
    // P8: legacy `map` / `confirmation` sessions canonicalize to the unified
    // "Your Day" surface in the SAME commit as the restore — no flicker, no
    // redirect loop, no second render pass.
    const phase: StudioV3Phase =
      parsed.phase && PHASE_ORDER.includes(parsed.phase) && !NON_RESTORABLE_PHASES.has(parsed.phase)
        ? canonicalStudioPhase(parsed.phase)
        : "intro";
    if (phase === "intro") return null;
    return { ...INITIAL_STATE, ...parsed, phase };
  } catch {
    return null;
  }
}

function writePersistedStudioState(state: StudioV3State): void {
  if (typeof window === "undefined") return;
  try {
    if (state.phase === "intro") {
      window.sessionStorage.removeItem(STUDIO_V3_SESSION_KEY);
      return;
    }
    window.sessionStorage.setItem(STUDIO_V3_SESSION_KEY, JSON.stringify(state));
  } catch {
    /* storage blocked — persistence is a convenience, never a requirement */
  }
}

/**
 * FINAL TRUTH CERTIFICATION — the ONE live timing-conflict source.
 *
 * The genuine, synchronously available conflict is the canonical composition
 * authority's own `TimingConflict`, surfaced on the resolved route's Living
 * Atlas block. Nothing is fabricated here: when the composition produces none
 * (or the state cannot resolve a route yet) the Director sees `null`.
 *
 * Exported so BOTH the live derivation and the post-answer forward derivation
 * read it from THEIR OWN state — a post-answer decision can never be taken on
 * a stale pre-answer conflict.
 */
export function deriveLiveTimingConflict(state: StudioV3State): TimingConflict | null {
  if (!state.feeling || !state.companions || !state.rhythm) return null;
  return (
    resolveStudioV3Route({
      feeling: state.feeling,
      companions: state.companions,
      rhythm: state.rhythm,
      interests: state.interests,
      pickup: state.pickup,
      occasion: state.occasion,
      considerations: state.considerations,
      investment: state.investment,
      destinationIntent: state.destinationIntent,
      questionHistory: state.questionHistory,
    }).livingAtlasLive?.conflict ?? null
  );
}


export function StudioV3() {
  const [state, setState] = useState<StudioV3State>(INITIAL_STATE);
  useEffect(() => {
    if (state.phase === "guestDetails") trackBookingStart("studio", window.location.pathname);
  }, [state.phase]);
  const isMobile = useIsMobile();
  const { data: tourPriceTiers } = useTourPriceTiers();
  // Owner-priced composable moments. Loading this publishes the catalog to
  // the composer registry, which is what allows a bespoke day to hold verified
  // regional moments from outside the anchor Signature. Empty = fail closed.
  const { data: composableRows = [] } = useComposableStops();
  // TURBO 1 — raw note is LOCAL DRAFT ONLY. Its semantics live in
  // `state.questionHistory`; the sentence itself is never persisted or sent.
  const [freeTextDraft, setFreeTextDraft] = useState("");
  const [exiting, setExiting] = useState(false);

  const [reaction, setReaction] = useState<Reaction | null>(null);
  // The FIRST route-bearing map beat stays cinematic (the moment Portugal
  // first appears). Every later map beat is a repeat of something the Living
  // Day already shows, so it advances without blocking. Presentation-only ref:
  // never persisted, never reset by back/edit, and marked as already seen when
  // a restored session proves the route was reached (see hasSeenFirstRouteBeat).
  const firstRouteBeatShownRef = useRef(false);

  const [mobileReveal, setMobileReveal] = useState<{ beat: StudioV3BeatId; index: number } | null>(
    null,
  );
  const [hydrating, setHydrating] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).has("saved");
  });
  const [hydrateError, setHydrateError] = useState<"not-found" | "failed" | null>(null);

  // Restore an in-progress composition after a refresh. Skipped when a saved
  // Signature token is being hydrated from the server — that is authoritative.
  //
  // `restoredRef` only records that the restore effect has *run*. The persist
  // effect must instead wait for restoration to be *applied to state*, which
  // happens one render later: both effects fire in the same commit, so a
  // ref-only gate lets the writer observe INITIAL_STATE and delete the saved
  // key before the restored state ever lands. `hydratedState` is the explicit
  // hydration-complete guard — it is set in the same batch as the restored
  // state, so the persist effect first runs on the render that already has it.
  const restoredRef = useRef(false);
  const [hydratedState, setHydratedState] = useState(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("saved")) {
      // A saved Signature hydrates straight into the storyboard — the route
      // already exists there, so the first cinematic reveal is spent.
      firstRouteBeatShownRef.current = true;
      setHydratedState(true);
      return;
    }
    const persisted = readPersistedStudioState();
    if (persisted) {
      // Backward hydration: an old draft's legacy refinement becomes exactly
      // one compatibility event in the canonical question history.
      setState(hydrateStudioQuestionHistory(persisted));
      // Acknowledge-once across refresh: a restored session that already
      // reached the route-shaping part of the flow must not replay the first
      // cinematic route beat. Derived from the restored state — nothing new
      // is persisted.
      if (hasSeenFirstRouteBeat(persisted)) firstRouteBeatShownRef.current = true;
    }
    setHydratedState(true);
  }, []);


  // Persist every answered step so back/forward and refresh keep the day.
  useEffect(() => {
    if (!hydratedState) return;
    writePersistedStudioState(state);
  }, [hydratedState, state]);

  // P1 — BROWSER BACK/FORWARD. One history entry per real phase change (no
  // spam: same-phase updates are ignored). Popstate restores the phase from
  // the entry; all answers already persist, so nothing is lost.
  const fromPopRef = useRef(false);
  const lastHistoryPhaseRef = useRef<StudioV3Phase | null>(null);
  useEffect(() => {
    if (!hydratedState || typeof window === "undefined") return;
    const phase = state.phase;
    if (lastHistoryPhaseRef.current === phase) return;
    const first = lastHistoryPhaseRef.current === null;
    lastHistoryPhaseRef.current = phase;
    const entry = { ...(window.history.state ?? {}), studioPhase: phase };
    if (first || fromPopRef.current) window.history.replaceState(entry, "");
    else window.history.pushState(entry, "");
    fromPopRef.current = false;
    // P1 — every phase opens at its heading, never stranded mid-scroll.
    if (!first) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      window.requestAnimationFrame(() =>
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "auto" }),
      );
    }
  }, [hydratedState, state.phase]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const target = (e.state as { studioPhase?: StudioV3Phase } | null)?.studioPhase;
      if (!target) return;
      fromPopRef.current = true;
      lastHistoryPhaseRef.current = target;
      setState((s) => (s.phase === target ? s : { ...s, phase: target }));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Studio is instant-bookable: there is no lead-capture / curator exit.

  /**
   * INSTANT-BOOKABLE TRUTH — the Studio never ends at a curator hand-off.
   * When a practical fact makes the day unsellable (stale availability, a
   * party the checkout cannot complete, an unsupported pickup, a day that no
   * longer fits door-to-door) the traveler is returned to the ONE screen
   * where they can change that fact, with an honest reason. The site-wide
   * support channel stays available independently.
   */
  const [bookingBlock, setBookingBlock] = useState<string | null>(null);
  const returnToPreflight = useCallback((reason: string) => {
    setBookingBlock(reason);
    setLogisticsConflict(reason);
    setState((s) => ({ ...s, phase: "logistics", eligibleTourIds: null, eligibilityRevision: null }));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Stripe sandbox checkout — Say YES on the Signature reveal. Prices and
  // tour identity are validated server-side; the client only passes the
  // resolved tour id and party size. On success we redirect to Stripe's
  // hosted checkout (test mode). On failure we surface a quiet toast and
  // fall back to the lead-capture sheet so the conversion never dead-ends.
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [checkoutTourId, setCheckoutTourId] = useState<string | null>(null);
  const [checkoutPending, setCheckoutPending] = useState(false);
  // Final checkout revalidation can fail because a live operational fact
  // changed after the reveal. Keep the reviewed Summary and guest details in
  // place with the exact reason instead of ejecting the traveler to Refine.
  const [checkoutBlock, setCheckoutBlock] = useState<string | null>(null);
  // PASS 4 — a concise, honest message when an exact date cannot honor the
  // committed day. Never a silent mutation of the itinerary.
  const [logisticsConflict, setLogisticsConflict] = useState<string | null>(null);

  // Lifted add-on selection so the checkout drawer summary AND the Stripe
  // session both see exactly what the traveler picked on the reveal.
  // `SignaturePriceCard` calls `onAddOnsChange` on every toggle; we mirror
  // the summary here and forward it to `handleStripeCheckout`.
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [selectedAddOnItems, setSelectedAddOnItems] = useState<SelectedAddOnSummary["items"]>([]);
  const handleAddOnsChange = useCallback((summary: SelectedAddOnSummary) => {
    setSelectedAddOnIds((prev) => {
      const same =
        prev.length === summary.ids.length && prev.every((id, i) => id === summary.ids[i]);
      return same ? prev : summary.ids;
    });
    setSelectedAddOnItems((prev) => {
      const same =
        prev.length === summary.items.length &&
        prev.every((p, i) => p.id === summary.items[i].id && p.amount === summary.items[i].amount);
      return same ? prev : summary.items;
    });
  }, []);
  // Minutes committed by the CURRENT basket — recomputed on every add-on
  // change so the candidate-fit gate never judges against an emptier day.
  const selectedAddOnMinutes = useMemo(
    () => selectedAddOnItems.reduce((sum, i) => sum + (i.durationMinutes || 0), 0),
    [selectedAddOnItems],
  );

  // P0 — DOOR-TO-DOOR RECERTIFICATION OF THE FROZEN DAY (logistics seam).
  //
  // The committed/edited route is re-judged, never recomposed, against the ONE
  // canonical 540-minute door-to-door authority from the canonical pickup ZONE
  // coordinate (drop-off defaults to the same zone — existing product truth).
  // Before pickup is known this is `not-evaluable`: a legitimate state that
  // must never be shown as certified and never blocks entry to Logistics.
  const frozenDayDoorToDoor = useMemo(
    () =>
      certifyFrozenDayFromPickup({
        points: state.editedRoutePoints ?? state.committedRoutePoints ?? [],
        pickupCoord: pickupOriginCoord(state.pickup),
        addOnsMinutes: selectedAddOnMinutes,
        rhythm: state.rhythm ?? null,
      }),
    [
      state.editedRoutePoints,
      state.committedRoutePoints,
      state.pickup,
      state.rhythm,
      selectedAddOnMinutes,
    ],
  );
  /** Truthful trade-off line when the chosen pickup breaks the 9-hour limit. */
  const pickupDoorToDoorConflict = describePickupDoorToDoorConflict(frozenDayDoorToDoor);
  // Reset add-ons when the resolved tour changes (fresh reveal ⇒ clean slate).
  useEffect(() => {
    setSelectedAddOnIds([]);
    setSelectedAddOnItems([]);
  }, [state.tourId]);

  // Single source of truth for adults/minorAges/stops/addOns/perPax/total.
  // Every UI surface (price card, reveal, checkout) reads from this — never
  // recompute pricing or stops downstream.
  const resolvedJourney = useResolvedJourney(
    state,
    selectedAddOnItems,
    tourPriceTiers,
    composableRows,
  );

  /**
   * EXPLICIT-PRIORITY GUARD (live flow).
   *
   * When no eligible Signature can truthfully satisfy every explicit
   * high-signal priority the traveler chose, a partially-matching day must
   * never be committed or revealed as YOUR DAY. We stay inside Studio and
   * return the traveler to Interests with a precise trade-off message —
   * nothing is silently dropped, and there is no curator / lead-sheet exit.
   */
  const highSignalConflict = useMemo(() => resolveHighSignalConflict(state), [state]);
  const highSignalConflictRef = useRef(highSignalConflict);
  highSignalConflictRef.current = highSignalConflict;
  const [priorityConflictNotice, setPriorityConflictNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!highSignalConflict) setPriorityConflictNotice(null);
  }, [highSignalConflict]);

  /**
   * Living Atlas intelligence for the current answers. Pure and memoized —
   * used for customer-facing explanation only. The same reasoning already
   * biases Signature selection inside `resolveStudioV3Route`, so the reveal
   * explains the day the traveler is actually getting.
   */
  const livingAtlasReasons = useMemo(
    () =>
      deriveStudioIntelligence({
        feeling: state.feeling,
        interests: state.interests,
        destinationIntent: state.destinationIntent,
        rhythm: state.rhythm,
        refinement: state.refinement,
        questionHistory: state.questionHistory,
      }).reasons,
    [
      state.feeling,
      state.interests,
      state.destinationIntent,
      state.rhythm,
      state.refinement,
      state.questionHistory,
    ],
  );

  /**
   * Differentiated alternatives for the reveal. Empty whenever nothing in the
   * catalogue adds something the chosen day lacks.
   */
  const otherDirections = useMemo(() => {
    if (!state.feeling || !state.companions || !state.rhythm) return [];
    return resolveStudioV3Route({
      feeling: state.feeling,
      companions: state.companions,
      rhythm: state.rhythm,
      interests: state.interests,
      pickup: state.pickup,
      occasion: state.occasion,
      considerations: state.considerations,
      investment: state.investment,
      destinationIntent: state.destinationIntent,
      questionHistory: state.questionHistory,
    }).livingAtlasAlternatives;
  }, [
    state.feeling,
    state.companions,
    state.rhythm,
    state.interests,
    state.pickup,
    state.occasion,
    state.considerations,
    state.investment,
    state.destinationIntent,
    state.questionHistory,
  ]);

  // Guest Details snapshot — captured on Guest Details submit, then rendered
  // in CheckoutSummary before we open Stripe. Kept in local state (not the
  // persisted signature) since it holds personal info.
  const [pendingGuestDetails, setPendingGuestDetails] = useState<GuestDetails | null>(null);

  // Save-my-signature handler for the Final Reveal secondary CTA.
  const [savingSignature, setSavingSignature] = useState(false);
  const saveSig = useServerFn(saveStudioV3Signature);
  const handleSaveSignature = useCallback(async () => {
    if (savingSignature) return;
    setSavingSignature(true);
    try {
      await saveSig({
        data: {
          journeyTitle: state.journeyTitle ?? "Your Signature",
          skeletonTourKey: state.tourId ?? null,
          state: state as unknown as Record<string, unknown>,
        },
      });
      toast.success("Signature saved to your journey.");
    } catch (e) {
      console.error("[studio-v3 save-signature]", e);
      toast.error("Could not save right now — please try again.");
    } finally {
      setSavingSignature(false);
    }
  }, [savingSignature, saveSig, state]);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsState, setDetailsState] = useState<StudioV3State | null>(null);
  const requestStripeCheckout = useCallback(
    (currentState: StudioV3State) => {
      const tour = currentState.tourId ? findTour(currentState.tourId) : null;
      if (!tour) {
        returnToPreflight("Let's re-check the practical details and design your day again.");
        return;
      }
      setDetailsState(currentState);
      setDetailsOpen(true);
    },
    [returnToPreflight],
  );
  const handleStripeCheckout = useCallback(
    async (currentState: StudioV3State, details: GuestDetails) => {
      if (checkoutPending) return;
      setCheckoutBlock(null);
      // PARTY TRUTH — a private group above self-service size can never invoke
      // Stripe, even from a stale/hydrated deep state. Curator path instead.
      const partyTotal =
        details.guests ??
        (currentState.adults ?? currentState.guests ?? 0) +
          (currentState.minorAges?.length ?? 0);
      if (requiresCuratorParty(partyTotal)) {
        setCheckoutBlock(
          `The Studio books parties of up to ${SELF_SERVICE_MAX_PARTY} instantly. Adjust the party and your day stays exactly as designed.`,
        );
        return;
      }
      const tour = currentState.tourId ? findTour(currentState.tourId) : null;
      if (!tour) {
        setCheckoutBlock("This day could not be verified. Return to Your Day and choose it again.");
        return;
      }

      // Exact-tier truth gate: no APPROVED RUNTIME tier for this exact party
      // size means we have no price to charge. Never fall back to the generic
      // "from" anchor or the static Viator tiers — hand the traveler to a
      // curator instead of opening a checkout the server would refuse.
      const resolvedPerPax = resolveStudioStrictPerPaxEur(tour.id, details.guests, tourPriceTiers);
      if (!resolvedPerPax) {
        setCheckoutBlock(
          "That exact party can't be confirmed for this day. Adjust it and we continue instantly.",
        );
        return;
      }

      setCheckoutPending(true);
      // Open the drawer immediately with a branded skeleton.
      // ITINERARY AUTHORITY (checkout continuity): the labels frozen into
      // Stripe metadata and `booking_snapshot.payload.itinerary` must be the
      // SAME authored/composed route the traveler saw in Your Day —
      // editedRoutePoints > full composed route > compact route > catalog.
      // Never the base catalog Signature stops while a composed route exists,
      // and never capped to the legacy 4-slot card projection.
      // The route is re-derived from `currentState` at checkout time, never
      // from a closure captured before the traveler edited their day.
      const checkoutResolved = resolveStudioRouteFromState(currentState);
      const checkoutStops = resolveAuthoritativeRouteStops({
        editedRoutePoints: currentState.editedRoutePoints ?? null,
        // PASS 4 — the frozen day shown in Your Day is the itinerary being
        // reserved. Logistics facts never trigger a second composition.
        committedRoutePoints: currentState.committedRoutePoints ?? null,
        resolved: checkoutResolved,
        catalogStops: tour.stops ?? null,
        // P0-A — a raw catalog fallback is projected to canonical cardinality.
        anchorTourId: currentState.tourId ?? tour.id ?? null,
      });
      // Supplier privacy guard — persisted/customer-facing labels stay generic.
      const checkoutWineryLabels = buildWineryDisplayLabels(checkoutStops);
      const stopLabels = checkoutStops.map((s) =>
        studioDisplayLabel(s.label, checkoutWineryLabels),
      );
      // FAIL CLOSED — a partial or unresolved composition is never bookable.
      // Fewer than two real moments means there is no day to reserve; hand the
      // traveller to a curator instead of starting a checkout.
      if (checkoutStops.length < 2) {
        setCheckoutPending(false);
        setCheckoutBlock("Your day needs at least two moments. Edit the stops, then try secure checkout again.");
        return;
      }

      // FINAL STUDIO CLOSURE — the SAME canonical Time Authority answers again
      // here, independently, on the EXACT route being booked (re-derived from
      // `currentState` above, structural identity + duration provenance
      // intact) plus the CURRENT add-on minutes counted exactly once. This
      // protects stale, hydrated and deep-linked checkout states that never
      // passed through the reveal gate. Anything other than a certified fit
      // fails closed to the existing curator path — no Stripe session.
      const checkoutTimeGate = judgeFinalDayTime({
        points: checkoutStops,
        addOnsMinutes: selectedAddOnMinutes,
        skeletonTourId: currentState.tourId ?? tour.id ?? null,
        rhythm: currentState.rhythm ?? null,
      });
      if (!checkoutTimeGate.bookable) {
        setCheckoutPending(false);
        setCheckoutBlock("We’re finishing the verified timing for this day. Please try checkout again.");
        return;
      }

      // CLOSURE — the payment seam no longer consults the mutable global
      // operational snapshot (`operationalGateChannel`), which could be stale
      // for the exact route being reserved. Instead, the gates that run here
      // are all DIRECT and deterministic on `checkoutStops`: the canonical
      // Time Authority (`judgeFinalDayTime`), door-to-door certification from
      // the current pickup (`certifyFrozenDayFromPickup`), the exact approved
      // commercial authority, and server-side Stripe validation. Nothing is
      // weakened; the truth is simply derived from the route in hand.


      // P0 — DEFENCE IN DEPTH AT THE PAYMENT SEAM. In ADDITION to every gate
      // above (commercial, operational, route identity, pricing, party size,
      // final time), the EXACT route being reserved plus the CURRENT add-on
      // minutes (counted exactly once) and the CURRENT pickup/drop-off truth
      // must pass the ONE canonical door-to-door certification. Unknown pickup
      // (including "other", which has no proven coordinate and no approved
      // exact-address resolution) is `not-evaluable` and fails closed to the
      // curator path — Stripe is never opened on an uncertified day.
      const checkoutDoorToDoor = certifyFrozenDayFromPickup({
        points: checkoutStops,
        pickupCoord: pickupOriginCoord(currentState.pickup),
        addOnsMinutes: selectedAddOnMinutes,
        rhythm: currentState.rhythm ?? null,
      });
      if (!frozenDayAllowsCheckout(checkoutDoorToDoor)) {
        setCheckoutPending(false);
        setCheckoutBlock("We’re finishing the verified timing for this day. Please try checkout again.");
        return;
      }


      // COMMERCIAL PARITY — the structural ledger for THIS composition,
      // reconciled with the current basket. Quantities only; no euros are
      // derived here. An add-on already carried by the route is charged once,
      // and an unattributable commercial action fails closed before payment.
      // The ledger is REBUILT from the exact route being reserved, not read
      // from a resolution computed before the traveler edited the day. A
      // stale ledger would charge for moments that no longer exist and miss
      // the ones the current day does trigger.
      const liveAuthority = rebuildLiveCommercialAuthority({
        anchorTourId: currentState.tourId ?? tour.id ?? null,
        moments: checkoutStops.map((s) => ({
          label: s.label,
          inventoryStopId: s.inventoryStopId ?? null,
          blueprintStopId: s.blueprintStopId ?? null,
        })),
        // Manual edits are NOT the only way a day leaves the canonical anchor:
        // the resolver can automatically compose / replace / add moments while
        // `editedRoutePoints` is still null. Only a route provably identical to
        // the untouched canonical anchor may claim the authored-fallback path.
        edited: !isProvablyUntouchedCanonicalAnchor({
          editedRoutePoints: currentState.editedRoutePoints ?? null,
          committedRoutePoints: currentState.committedRoutePoints ?? null,
          resolved: checkoutResolved,
          catalogStops: tour.stops ?? null,
          anchorTourId: currentState.tourId ?? tour.id ?? null,
        }),
      });
      // FAIL CLOSED — any route whose current commercial truth cannot be
      // certified goes to the curator path. Never a stale ledger, never a
      // base-pricing fallback.
      if (!liveAuthority.safe) {
        setCheckoutPending(false);
        setCheckoutBlock("This day changed while we verified it. Edit the stops, then try secure checkout again.");
        return;
      }
      const commercial = resolveCheckoutCommercialState({
        ledger: liveAuthority.ledger,
        liveResolution: liveAuthority.liveResolution,
        selectedAddOnIds: selectedAddOnItems.map((i) => i.id),
        authoredLabels: checkoutStops.map((s) => s.label),
        authoredIdentityKeys: liveAuthority.identityKeys,
      });
      if (commercial.blocked) {
        setCheckoutPending(false);
        setCheckoutBlock("One selected addition no longer matches this day. Edit the stops or additions, then try again.");
        return;
      }
      const chargeableAddOnIds = new Set(commercial.chargeableAddOnIds);



      trackStudio("studio_checkout_started", {
        phase: "checkoutSummary",
        tour_id: tour.id,
        moment_count: checkoutStops.length,
        guests: details.guests,
      });

      // P0-2 — ONE composed-day supplement authority, counted from the
      // STRUCTURAL identity of the exact route being booked (before generic
      // public winery labels are applied). Generic labels are display only and
      // must never act as commercial identity.
      const composedSupplementPerPax = studioComposedSupplementFromMoments(
        tour.id,
        checkoutStops,
      );
      const composedExtraWineries = studioExtraWineryCountFromMoments(tour.id, checkoutStops);
      // Structural EVIDENCE of the trade-off the 4th winery requires. The
      // server validates these ids against its own whitelist and refuses the
      // supplement when nothing was really given up.
      const tradedStopIds = studioTradedBlueprintStopIds(tour.id, checkoutStops);
      const perPaxBase = resolvedPerPax + composedSupplementPerPax;

      // Unit-aware party total for add-ons — mirrors `addOnEurFor` in the
      // price card so per_person, per_group, per_vehicle and fixed add-ons
      // all resolve to the same amount the traveler sees in the reveal.
      // Never assume "per_person × guests" — that over-charges per_group
      // add-ons the moment the catalog gains one. P2 #15 price parity.
      const partyAmountFor = (item: (typeof selectedAddOnItems)[number]) =>
        addOnPartyAmount(item, details.guests);

      // Add-ons for the Stripe edge function. Today the function hardcodes
      // `quantity: guests`, so it only computes the correct charge when every
      // line is per_person. All current catalog entries are per_person; warn
      // loudly if a non-per_person add-on ever slips through so we catch it
      // before the payment is off by (guests - 1) × price.
      // Only add-ons the ledger did NOT already attribute to the authored
      // route may be charged as basket lines — one add-on, one charge. The
      // traveller's selection itself is never silently altered.
      const chargeableAddOnItems = selectedAddOnItems.filter((i) => chargeableAddOnIds.has(i.id));
      const nonPerPerson = chargeableAddOnItems.filter((i) => i.unit !== "per_person");
      if (nonPerPerson.length > 0 && typeof console !== "undefined") {
        console.warn(
          "[studio-v3 price-parity] Non per_person add-on(s) reached checkout:",
          nonPerPerson.map((i) => ({ id: i.id, unit: i.unit })),
        );
      }
      const addOnsForCheckout = chargeableAddOnItems.map((i) => ({
        id: i.id,
        label: i.label,
        priceEur: Math.round(i.priceEur),
        durationMinutes: i.durationMinutes,
        perUnit: Math.round(i.perUnit),
        amount: Math.round(partyAmountFor(i)),
        unit: i.unit,
        unitLabel: i.unitLabel,
      }));
      const addOnsPartyTotalEur = Math.round(
        chargeableAddOnItems.reduce((sum, i) => sum + partyAmountFor(i), 0),
      );

      // COMPOSABLE MOMENTS — moments composed into this bespoke day from the
      // owner-priced catalog, wherever they sit in the day. The ledger names
      // them structurally; we display the owner price here and send only the
      // stop ids. The server re-queries the price list and re-derives every
      // euro at Reserve time — no client amount is ever trusted.
      const composableStopIds = (liveAuthority.ledger?.actions ?? [])
        .filter((action) => action.priceAction === "composable-stop")
        .map((action) => action.actionId.slice("composable:".length))
        .filter((stopId) => stopId.length > 0);
      const composableLines = composableStopIds
        .map(
          (stopId) =>
            composableStopLineFromRows(composableRows, stopId, details.guests) ??
            composableStopLine(stopId, details.guests),
        )
        .filter((line): line is NonNullable<typeof line> => line !== null);
      const composablePartyTotalEur = Math.round(
        composableLines.reduce((sum, line) => sum + line.totalEurCents, 0) / 100,
      );

      // Canonical age-banded lines when composition is present — drives the
      // drawer's itemised breakdown and total. Falls back to flat pricing.
      const composedMinors = currentState.minorAges ?? [];
      const composedAdults =
        typeof currentState.adults === "number" && currentState.adults >= 1
          ? currentState.adults
          : typeof details.adults === "number" && details.adults >= 1
            ? details.adults
            : null;
      const journey =
        composedAdults != null
          ? resolveStudioStrictJourneyPricing(
              tour.id,
              {
                adults: composedAdults,
                minorAges: composedMinors,
                guests: composedAdults + composedMinors.length,
              },
              tourPriceTiers,
              composedSupplementPerPax,
            )
          : null;

      const totalEur = journey
        ? Math.round(journey.totalEur + addOnsPartyTotalEur + composablePartyTotalEur)
        : Math.round(
            perPaxBase * details.guests + addOnsPartyTotalEur + composablePartyTotalEur,
          );
      setCheckoutTourId(tour.id);
      setDetailsOpen(false);
      // Studio V3 renders Stripe Embedded Checkout INLINE below the
      // summary on the same page (plan §E4). Do not open the drawer.
      // GA4 begin_checkout — user reached Stripe surface.
      try {
        const item = buildTourItem(
          { id: tour.id, title: tour.title ?? tour.id, priceFrom: perPaxBase },
          { quantity: details.guests, tier: "studio", itemCategory: "Studio" },
        );
        gaBeginCheckout({ items: [item], valueEur: totalEur, productLine: "studio" });
      } catch {
        /* silent */
      }
      try {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        // Composition inputs are the ones already resolved above for the
        // summary card (`composedAdults` / `composedMinors`). Do NOT redefine
        // them here — divergent fallbacks are exactly what caused the price
        // mismatch we're fixing.
        // Composition must come from the SAME source the summary displayed
        // (state.adults/minorAges → details fallback). Using different inputs
        // for the invoke would let Stripe re-price against a composition the
        // traveller never saw, producing the "summary €X ≠ Stripe €Y" bug.
        const compositionSupplied = typeof composedAdults === "number" && composedAdults >= 1;
        const { data, error } = await invokeSignatureCheckout({
            tourId: tour.id,
            tourTitle: tour.title ?? tour.id,
            guests: details.guests,
            ...(compositionSupplied ? { adults: composedAdults, minorAges: composedMinors } : {}),
            stopLabels,
            // Display-only, never priced. Explicit itinerary so the frozen
            // booking snapshot keeps the authored order verbatim instead of
            // relying on the metadata-truncated stopLabels fallback.
            itinerary: stopLabels.map((label) => ({ label })),

            includedItems: composedDayInclusions({
              verified: getTourContent(tour.id).included,
              stopLabels: checkoutStops.map((s) => s.label),
              dates: [currentState.dateExact, details.tourDate],
            }),
            pickupLabel: details.pickupAddress || pickupCityLabel(currentState.pickup) || "",
            dateExact: details.tourDate || currentState.dateExact || null,
            journeyTitle: currentState.journeyTitle ?? null,
            priceFromEur: tour.priceFrom ?? 180,
            returnUrl: `${origin}/booking-confirmed?tour=${tour.id}`,
            flow: "studio",
            uiMode: "embedded",
            // COMPOSED-DAY COMMERCIAL TRUTH: a bespoke Studio day may hold
            // more wineries than the Signature skeleton includes. We NAME the
            // count only — the server clamps it to the approved entitlement
            // and re-derives the euro supplement from its own table. No
            // client euro value is ever sent for this action.
            tailorExtraWineries: composedExtraWineries,
            tradedStopIds,
            // Selectors only. The server re-reads `studio_composable_stops`
            // and refuses any id without an active, priced row.
            composableStopIds,
            // Prefill Stripe with the email already captured in Guest Details.
            customerEmail: details.email ?? undefined,
            guestDetails: { ...details, hotelPickupIncluded: true },
            addOns: addOnsForCheckout,
        });

        if (error) throw error;
        const resp = (data ?? {}) as { clientSecret?: string; publishableKey?: string };
        if (!resp.clientSecret || !resp.publishableKey) {
          throw new Error("Embedded checkout unavailable");
        }
        setClientSecret(resp.clientSecret);
        setPublishableKey(resp.publishableKey);
        setCheckoutBlock(null);
        trackEvent("checkout_session_created", {
          experience_id: tour.id,
          experience_type: "studio",
          group_size: details.guests,
          value: totalEur,
          currency: "EUR",
        });
        // GA4 add_payment_info — payment surface (Stripe embedded) is ready.
        try {
          const item = buildTourItem(
            { id: tour.id, title: tour.title ?? tour.id, priceFrom: perPaxBase },
            { quantity: details.guests, tier: "studio", itemCategory: "Studio" },
          );
          gaAddPaymentInfo({ paymentType: "stripe", items: [item], valueEur: totalEur });
        } catch {
          /* silent */
        }
      } catch (e) {
        console.error("Stripe checkout failed", e);
        trackEvent("checkout_session_failed", {
          experience_id: tour.id,
          experience_type: "studio",
          group_size: details.guests,
        });
        toast.error("Secure checkout couldn't open. Your details and selections are still here — try again.");
        setCheckoutBlock("Secure checkout couldn't open. Your details and total are still here — try again.");
        setClientSecret(null);
      } finally {
        setCheckoutPending(false);
      }
    },
    [checkoutPending, tourPriceTiers, selectedAddOnItems, selectedAddOnMinutes, composableRows],
  );

  // Phase 7D — hydrate a saved Signature directly into the final reveal.
  // Reads ?saved=<token> once on mount, fetches the persisted state, then
  // jumps straight to the storyboard phase (skips intro + all questions).
  // Preserves editedRoutePoints from the saved payload via spread over
  // INITIAL_STATE. Invalid/missing tokens surface a graceful card.
  const load = useServerFn(loadStudioV3Signature);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get("saved");
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await load({ data: { token } });
        if (cancelled) return;
        if (res.found && res.state && typeof res.state === "object") {
          const raw = res.state as Partial<StudioV3State>;
          const restored: StudioV3State = {
            ...INITIAL_STATE,
            ...raw,
            phase: "storyboard" as StudioV3Phase,
            destinationIntent:
              raw.destinationIntent === "anywhere-special"
                ? "no-preference"
                : (raw.destinationIntent ?? INITIAL_STATE.destinationIntent),
          };
          setState(hydrateStudioQuestionHistory(restored));
          setHydrateError(null);
        } else {
          setHydrateError("not-found");
        }
      } catch (e) {
        console.error("[studio-v3 hydrate]", e);
        if (!cancelled) setHydrateError("failed");
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Optional place preset from homepage links (`/studio?destination=<id>`).
  // Only pre-selects the traveler's destination answer; composition,
  // pricing and question flow are unchanged. Saved-day links take priority.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("saved")) return;
    const preset = params.get("destination");
    if (!preset) return;
    const valid = DESTINATION_INTENTS.some((o) => o.id === preset && o.id !== "anywhere-special");
    if (!valid) return;
    setState((s) => ({ ...s, destinationIntent: preset as StudioV3State["destinationIntent"] }));
  }, []);

  // Funnel analytics: emit `enter` whenever the active phase changes, and
  // `abandon` if the tab is hidden / page is unloaded mid-flow. Reveal
  // (storyboard) is the terminal step — no abandon counted there.
  useEffect(() => {
    trackStep({
      stepNumber: stepOf(state.phase),
      stepKey: state.phase,
      event: "enter",
    });
    // Conversion-funnel milestones (additive, never replace `enter`):
    //   purchase_intent — traveller has reached the tier ask
    //   reveal_seen    — traveller has reached the final Signature reveal
    if (state.phase === "investment") {
      trackStep({
        stepNumber: stepOf(state.phase),
        stepKey: state.phase,
        event: "purchase_intent",
      });
    }
    if (state.phase === "storyboard") {
      trackStep({
        stepNumber: stepOf(state.phase),
        stepKey: state.phase,
        event: "reveal_seen",
        value: { tier: state.investment, tourId: state.tourId },
      });
    }
  }, [state.phase, state.investment, state.tourId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Browsers often dispatch both visibilitychange and pagehide for
    // one departure. Report once until the document becomes visible again.
    let reported = false;
    const reportAbandon = () => {
      if (reported) return;
      if (
        state.phase === "intro" ||
        state.phase === "storyboard" ||
        state.phase === "confirmation" ||
        state.phase === "guestDetails" ||
        state.phase === "checkoutSummary"
      )
        return;
      reported = true;
      trackStep({
        stepNumber: stepOf(state.phase),
        stepKey: state.phase,
        event: "abandon",
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") reportAbandon();
      else reported = false;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", reportAbandon);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", reportAbandon);
    };
  }, [state.phase]);

  // Batch C — clip preloading. Warm the HTTP cache for the most-likely scene
  // clips once the traveler leaves the intro so AtmosphereBeats fade in fully
  // buffered. Idempotent + reduced-motion safe (handled inside the helper).
  useEffect(() => {
    if (state.phase === "intro") return;
    preloadStudioClips([
      STUDIO_SCENE_CLIPS.viewpoint,
      STUDIO_SCENE_CLIPS.coast,
      STUDIO_SCENE_CLIPS.hiddenCove,
      STUDIO_SCENE_CLIPS.localTable,
      STUDIO_SCENE_CLIPS.route,
      STUDIO_SCENE_CLIPS.celebration,
    ]);
  }, [state.phase]);

  // Review-and-confirm gate: do NOT auto-invoke Stripe when reaching the
  // summary. The traveler reviews the itemised price + composition first,
  // then taps "Reserve & pay" — that click is the only trigger that opens
  // Stripe Embedded Checkout inline below the summary.
  //
  // Rationale (owner-approved, Turn 3): auto-loading Stripe alongside the
  // review made "Confirm & pay" ambiguous — the payment fields appeared
  // before the traveler had confirmed the total. Gating on an explicit
  // click keeps summary and payment as two distinct beats.
  useEffect(() => {
    if (state.phase !== "checkoutSummary" && clientSecret) {
      // Leaving the checkout phase — drop the session so the next entry
      // starts from the review state again.
      setClientSecret(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  /**
   * PASS 4 — FREEZE THE SHOWN DAY.
   *
   * On the FIRST canonical `storyboard` entry the current authoritative route
   * is resolved ONCE (no new resolver — the same authority chain every other
   * surface reads) and snapshotted, together with the anchor `tourId` and the
   * journey title. From that instant the traveler's day is frozen: logistics
   * facts, guest details and checkout all read this exact ordered set of
   * moments, with their structural ids, media and geography intact.
   *
   * The snapshot is NOT a manual edit — `editedRoutePoints` stays reserved for
   * genuine traveler edits.
   */
  useEffect(() => {
    if (state.phase !== "storyboard") return;
    if ((state.committedRoutePoints?.length ?? 0) > 0) return;
    setState((s) => {
      if (s.phase !== "storyboard") return s;
      if ((s.committedRoutePoints?.length ?? 0) > 0) return s;
      const resolvedNow = resolveStudioRouteFromState(s);
      const anchorTour = s.tourId
        ? findTour(s.tourId)
        : resolvedNow.skeletonTourKey
          ? findTour(resolvedNow.skeletonTourKey)
          : null;
      const shown = resolveAuthoritativeRouteStops({
        editedRoutePoints: s.editedRoutePoints ?? null,
        resolved: resolvedNow,
        catalogStops: anchorTour?.stops ?? null,
        anchorTourId: anchorTour?.id ?? null,
      });
      if (shown.length === 0) return s;
      return {
        ...s,
        committedRoutePoints: shown.map((point) => ({
          label: point.label,
          story: point.story,
          inventoryStopId: point.inventoryStopId ?? null,
          blueprintStopId: point.blueprintStopId ?? null,
          image: point.image ?? null,
          focal: point.focal ?? null,
          lat: point.lat ?? null,
          lng: point.lng ?? null,
          // FINAL CLOSURE — the frozen day carries the COMPLETE structural
          // timing tuple (id + minutes + provenance + geo). Duration is never
          // re-inferred from a label after the freeze seam.
          durationMinutes: point.durationMinutes ?? null,
          durationSource: point.durationSource ?? null,
        })),

        tourId: s.tourId ?? anchorTour?.id ?? resolvedNow.skeletonTourKey ?? null,
        journeyTitle:
          s.journeyTitle ??
          composeJourneyTitle({
            feeling: s.feeling,
            companions: s.companions,
            occasion: s.occasion,
            pickup: s.pickup,
            interests: s.interests,
            rhythm: s.rhythm,
            region: anchorTour?.region ?? null,
          }),
      };
    });
  }, [state.phase, state.committedRoutePoints]);

  const advance = useCallback((next: StudioV3Phase) => {
    // EXPLICIT-PRIORITY GUARD — the reward surface is the one thing a
    // partially-matching day must never reach. Returning to Interests keeps
    // date / pickup / party and every other answer intact.
    const conflict = highSignalConflictRef.current;
    if (next === "storyboard" && conflict) {
      setReaction(null);
      setExiting(false);
      setPriorityConflictNotice(conflict.message);
      setState((s) => (s.phase === "interests" ? s : { ...s, phase: "interests" }));
      return;
    }
    // If a previous cinematic beat is still dissolving, remove it before any
    // explicit CTA transition. Otherwise mobile users can see the next screen
    // but taps still hit the old overlay, which feels like the builder froze.
    setReaction(null);
    setExiting(true);
    setState((s) => {
      // Phase-order guard — prevent CTA double-taps or stale handlers from
      // skipping forward out of sequence. The next phase must be either the
      // current one (no-op) or strictly *after* the current phase in
      // PHASE_ORDER. Anything else is dropped silently.
      const fromIdx = PHASE_ORDER.indexOf(s.phase);
      const toIdx = PHASE_ORDER.indexOf(next);
      if (fromIdx < 0 || toIdx < 0 || toIdx < fromIdx) {
        setExiting(false);
        return s;
      }
      trackStep({
        stepNumber: stepOf(s.phase),
        stepKey: s.phase,
        event: "continue",
        value: { to: next },
      });
      return s;
    });
    window.setTimeout(() => {
      setState((s) => {
        const fromIdx = PHASE_ORDER.indexOf(s.phase);
        const toIdx = PHASE_ORDER.indexOf(next);
        if (fromIdx < 0 || toIdx < 0 || toIdx < fromIdx) return s;
        return { ...s, phase: next };
      });
      setExiting(false);
    }, 380);
  }, []);

  const back = useCallback(
    (_hint?: StudioV3Phase) => {
      setReaction(null);
      setExiting(true);
      // Robust to phase reordering: walk backwards from the CURRENT phase
      // through PHASE_ORDER, skipping anything that isPhaseRelevant rules
      // out (occasion / considerations / language, plus investment/date on
      // the fast path). The hint is accepted but ignored — kept as an arg
      // so existing call-sites compile without churn.
      let idx = PHASE_ORDER.indexOf(state.phase) - 1;
      let target: StudioV3Phase = PHASE_ORDER[Math.max(0, idx)];
      while (idx > 0 && !isPhaseRelevant(target, state)) {
        idx -= 1;
        target = PHASE_ORDER[idx];
      }
      trackStep({
        stepNumber: stepOf(state.phase),
        stepKey: state.phase,
        event: "back",
        value: { to: target },
      });
      // PASS 4 — going BACK from the reward surface into the taste / Director
      // phases means the traveler is reshaping their answers, so the frozen
      // day (and its stale anchor) is released and the next Your Day is
      // resolved fresh. Logistics → Your Day and checkout "Edit stops" →
      // Your Day are NOT this path and keep the committed day intact.
      const reshaping =
        state.phase === "storyboard" &&
        PHASE_ORDER.indexOf(target) < PHASE_ORDER.indexOf("storyboard");
      window.setTimeout(() => {
        setState((s) =>
          reshaping
            ? {
                ...s,
                phase: target,
                committedRoutePoints: null,
                editedRoutePoints: null,
                tourId: null,
                journeyTitle: null,
              }
            : { ...s, phase: target },
        );
        setExiting(false);
      }, 280);
    },
    [state],
  );

  /**
   * PREFLIGHT — commit the practical facts, resolve what is genuinely
   * sellable for them, and only then let the Studio start designing. No
   * curator hand-off exists here: an unsellable combination is stated
   * honestly on this same screen so the traveler can change it.
   */
  const [preflightChecking, setPreflightChecking] = useState(false);
  const runPreflight = useCallback(async () => {
    if (preflightChecking) return;
    const committedAdults = state.adults ?? state.guests ?? 2;
    const committedMinors = state.minorAges ?? [];
    const committedTotal = committedAdults + committedMinors.length;

    if (!state.dateExact || state.dateMode !== "exact") {
      setLogisticsConflict("Choose the exact day so we only design what is genuinely bookable.");
      return;
    }
    if (!isSupportedStudioPickup(state.pickup)) {
      setLogisticsConflict("Choose one of the pickup areas we serve so we can plan the driving honestly.");
      return;
    }
    if (!isSupportedStudioParty(committedTotal)) {
      setLogisticsConflict(
        `The Studio books parties of up to ${SELF_SERVICE_MAX_PARTY} instantly. Adjust the party to continue.`,
      );
      return;
    }

    setPreflightChecking(true);
    try {
      const result = await resolveEligibleTours(
        signatureTours.map((t) => t.id),
        {
          dateExact: state.dateExact,
          pickup: state.pickup,
          partyTotal: committedTotal,
        },
        tourPriceTiers,
      );
      // Certify the actual composed routes against the unchanged closure,
      // timing, pickup and commercial authorities before offering a day.
      const openTourIds = admitBookableStudioRoutes(state, result.eligibleTourIds);
      result.eligibleTourIds.splice(0, result.eligibleTourIds.length, ...openTourIds);
      if (result.eligibleTourIds.length === 0) {
        setLogisticsConflict(
          "Nothing is open for that exact combination. Try another date, or a different pickup area — we'll design around it immediately.",
        );
        return;
      }
      setBookingBlock(null);
      setLogisticsConflict(null);
      const forward: StudioV3State = {
        ...state,
        adults: committedAdults,
        minorAges: committedMinors,
        guests: committedTotal,
        guestsInferred: false,
        guestsPrivateEvent: committedTotal >= 11,
        eligibleTourIds: result.eligibleTourIds,
        eligibilityRevision: result.revision,
      };
      setState(() => forward);
      trackStudio("logistics_completed", {
        phase: "logistics",
        stepNumber: stepOf("logistics"),
        date_mode: forward.dateMode,
        guests: committedTotal,
      });
      window.setTimeout(() => advance(getNextPhase(forward, "logistics")), 60);
    } finally {
      setPreflightChecking(false);
    }
  }, [advance, preflightChecking, state, tourPriceTiers]);

  /**
   * jumpBackToPhase — narrow, protected variant of `back()` used ONLY by the
   * localized "edit this" affordances (delegation Adjust, checkout stops
   * edit). `back()` deliberately ignores its hint and walks the chain one
   * step; this helper lands directly on an explicit earlier phase. It changes
   * nothing but `phase`: every answer, the delegation flag, guests, date and
   * pickup are preserved, so the existing take-back logic still owns release
   * when the traveler makes an explicit choice.
   */
  const jumpBackToPhase = useCallback(
    (target: StudioV3Phase, source: "delegation-adjust" | "checkout-edit-stops" | "checkout-edit-operational") => {
      const fromIdx = PHASE_ORDER.indexOf(state.phase);
      const toIdx = PHASE_ORDER.indexOf(target);
      // Strictly earlier, known, and still relevant under the current answers.
      if (toIdx < 0 || fromIdx < 0 || toIdx >= fromIdx) return;
      if (!isPhaseRelevant(target, state)) return;
      setReaction(null);
      
      setExiting(true);
      trackStep({
        stepNumber: stepOf(state.phase),
        stepKey: state.phase,
        event: "back",
        value: { to: target, source },
      });
      window.setTimeout(() => {
        setState((s) => ({ ...s, phase: target }));
        setExiting(false);
      }, 280);
    },
    [state],
  );

  /**
   * Show a reaction beat, then land on the next phase. The phase is
   * advanced silently beneath the overlay so when the beat dissolves the
   * next question is already mounted and ready. Users can tap the overlay
   * to dismiss the beat early.
   */
  const playReaction = useCallback(
    (r: Reaction) => {
      // Reduced-motion: skip the beat entirely and advance immediately.
      if (prefersReducedMotion()) {
        advance(r.nextPhase);
        return;
      }
      // Pass 2C — beat tiering. Only two moments still earn a full takeover:
      // the Feeling (first emotional commitment) and the first route-bearing
      // map beat (the first time the day exists as a place). Everything else
      // is already visible in the Living Day — its own causal feedback engine
      // is the single acknowledgement authority, so no beat prose is copied
      // anywhere; the demoted beat simply advances.
      const isRouteMapBeat = r.kind === "map-beat" && r.mapMode !== "origin";
      const cinematic = r.kind === "feeling" || (isRouteMapBeat && !firstRouteBeatShownRef.current);
      if (cinematic && isRouteMapBeat) firstRouteBeatShownRef.current = true;
      if (!cinematic) {
        // Same continue semantics as the beat it replaces — including the
        // `viaReaction` value, so analytics keys/payloads do not change.
        setReaction(null);
        setExiting(true);

        window.setTimeout(() => {
          setState((s) => {
            trackStep({
              stepNumber: stepOf(s.phase),
              stepKey: s.phase,
              event: "continue",
              value: { to: r.nextPhase, viaReaction: r.kind },
            });
            return { ...s, phase: r.nextPhase };
          });
          setExiting(false);
        }, 220);
        return;
      }

      // Atmosphere beats are mood-setters — keep them brief so the next
      // question is reachable quickly. The ceiling is the authority here:
      // legacy handler holdMs values stay untouched and the cap makes the
      // whole question chain feel fast (P4).
      const rawHold = r.holdMs ?? 2400;
      const ceiling =
        r.kind === "map-beat" ? 2600 : r.kind === "interests" || r.kind === "rhythm" ? 2200 : 1400;
      const hold = Math.min(rawHold, ceiling);

      setExiting(true);
      window.setTimeout(() => {
        setState((s) => {
          trackStep({
            stepNumber: stepOf(s.phase),
            stepKey: s.phase,
            event: "continue",
            value: { to: r.nextPhase, viaReaction: r.kind },
          });
          return { ...s, phase: r.nextPhase };
        });
        setExiting(false);
        // The beat is shown exactly as the handler composed it — including
        // its `contextLine`, computed from the FORWARD state before the beat.
        setReaction(r);
        window.setTimeout(() => {
          setReaction((current) => (current === r ? null : current));
        }, hold);
      }, 220);
    },
    [advance],
  );

  // Single-select handlers — set field, then either play a reaction beat
  // (strong beats only on the 5 priority steps) or auto-advance straight
  // to the next phase.
  const pickAndAdvance = <K extends keyof StudioV3State>(
    key: K,
    value: StudioV3State[K],
    next: StudioV3Phase,
    reactionInit?: Omit<Reaction, "nextPhase">,
    selectionBase: StudioV3State = state,
    delay = 420,
  ) => {
    // React may replay functional state updaters. Keep the updater pure and
    // emit selection telemetry once per handler invocation, not per replay.
    setState((s) => ({ ...s, [key]: value }));
    const nextState = { ...selectionBase, [key]: value } as StudioV3State;
    trackStep({
      stepNumber: stepOf(selectionBase.phase),
      stepKey: selectionBase.phase,
      event: "select",
      value: { field: String(key), selection: value as unknown },
    });
    try {
      gaStudioStep({
        stepNumber: stepOf(selectionBase.phase),
        stepKey: selectionBase.phase,
        qualityScore: computeQualityScore(nextState)?.score ?? null,
      });
    } catch {
      /* silent */
    }
    if (reactionInit) {
      window.setTimeout(() => playReaction({ ...reactionInit, nextPhase: next }), delay);
    } else {
      window.setTimeout(() => advance(next), delay);
    }
  };

  // Strong reaction beats live only on: Feeling, Pickup, Interests,
  // Considerations, Investment. The other steps get quiet auto-advance.
  const onFeeling = (id: Feeling) => {
    // P10 — trust persists. If YES still owns taste dimensions, a changed
    // Feeling recomputes only those dimensions from the new explicit anchor.
    // Pre-P10/legacy decidedForMe marks without active mode still use the
    // release fallback so stale historical defaults cannot survive.
    const changed = state.feeling !== id;
    const forward: StudioV3State = changed
      ? isDelegationActive(state)
        ? recomputeActiveDelegationAfterExplicitChange(state, { feeling: id })
        : { ...releaseDelegatedTaste(state), feeling: id }
      : { ...state, feeling: id };
    if (changed) {
      setDelegationNote(null);
      setState(() => forward);
    }
    const next = getNextPhase(forward, "feeling");


    pickAndAdvance("feeling", id, next, {
      kind: "feeling",
      eyebrow: "The feeling",
      message: feelingReactionMessage(id),
      // Paraphrase, never the tapped label: the caption names the tone we
      // now hold, not the button the traveler pressed.
      postcardCaption: feelingCaptionLine(id),
      contextLine: contextualTeaser("feeling", forward),
      holdMs: 4400,
      bgImage: FEELING_IMAGE[id],
      bgVideo: videoForFeeling(id),
    }, forward);
  };
  const onDestination = (id: DestinationIntent) => {
    const forward: StudioV3State = { ...state, destinationIntent: id };
    setState(() => forward);
    const next = getNextPhase(forward, "destination");
    // Paraphrase the direction instead of repeating the chosen label back.
    const message = destinationReactionMessage(id);
    window.setTimeout(() => {
      playReaction({
        kind: "atmosphere",
        eyebrow: "The direction",
        message,
        contextLine: contextualTeaser("destination", forward),
        bgImage: state.feeling ? FEELING_IMAGE[state.feeling] : undefined,
        bgVideo: videoForDestination(id) ?? videoForFeeling(state.feeling),
        nextPhase: next,
        holdMs: 4700,
      });
    }, 420);
  };
  const onCompanions = (id: Companions) => {
    // Compute forward state (with possible guest inference) so we can both
    // commit it and resolve the next phase adaptively.
    // P10 — changing Who keeps active delegation, but recomputes only the
    // taste dimensions YES owns before the existing operational guest
    // inference runs. Legacy delegated marks without active mode are released.
    const changed = state.companions !== id;
    const tasteBase: StudioV3State = changed
      ? isDelegationActive(state)
        ? recomputeActiveDelegationAfterExplicitChange(state, { companions: id })
        : { ...releaseDelegatedTaste(state), companions: id }
      : { ...state, companions: id };
    if (changed) setDelegationNote(null);
    const inferred = inferGuests(id, tasteBase.occasion, tasteBase.feeling);
    let forward: StudioV3State;
    if (inferred != null && (tasteBase.guestsInferred || tasteBase.guests == null)) {
      forward = {
        ...tasteBase,
        companions: id,
        guests: inferred,
        guestsInferred: true,
        guestsPrivateEvent: inferred >= 11,
      };
    } else if (inferred == null && tasteBase.guestsInferred) {
      forward = {
        ...tasteBase,
        companions: id,
        guests: null,
        guestsInferred: false,
        guestsPrivateEvent: false,
      };
    } else {
      forward = tasteBase;
    }

    setState(() => forward);
    const next = getNextPhase(forward, "who");
    window.setTimeout(() => {
      playReaction({
        kind: "atmosphere",
        eyebrow: "The company",
        message: companionsAtmosphereLine(id),
        contextLine: contextualTeaser("who", forward),
        bgImage: companionsAtmosphereImage(id, state.feeling),
        bgVideo: videoForCompanions(id) ?? videoForFeeling(state.feeling),
        nextPhase: next,
        holdMs: 5100,
      });
    }, 420);
  };
  const onOccasion = (id: Occasion) => {
    const inferred = inferGuests(state.companions, id, state.feeling);
    let forward: StudioV3State;
    if (inferred != null && (state.guestsInferred || state.guests == null)) {
      forward = {
        ...state,
        occasion: id,
        guests: inferred,
        guestsInferred: true,
        guestsPrivateEvent: inferred >= 11,
      };
    } else if (inferred == null && state.guestsInferred) {
      forward = {
        ...state,
        occasion: id,
        guests: null,
        guestsInferred: false,
        guestsPrivateEvent: false,
      };
    } else {
      forward = { ...state, occasion: id };
    }
    setState(() => forward);
    const next = getNextPhase(forward, "occasion");
    window.setTimeout(() => {
      playReaction({
        kind: "atmosphere",
        eyebrow: "The occasion",
        message: occasionAtmosphereLine(id, state.companions),
        contextLine: contextualTeaser("occasion", forward),
        bgImage: occasionAtmosphereImage(id, state.feeling),
        bgVideo: videoForFeeling(state.feeling),
        nextPhase: next,
        holdMs: 5100,
      });
    }, 420);
  };
  // Date phase (Phase 2) — operational date selection.
  // dateMode: "exact" | "flexible" | "undecided"; dateExact is ISO yyyy-mm-dd
  // only when "exact". Reaction copy reflects the chosen mode.
  const dateModeAtmosphereLine = (mode: DateMode): string => {
    if (mode === "exact") return "A clear date. The day can begin to take shape.";
    if (mode === "flexible") return "Flexible. We'll leave room for the right light.";
    return "No rush. The journey can form before the date is fixed.";
  };
  const dateBgImage = () => (state.feeling ? FEELING_IMAGE[state.feeling] : undefined);
  const playDateReaction = (mode: DateMode, exactIso: string | null = null, delay = 420) => {
    const forward: StudioV3State = {
      ...state,
      dateMode: mode,
      dateExact: mode === "exact" ? exactIso : null,
    };
    const next = getNextPhase(forward, "date");
    window.setTimeout(() => {
      playReaction({
        kind: "atmosphere",
        eyebrow: "The when",
        message: dateModeAtmosphereLine(mode),
        bgImage: dateBgImage(),
        bgVideo: videoForFeeling(state.feeling),
        nextPhase: next,
        holdMs: 4700,
      });
    }, delay);
  };
  const onDateExact = (iso: string) => {
    setState((s) => ({ ...s, dateExact: iso, dateMode: "exact" }));
    playDateReaction("exact", iso);
  };
  const onDateFlexible = () => {
    setState((s) => ({ ...s, dateExact: null, dateMode: "flexible" }));
    playDateReaction("flexible", null);
  };
  const onDateUndecided = () => {
    setState((s) => ({ ...s, dateExact: null, dateMode: "undecided" }));
    playDateReaction("undecided", null);
  };
  const onPickup = (id: Pickup) => {
    // Build a forward-looking state so getNextPhase can decide whether
    // guests should be asked or skipped based on inference.
    const inferred = inferGuests(state.companions, state.occasion, state.feeling);
    const forwardState: StudioV3State =
      inferred != null
        ? {
            ...state,
            pickup: id,
            guests: inferred,
            guestsInferred: true,
            guestsPrivateEvent: inferred >= 11,
          }
        : { ...state, pickup: id };
    if (inferred != null) {
      setState((s) => ({
        ...s,
        guests: inferred,
        guestsInferred: true,
        guestsPrivateEvent: inferred >= 11,
      }));
    }
    const nextAfterPickup = getNextPhase(forwardState, "pickup");
    const originLabel = pickupCityLabel(id);
    const name = state.firstName?.trim() || null;
    if (STUDIO_V3_MAP_BEATS_ENABLED && originLabel) {
      // The origin stays on the map (operational fact); the prose does not
      // repeat the tapped pickup label back at the traveler.
      const line = name
        ? `${name}, your starting point is placed. The route can open from here.`
        : "Your starting point is placed. The route can open from here.";
      pickAndAdvance("pickup", id, nextAfterPickup, {
        kind: "map-beat",
        eyebrow: "The beginning",
        message: line,
        mapMode: "origin",
        contextLine: contextualTeaser("pickup", forwardState),
        originLabel,
        originCoord: pickupOriginCoord(id),
        regionKey: pickupRegionKey(id) ?? undefined,
        holdMs: 5800,
      }, forwardState);
      return;
    }
    pickAndAdvance("pickup", id, nextAfterPickup, {
      kind: "pickup",
      eyebrow: "The beginning",
      // Operational truth (the city the day starts from), not the label of
      // the option that was tapped.
      message: "It starts here.\nThe day begins to open.",
      contextLine: contextualTeaser("pickup", forwardState),
      originLabel: originLabel || undefined,
      postcardSubline: "Route forming",
      holdMs: 4800,
      bgImage: state.feeling ? FEELING_IMAGE[state.feeling] : undefined,
      bgVideo: videoForFeeling(state.feeling),
    }, forwardState);
  };
  /** Phase 3 — adult count from the stepper (1–14). Manual change always
   *  clears the inferred flag and refreshes the private-event flag. Keeps
   *  `state.guests` (total headcount) in sync = adults + minorAges.length,
   *  so downstream tier lookup, vehicle sizing and legacy paths stay
   *  correct while age-band pricing is layered on top server-side. */
  const onGuestsChange = (n: number) => {
    const nextAdults = Math.max(1, Math.min(14, Math.trunc(n)));
    setState((s) => {
      const minors = s.minorAges ?? [];
      const total = Math.min(14, nextAdults + minors.length);
      return {
        ...s,
        adults: nextAdults,
        guests: total,
        guestsInferred: false,
        guestsPrivateEvent: total >= 11,
      };
    });
  };
  const onAddMinor = () => {
    setState((s) => {
      const minors = [...(s.minorAges ?? []), 8]; // sensible default: child band
      const adultsCount = s.adults ?? s.guests ?? 2;
      const total = Math.min(14, adultsCount + minors.length);
      return {
        ...s,
        adults: adultsCount,
        minorAges: minors,
        guests: total,
        guestsInferred: false,
        guestsPrivateEvent: total >= 11,
      };
    });
  };
  const onRemoveMinor = (index: number) => {
    setState((s) => {
      const minors = (s.minorAges ?? []).filter((_, i) => i !== index);
      const adultsCount = s.adults ?? s.guests ?? 2;
      const total = adultsCount + minors.length;
      return {
        ...s,
        minorAges: minors,
        guests: total,
        guestsPrivateEvent: total >= 11,
      };
    });
  };
  const onMinorAgeChange = (index: number, age: number) => {
    setState((s) => {
      const minors = (s.minorAges ?? []).slice();
      minors[index] = Math.max(0, Math.min(17, Math.trunc(age)));
      return { ...s, minorAges: minors };
    });
  };

  /**
   * P10 — premium delegation mode. The traveler has personally answered
   * Feeling and Who; from Interests (or once more on Rhythm) they may hand
   * the remaining TASTE layer to YES in one gesture. Deterministic, taxonomy
   * bound, explicit choices preserved, operational facts untouched, and the
   * adaptive refinement is skipped rather than fabricated.
   */
  const [delegationNote, setDelegationNote] = useState<string | null>(null);
  const onDelegateToYes = (from: "interests" | "rhythm") => {
    if (!isDelegationEligible(state)) return;
    const { state: forward, delegated } = applyDelegation(state);
    if (delegated.length === 0 && !isDelegationActive(forward)) return;
    trackStudio("surprise_me_selected", { phase: from, stepNumber: stepOf(state.phase) });
    setState(() => forward);
    setDelegationNote(delegationAcknowledgement(delegated));
    // Delegation completes interests AND rhythm, so we continue from rhythm:
    // refinement is irrelevant in delegation mode and Logistics follows.
    window.setTimeout(() => advance(getNextPhase(forward, "rhythm")), 220);
  };


  const onRhythm = (id: Rhythm) => {
    const name = state.firstName?.trim() || null;
    const baseHint =
      id === "slow"
        ? "slower, more local, more deliberate"
        : id === "balanced"
          ? "movement and pause, in balance"
          : id === "full"
            ? "richer, still shaped into one realistic day"
            : "a fuller arc, carefully held";
    const hint = name
      ? `For you, this route is becoming ${baseHint}.`
      : id === "slow"
        ? "Fewer stops. More time in place."
        : id === "balanced"
          ? "Movement and pause, kept in balance."
          : id === "full"
            ? "More discovery, still shaped into one realistic day."
            : "A fuller arc, carefully held.";
    const pickupLabel = getOptionLabel(PICKUPS, state.pickup);
    // P10 — an explicitly chosen rhythm is no longer delegated. Take the mark
    // back (explicit interests untouched) and resolve the next phase from the
    // SAME forward state we commit, so refinement returns to its normal
    // relevance once nothing is delegated any more.
    const base = takeBackDelegatedDimension(state, "rhythm");
    const forward: StudioV3State = { ...base, rhythm: id };
    if (base !== state) {
      setDelegationNote(null);
      setState(() => base);
    }
    const next = getNextPhase(forward, "rhythm");


    if (STUDIO_V3_MAP_BEATS_ENABLED && state.feeling && state.companions) {
      const resolved = resolveStudioV3Route({
        feeling: state.feeling,
        companions: state.companions,
        rhythm: id,
        interests: state.interests,
        pickup: state.pickup,
        occasion: state.occasion,
        investment: state.investment,
        destinationIntent: state.destinationIntent,
        questionHistory: state.questionHistory,
      });
      const labels = resolved.routePoints.map((p) => p.label);
      if (labels.length > 0) {
        const paceHint =
          id === "slow"
            ? "A slower day needs fewer, better moments."
            : id === "balanced"
              ? "Movement and pause, held in balance across the route."
              : id === "full"
                ? "A richer arc — still shaped into one realistic day."
                : "A fuller, immersive arc — carefully held.";
        pickAndAdvance("rhythm", id, next, {
          kind: "map-beat",
          eyebrow: "The rhythm",
          message: paceHint,
          contextLine: contextualTeaser("rhythm", forward),
          mapMode: "pace",
          originLabel: pickupCityLabel(state.pickup) || undefined,
          originCoord: pickupOriginCoord(state.pickup),
          routeLabels: labels,
          rhythmBucket: id,
          regionKey:
            tourRegionToRegionKey(
              (resolved.skeletonTourKey ? findTour(resolved.skeletonTourKey) : null)?.region ??
                null,
            ) ??
            pickupRegionKey(state.pickup) ??
            undefined,
          holdMs: 6200,
        }, forward);

        return;
      }
    }

    pickAndAdvance("rhythm", id, next, {
      kind: "rhythm",
      eyebrow: "The rhythm",
      message: hint,
      contextLine: contextualTeaser("rhythm", forward),
      originLabel: pickupLabel ?? undefined,
      // Non-echo caption: the pace is held, not read back as its label.
      postcardCaption: "Pace held",
      rhythmBucket: id,
      postcardSubline: "The route keeps forming.",
      holdMs: 4200,
    }, forward);
  };
  // BUILD 2 / Pass 4 — the LIVE Director decides whether a question exists,
  // which one, and the exact ordered options. `resolveAdaptiveQuestion` is
  // retained for presentation lookups and diagnostics only.
  const availableAdaptiveKinds = useMemo(() => availableAdaptiveQuestionKinds(state), [state]);
  const advisor = useStudioIntentAdvisor(state, availableAdaptiveKinds);
  // FINAL TRUTH CLOSURE — the ONLY genuine, synchronously available timing
  // conflict producer in the live path: the canonical composition authority's
  // own `TimingConflict`, surfaced on the resolved route's Living Atlas block.
  // Nothing is synthesized here; when the composition produces none, the
  // Director sees `null` and its semantics are unchanged.
  const liveTimingConflict = useMemo(() => deriveLiveTimingConflict(state), [state]);
  const directorRuntime = useMemo(
    () =>
      deriveStudioDirectorRuntime({
        feeling: state.feeling,
        interests: state.interests,
        rhythm: state.rhythm,
        destinationIntent: state.destinationIntent,
        questionHistory: state.questionHistory,
        timingConflict: liveTimingConflict,
      }),
    [
      state.feeling,
      state.interests,
      state.rhythm,
      state.destinationIntent,
      state.questionHistory,
      liveTimingConflict,
    ],
  );
  // TURBO 2 — the live seam. Wording always travels through the removable
  // adapter; with no candidate it returns the deterministic presentation
  // unchanged, so the Director's decision and option order are untouchable.
  const directorVoiceSessionId = useBuilderSessionId();
  const directorBaseQuestion = useMemo(
    () => adaptDirectorQuestion(directorRuntime.decision, null)?.presentation ?? null,
    [directorRuntime.decision],
  );
  // AI VOICE — wording only, and only if it survives the fail-closed
  // validator. The deterministic question is already on screen while this
  // resolves, so a slow, rate-limited or absent model changes nothing.
  const directorVoiceCandidate = useDirectorVoice({
    sessionId: directorVoiceSessionId,
    base: directorBaseQuestion,
    signals: {
      feeling: state.feeling,
      companions: state.companions,
      rhythm: state.rhythm,
      interests: state.interests ?? [],
    },
  });
  const directorQuestion = useMemo(
    () =>
      adaptDirectorQuestion(directorRuntime.decision, directorVoiceCandidate)?.presentation ?? null,
    [directorRuntime.decision, directorVoiceCandidate],
  );

  /** Image-led only when every option owns a distinct, honest photograph. */
  const directorForkMedia = useMemo(
    () => (directorQuestion ? resolveForkMedia(directorQuestion.offeredOptionIds) : null),
    [directorQuestion],
  );

  /**
   * TURBO 1 — the optional note. Editing it REPLACES the single canonical
   * free-text event (empty input removes it), and the Director / Canvas /
   * composition are recomputed from that history on the very next render.
   */
  const onFreeTextChange = (next: string) => {
    setFreeTextDraft(next);
    setState((current) => ({
      ...current,
      questionHistory: upsertFreeTextAnswer(current.questionHistory ?? [], next),
    }));
  };

  /**
   * AI-AWARE FREE TEXT — additive only. The deterministic reading is already
   * recorded above; when the model finds an extra signal INSIDE the closed
   * vocabulary, the single canonical event is replaced with the merged one.
   * An explicit negation is never overridden: the merge drops any candidate
   * whose key the traveler ruled out, and AI signals are positive-only.
   */
  const interpretNoteWithAi = useServerFn(interpretFreeTextWithAi);
  const aiNoteRef = useRef<string>("");
  useEffect(() => {
    const raw = freeTextDraft.trim();
    if (!directorVoiceSessionId || raw.length < 12) return;
    if (aiNoteRef.current === raw) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const result = await interpretNoteWithAi({
            data: { sessionId: directorVoiceSessionId, text: raw },
          });
          const events = (result?.events ?? []) as SemanticSourceEvent[];
          aiNoteRef.current = raw;
          if (cancelled || events.length === 0) return;
          setState((current) => ({
            ...current,
            questionHistory: upsertFreeTextAnswer(current.questionHistory ?? [], raw, events),
          }));
        } catch {
          // Deterministic reading already stands.
        }
      })();
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [freeTextDraft, directorVoiceSessionId, interpretNoteWithAi, setState]);

  const freeTextUnderstood = useMemo(() => {
    const interpretation = interpretFreeText(freeTextDraft);
    if (interpretation.empty) return null;
    const positives = interpretation.effects.filter((e) => e.polarity === "positive").length;
    const negatives = interpretation.effects.filter((e) => e.polarity === "negative").length;
    const excluded = interpretation.excludedOptionIds.length + negatives;
    if (positives > 0 && excluded > 0) return "Understood — and we will leave the rest out.";
    if (excluded > 0) return "Understood — we will leave that out.";
    return "Understood.";
  }, [freeTextDraft]);

  // TURBO 1 — structural canvas analytics. Never raw text, never a name.
  const canvasThreadsRef = useRef<string[]>([]);
  const generatedQuestionRef = useRef<string | null>(null);
  const signatureCandidateRef = useRef<string | null>(null);
  const finalSkeletonRef = useRef<string | null>(null);

  /**
   * TURBO 2 — the composition the canvas is allowed to show. It is the SAME
   * route authority the reveal and pricing read (`resolveStudioV3Route`), so
   * the canvas can never show a day the traveler will not be offered.
   */
  const liveComposition = useMemo(() => {
    if (!state.feeling || !state.companions || !state.rhythm) return null;
    // FINAL CLOSURE §8 — a composition is only legitimately available once the
    // traveller has actually reached the composed part of the journey. Before
    // that the Canvas stays on mood/threads/direction, never a full route.
    if (!COMPOSITION_READY_PHASES.has(state.phase)) return null;
    const resolvedLive = resolveStudioV3Route({
      feeling: state.feeling,
      companions: state.companions,
      rhythm: state.rhythm,
      interests: state.interests,
      pickup: state.pickup,
      occasion: state.occasion,
      considerations: state.considerations,
      investment: state.investment,
      destinationIntent: state.destinationIntent,
      questionHistory: state.questionHistory,
    });
    // PASS 3A.1 — the Canvas must read the CURRENT AUTHORITATIVE ROUTE:
    // editedRoutePoints > composedRoutePoints > routePoints. Same authority
    // chain the reveal and pricing already use; no new resolver.
    const points = resolveAuthoritativeRouteStops({
      editedRoutePoints: state.editedRoutePoints ?? null,
      // PASS 4 — once the day has been shown it is frozen; the Canvas shows
      // exactly that day for the rest of the flow.
      committedRoutePoints: state.committedRoutePoints ?? null,
      resolved: resolvedLive,
      catalogStops: null,
    });
    if (points.length === 0) return null;
    // PASS 4.1 — when a frozen snapshot exists, the Canvas metadata must stay
    // on the anchor the traveler was actually shown. A later fresh resolver
    // identity is presentation drift, never a new truth.
    const frozen = (state.committedRoutePoints?.length ?? 0) > 0;
    const frozenAnchorKey = frozen ? (state.tourId ?? resolvedLive.skeletonTourKey ?? null) : null;
    const frozenTour = frozenAnchorKey ? (findTour(frozenAnchorKey) ?? null) : null;
    const anchorKey = frozen ? frozenAnchorKey : (resolvedLive.skeletonTourKey ?? null);
    const anchorTour = frozenTour ?? (anchorKey ? (findTour(anchorKey) ?? null) : null);
    return {
      tourKey: anchorKey,
      regionLabel: frozenTour?.region ?? resolvedLive.routeAreaLabel,
      regionKey:
        tourRegionToRegionKey(anchorTour?.region ?? null) ??
        pickupRegionKey(state.pickup) ??
        undefined,

      points: points.map((point) => ({
        label: point.label,
        story: point.story,
        // PASS 3A — genuine structural identity and VERIFIED per-point media
        // travel with the point. Never derived from label, index or order.
        stopId: point.inventoryStopId ?? point.blueprintStopId ?? null,
        image: point.image ?? null,
        focal: point.focal ?? null,
        // PASS 3A.2 — real operational geography travels through the
        // authority chain unchanged; absent stays absent, never invented.
        lat: point.lat ?? null,
        lng: point.lng ?? null,
      })),
    };
  }, [
    state.feeling,
    state.companions,
    state.rhythm,
    state.interests,
    state.pickup,
    state.occasion,
    state.considerations,
    state.investment,
    state.destinationIntent,
    state.questionHistory,
    state.editedRoutePoints,
    state.committedRoutePoints,
    state.tourId,
    state.phase,

  ]);

  /**
   * Real imagery for those stops, from the EXISTING image authority. Missing
   * stops simply fall down the resolver hierarchy — never a borrowed photo.
   */
  const canvasStopKeys = useMemo(
    () => (liveComposition ? liveComposition.points.map((point) => point.label) : []),
    [liveComposition],
  );
  const canvasImages = useBuilderRouteImages({
    regionKey: liveComposition?.regionKey,
    stopKeys: canvasStopKeys,
    mood: state.feeling ?? undefined,
    occasion: state.occasion ?? undefined,
  });
  const canvasStopImages = useMemo(() => {
    const out: Record<string, { id: string; src: string; alt: string } | null> = {};
    for (const [key, value] of Object.entries(canvasImages.stopImages)) {
      out[key.toLowerCase()] = value
        ? { id: `stop:${key.toLowerCase()}`, src: value.url, alt: value.alt }
        : null;
    }
    return out;
  }, [canvasImages.stopImages]);

  const livingCanvas = useMemo(
    () =>
      deriveLivingCanvas({
        feeling: state.feeling,
        interests: state.interests,
        questionHistory: state.questionHistory,
        composition: liveComposition
          ? { regionLabel: liveComposition.regionLabel, points: liveComposition.points }
          : null,
        shaped: state.phase === "storyboard" || state.phase === "confirmation",
        stopImages: canvasStopImages,
      }),
    [
      state.feeling,
      state.interests,
      state.questionHistory,
      state.phase,
      liveComposition,
      canvasStopImages,
    ],
  );

  useEffect(() => {
    const ids = livingCanvas.threads
      .filter((thread) => thread.status !== "excluded")
      .map((thread) => thread.id);
    const previous = canvasThreadsRef.current;
    for (const id of ids) {
      if (!previous.includes(id)) {
        trackStudio("studio_thread_added", { phase: state.phase, thread_id: id });
      }
    }
    for (const id of previous) {
      if (!ids.includes(id)) {
        trackStudio("studio_thread_removed", { phase: state.phase, thread_id: id });
      }
    }
    canvasThreadsRef.current = ids;
  }, [livingCanvas, state.phase]);

  useEffect(() => {
    const key = directorRuntime.decision.shouldAsk
      ? (directorRuntime.decision.questionKey ?? null)
      : null;
    if (key && key !== generatedQuestionRef.current) {
      trackStudio("studio_question_generated", {
        phase: state.phase,
        question_key: key,
        option_count: directorRuntime.decision.choiceKeys?.length ?? 0,
      });
    }
    generatedQuestionRef.current = key;
  }, [directorRuntime.decision, state.phase]);

  /**
   * FINAL CLOSURE — product outcome seams.
   *
   * `studio_signature_candidate` fires once a real Signature candidate is
   * materially resolved (a real tour key with a real route), and again only
   * if the candidate itself changes. `studio_final_skeleton` fires when that
   * composition is committed for the reveal (YOUR DAY). Structural values
   * only — never a name, never free text.
   */
  useEffect(() => {
    const candidate = liveComposition?.tourKey ?? null;
    if (!candidate || !liveComposition || liveComposition.points.length < 2) return;
    if (candidate === signatureCandidateRef.current) return;
    signatureCandidateRef.current = candidate;
    trackStudio("studio_signature_candidate", {
      phase: state.phase,
      tour_id: candidate,
      moment_count: liveComposition.points.length,
    });
  }, [liveComposition, state.phase]);

  useEffect(() => {
    if (state.phase !== "storyboard") return;
    const tourKey = state.tourId ?? liveComposition?.tourKey ?? null;
    const momentCount =
      state.editedRoutePoints?.length ?? liveComposition?.points.length ?? 0;
    if (!tourKey || momentCount < 2) return;
    const fingerprint = `${tourKey}:${momentCount}`;
    if (fingerprint === finalSkeletonRef.current) return;
    finalSkeletonRef.current = fingerprint;
    trackStudio("studio_final_skeleton", {
      phase: "storyboard",
      tour_id: tourKey,
      moment_count: momentCount,
    });
  }, [state.phase, state.tourId, state.editedRoutePoints, liveComposition]);

  /**
   * TRUE 0→N — the Director's answer handler.
   *
   * The answer is written to the canonical store, then the Director is asked
   * again over the UPDATED history. If it still has a material question we
   * stay in `refinement` and render the next one; only when it is done does
   * the flow advance. There is no numeric question cap anywhere.
   */
  const onDirectorAnswer = (choiceKey: string) => {
    const decision = directorRuntime.decision;
    if (!decision.shouldAsk || !decision.questionKey || !decision.uncertaintyKey) return;
    if (!directorQuestion?.offeredOptionIds.includes(choiceKey)) return;

    const nextHistory = appendLiveDirectorAnswer(state.questionHistory ?? [], {
      questionKey: decision.questionKey,
      uncertaintyKey: decision.uncertaintyKey,
      dependencyFingerprint: decision.dependencyFingerprint ?? "",
      offeredOptionIds: directorQuestion.offeredOptionIds,
      selectedOptionId: choiceKey,
    });

    trackStudio("studio_fork_answered", {
      phase: state.phase,
      question_key: decision.questionKey,
      option_id: choiceKey,
      option_count: directorQuestion.offeredOptionIds.length,
    });

    const forward: StudioV3State = { ...state, questionHistory: nextHistory };
    const stillAsking =
      adaptDirectorQuestion(
        deriveStudioDirectorRuntime({
          feeling: forward.feeling,
          interests: forward.interests,
          rhythm: forward.rhythm,
          destinationIntent: forward.destinationIntent,
          questionHistory: nextHistory,
          // The SAME canonical source, re-derived from the FORWARD state, so
          // the next decision is never taken on a stale pre-answer conflict.
          timingConflict: deriveLiveTimingConflict(forward),
        }).decision,
        null,
      ) !== null;

    setState(forward);
    if (stillAsking) return;

    const next = getNextPhase(forward, "refinement");
    const summary = refinementSummaryLabel(choiceKey as AdaptiveRefinementId);
    pickAndAdvance("questionHistory", nextHistory, next, {
      kind: "rhythm",
      eyebrow: "Noted",
      message: summary
        ? `${summary}. We will build the day around that.`
        : "Noted. We will build the day around that.",
      // Copy-only beat: no schematic panel, and short enough that the
      // logistics screen underneath is reachable almost immediately.
      hidePanel: true,
      holdMs: 1600,
    }, forward);
  };


  const onLanguage = (id: Language) => {
    const next = getNextPhase({ ...state, language: id }, "language");
    pickAndAdvance("language", id, next);
  };
  const onInvestment = (id: InvestmentTier) => {
    const next = getNextPhase({ ...state, investment: id }, "investment");
    const label = getOptionLabel(INVESTMENT_TIERS, id);
    // Dedicated conversion event — tier explicitly chosen.
    trackStep({
      stepNumber: stepOf("investment"),
      stepKey: "investment",
      event: "tier_chosen",
      value: { tier: id, label },
    });
    // GA4 add_to_cart — Studio tier selected.
    try {
      const tierPrice =
        id === "considered" ? 180 : id === "elevated" ? 320 : id === "bespoke" ? 550 : 0;
      gaAddToCartStudioTier({
        tier: id,
        priceEur: tierPrice,
        tourId: state.tourId ?? null,
        tourTitle: state.journeyTitle ?? null,
      });
    } catch {
      /* silent */
    }

    if (STUDIO_V3_MAP_BEATS_ENABLED && state.feeling && state.companions) {
      const resolved = resolveStudioV3Route({
        feeling: state.feeling,
        companions: state.companions,
        rhythm: state.rhythm,
        interests: state.interests,
        pickup: state.pickup,
        occasion: state.occasion,
        investment: id,
        destinationIntent: state.destinationIntent,
      });
      const labels = resolved.routePoints.map((p) => p.label);
      if (labels.length > 0) {
        pickAndAdvance("investment", id, next, {
          kind: "map-beat",
          eyebrow: "The shape",
          message:
            "The route is no longer a template. The level of care is shaping its texture.",
          contextLine: contextualTeaser("investment", { ...state, investment: id }),
          mapMode: "pins",
          originLabel: pickupCityLabel(state.pickup) || undefined,
          originCoord: pickupOriginCoord(state.pickup),
          routeLabels: labels,
          regionKey:
            tourRegionToRegionKey(
              (resolved.skeletonTourKey ? findTour(resolved.skeletonTourKey) : null)?.region ??
                null,
            ) ??
            pickupRegionKey(state.pickup) ??
            undefined,
          holdMs: 6000,
        });

        return;
      }
    }

    pickAndAdvance("investment", id, next, {
      kind: "investment",
      eyebrow: "The shape",
      message: `This sets the tone.\n${investmentReactionLine(id)}`,
      contextLine: contextualTeaser("investment", { ...state, investment: id }),
      postcardCaption: "Direction set",
      postcardSubline: "The moments will follow from here.",
      holdMs: 4200,
    });
  };

  // Multi-select toggles.
  // BUILD 2 / Pass 4 — there is NO interest cap. Every taste the traveller
  // states is kept as real semantic demand; what a single day can physically
  // hold is decided downstream by feasibility and the dwell budget, never by
  // silently refusing to hear the traveler.
  const toggleInterest = (id: Interest) => {
    setState((s) => {
      const has = s.interests.includes(id);
      let explicitInterests: StudioV3State["interests"];
      if (has) {
        explicitInterests = s.interests.filter((x) => x !== id);
      } else {
        explicitInterests = [...s.interests, id];
      }

      // If Interests were delegated, the visible set now becomes explicit as
      // edited by the traveler. Keep delegation only for any remaining YES-
      // owned dimension, and recompute delegated Rhythm from this explicit set.
      return (s.decidedForMe ?? []).includes("interests")
        ? takeBackDelegatedInterests(s, explicitInterests)
        : { ...s, interests: explicitInterests };
    });
  };

  const toggleConsideration = (id: Consideration) => {
    setState((s) => {
      const has = s.considerations.includes(id);
      if (id === "none") {
        // Toggling "none": either clear everything (when adding) or remove it.
        return { ...s, considerations: has ? [] : ["none"] };
      }
      // Toggling any other: remove "none" if present, then toggle.
      const without = s.considerations.filter((x) => x !== "none" && x !== id);
      return {
        ...s,
        considerations: has ? without : [...without, id],
      };
    });
  };

  // Continue handlers for the two multi-select screens — reaction fires
  // on Continue only, never on each toggle.
  const continueFromInterests = () => {
    // Do not walk into a day that cannot honor every explicit priority.
    if (highSignalConflict) {
      setPriorityConflictNotice(highSignalConflict.message);
      return;
    }
    setPriorityConflictNotice(null);
    const allChips = state.interests
      .map((id) => getOptionLabel(INTERESTS, id))
      .filter((l): l is string => Boolean(l));
    const chips = allChips.slice(0, 4);
    const tail = allChips.length > 4 ? "and more to refine" : undefined;
    const next = getNextPhase(state, "interests");

    // Map-led beat — preview the forming route using a tentative balanced
    // rhythm (real Signature stops; no invention). If the resolver returns
    // no points (insufficient state), gracefully fall back to the
    // image-led interests beat.
    if (STUDIO_V3_MAP_BEATS_ENABLED && state.feeling && state.companions) {
      const resolved = resolveStudioV3Route({
        feeling: state.feeling,
        companions: state.companions,
        rhythm: state.rhythm ?? "balanced",
        interests: state.interests,
        pickup: state.pickup,
        occasion: state.occasion,
        investment: state.investment,
        destinationIntent: state.destinationIntent,
        questionHistory: state.questionHistory,
      });
      const labels = resolved.routePoints.map((p) => p.label);
      if (labels.length > 0) {
        const name = state.firstName?.trim() || null;
        // No raw interest labels in the prose — the chips already carry the
        // explicit selection; the beat speaks about what is being done.
        const message = name
          ? `${name}, your priorities are being matched to one real route.`
          : "Your priorities are being matched to one real route.";
        playReaction({
          kind: "map-beat",
          eyebrow: "The moments",
          message,
          contextLine: contextualTeaser("interests", state),
          mapMode: "pins",
          originLabel: pickupCityLabel(state.pickup) || undefined,
          originCoord: pickupOriginCoord(state.pickup),
          routeLabels: labels,
          regionKey:
            tourRegionToRegionKey(
              (resolved.skeletonTourKey ? findTour(resolved.skeletonTourKey) : null)?.region ??
                null,
            ) ??
            pickupRegionKey(state.pickup) ??
            undefined,
          nextPhase: next,
          holdMs: 6200,
        });

        return;
      }
    }

    playReaction({
      kind: "interests",
      eyebrow: "The moments",
      message: "These are the moments that will stay.\nThe rest can stay quiet.",
      chips: chips.length > 0 ? chips : undefined,
      chipsLabel: chips.length > 0 ? "Chosen moments" : undefined,
      chipsTail: tail,
      contextLine: contextualTeaser("interests", state),
      nextPhase: next,
      holdMs: 4600,
      bgImage: state.interests[0] ? INTEREST_IMAGE[state.interests[0]] : undefined,
      bgVideo: videoForInterest(state.interests[0]) ?? videoForFeeling(state.feeling),
    });
  };
  const continueFromConsiderations = () => {
    const isNone = state.considerations.length === 0 || state.considerations.includes("none");
    const next = getNextPhase(state, "considerations");
    playReaction({
      kind: "considerations",
      eyebrow: "The care",
      message: "It is not just where you go.\nIt is how the day fits you.",
      postcardCaption: isNone ? "Nothing to adjust." : "Care notes held.",
      nextPhase: next,
      holdMs: 4200,
    });
  };

  // Keyboard back — follows the full phase chain in reverse. Escape during
  // a reaction beat just dismisses the beat and reveals the phase beneath.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (reaction) {
        setReaction(null);
        return;
      }
      const prev = prevPhase(state.phase);
      if (prev) back(prev);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.phase, back, reaction]);

  const step = stepOf(state.phase);

  // -------- Adaptive option ordering (deterministic, derived from state) --------
  const isCoupleish =
    state.companions === "couple" ||
    state.companions === "proposal" ||
    state.occasion === "honeymoon" ||
    state.occasion === "anniversary" ||
    state.occasion === "proposal" ||
    state.feeling === "romance";
  const isFamily = state.companions === "family";
  const isCorporate = state.companions === "corporate";

  const interestsPriority: Interest[] =
    state.feeling === "wine-food"
      ? ["wine", "gastronomy", "local-life"]
      : state.feeling === "coastal" || state.feeling === "adventure"
        ? ["coast", "nature", "photography"]
        : state.feeling === "slow-luxury"
          ? ["wellness", "gastronomy", "wine"]
          : state.feeling === "culture"
            ? ["heritage", "local-life", "photography"]
            : isFamily
              ? ["nature", "coast", "local-life"]
              : [];

  const rhythmPriority: Rhythm[] =
    isCoupleish || state.feeling === "slow-luxury"
      ? ["slow", "balanced", "full", "immersive"]
      : isFamily
        ? ["balanced", "slow"]
        : isCorporate
          ? ["balanced", "full"]
          : [];

  const investmentPriority: InvestmentTier[] = isCoupleish
    ? ["elevated", "bespoke", "considered", "open"]
    : isCorporate
      ? ["elevated", "bespoke"]
      : [];

  const considerationsPriority: Consideration[] = isFamily
    ? ["quiet-pace", "avoid-long-walks", "child-seats"]
    : state.companions === "celebration" || state.occasion === "celebration"
      ? ["quiet-pace"]
      : [];

  // Phase 4: filter first (hide irrelevant options entirely), then prioritise.
  // P5: then prune themes already stated in Feeling — derived, never mutated.
  const inheritedIntent = deriveInheritedIntent(state);
  const orderedInterests = pruneInheritedInterests(
    prioritiseOptions(filterInterests(INTERESTS, state.companions), interestsPriority),
    inheritedIntent,
  );
  const countableSelectedInterests = countableInterests(state.interests, inheritedIntent);

  // P7 "Director's Read": one non-blocking interpretation beat rendered in
  // place of Logistics the first time a given reading is reached. It is NOT a
  // phase — the phase model, gating, curation and pricing are untouched. The
  // copy is composed deterministically from state, so back-navigation and
  // changed answers recompute with no stale text. Once a reading has been
  // acknowledged (one tap) the same reading never interrupts again; changing a
  // meaningful answer produces a new signature and a new read.
  const directorsRead = useMemo(
    () =>
      composeDirectorsRead({
        feeling: state.feeling,
        companions: state.companions,
        interests: state.interests,
        rhythm: state.rhythm,
      }),
    [state.feeling, state.companions, state.interests, state.rhythm],
  );
  const [directorsReadSeen, setDirectorsReadSeen] = useState<string | null>(null);
  // PASS 4 — REWARD BEFORE ADMIN. The Director's Read no longer stands between
  // Your Day and logistics: the composed day itself is the interpretation. The
  // primitives stay (composeDirectorsRead / DirectorsRead) for legacy surfaces
  // and tests, but the live modern path never renders the blocking beat.
  void setDirectorsReadSeen;

  // P6 "acknowledge once": one deterministic ledger decides which surface may
  // still acknowledge a taste / emotion / rhythm signal. Interests owns the
  // first echo (P5); later surfaces show only what is genuinely new, and
  // render nothing at all when everything has already been heard. Operational
  // facts (date, pickup, party, region) are not acknowledgements and are never
  // suppressed. Derived every render — no stored acknowledgement state.
  const acknowledgementContext: AcknowledgementContext = {
    state: { feeling: state.feeling, interests: state.interests, rhythm: state.rhythm },
    refinementShown: Boolean(directorQuestion),
    // The read voices its themes in prose, so Logistics/reveal stay quiet
    // about them. Only counts once the traveler has actually seen it.
    directorsRead: {
      shown: directorsReadSeen === directorsRead.signature,
      themes: directorsRead.themes,
    },
  };

  const renderAcknowledgement = (surface: "refinement" | "logistics") => {
    // Pass 2C — on Logistics the Living Day is on screen and already shows the
    // same taste / rhythm signals, so reading them back is narration. The line
    // still renders whenever the Living Day is not visible there. Refinement
    // is untouched: no persistent artefact accompanies that question.
    // EXPERIENCE UNIFICATION — the Living Canvas is the single live
    // manifestation and is present on Logistics, so reading the same taste /
    // rhythm signals back in prose would be narration.
    if (surface === "logistics") return null;
    const summary = acknowledgementSummaryFor(surface, acknowledgementContext);
    if (!summary) return null;

    return (
      <div
        data-testid="studio-v3-understood-summary"
        data-acknowledgement-surface={surface}
        className="w-full max-w-[520px] mx-auto mb-1 text-center"
      >
        <p
          className="text-[15px] leading-[1.35]"
          style={{ fontFamily: "var(--font-editorial)", color: "var(--charcoal)" }}
        >
          {summary.lead}
        </p>
        <p
          className="mt-1 text-[11px] uppercase tracking-[0.2em]"
          style={{ color: "color-mix(in oklab, var(--charcoal) 62%, transparent)" }}
        >
          {summary.detail}
        </p>
      </div>
    );
  };
  const orderedRhythms = prioritiseOptions(RHYTHMS, rhythmPriority);
  const orderedInvestment = prioritiseOptions(INVESTMENT_TIERS, investmentPriority);
  const orderedConsiderations = prioritiseOptions(
    filterConsiderations(CONSIDERATIONS, state.companions),
    considerationsPriority,
  );

  // Adaptive occasion list: filter by companions first (hide invalid for
  // solo/couple/family/friends/corporate), then apply context priority order.
  const filteredOccasions = filterOccasions(OCCASIONS, state.companions);
  const orderedOccasions = isCoupleish
    ? prioritiseOptions(filteredOccasions, [
        "honeymoon",
        "proposal",
        "anniversary",
        "birthday",
        "none",
        "celebration",
      ])
    : isFamily
      ? prioritiseOptions(filteredOccasions, ["family-day", "birthday", "celebration", "none"])
      : isCorporate
        ? prioritiseOptions(filteredOccasions, ["corporate", "celebration", "none"])
        : filteredOccasions;

  // EXPERIENCE UNIFICATION — the Living Journey pill/drawer and the
  // ComposerMap are retired from the live modern path. The Living Canvas,
  // rendered in normal flow directly under the active decision, is the single
  // live manifestation of the day taking shape. `composerHidden` survives only
  // as a debug-overlay signal.
  // Lightweight, peripheral, progressive: renders the moment the traveller
  // has made any meaningful pick (feeling/companions/rhythm) so the day
  // is *visibly* taking shape between every question. Hidden only on:
  //   - intro (pre-Studio canvas)
  //   - the dedicated map/storyboard phases (own surface)
  //   - while a reaction overlay is on screen
  // Chrome only earns its place once the traveler has placed a starting
  // point on the map — i.e. there is genuinely a route forming. Before
  // that, the journey pill, atmospheric stage, investment ribbon and
  // beat stepper all stay out of the way so the questions can breathe.
  // (Studio philosophy: the interface disappears until it has something
  // real to say.)
  // Hard phase gate: the early discovery phases (feeling → destination →
  // who → occasion → date → pickup) are pure questions. No stage panel,
  // no stepper, no investment ribbon, no journey pill — the interface
  // disappears so the question can breathe. Chrome only earns its place
  // from `guests` onward, once the traveler has placed a starting point.
  const EARLY_PHASES: StudioV3Phase[] = [
    "intro",
    "feeling",
    "destination",
    "who",
    "occasion",
    "date",
    "pickup",
  ];
  const chromeReady = state.pickup != null && !EARLY_PHASES.includes(state.phase);
  const composerHidden =
    !!reaction ||
    !chromeReady ||
    state.phase === "map" ||
    state.phase === "storyboard" ||
    state.phase === "confirmation" ||
    state.phase === "guestDetails" ||
    state.phase === "checkoutSummary";

  // Phase 7D — saved-link hydration overlays. Loading spinner while we
  // fetch a `?saved=<token>` Signature; graceful card if it's missing or
  // failed. Both short-circuit before the intro/Studio chrome.
  if (hydrating && !hydrateError) {
    return (
      <main
        aria-label="Opening your Signature"
        className="min-h-[100dvh] flex items-center justify-center px-6"
        style={{ background: "var(--ivory)", color: "var(--charcoal)" }}
      >
        <div
          data-testid="studio-v3-hydrating"
          role="status"
          aria-live="polite"
          className="w-full max-w-[420px] text-center"
        >
          {/* Editorial skeleton — suggests the Signature card composing itself.
              Shimmer utility respects prefers-reduced-motion (collapses to
              static sand blocks). Copy still announces the state to SR. */}
          <div className="mx-auto flex flex-col items-center gap-3">
            <div
              aria-hidden
              className="editorial-shimmer h-[9px] w-[92px] rounded-[1px]"
              style={{ opacity: 0.85 }}
            />
            <div aria-hidden className="editorial-shimmer h-[22px] w-[78%] rounded-[2px]" />
            <div aria-hidden className="editorial-shimmer h-[22px] w-[62%] rounded-[2px]" />
            <div
              aria-hidden
              className="mt-1 h-px w-10"
              style={{ background: "color-mix(in oklab, var(--gold) 70%, transparent)" }}
            />
            <div
              aria-hidden
              className="editorial-shimmer h-[11px] w-[58%] rounded-[1px] mt-1"
              style={{ opacity: 0.7 }}
            />
          </div>
          <p
            className="mt-8 text-[11px] uppercase tracking-[0.24em] font-semibold"
            style={{ color: "color-mix(in oklab, var(--charcoal) 65%, transparent)" }}
          >
            Opening your Signature…
          </p>
        </div>
      </main>
    );
  }

  if (hydrateError) {
    return (
      <main
        aria-label="Signature not available"
        className="min-h-[100dvh] flex items-center justify-center px-6"
        style={{ background: "var(--ivory)", color: "var(--charcoal)" }}
      >
        <div className="max-w-md text-center" data-testid="studio-v3-hydrate-error">
          <p
            className="text-[11px] uppercase tracking-[0.28em] font-bold"
            style={{ color: "var(--gold)" }}
          >
            YES Studio
          </p>
          <h2
            className="mt-3 text-[1.6rem] font-semibold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {hydrateError === "not-found"
              ? "This Signature is no longer available."
              : "We couldn't open this Signature."}
          </h2>
          <p
            className="mt-3 text-[14px] leading-[1.55]"
            style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
          >
            The private link may have expired or been mistyped. You can begin a new Signature in a
            few taps.
          </p>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.history.replaceState({}, "", window.location.pathname);
              }
              setHydrateError(null);
              setState({ ...INITIAL_STATE });
            }}
            className="mt-6 inline-flex items-center gap-2 px-5 py-3 min-h-[44px] text-[11px] uppercase tracking-[0.24em] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
            style={{
              color: "var(--ivory)",
              background: "var(--charcoal)",
              border: "1px solid var(--charcoal)",
              borderRadius: 999,
            }}
          >
            Start a new Signature
          </button>
        </div>
      </main>
    );
  }

  // Intro is a pre-Studio moment — render its own canvas and short-circuit
  // the rest of the Studio chrome (no ComposerMap, no Journey pill,
  // no footer help, no progress).
  // Option B (Oct 2026): the Studio opens directly on the first question.
  // The invitation + name screen was the largest drop-off; the name is
  // collected at guest details. StudioV3Intro stays for tests/back-compat.
  if (state.phase === "intro") {
    return <StudioAutoStart onStart={() => advance("feeling")} />;
  }

  // Ambient anticipation — Portugal silhouette behind every phase.
  // The coastline draws in with progress; a gold pulse settles on the
  // inferred region the moment the traveler hints at one. Strict
  // atmosphere — never interactive, never labelled.
  const anticipation = (() => {
    const pct = studioV3Progress(state, state.phase)?.percent ?? 0;
    const fill = Math.max(0.12, Math.min(1, pct / 100));
    const intent = state.destinationIntent;
    let region: import("./PortugalSilhouette").SilhouetteRegion = null;
    if (intent === "alentejo-evora-wine" || intent === "comporta-troia") region = "alentejo";
    else if (intent === "central-portugal" || intent === "spiritual-coast") region = "centro";
    else if (intent === "lisbon-sintra-cascais") region = "lisbon-coast";
    else if (intent === "arrabida-setubal-azeitao") region = "arrabida";
    return { fill, region };
  })();

  return (
    <main aria-label="YES Studio" data-testid="studio-v3-root" data-phase={state.phase}>
      <StudioV3DebugOverlay
        state={state}
        composerHidden={composerHidden}
        reactionActive={!!reaction}
      />
      <CloseStudio hasProgress={hasMeaningfulStudioProgress(state)} />
      {chromeReady ? (
        <StudioV3ProgressStepper
          phase={state.phase}
          onJumpToBeat={(_beat, entryPhase) => back(entryPhase)}
          onBeatAdvance={(beat, index) => {
            if (isMobile) setMobileReveal({ beat, index });
          }}
        />
      ) : null}
      {isMobile ? (
        <MobileBeatReveal
          beat={mobileReveal?.beat ?? null}
          index={mobileReveal?.index ?? 0}
          onDone={() => setMobileReveal(null)}
        />
      ) : null}

      {state.phase === "feeling" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="ivory"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          {/* Feeling is the first question — Back leaves the Studio. */}
          <BackLink onClick={() => window.history.back()} />

          <PhaseHeader
            eyebrow="The feeling"
            title="How would you like"
            titleAccent="Portugal to feel?"
          />
          <ChoiceGrid
            label="How would you like Portugal to feel?"
            options={filterFeelings(FEELINGS, state.companions)}
            value={state.feeling}
            onSelect={onFeeling}
          />
          {state.feeling ? (
            <NextTeaser>{contextualTeaser("feeling", state)}</NextTeaser>
          ) : (
            <FooterHint>
              One choice. You can shape the rest later.
              {studioFromPriceEur() != null ? (
                <span className="block mt-1" data-testid="studio-from-price">
                  Private days from €{studioFromPriceEur()} per guest — exact price before you reserve.
                </span>
              ) : null}
            </FooterHint>
          )}
          {/* P10 — Feeling is answered personally. Delegation is offered once,
              later, as one concierge moment (see StudioDelegationCard). */}

        </PhaseShell>
      ) : null}

      {state.phase === "destination" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="teal"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("feeling")} />
          <PhaseHeader
            eyebrow="The direction"
            title="Where in Portugal"
            titleAccent="is calling you?"
          />
          <p
            className="mt-1 mb-6 max-w-[34ch] mx-auto text-center text-[13px] leading-[1.55]"
            style={{ color: "color-mix(in oklab, var(--charcoal) 65%, transparent)" }}
          >
            Pick a direction, or let YES shape it around your choices.
          </p>
          <div
            data-testid="studio-v3-destination-region-grid"
            data-selected-region={state.destinationIntent ?? ""}
          >
            <ChoiceGrid
              label="Choose a direction for your day"
              options={filterDestinationIntents(DESTINATION_INTENTS)}
              value={state.destinationIntent}
              onSelect={onDestination}
              columns={1}
            />
          </div>
          <PartialReveal intent={state.destinationIntent} compact />
          {state.destinationIntent && state.destinationIntent !== "no-preference" ? (
            <NextTeaser>Portugal is starting to open in the right direction.</NextTeaser>
          ) : (
            <FooterHint>
              Optional — pickup tells us where you stay, not where the day goes.
            </FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {state.phase === "who" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="gold"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("destination")} />
          <PhaseHeader eyebrow="The company" title="Who is" titleAccent="travelling?" />
          <ChoiceGrid
            label="Who is travelling?"
            options={filterCompanions(COMPANIONS, state.feeling)}
            value={state.companions}
            onSelect={onCompanions}
          />
          {state.companions ? (
            <NextTeaser>{contextualTeaser("who", state)}</NextTeaser>
          ) : (
            <FooterHint>This quietly shapes what we suggest next.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {state.phase === "occasion" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="ivory"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("who")} />
          <PhaseHeader eyebrow="The occasion" title="Is there a" titleAccent="reason behind it?" />
          <ChoiceGrid
            label="Is there a reason behind the trip?"
            options={orderedOccasions}
            value={state.occasion}
            onSelect={onOccasion}
          />
          {state.occasion ? (
            <NextTeaser>{contextualTeaser("occasion", state)}</NextTeaser>
          ) : (
            <FooterHint>If yes, we'll quietly tilt the day towards it.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {/* The blocking interpretation overlay was removed: the acknowledgement is
          now a single inline line shown once, before Logistics. */}

      {/* PASS 4 — the blocking Director's Read beat is retired from the live
          path. Your Day is the reward; logistics is the admin that follows. */}

      {state.phase === "logistics" ? (

        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="teal"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <LogisticsPhase
            state={state}
            setState={setState}
            preflight
            checking={preflightChecking}
            onAdultsChange={onGuestsChange}
            onAddMinor={onAddMinor}
            onRemoveMinor={onRemoveMinor}
            onMinorAgeChange={onMinorAgeChange}
            acknowledgement={renderAcknowledgement("logistics")}
            // Logistics now follows the Director questions, before the reveal.
            onBackPhase={() => back("rhythm")}
            conflict={logisticsConflict ?? bookingBlock ?? pickupDoorToDoorConflict}
            onCompose={() => {
              void runPreflight();
            }}
          />
        </PhaseShell>
      ) : null}

      {state.phase === "date" ? (
        <PhaseShell
          accent="teal"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("occasion")} />
          <PhaseHeader eyebrow="The when" title="When should" titleAccent="this unfold?" />
          <DatePhaseControls
            dateExact={state.dateExact}
            dateMode={state.dateMode}
            onPickExact={onDateExact}
            onPickFlexible={onDateFlexible}
            onPickUndecided={onDateUndecided}
          />
          {state.dateMode ? (
            <NextTeaser>{dateNextTeaser(state.dateMode)}</NextTeaser>
          ) : (
            <FooterHint>Pick a date, or tell us you're flexible.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {state.phase === "pickup" ? (
        <PhaseShell
          accent="gold"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("date")} />
          <PhaseHeader eyebrow="The beginning" title="Where does" titleAccent="the day begin?" />
          <ChoiceGrid
            label="Where does the day begin?"
            options={PICKUPS}
            value={state.pickup}
            onSelect={onPickup}
            columns={1}
          />
          {state.pickup ? (
            <NextTeaser>{contextualTeaser("pickup", state)}</NextTeaser>
          ) : (
            <FooterHint>Pickup is included from the Lisbon region.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {state.phase === "guests" ? (
        <PhaseShell
          accent="ivory"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("pickup")} />
          <PhaseHeader eyebrow="The party" title="How many" titleAccent="guests?" />
          <Composition
            adults={state.adults ?? state.guests}
            adultsInferred={state.guestsInferred}
            minorAges={state.minorAges ?? []}
            onAdultsChange={onGuestsChange}
            onAddMinor={onAddMinor}
            onRemoveMinor={onRemoveMinor}
            onMinorAgeChange={onMinorAgeChange}
          />
          {state.guests != null ? (
            <NextTeaser>{contextualTeaser("guests", state)}</NextTeaser>
          ) : (
            <FooterHint>This helps us shape the vehicle, pace and table.</FooterHint>
          )}
          <ContinueCta
            disabled={false}
            onClick={() => {
              // If the user never touched the stepper, commit the displayed
              // default (2 adults, 0 minors) before advancing so the count
              // is always real.
              const committedAdults = state.adults ?? state.guests ?? 2;
              const committedMinors = state.minorAges ?? [];
              const committedTotal = committedAdults + committedMinors.length;
              if (state.adults == null && state.guests == null) onGuestsChange(2);
              const forward: StudioV3State = {
                ...state,
                adults: committedAdults,
                minorAges: committedMinors,
                guests: committedTotal,
                guestsPrivateEvent: committedTotal >= 11,
              };
              advance(getNextPhase(forward, "guests"));
            }}
            label="Continue"
          />
        </PhaseShell>
      ) : null}

      {state.phase === "interests" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="teal"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back(state.guestsInferred ? "pickup" : "guests")} />
          <PhaseHeader eyebrow="The moments" title="What" titleAccent="pulls you in?" />
          {inheritedIntent.labels.length > 0 ? (
            <div
              data-testid="studio-v3-inherited-intent"
              data-inherited={inheritedIntent.interestIds.join(",")}
              className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 self-start"
            >
              <span
                className="text-[11px] uppercase tracking-[0.22em] font-semibold"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "color-mix(in oklab, var(--charcoal) 55%, transparent)",
                }}
              >
                Already understood
              </span>
              <span
                className="text-[13px]"
                style={{ fontFamily: "var(--font-editorial)", color: "var(--charcoal)" }}
              >
                {inheritedIntent.labels.join(" · ")}
              </span>
            </div>
          ) : null}
          {(() => {
            const n = countableSelectedInterests.length;
            const atCap = false;
            const label = n === 0 ? "Choose the moments that matter" : `${n} selected`;
            return (
              <div
                data-testid="studio-v3-interests-counter"
                data-at-cap={atCap ? "true" : "false"}
                aria-live="polite"
                className="mt-3 inline-flex items-center gap-2 self-start px-2.5 py-1 text-[11px] uppercase tracking-[0.22em] font-semibold"
                style={{
                  fontFamily: "var(--font-display)",
                  color:
                    n > 0
                      ? "var(--charcoal)"
                      : "color-mix(in oklab, var(--charcoal) 55%, transparent)",
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor:
                    n > 0 ? "var(--gold)" : "color-mix(in oklab, var(--charcoal) 14%, transparent)",
                  background:
                    n > 0 ? "color-mix(in oklab, var(--gold) 8%, var(--ivory))" : "transparent",
                  transition:
                    "color 220ms ease-out, border-color 220ms ease-out, background-color 220ms ease-out",
                }}
              >
                <span aria-hidden style={{ color: "var(--gold)" }}>
                  —
                </span>
                {label}
                {atCap ? (
                  <span aria-hidden style={{ color: "var(--gold)" }}>
                    ✓
                  </span>
                ) : null}
              </div>
            );
          })()}
          <ChoiceGrid
            mode="multi"
            label="Choose the interests that draw you"
            options={orderedInterests}
            values={countableSelectedInterests}
            onToggle={toggleInterest}
          />
          <StudioFreeTextNote
            value={freeTextDraft}
            onChange={onFreeTextChange}
            understood={freeTextUnderstood}
          />
          {countableSelectedInterests.length > 0 ? (
            <NextTeaser>{contextualTeaser("interests", state)}</NextTeaser>
          ) : (
            <FooterHint>Pick what calls you — YES shapes the pacing around it.</FooterHint>
          )}
          {priorityConflictNotice ? (
            <p
              role="status"
              aria-live="polite"
              data-testid="studio-v3-priority-conflict"
              className="mt-4 max-w-[46ch] text-[13.5px] leading-relaxed"
              style={{ fontFamily: "var(--font-editorial)", color: "var(--charcoal)" }}
            >
              {priorityConflictNotice}
            </p>
          ) : null}
          <ContinueCta
            disabled={countableSelectedInterests.length < 1}
            onClick={continueFromInterests}
            label={countableSelectedInterests.length < 1 ? "Choose at least one" : "Continue"}
          />
          {isDelegationOffered(state, "interests") ? (
            <StudioDelegationCard
              onDelegate={() => onDelegateToYes("interests")}
              acknowledgement={delegationNote}
            />
          ) : null}

        </PhaseShell>
      ) : null}

      {state.phase === "rhythm" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="gold"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("interests")} />
          <PhaseHeader eyebrow="The rhythm" title="How should the" titleAccent="day unfold?" />
          <ChoiceGrid
            label="How should the day unfold?"
            options={orderedRhythms}
            value={state.rhythm}
            onSelect={onRhythm}
            columns={2}
          />
          {state.rhythm ? (
            <NextTeaser>{contextualTeaser("rhythm", state)}</NextTeaser>
          ) : (
            <FooterHint>You can change pace at any stop.</FooterHint>
          )}
          {isDelegationOffered(state, "rhythm") ? (
            <StudioDelegationCard
              onDelegate={() => onDelegateToYes("rhythm")}
              acknowledgement={delegationNote}
            />
          ) : null}

        </PhaseShell>
      ) : null}

      {state.phase === "refinement" && directorQuestion ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="ivory"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("rhythm")} />
          {renderAcknowledgement("refinement")}
          <PhaseHeader
            eyebrow={directorQuestion.eyebrow}
            title={directorQuestion.title}
            titleAccent={directorQuestion.titleAccent}
          />
          <div data-testid="studio-v3-refinement">
            {directorForkMedia ? (
              <ForkChoiceCards
                key={directorQuestion.questionKey}
                options={directorQuestion.options}
                media={directorForkMedia}
                onSelect={onDirectorAnswer}
              />
            ) : (
              <ChoiceGrid
                key={directorQuestion.questionKey}
                label={`${directorQuestion.title} ${directorQuestion.titleAccent}`}
                options={directorQuestion.options}
                // A rendered Director question is by definition unanswered.
                value={null}
                onSelect={onDirectorAnswer}
                columns={directorQuestion.options.length > 2 ? 1 : 2}
              />
            )}
          </div>
          {directorQuestion.hint ? <FooterHint>{directorQuestion.hint}</FooterHint> : null}
        </PhaseShell>
      ) : null}

      {state.phase === "considerations" ? (
        <PhaseShell
          canvas={<LivingCanvas model={livingCanvas} />}
          accent="ivory"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("rhythm")} />
          <PhaseHeader eyebrow="The care" title="Anything we should" titleAccent="hold for you?" />
          <ChoiceGrid
            mode="multi"
            label="Anything we should hold for you?"
            options={orderedConsiderations}
            values={state.considerations}
            onToggle={toggleConsideration}
          />
          {state.considerations.length > 0 ? (
            <NextTeaser>{contextualTeaser("considerations", state)}</NextTeaser>
          ) : (
            <FooterHint>
              Add anything we should know — or continue if there is nothing to mention.
            </FooterHint>
          )}
          <ContinueCta disabled={false} onClick={continueFromConsiderations} label="Continue" />
        </PhaseShell>
      ) : null}

      {state.phase === "language" ? (
        <PhaseShell
          accent="teal"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back("considerations")} />
          <PhaseHeader eyebrow="The voice" title="Hosted in" titleAccent="which language?" />
          <ChoiceGrid
            label="Hosted in which language?"
            options={LANGUAGES}
            value={state.language}
            onSelect={onLanguage}
          />
          {state.language ? (
            <NextTeaser>{contextualTeaser("language", state)}</NextTeaser>
          ) : (
            <FooterHint>Your host will be fluent in your choice.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {state.phase === "investment" ? (
        <PhaseShell
          accent="gold"
          exiting={exiting}
          progress={studioV3Progress(state, state.phase)}
          anticipation={anticipation}
        >
          <BackLink onClick={() => back(state.guestsInferred ? "pickup" : "guests")} />
          <PhaseHeader
            eyebrow="Experience investment"
            title="How should we"
            titleAccent="shape the investment?"
          />
          <InvestmentTierPicker
            options={orderedInvestment}
            value={state.investment}
            onSelect={onInvestment}
            priceFromEur={SIGNATURE_MIN_PRICE_EUR}
            guests={state.guests}
          />
          {state.investment ? (
            <NextTeaser>{contextualTeaser("investment", state)}</NextTeaser>
          ) : (
            <FooterHint>Shapes the route. Real per-pax shown on the next step.</FooterHint>
          )}
        </PhaseShell>
      ) : null}

      {/* P8: the standalone cinematic `map` phase is retired — its route
          reveal and moments now open the unified "Your Day" surface below.
          The id stays hydratable via `canonicalStudioPhase`. */}

      {state.phase === "storyboard" ? (
        <>
          <CurtainRise state={state} />
          <PhaseShell
            accent="teal"
            exiting={exiting}
            progress={studioV3Progress(state, state.phase)}
            anticipation={anticipation}
          >
            {/* FINAL CLOSURE — the Canvas does not vanish at the finish line.
                Same derived model, same media identities, compressed into a
                continuity ribbon that hands over to the existing reveal. */}
            <div className="mx-auto mb-6 w-full max-w-[560px] px-5">
              <LivingCanvas model={livingCanvas} variant="assembled" />
            </div>
            <StoryboardHandoff
              canvasModel={livingCanvas}
              state={state}
              onStateChange={setState}
              onBack={() => back("refinement")}
              // PRACTICAL FACTS ARE ALREADY KNOWN (preflight): the reward
              // hands straight over to contact details, then payment.
            onSecure={() => advance("guestDetails")}
              onRefine={() => jumpBackToPhase("logistics", "checkout-edit-operational")}
              pending={checkoutPending}
              tourPriceTiers={tourPriceTiers}
              composableRows={composableRows}
              selectedAddOnIds={selectedAddOnIds}
              selectedAddOnMinutes={selectedAddOnMinutes}
              onAddOnsChange={handleAddOnsChange}
              resolvedPerPaxEur={resolvedJourney.perPaxEur}
              resolvedTotalEur={resolvedJourney.totalEur}
              resolvedBaseTotalEur={resolvedJourney.baseTotalEur}
              resolvedAddOnsTotalEur={resolvedJourney.addOnsPartyTotalEur}
              resolvedComposableTotalEur={resolvedJourney.composablePartyTotalEur}
              storySlot={
                <FinalRevealStory
                  variant="inline"
                  state={state}
                  selectedAddOns={resolvedJourney.addOns}
                  composedStops={resolvedJourney.stops}
                  perPaxEur={resolvedJourney.perPaxEur}
                  totalEur={resolvedJourney.totalEur}
                  journeyLines={resolvedJourney.journeyLines}
                  saving={savingSignature}
                  onContinue={() => advance("logistics")}
                  onSaveSignature={handleSaveSignature}
                  onBack={() => back("logistics")}
                />
              }
              footerSlot={
                <OtherDirections
                  directions={otherDirections}
                  testId="studio-v3-your-day-other-directions"
                  className="mx-auto w-full max-w-[62ch] px-5"
                />
              }
            />
          </PhaseShell>
        </>
      ) : null}

      {/* P8: the standalone `confirmation` reveal is retired — its story,
          facts and reasons are chapters of the unified "Your Day" surface.
          The id stays hydratable via `canonicalStudioPhase`. */}

      {state.phase === "guestDetails" ? (
        <PhaseShell accent="ivory" exiting={exiting}>
          <GuestDetailsStep
            priceQuote={({ adults, minorAges }) => {
              // Same math as the Stripe reserve handler: age-banded journey
              // total + unit-aware add-on party total.
              const t = state.tourId ? findTour(state.tourId) : null;
              if (!t) return null;
              const guests = adults + minorAges.length;
              // P0-2 PRICE PARITY — the SAME composed-day supplement authority
              // Your Day and the Checkout Summary use. Omitting it here made
              // the quote €20/€40pp cheaper than the day the guest approved.
              const j = resolveStudioStrictJourneyPricing(
                t.id,
                { adults, minorAges, guests },
                tourPriceTiers,
                resolvedJourney.composedSupplementPerPaxEur,
              );

              if (!j) return null;
              const addOns = addOnsPartyTotal(selectedAddOnItems, guests);
              // P0 PRICE TRUTH — owner-priced composed moments are part of
              // the amount sent to checkout, so the quote must carry them too.
              const composableAdjustments = resolvedJourney.composableDisplayLines.map((line) => {
                const l = composableStopLineFromRows(composableRows, line.stopId, guests);
                const cents = l ? l.totalEurCents : line.totalEur * 100;
                const qty = l ? l.quantity : line.quantity;
                const unit = (l ? l.unitEurCents : line.unitEur * 100) / 100;
                return {
                  label: qty > 1 ? `${line.label} (€${unit} × ${qty})` : line.label,
                  amountEur: cents / 100,
                };
              });
              const composableEur = Math.round(
                composableAdjustments.reduce((sum, a) => sum + a.amountEur, 0),
              );
              return {
                totalEur: Math.round(j.totalEur + addOns + composableEur),
                adjustments: composableAdjustments,
                perPaxAdultEur: j.perPaxAdultEur,
                hasMinors: minorAges.length > 0,
                adults,
                minors: minorAges.length,
                journeySubtotalEur: Math.round(j.totalEur),
                addOnsEur: addOns,
              };
            }}
            tourId={state.tourId ?? undefined}
            journeyTitle={state.journeyTitle ?? undefined}
            daySummary={(() => {
              const t = state.tourId ? findTour(state.tourId) : null;
              const pts = resolvedJourney.stops;
              return {
                stops: pts.map((p) => ({ label: p.label, story: p.story ?? null })),
                included: composedDayInclusions({
                  verified: t ? getTourContent(t.id).included : [],
                  stopLabels: pts.map((p) => p.label),
                  dates: [state.dateExact],
                }),
              };
            })()}
            submitting={false}
            // PREFLIGHT-OWNED FACTS — never asked twice.
            fixedTourDate={state.dateExact ?? undefined}
            lockedComposition={{
              adults:
                typeof state.adults === "number" && state.adults >= 1
                  ? state.adults
                  : typeof state.guests === "number" && state.guests >= 1
                    ? state.guests
                    : 2,
              minorAges: state.minorAges ? [...state.minorAges] : [],
            }}
            onEditOperational={() => jumpBackToPhase("logistics", "checkout-edit-operational")}
            initial={{
              tourDate: state.dateExact ?? null,
              adults:
                typeof state.adults === "number" && state.adults >= 1
                  ? state.adults
                  : typeof state.guests === "number" && state.guests >= 1
                    ? state.guests
                    : 2,
              minorAges: state.minorAges ? [...state.minorAges] : [],
              pickupAddress:
                state.guestDraft?.pickupAddress ?? pickupCityLabel(state.pickup) ?? null,
              fullName: state.guestDraft?.fullName ?? null,
              email: state.guestDraft?.email ?? null,
              phone: state.guestDraft?.phone ?? null,
              guideNotes: state.guestDraft?.guideNotes ?? null,
              language: state.guestDraft?.language ?? (state.language === "pt" ? "pt" : "en"),
            }}
            onBack={() => back("storyboard")}
            onStorySubmit={async (email: string) => {
              try {
                const snapshot = buildSignatureStorySnapshot(state, {
                  guests: state.guests ?? undefined,
                  pickupAddress: state.guestDraft?.pickupAddress,
                  dateIso: state.dateExact ?? undefined,
                });
                const { buildJourneyRevision } = await import("./signatureStorySnapshot");
                const journeyRevision = buildJourneyRevision(state, {
                  adults: state.adults ?? state.guests ?? undefined,
                  minorAges: state.minorAges ?? [],
                });

                await sendSignatureStoryEmail({
                  data: {
                    email,
                    tourId: state.tourId ?? null,
                    dateIso: state.dateExact ?? null,
                    journeyRevision,
                    snapshot,
                  },
                });
              } catch (err) {
                console.warn("[studio-v3] signature story dispatch skipped", err);
              }
            }}
            onSubmit={async (d) => {
              setPendingGuestDetails(d);
              setState((s) => ({
                ...s,
                // Persist the composition the traveler confirmed on this
                // step so downstream surfaces (reveal, checkout, edge fn)
                // read the same {adults, minorAges} single source of truth.
                adults: d.adults,
                minorAges: [...d.minorAges],
                guests: d.guests,
                // Keep the confirmed date in state too, otherwise returning
                // here via "Edit" on the checkout summary rehydrates an empty
                // date field and the traveler has to pick it again.
                dateExact: d.tourDate || s.dateExact,
                guestDraft: {
                  fullName: d.fullName,
                  email: d.email,
                  phone: d.phone,
                  pickupAddress: d.pickupAddress,
                  guideNotes: d.guideNotes,
                  language: d.language,
                },
              }));
              advance("checkoutSummary");
            }}
          />
        </PhaseShell>
      ) : null}

      {state.phase === "checkoutSummary" && pendingGuestDetails ? (
        <PhaseShell accent="ivory" exiting={exiting}>
          <Suspense fallback={<div className="mx-auto min-h-[640px] w-full max-w-[560px] px-5 pt-8" aria-label="Loading secure checkout"><BookingCtaSkeleton className="mt-[28rem] w-full" label="Preparing secure checkout…" /></div>}>
          <CheckoutSummaryStep
            state={state}
            guestDetails={pendingGuestDetails}
            selectedAddOns={resolvedJourney.addOns}
            adults={resolvedJourney.adults}
            minorAges={resolvedJourney.minorAges}
            composedStops={resolvedJourney.stops}
            perPaxEur={resolvedJourney.perPaxEur}
            totalEur={resolvedJourney.totalEur}
            journeyLines={resolvedJourney.journeyLines}
            composableLines={resolvedJourney.composableDisplayLines}
            submitting={checkoutPending}
            onBack={() => back("guestDetails")}
            onEditGuestDetails={() => back("guestDetails")}
            onEditStops={() => jumpBackToPhase("storyboard", "checkout-edit-stops")}
            onEditOperational={() => jumpBackToPhase("logistics", "checkout-edit-operational")}
            clientSecret={clientSecret}
            publishableKey={publishableKey}
            checkoutBlock={checkoutBlock}
            onPaymentComplete={(sid) => {
              const tid = checkoutTourId ?? state.tourId ?? "";
              const qs = new URLSearchParams();
              if (sid) qs.set("session_id", sid);
              if (tid) qs.set("tour", tid);
              window.location.assign(`/booking-confirmed?${qs.toString()}`);
            }}
            onReserve={() => {
              void handleStripeCheckout(state, pendingGuestDetails);
            }}
          />
          </Suspense>
        </PhaseShell>
      ) : null}


      {reaction ? (
        <ReactionOverlay reaction={reaction} state={state} onDismiss={() => setReaction(null)} />
      ) : null}

      {/* Ask YES help affordance intentionally omitted until wired to a
          real support channel. Studio philosophy: interface disappears
          when there is nothing meaningful to show. */}
    </main>
  );
}

/* ---------- Sub-components ---------- */

/**
 * resolveRevealRouteStops — pure helper that turns edited stops + resolved
 * route points + skeleton tour into geo-detailed stops, origin coord, and
 * the deduped `routeStops` array we hand to OSRM. Extracted so both
 * RevealRouteMap AND StoryboardHandoff (for the honest add-on day budget)
 * can share the same coord resolution and the same OSRM cache key.
 */
function resolveRevealRouteStops(
  editedStops: ReadonlyArray<{ label: string; lat?: number | null; lng?: number | null }>,
  resolved: {
    routePoints: ReadonlyArray<{ label: string; lat?: number | null; lng?: number | null }>;
  },
  skeletonTour: { region?: string | null } | null,
) {
  const byLabel = new Map(resolved.routePoints.map((p) => [p.label.toLowerCase(), p] as const));
  const rk = tourRegionToRegionKey(skeletonTour?.region ?? null);
  const originCoord = REGION_ORIGIN[rk]
    ? { lat: REGION_ORIGIN[rk].lat, lng: REGION_ORIGIN[rk].lng }
    : null;

  const stopsDetailed = editedStops.map((s) => {
    // PASS 4.1 — the CURRENT stop's own real coordinates are the truth. They
    // travelled through the authority chain (PASS 3A.2) and must survive both
    // logistics and Add/Swap; a fresh resolver never overrides them.
    if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
      return { label: s.label, lat: s.lat as number, lng: s.lng as number };
    }
    const rp = byLabel.get(s.label.toLowerCase());
    if (rp && rp.lat != null && rp.lng != null) {
      return { label: s.label, lat: rp.lat, lng: rp.lng };
    }

    const geo = lookupStopGeo(s.label);
    if (geo) {
      return {
        label: s.label,
        lat: geo.lat,
        lng: geo.lng,
        dwellMin: geo.dwellMin,
        kind: geo.kind,
      };
    }
    // No approved coordinate for this moment. We leave it empty on purpose:
    // borrowing the previous stop's position would put a pin somewhere the
    // traveller is not going. The unified surface reads this gap and shows
    // the truthful timeline instead of a map.
    return { label: s.label } as { label: string; lat?: number; lng?: number };
  });


  const allGeo =
    originCoord &&
    stopsDetailed.every(
      (s) =>
        typeof (s as { lat?: number }).lat === "number" &&
        typeof (s as { lng?: number }).lng === "number",
    );
  const rawStops: RouteLegStop[] | null = allGeo
    ? [
        { key: "origin", lat: originCoord!.lat, lng: originCoord!.lng },
        ...stopsDetailed.map((s, i) => ({
          key: `${i}-${s.label}`,
          lat: (s as { lat: number }).lat,
          lng: (s as { lng: number }).lng,
        })),
      ]
    : null;
  const routeStops: RouteLegStop[] | null = rawStops
    ? rawStops.filter(
        (s, i, arr) => i === 0 || s.lat !== arr[i - 1].lat || s.lng !== arr[i - 1].lng,
      )
    : null;

  return { stopsDetailed, originCoord, routeStops };
}

/**
 * RevealRouteMap — extracted so we can call the OSRM `useRouteLegMinutes`
 * hook at the top of a component (hooks can't run inside an IIFE).
 * Wraps `StudioV3SignatureMap` with geo-detailed stops, the resolved
 * origin coordinate, and real driving minutes per leg.
 */
function RevealRouteMap({
  editedStops,
  resolved,
  skeletonTour,
  statePickup,
  revealedStops,
  showRoute = true,
  displayLabels,
}: {
  editedStops: ReadonlyArray<{ label: string }>;
  showRoute?: boolean;
  resolved: {
    routePoints: ReadonlyArray<{ label: string; lat?: number | null; lng?: number | null }>;
  };
  skeletonTour: { region?: string | null } | null;
  statePickup: StudioV3State["pickup"];
  revealedStops: number;
  /**
   * Canonical → customer-facing display labels (winery presentation guard).
   * Geo/routing keeps using the canonical labels in `editedStops`; only the
   * pins, legend and accessibility strings read the display labels.
   */
  displayLabels?: ReadonlyMap<string, string> | null;
}) {
  const { stopsDetailed, originCoord, routeStops } = resolveRevealRouteStops(
    editedStops,
    resolved,
    skeletonTour,
  );
  const { legMinutes, legDistancesKm, legModes } = useRouteLegMinutes(
    routeStops,
    !!routeStops && routeStops.length >= 2,
  );

  const originLabelResolved = pickupCityLabel(statePickup) || (skeletonTour?.region ?? null);
  const publicLabel = (label: string) => studioDisplayLabel(label, displayLabels);

  return (
    <div className="space-y-4">
      <StudioV3SignatureMap
        stops={editedStops.map((s) => publicLabel(s.label))}
        stopsDetailed={stopsDetailed}
        originCoord={originCoord}
        activeCount={revealedStops}
        originLabel={originLabelResolved}
        aspectRatio="16 / 11"
        showRoute={showRoute}
        legMinutes={legMinutes}
        ariaLabel={`Your Signature route — ${editedStops.length} stop${editedStops.length === 1 ? "" : "s"}.`}
      />
      <RouteLegend
        originLabel={originLabelResolved}
        stopLabels={editedStops.slice(0, revealedStops).map((s) => publicLabel(s.label))}
        legMinutes={legMinutes}
        legDistancesKm={legDistancesKm}
        legModes={legModes}
        hideModeSummary
      />
    </div>
  );
}


/**
 * P10 — the per-question "Let YES decide" affordance has been retired from
 * the modern path. Being asked three times to delegate read as a survey
 * escape hatch; delegation is now ONE concierge moment rendered by
 * `StudioDelegationCard` (see `studioDelegation.ts`). The deterministic
 * inference primitives in `letYesDecide.ts` are unchanged and still power it.
 */


/**
 * interpretationLine — one short sentence built ONLY from real answers.
 * Never introduces a place, stop or theme the traveler did not choose.
 */
export function interpretationLine(state: StudioV3State): string | null {
  const parts: string[] = [];
  const pace =
    state.rhythm === "slow"
      ? "slow"
      : state.rhythm === "full" || state.rhythm === "immersive"
        ? "full"
        : state.rhythm === "balanced"
          ? "balanced"
          : null;
  const feelingLabel = getOptionLabel(FEELINGS, state.feeling)?.toLowerCase() ?? null;
  const interestLabels = state.interests
    .map((i) => getOptionLabel(INTERESTS, i)?.toLowerCase())
    .filter((x): x is string => !!x)
    .slice(0, 3);
  if (!feelingLabel && interestLabels.length === 0) return null;
  if (pace) parts.push(`a ${pace} day`);
  else parts.push("a day");
  if (feelingLabel) parts.push(`shaped around ${feelingLabel}`);
  if (interestLabels.length > 0) parts.push(`with ${interestLabels.join(", ")}`);
  const who = getOptionLabel(COMPANIONS, state.companions)?.toLowerCase();
  const tail = who && who !== "solo" ? `, for a ${who} party` : "";
  return `You're leaning toward ${parts.join(" ")}${tail}.`;
}

/**
 * Meaningful progress = the traveler actually answered something, not merely
 * moved past the first screen. Phase alone is not progress.
 */
export function hasMeaningfulStudioProgress(state: StudioV3State): boolean {
  return Boolean(
    state.feeling ||
      state.companions ||
      state.rhythm ||
      state.occasion ||
      state.dateMode ||
      state.pickup ||
      (state.interests?.length ?? 0) > 0 ||
      state.tourId ||
      (state.editedRoutePoints?.length ?? 0) > 0 ||
      (state.committedRoutePoints?.length ?? 0) > 0,
  );
}

/**
 * CloseStudio — a discreet exit affordance pinned to the top-right of
 * the Studio. With meaningful progress it confirms before leaving, and tells
 * the truth: progress is kept in this browser session (never an account).
 */
function CloseStudio({ hasProgress }: { hasProgress: boolean }) {
  const handleClose = useCallback(() => {
    if (typeof window === "undefined") return;
    if (hasProgress) {
      const ok = window.confirm(
        "Leave the Studio? Your progress stays in this browser tab, so you can pick the day back up while this session is open.",
      );

      if (!ok) return;
    }
    window.location.assign("/");
  }, [hasProgress]);

  return (
    <button
      type="button"
      onClick={handleClose}
      data-testid="studio-v3-close"
      data-has-progress={hasProgress ? "true" : "false"}
      data-confirm-on-close={hasProgress ? "true" : "false"}
      className="fixed right-3 top-3 z-[60] inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
      style={{
        color: "color-mix(in oklab, var(--charcoal) 65%, transparent)",
        background: "color-mix(in oklab, var(--ivory) 88%, transparent)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        border: "1px solid color-mix(in oklab, var(--charcoal) 10%, transparent)",
      }}
      aria-label="Close the Studio"
    >
      <X size={16} aria-hidden />
    </button>
  );
}

/**
 * ComposerRevealPanel — Phase B: additive display of the Phase A composer
 * output alongside the existing Signature-based reveal. Renders nothing
 * when the adapter cannot produce a journey (thin pool, missing state).
 * Read-only: pricing, checkout, map, edit UI are untouched.
 */
function ComposerRevealPanel({ state }: { state: StudioV3State }) {
  const journey = useMemo(() => composeFromState(state), [state]);
  if (!journey || journey.stops.length === 0) return null;
  return (
    <div
      data-testid="studio-v3-composer-reveal-panel"
      className="mt-8 sm:mt-10 max-w-[520px] mx-auto px-0 sm:px-1"
    >
      <p
        className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] mb-3"
        style={{ color: "var(--gold)", fontFamily: "var(--font-body)" }}
      >
        Composed for you
      </p>
      <p
        className="text-center text-[13px] mb-4 sm:mb-5"
        style={{
          fontFamily: "var(--font-editorial)",
          color: "color-mix(in oklab, var(--charcoal) 75%, transparent)",
        }}
      >
        Why these stops fit your day
      </p>
      <ol className="space-y-2.5">
        {journey.stops.map((s, i) => (
          <li
            key={s.id}
            data-testid="studio-v3-composer-stop"
            className="rounded-[10px] px-4 py-3"
            style={{
              background: "color-mix(in oklab, var(--ivory) 60%, transparent)",
              border: "1px solid color-mix(in oklab, var(--gold) 22%, transparent)",
            }}
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                style={{
                  background: "color-mix(in oklab, var(--gold) 25%, transparent)",
                  color: "var(--charcoal)",
                }}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[13.5px] font-semibold leading-[1.3]"
                  style={{ fontFamily: "var(--font-display)", color: "var(--charcoal)" }}
                >
                  {s.name}
                </p>
                <p
                  className="mt-0.5 text-[11.5px] leading-[1.45] italic"
                  style={{ color: "color-mix(in oklab, var(--charcoal) 60%, transparent)" }}
                >
                  {s.rationale}
                </p>
                {s.blurb ? (
                  <p
                    className="mt-1 text-[12px] leading-[1.45]"
                    style={{ color: "color-mix(in oklab, var(--charcoal) 65%, transparent)" }}
                  >
                    {s.blurb}
                  </p>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Exported so `SignatureDayReveal` (see ./SignatureDayReveal.tsx) can
// re-export it under its final name. Physical body-move is deferred until
// Steps 6–9 rebuild the reveal sections; this establishes the module
// boundary the plan calls for without a high-risk 1,300-line hoist.
export function StoryboardHandoff({
  state,
  onStateChange,
  onBack,
  onSecure,
  onRefine,
  pending,
  tourPriceTiers,
  composableRows = [],
  selectedAddOnIds,
  selectedAddOnMinutes = 0,
  onAddOnsChange,
  resolvedPerPaxEur = null,
  resolvedTotalEur = null,
  resolvedBaseTotalEur = null,
  resolvedAddOnsTotalEur = null,
  resolvedComposableTotalEur = null,
  storySlot = null,
  footerSlot = null,
  canvasModel = null,
}: {
  state: StudioV3State;
  onStateChange: Dispatch<SetStateAction<StudioV3State>>;
  onBack: () => void;
  onSecure: () => void;
  onRefine: () => void;
  pending?: boolean;
  tourPriceTiers?: import("@/hooks/use-tour-price-tiers").TourPriceTiersMap;
  composableRows?: readonly ComposableStopRow[];
  selectedAddOnIds?: ReadonlyArray<string>;
  /** Minutes already committed by the CURRENT add-on basket. */
  selectedAddOnMinutes?: number;
  onAddOnsChange?: (summary: SelectedAddOnSummary) => void;
  resolvedPerPaxEur?: number | null;
  resolvedTotalEur?: number | null;
  resolvedBaseTotalEur?: number | null;
  resolvedAddOnsTotalEur?: number | null;
  resolvedComposableTotalEur?: number | null;
  /** P8 — the editorial story chapter of the unified "Your Day" surface. */
  storySlot?: React.ReactNode;
  /** P8 — quiet secondary footer (other directions). */
  footerSlot?: React.ReactNode;
  /** FINAL CLOSURE — the derived Living Canvas, for media continuity only. */
  canvasModel?: LivingCanvasModel | null;
}) {
  const pickupCity = pickupCityLabel(state.pickup);

  const journeyTitle = state.journeyTitle ?? "Your private Portugal day";

  const shapingLine = investmentShapingLine(state.investment);

  // --- Phase 7B: inline editable route -----------------------------------
  // Source of truth: resolveStudioV3Route → routePoints. The user may
  // reorder/remove/swap stops; pool is restricted to the SAME resolved
  // Signature tour's own `stops` (no invented stops, per memory rule).
  // One projection of ALL route-shaping state (including dateExact and the
  // reshape seed) so this surface, the story snapshot, CurtainRise and the
  // resolved journey can never describe different days.
  const routeShaping = studioRouteShapingInput(state);
  const routeShapingKey = JSON.stringify(routeShaping);
  const resolved = useMemo(
    () => resolveStudioV3Route(routeShaping),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routeShapingKey],
  );


  // The traveler's day is the FULL composed route — never the compact
  // 4-slot Journey-Card projection, and never the base Signature stops while
  // a composed route exists. `tourId` stays a pricing/geography anchor only.
  const baseStops = useMemo(
    () =>
      resolveAuthoritativeRouteStops({
        editedRoutePoints: null,
        // PASS 4 — the committed snapshot IS the shown day; a fresh resolution
        // can never silently replace it behind the traveler.
        committedRoutePoints: state.committedRoutePoints ?? null,
        resolved,
        catalogStops: null,
      }),
    [resolved, state.committedRoutePoints],
  );

  const editedStops = state.editedRoutePoints ?? baseStops;
  // PASS 4 — FROZEN ANCHOR. Once the day has been shown and committed, the
  // Signature anchor is `state.tourId`. Returning from logistics or checkout
  // can never silently switch it to a freshly resolved skeleton.
  const anchorTourKey = state.tourId ?? resolved.skeletonTourKey ?? null;
  const skeletonTour = anchorTourKey ? findTour(anchorTourKey) : null;

  // Output sanitation: canonical labels stay in `editedStops` for geo lookup,
  // route authority, dedupe and editing identity. Everything a traveler can
  // READ (timeline, map pins, legend, accessibility, price card spine) goes
  // through this centralized winery presentation map first.
  const revealDisplayLabels = useMemo(
    () => buildWineryDisplayLabels(editedStops.map((s) => ({ label: s.label }))),
    [editedStops],
  );
  const revealLabel = useCallback(
    (label: string) => studioDisplayLabel(label, revealDisplayLabels),
    [revealDisplayLabels],
  );

  // Real coordinates for the unified route surface — or gaps, honestly kept.
  const unifiedRouteMoments = useMemo(
    () =>
      resolveRevealRouteStops(editedStops, resolved, skeletonTour ?? null).stopsDetailed.map(
        (s, i) => ({
          label: studioDisplayLabel(s.label, revealDisplayLabels),
          story: genericiseWineryText(editedStops[i]?.story ?? "", revealDisplayLabels) || null,
          lat: (s as { lat?: number }).lat ?? null,
          lng: (s as { lng?: number }).lng ?? null,
        }),
      ),
    [editedStops, resolved, skeletonTour, revealDisplayLabels],
  );



  // Phase C composer rationales were indexed by ORIGINAL stop position and
  // are therefore unusable after a Pass 2B move/swap/remove gesture. Moment
  // reasons now derive from the current canonical stop identity only
  // (`resolveMomentReason`), so no positional rationale array is computed.

  // Real OSRM driving legs — shared with RevealRouteMap via react-query's
  // dedupe on the same routeStops key, so we pay for one fetch and both the
  // map AND the add-on day budget below read the same honest minutes.
  const { routeStops: revealRouteStops } = resolveRevealRouteStops(
    editedStops,
    resolved,
    skeletonTour ?? null,
  );
  const { legMinutes: revealLegMinutes, isLoading: revealLegsLoading } = useRouteLegMinutes(
    revealRouteStops,
    !!revealRouteStops && revealRouteStops.length >= 2,
  );

  // ── Plan §H approval state machine — FAIL CLOSED ──────────────────
  // Operational approval is a real fact, never an optimistic default.
  // Loading legs, a missing skeleton, or an `incomplete` validation are
  // all "not proven approved": they resolve to `review`, which keeps the
  // existing curator/review path instead of enabling Reserve. Only a real
  // `validateItinerary(...).status === "approved"` may approve the day.
  //
  // P0-C — routing legs include the pickup leg and collapse deduped
  // coordinates, so they never matched `stops.length - 1`. They are realigned
  // to the itinerary geometry first; alignment failure stays `null`, which the
  // validator still reads as incomplete (fail closed).
  // ONE judgement, callable on ANY candidate route. The reveal gate reads it
  // for the CURRENT day; the deterministic repair loop reads it for candidate
  // days, so a route the operator would reject is repaired instead of being
  // handed to the traveler as an un-reservable dead end.
  const judgeOperational = useCallback(
    (points: readonly { label: string }[]) => {
      if (revealLegsLoading) return { status: "review" as ValidationStatus, proven: false };
      if (!skeletonTour) return { status: "review" as ValidationStatus, proven: false };
      const region = tourRegionToRegionKey(skeletonTour.region);
      const itineraryStopKeys = points.map((s, i) => `${i}-${s.label}`);
      const alignedLegMinutes = alignRouteLegsToItinerary({
        routeStopKeys: (revealRouteStops ?? []).map((s) => s.key),
        legMinutes: revealLegMinutes ?? null,
        itineraryStopKeys,
      });
      const result = validateItinerary({
        region,
        stops: points.map((s, i) => ({
          key: itineraryStopKeys[i]!,
          label: s.label,
          category: "village",
        })),
        legMinutes: alignedLegMinutes,
      });
      // `incomplete` means the day could NOT be scored (no proven road data):
      // it stays fail-closed. A scored `review` is a SOFT advisory only — the
      // canonical Time Authority remains the booking truth for those days.
      return {
        status: (result.status === "incomplete" ? "review" : result.status) as ValidationStatus,
        proven: result.status !== "incomplete",
      };
    },
    [revealLegsLoading, skeletonTour, revealLegMinutes, revealRouteStops],
  );

  const operationalGate = useMemo(
    () => judgeOperational(editedStops),
    [judgeOperational, editedStops],
  );
  const approvalStatus: ValidationStatus = operationalGate.status;
  // Publish the gate to the payment seam. Read-only projection of facts that
  // already exist above; it never changes what the traveler sees.




  // ---------- Fase 4 reveal guard ----------------------------------------
  // The cinematic reveal must only run when the resolved Signature is
  // fully grounded in real tour data. If anything is missing (no skeleton,
  // missing stops, missing hero image, etc.) we surface a safe fallback
  // instead of rendering a half-empty reveal with placeholders.
  const revealValidation = useMemo(
    () =>
      validateResolvedSignature(
        {
          skeletonTourKey: anchorTourKey,
          routePoints: resolved.routePoints,
          suggestedRouteLabel: resolved.suggestedRouteLabel,
          journeyTitle: resolved.journeyTitle,
        },
        skeletonTour ?? null,
      ),
    [
      anchorTourKey,
      resolved.routePoints,
      resolved.suggestedRouteLabel,
      resolved.journeyTitle,
      skeletonTour,
    ],
  );
  useEffect(() => {
    recordStudioV3RevealValidation({
      ok: revealValidation.ok,
      missing: revealValidation.missing,
      tourId: revealValidation.tourId,
    });
  }, [revealValidation.ok, revealValidation.missing, revealValidation.tourId]);

  // Fase 4 — past-date guard. Persisted state can hold a stale exact date
  // from a previous session; demote silently so the reveal never displays
  // "Sat 12 Sep 2025" in 2026.
  const safeDate = useMemo(
    () => safeDateForReveal(state.dateExact, state.dateMode),
    [state.dateExact, state.dateMode],
  );

  // Your Day reserve bar — tracks whether the surface's own primary CTA is
  // on-screen. The fixed bottom bar only appears while that CTA is scrolled
  // out of view, so there is never more than one primary action visible.
  const ctaStackRef = useRef<HTMLDivElement | null>(null);
  const [ctaInView, setCtaInView] = useState(true);
  useEffect(() => {
    const el = ctaStackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setCtaInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // ── Taste memory (verified V2 prediction engine, signed anonymous session) ──
  // Refine gestures (swap / remove / reorder) are saved server-side against
  // the guest's signed session; on a return visit the learned mood vector
  // re-sorts the swap pool so alternatives surface to their taste. Fire-and-
  // forget: taste memory must never block or break the day being composed.
  const [tasteMood, setTasteMood] = useState<MoodVector | null>(null);
  const tasteLoadedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (tasteLoadedRef.current) return;
    if (editedStops.length === 0) return;
    tasteLoadedRef.current = true;
    getPredictionSessionId()
      .then((sessionId) => (sessionId ? loadPredictions({ data: { sessionId } }) : null))
      .then((r) => {
        if (r?.state && r.state.signalCount > 0) setTasteMood(r.state.moodVector);
      })
      .catch(() => {
        /* warm memory is optional — never block the day */
      });
  }, [editedStops.length]);

  const emitTasteSignal = useCallback((signal: GestureSignal) => {
    if (typeof window === "undefined") return;
    getPredictionSessionId()
      .then((sessionId) => (sessionId ? recordSignal({ data: { sessionId, signal } }) : null))
      .catch(() => {
        trackStudio("taste_signal_error", { type: signal.type });
      });
  }, []);

  const swapPool = useMemo(() => {
    const inUse = new Set(editedStops.map((s) => s.label.toLowerCase()));
    const pool: Array<{
      label: string;
      story: string;
      source: "skeleton" | "region-pool";
      durationMinutes?: number | null;
      /** Provenance of `durationMinutes` — only set when the source owns it. */
      durationSource?: DwellSource | null;
      lat?: number | null;
      lng?: number | null;
      // NORTH-STAR CLOSURE — identity travels with the candidate so an
      // add/swap keeps structural commercial truth AND stable media.
      inventoryStopId?: string | null;
      blueprintStopId?: string | null;
      image?: string | null;
      focal?: string | null;
      /** Taste-memory priorities — mapped from the candidate's real
       *  suitsInterests; undefined when no truthful mapping exists. */
      priorities?: PriorityKey[];
    }> = [];


    // 1) Same Signature skeleton's own stops (always safe, anchor narrative).
    if (skeletonTour) {
      for (const s of skeletonTour.stops) {
        if (!inUse.has(s.label.toLowerCase())) {
          pool.push({
            label: s.label,
            story: s.story,
            source: "skeleton",
            priorities: prioritiesForStopName(s.label),
            image: s.image ?? null,
            focal: s.focal ?? null,
          });
        }
      }
    }

    // 2) Approved REGION_STOP_POOL candidates — same region + routeCluster,
    //    tour-isolation respected, considerations honored, deduped vs
    //    editedStops. We also defend oneOfGroup against existing edited
    //    labels (an edited stop may already represent a oneOfGroup member).
    if (anchorTourKey && state.companions && state.rhythm) {
      const editedLabelsLower = new Set(editedStops.map((s) => s.label.toLowerCase()));
      const usedGroups = new Set<string>();
      for (const stop of REGION_STOP_POOL) {
        if (stop.oneOfGroup && editedLabelsLower.has(stop.name.toLowerCase())) {
          usedGroups.add(stop.oneOfGroup);
        }
      }
      const cands = selectReplacementCandidates({
        skeletonTourId: anchorTourKey,
        interests: state.interests,
        rhythm: state.rhythm,
        companions: state.companions,
        investment: state.investment,
        considerations: state.considerations,
        existingRoutePointLabels: editedStops.map((s) => s.label),
      });
      const seenLabels = new Set(pool.map((p) => p.label.toLowerCase()));
      for (const c of cands) {
        const operational = composableRows.find((row) => row.stopId === c.id);
        if (!operational) continue;
        const key = c.name.toLowerCase();
        if (seenLabels.has(key) || inUse.has(key)) continue;
        if (c.oneOfGroup && usedGroups.has(c.oneOfGroup)) continue;
        if (c.oneOfGroup) usedGroups.add(c.oneOfGroup);
        seenLabels.add(key);
        pool.push({
          label: c.name,
          story: customerStopBlurb(c),
          source: "region-pool",
          priorities: prioritiesForInterests(c.suitsInterests),
          durationMinutes: operational.durationMinutes,
          // Owner-published catalog duration is the live inventory truth.
          durationSource:
            (operational.durationMinutes ?? 0) > 0 ? ("inventory" as DwellSource) : null,
          lat: c.coords?.lat ?? null,
          lng: c.coords?.lng ?? null,
          inventoryStopId: (c as { id?: string | null }).id ?? null,
        });

      }
    }

    // Taste memory — a returning guest's learned mood floats best-fit
    // alternatives to the front of the swap pool. Stable sort: candidates
    // with no signal keep their curated order.
    if (tasteMood) {
      pool.sort(
        (a, b) =>
          moodScoreForPriorities(b.priorities, tasteMood) -
          moodScoreForPriorities(a.priorities, tasteMood),
      );
    }

    return pool;
  }, [
    skeletonTour,
    editedStops,
    anchorTourKey,
    state.companions,
    state.rhythm,
    state.interests,
    composableRows,
    state.investment,
    state.considerations,
    tasteMood,
  ]);

  const setEdited = useCallback(
    (updater: (prev: AuthoredRoutePoint[]) => AuthoredRoutePoint[]) => {
      onStateChange((s) => {
        const current = s.editedRoutePoints ?? baseStops;
        const next = updater(current);
        // If user returned to identity, store null so save reflects "unchanged".
        const same =
          next.length === baseStops.length && next.every((p, i) => p.label === baseStops[i].label);
        return { ...s, editedRoutePoints: same ? null : next };
      });
    },
    [onStateChange, baseStops],
  );

  // ── Refine undo (single step, deterministic) ───────────────────────────
  // Holds the exact stop list as it was immediately before the last
  // supported refine action. Restoring it is a pure assignment — no
  // recomposition, no invented state.
  //
  // The snapshot is typed as full `AuthoredRoutePoint[]`: undo must return the
  // WHOLE structural truth of each moment (identity, coordinates, media,
  // duration + provenance), not just its label and story. The runtime already
  // stored complete points; this makes the contract explicit and type-checked.
  const [undoSnapshot, setUndoSnapshot] = useState<{
    stops: AuthoredRoutePoint[];
    summary: string;
  } | null>(null);

  // Contextual refine intents — only the ones the engine can really execute
  // on this day, built from the SAME validated replacement pool as Swap.
  const intentCandidates = useMemo<RefineIntentCandidate[]>(() => {
    if (!anchorTourKey || !state.companions || !state.rhythm) return [];
    const inUse = new Set(editedStops.map((s) => s.label.toLowerCase()));
    const out: RefineIntentCandidate[] = [];
    for (const c of selectReplacementCandidates({
      skeletonTourId: anchorTourKey,
      interests: state.interests,
      rhythm: state.rhythm,
      companions: state.companions,
      investment: state.investment,
      considerations: state.considerations,
      existingRoutePointLabels: editedStops.map((s) => s.label),
    })) {
      if (inUse.has(c.name.toLowerCase())) continue;
      out.push({
        label: c.name,
        story: customerStopBlurb(c),
        type: c.type,
        suitsInterests: c.suitsInterests,
      });
    }
    return out;
  }, [
    anchorTourKey,
    state.companions,
    state.rhythm,
    state.interests,
    state.investment,
    state.considerations,
    editedStops,
  ]);

  const handoffAdaptiveKinds = useMemo(() => availableAdaptiveQuestionKinds(state), [state]);
  const advisor = useStudioIntentAdvisor(state, handoffAdaptiveKinds);
  const refineIntents = useMemo(
    () =>
      prioritiseResolvedRefineIntents(
        resolveRefineIntents({ stops: editedStops, candidates: intentCandidates }),
        advisor.interpretation?.suggestedRefineIntentIds ?? [],
      ),
    [editedStops, intentCandidates, advisor.interpretation?.suggestedRefineIntentIds],
  );

  const [intentFeedback, setIntentFeedback] = useState<string | null>(null);

  const applyRefineIntent = useCallback(
    (intent: (typeof refineIntents)[number]) => {
      const before = editedStops.map((s) => ({ ...s }));
      const result = intent.apply();
      setUndoSnapshot({ stops: before, summary: result.summary });
      setEdited(() => result.stops);
      setIntentFeedback(result.summary);
      trackStudio("refine_intent_selected", {
        phase: "storyboard",
        intentId: intent.id,
        added: result.addedLabel,
        removed: result.removedLabel,
        stops: result.stops.length,
      });
      if (result.removedLabel && !result.addedLabel) {
        trackStudio("moment_removed", {
          phase: "storyboard",
          via: "intent",
          intentId: intent.id,
        });
      } else if (result.addedLabel) {
        trackStudio("moment_swapped", {
          phase: "storyboard",
          via: "intent",
          intentId: intent.id,
        });
      }
    },
    [editedStops, setEdited],
  );

  const undoRefine = useCallback(() => {
    if (!undoSnapshot) return;
    const restore = undoSnapshot.stops;
    setEdited(() => restore.map((s) => ({ ...s })));
    setUndoSnapshot(null);
    setIntentFeedback(null);
    // TURBO 2 — structural only. Never a label, never free text.
    trackStudio("studio_undo", { phase: "storyboard", moment_count: restore.length });
    trackStudio("studio_composition_changed", {
      phase: "storyboard",
      change: "undo",
      moment_count: restore.length,
    });
  }, [undoSnapshot, setEdited]);

  // ── Pass 2B authorship gesture ────────────────────────────────────────
  // One entry point for move / swap / remove so every gesture produces the
  // same structural delta chip and the same single-step undo snapshot
  // (exact previous order AND stop identity). No pricing side effects.
  const applyAuthoredChange = useCallback(
    (delta: StructuralDelta, next: AuthoredRoutePoint[]) => {
      const before = editedStops.map((p) => ({ ...p }));
      const chip = describeStructuralDelta(delta);
      setUndoSnapshot({ stops: before, summary: chip });
      setEdited(() => next);
      setIntentFeedback(chip);
      if (delta === "swap") {
        trackStudio("studio_swap", { phase: "storyboard", moment_count: next.length });
      }
      trackStudio("studio_composition_changed", {
        phase: "storyboard",
        change: delta,
        moment_count: next.length,
      });
    },
    [editedStops, setEdited],
  );

  const origin = pickupCityLabel(state.pickup);
  const shortLabels: string[] = [];
  const seenShort = new Set<string>();
  for (const p of editedStops) {
    const short = p.label.split(/[—–-]/)[0].split(",")[0].trim();
    const key = short.toLowerCase();
    if (!short || seenShort.has(key)) continue;
    seenShort.add(key);
    shortLabels.push(short);
    if (shortLabels.length >= 3) break;
  }
  const suggestedRoute =
    editedStops.length > 0 && shortLabels.length > 0
      ? `${origin} → ${shortLabels.join(" · ")} → ${origin}`
      : composeSuggestedRoute({
          pickup: state.pickup,
          feeling: state.feeling,
          companions: state.companions,
          rhythm: state.rhythm,
        });

  const [swapOpenIdx, setSwapOpenIdx] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState<boolean>(false);
  // Pass 2B — the refinement accordion is discoverable and open by default
  // inside Your Day; the traveler can collapse it.
  // P0-6 — the first reveal is a REWARD, not an editor. Editing is secondary
  // and collapsed until the traveler asks for it ("Edit your day"), which
  // matters most at 393px where an open editor buried the day and the CTA.
  const [refineOpen, setRefineOpen] = useState<boolean>(false);

  // ---------- Cinematic 3-beat composing reveal (Fase 4) ----------
  // Beat 1 (0–900ms):   hero photo of the resolved Signature fades in over ivory.
  // Beat 2 (900–1800ms): Newsreader italic "why it fits" line lands under the photo.
  // Beat 3 (1800–2600ms): trust whisper appears, then overlay dismisses and the
  //                      route map pins draw in sequence.
  // Respects prefers-reduced-motion (collapses to beat 3 instantly).
  const reducedMotionInitial =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [composeBeat, setComposeBeat] = useState<0 | 1 | 2 | 3 | 4>(reducedMotionInitial ? 4 : 0);
  const composing = composeBeat < 4;
  useEffect(() => {
    if (reducedMotionInitial) return;
    const timers = [
      window.setTimeout(() => setComposeBeat(1), 40),
      window.setTimeout(() => setComposeBeat(2), 520),
      window.setTimeout(() => setComposeBeat(3), 1000),
      window.setTimeout(() => setComposeBeat(4), 1400),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [reducedMotionInitial]);

  // Staggered route-pin draw — starts only after the composing overlay clears.
  const totalStops = editedStops.length;
  const [revealedStops, setRevealedStops] = useState<number>(reducedMotionInitial ? totalStops : 0);
  useEffect(() => {
    if (composing) return;
    if (reducedMotionInitial) {
      setRevealedStops(totalStops);
      return;
    }
    setRevealedStops(0);
    const timers: number[] = [];
    for (let i = 1; i <= totalStops; i += 1) {
      timers.push(window.setTimeout(() => setRevealedStops(i), 220 + i * 320));
    }
    return () => timers.forEach(window.clearTimeout);
  }, [composing, totalStops, reducedMotionInitial]);

  // FINAL CLOSURE — ONE TIME AUTHORITY. The canonical V3 Time Authority
  // (`judgeRouteTimeFit`) answers first whenever the current authored route
  // carries certified minute truth (structural id + duration + provenance).
  // The legacy `summarizeDay + inferKind(label)` path survives ONLY as the
  // explicit backward-compatible fallback for thin/old drafts, where the
  // canonical authority reports `not-evaluable`. No new arithmetic here.
  const canonicalTimingStops = useMemo(
    () =>
      editedStops.map((p) => ({
        stopId: p.inventoryStopId ?? p.blueprintStopId ?? "",
        label: p.label,
        lat: p.lat ?? null,
        lng: p.lng ?? null,
        durationMinutes: p.durationMinutes ?? null,
        durationSource: p.durationSource ?? null,
      })),
    [editedStops],
  );

  /** Base route, BEFORE any selected add-on minutes. */
  const canonicalBaseFit = useMemo(
    () =>
      judgeRouteTimeFit({
        stops: canonicalTimingStops,
        skeletonTourId: anchorTourKey,
        ...(state.rhythm ? { rhythm: state.rhythm } : {}),
      }),
    [canonicalTimingStops, anchorTourKey, state.rhythm],
  );

  /** The day as it stands, counting the selected add-on minutes exactly once. */
  const canonicalDayFit = useMemo(
    () =>
      judgeRouteTimeFit({
        stops: canonicalTimingStops,
        addOnsMinutes: selectedAddOnMinutes,
        skeletonTourId: anchorTourKey,
        ...(state.rhythm ? { rhythm: state.rhythm } : {}),
      }),
    [canonicalTimingStops, selectedAddOnMinutes, anchorTourKey, state.rhythm],
  );

  // FINAL CLOSURE — route length is NOT a rhythm/count product rule any more.
  // Whether one more moment may be offered is proven by the existing timing
  // truth (remaining minutes) plus the existing itinerary validation. When
  // that cannot be proven we fail closed and simply do not offer it.
  const dayRemainingMinutes = useMemo(() => {
    if (revealLegsLoading) return null;
    if (canonicalDayFit.evaluable) return canonicalDayFit.remainingMin;
    return summarizeDay({
      stops: editedStops.map((p) => {
        const ep = p as { label: string; lat?: number | null; lng?: number | null };
        return {
          label: ep.label,
          lat: ep.lat ?? null,
          lng: ep.lng ?? null,
          kind: inferKind(ep.label),
        };
      }),
      drivesMin: revealLegMinutes ?? undefined,
      region: skeletonTour?.region ?? null,
      // The add-ons the traveler already chose are real minutes of the day.
      addOnsMin: selectedAddOnMinutes,
    }).remainingMin;
  }, [
    revealLegsLoading,
    canonicalDayFit,
    editedStops,
    revealLegMinutes,
    skeletonTour,
    selectedAddOnMinutes,
  ]);


  // The exact day every candidate must be projected into: the authored route
  // AND the minutes already committed by the current add-on basket. Shared by
  // the add pool and the swap gate so neither can read a stale closure.
  //
  // FINAL TRUTH CLOSURE — structural identity and duration provenance travel
  // with the day, so the canonical V3 time authority decides whenever it can.
  // Nothing is invented: a stop without genuine minute truth simply carries
  // none, and the explicit legacy fallback answers instead.
  const fitDayInput = useMemo(
    () => ({
      stops: editedStops.map((p) => ({
        label: p.label,
        lat: p.lat ?? null,
        lng: p.lng ?? null,
        stopId: p.inventoryStopId ?? p.blueprintStopId ?? null,
        durationMinutes: p.durationMinutes ?? null,
        durationSource: p.durationSource ?? null,
      })),
      region: skeletonTour?.region ?? null,
      addOnsMinutes: selectedAddOnMinutes,
      skeletonTourId: anchorTourKey,
      ...(state.rhythm ? { rhythm: state.rhythm } : {}),
    }),
    [editedStops, skeletonTour, selectedAddOnMinutes, anchorTourKey, state.rhythm],
  );

  // FINAL CERTIFICATION — fit is proven PER CANDIDATE, never pool-wide. A
  // 25-minute viewpoint and a 90-minute winery are not interchangeable when
  // the day has 40 minutes left, so every candidate is projected into the
  // day it would actually create before it may be offered.
  const addCandidateFits = useMemo(() => {
    if (dayRemainingMinutes === null) return {} as Record<string, boolean>;
    return fitByLabel(
      evaluatePoolFit(
        fitDayInput,
        swapPool.map((c) => ({
          label: c.label,
          lat: c.lat ?? null,
          lng: c.lng ?? null,
          durationMinutes: c.durationMinutes ?? null,
          durationSource: c.durationSource ?? null,
          stopId: c.inventoryStopId ?? c.blueprintStopId ?? null,
        })),
      ),
    );
  }, [dayRemainingMinutes, fitDayInput, swapPool]);


  const addablePool = useMemo(
    () => swapPool.filter((c) => addCandidateFits[c.label] === true),
    [swapPool, addCandidateFits],
  );

  const canAddMoment = canOfferAdditionalMoment({
    poolSize: addablePool.length,
    remainingMinutes: dayRemainingMinutes,
    validationStatus: approvalStatus,
  });


  // FINAL CLOSURE — removal is a commercial/operational fact, proven per
  // moment against the anchor Signature's blueprint. Unproven ⇒ not removable.
  const momentOptionality = useMemo(
    () =>
      resolveMomentOptionality({
        tourId: anchorTourKey ?? skeletonTour?.id ?? null,
        labels: editedStops.map((s) => s.label),
        minStops: REFINE_MIN_STOPS,
      }),
    [anchorTourKey, skeletonTour, editedStops],
  );

  // FINAL STUDIO CLOSURE — the canonical Time Authority is BOOKING truth, not
  // an editing hint. The day being reserved is the CURRENT authoritative
  // authored/frozen route plus the CURRENT add-on minutes, counted exactly
  // once. Anything other than a certified in-budget fit (including
  // `not-evaluable`) fails closed to the existing curator-review path — the
  // itinerary is never silently compressed, re-timed or trimmed to fit.
  const finalDayGate = useMemo(
    () =>
      judgeFinalDayTime({
        points: editedStops,
        addOnsMinutes: selectedAddOnMinutes,
        skeletonTourId: anchorTourKey,
        rhythm: state.rhythm ?? null,
      }),
    [editedStops, selectedAddOnMinutes, anchorTourKey, state.rhythm],
  );



  // P0 — DOOR-TO-DOOR RECERTIFICATION OF THE FROZEN DAY.
  //
  // ONE authority (`doorToDoorAuthority`), reached through the pickup adapter.
  // The frozen route is never mutated here: a pickup change only re-judges the
  // SAME day against the 540-minute door-to-door clock, from the canonical
  // pickup ZONE coordinate (drop-off defaults to the same zone). Before pickup
  // is known this is `not-evaluable` — a legitimate state that must never be
  // presented as "certified" and must never block entry to Logistics.
  const frozenDayDoorToDoor = useMemo(
    () =>
      certifyFrozenDayFromPickup({
        points: editedStops,
        pickupCoord: pickupOriginCoord(state.pickup),
        addOnsMinutes: selectedAddOnMinutes,
        rhythm: state.rhythm ?? null,
      }),
    [editedStops, state.pickup, selectedAddOnMinutes, state.rhythm],
  );

  /** Truthful trade-off line when the chosen pickup breaks the 9-hour limit. */
  const pickupDoorToDoorConflict = describePickupDoorToDoorConflict(frozenDayDoorToDoor);

  // PREFLIGHT-FIRST TRUTH — date, pickup and party are collected BEFORE the
  // day is composed, so "Make it real" can and must ask the full question:
  // is this exact route certifiable right now, on this date, from this pickup,
  // for this party? `canProceedToLogistics` remains the structural half of
  // that truth; the door-to-door and time gates below complete it.
  //
  // A TRUE hard reject — an operationally impossible day, or one the canonical
  // Time Authority scored and found over the one-day budget — blocks it.
  const dayHardRejected =
    approvalStatus === "reject";


  /**
   * EXACT-DATE CLOSURE — the date is already known before the day is
   * composed, so a moment the registry closes on that date is a real
   * blocker, stated on the same surface (never a curator hand-off).
   */
  const closedMomentConflict = useMemo(() => {
    if (!state.dateExact) return null;
    const closed = editedStops.find((s) => isStopClosedOn(s.label, state.dateExact as string));
    return closed
      ? `${closed.label} is closed on that date. Choose another date or remove this moment to reserve.`
      : null;
  }, [editedStops, state.dateExact]);

  // One-tap alternative dates when this exact date cannot be sold. Same
  // lead-time and closure rules as every picker — nothing is relaxed.
  const suggestedDates = useMemo(
    () =>
      state.dateExact
        ? nextOpenDatesForDay(state.dateExact, editedStops.map((s) => s.label), 3)
        : [],
    [state.dateExact, editedStops],
  );

  const canProceedToLogistics =
    editedStops.length >= REFINE_MIN_STOPS &&
    revealValidation.ok &&
    !dayHardRejected &&
    !closedMomentConflict;

  // BOOKING TRUTH — unchanged and unweakened, now evaluated directly on the
  // exact route with the already-known date, pickup and party, and
  // independently re-derived at the Stripe seam. A day that could not be
  // scored at all stays blocked inside Studio with an actionable reason; there
  // is no curator hand-off.

  const canReserve =
    canProceedToLogistics &&
    finalDayGate.bookable &&
    frozenDayAllowsCheckout(frozenDayDoorToDoor);

  // ── ALWAYS LAND ON AN INSTANTLY BOOKABLE DAY ──────────────────────────
  // Studio repairs the DAY, never the standard. When the composed day is not
  // certifiable for reasons we can fix from verified inventory alone — a
  // moment closed on the chosen date, or a day that runs past the canonical
  // door-to-door budget — it is deterministically repaired once per distinct
  // route, using the SAME authorities that block it. Anything irreducible
  // keeps the existing in-Studio adjustment reason; nothing is invented,
  // re-timed or re-priced here.
  const repairedRouteSignature = useRef<string | null>(null);
  useEffect(() => {
    if (state.phase !== "storyboard") return;
    if (revealLegsLoading) return;
    if (canReserve) return;
    if (editedStops.length < REFINE_MIN_STOPS) return;

    const signature = `${describeRouteIdentity(editedStops)}|${state.dateExact ?? ""}|${selectedAddOnMinutes}`;
    if (repairedRouteSignature.current === signature) return;
    repairedRouteSignature.current = signature;

    const dateExact = state.dateExact ?? null;
    const closedOnDate = (label: string) => !!dateExact && isStopClosedOn(label, dateExact);

    const certifyDay = (points: readonly AuthoredRoutePoint[]): boolean =>
        !points.some((s) => closedOnDate(s.label)) &&
        // The payment seam rebuilds the commercial ledger from the exact
        // route; a repaired day it cannot price would only move the dead end
        // to checkout, so the repair must satisfy it too.
        rebuildLiveCommercialAuthority({
          anchorTourId: anchorTourKey ?? null,
          moments: points.map((s) => ({
            label: s.label,
            inventoryStopId: s.inventoryStopId ?? null,
            blueprintStopId: s.blueprintStopId ?? null,
          })),
          edited: true,
        }).safe &&
        // The operator's own hard rules (single-hop cap, day distance, driving
        // share, backtracking). A day this validator rejects can never be
        // reserved, so the repair must aim at it too — otherwise Studio shows
        // a day it cannot sell and blocks the traveler with no way forward.
        judgeOperational(points).status !== "reject" &&
        judgeFinalDayTime({
          points,
          addOnsMinutes: selectedAddOnMinutes,
          skeletonTourId: anchorTourKey,
          rhythm: state.rhythm ?? null,
        }).bookable &&
        // The repair must satisfy the SAME gate that blocks the day: a route
        // can pass the on-route clock and still run past the canonical
        // 540-minute door-to-door limit from the traveler's pickup zone.
        frozenDayAllowsCheckout(
          certifyFrozenDayFromPickup({
            points,
            pickupCoord: pickupOriginCoord(state.pickup),
            addOnsMinutes: selectedAddOnMinutes,
            rhythm: state.rhythm ?? null,
          }),
        );

    const result = repairDayToBookable<AuthoredRoutePoint>({
      points: editedStops,
      minStops: REFINE_MIN_STOPS,
      certify: certifyDay,
      isBlocked: (s) => closedOnDate(s.label),
      isRemovable: (_s, index) => momentOptionality[index]?.removable ?? false,
      substitute: (s) => {
        const index = editedStops.indexOf(s);
        const toPoint = (candidate: (typeof swapPool)[number]) =>
          ({
            ...s,
            label: candidate.label,
            story: candidate.story,
            lat: candidate.lat ?? null,
            lng: candidate.lng ?? null,
            durationMinutes: candidate.durationMinutes ?? null,
            durationSource: candidate.durationSource ?? null,
            inventoryStopId: candidate.inventoryStopId ?? null,
            blueprintStopId: candidate.blueprintStopId ?? null,
          }) as AuthoredRoutePoint;
        // Prefer an open alternative whose resulting day is fully bookable;
        // otherwise let the repair ease the closed moment out instead.
        // Verified fallback: the anchor tour's OWN supplier pool (e.g. the
        // Viator "2 or 3 wineries" choice list), carried with its blueprint
        // identity so the commercial ledger prices it exactly as Tailor does.
        const blueprintPool = (anchorTourKey ? TAILOR_BLUEPRINTS[anchorTourKey]?.choice?.options : undefined) ?? [];
        const candidates = [
          ...swapPool,
          ...blueprintPool.map((o) => ({
            label: o.label,
            story: o.blurb,
            blueprintStopId: o.id,
            durationMinutes: o.dwellMinutesOverride ?? null,
            durationSource: null,
          })),
        ];
        for (const candidate of candidates) {
          if (closedOnDate(candidate.label)) continue;
          if (editedStops.some((p) => p.label === candidate.label)) continue;
          const point = toPoint(candidate as (typeof swapPool)[number]);
          const trial = editedStops
            .map((p, i) => (i === index ? point : p))
            .filter((p) => !closedOnDate(p.label));
          if (certifyDay(trial)) return point;
        }
        return null;
      },
    });

    if (!result.certified || result.repairs.length === 0) return;
    setEdited(() => [...result.points]);
    const note = describeDayRepair(result.repairs, revealLabel);
    if (note) setIntentFeedback(note);
    trackStudio("studio_composition_changed", {
      phase: "storyboard",
      change: "auto-repair",
      moment_count: result.points.length,
    });
  }, [
    state.phase,
    state.dateExact,
    state.rhythm,
    editedStops,
    revealLegsLoading,
    canProceedToLogistics,
    finalDayGate.bookable,
    selectedAddOnMinutes,
    anchorTourKey,
    momentOptionality,
    swapPool,
    setEdited,
    revealLabel,
    judgeOperational,
    state.pickup,
  ]);





  // When the booking gate is closed, say why, truthfully and in one line.
  // Derived from the SAME facts that block it; every state is actionable
  // inside Studio — a missing practical fact is never "needs a human".
  const reserveBlockedReason: string | null = canReserve
    ? null
    : editedStops.length < REFINE_MIN_STOPS
      ? `A day needs at least ${REFINE_MIN_STOPS} moments — add one to continue.`
      : closedMomentConflict
        ? closedMomentConflict
        : !revealValidation.ok
          ? "We're still grounding this day in real tour details."
          : revealLegsLoading
            ? "Checking real driving times…"
            : !operationalGate.proven
              ? "We're confirming the driving for this exact route…"
              : pickupDoorToDoorConflict
                ? pickupDoorToDoorConflict
                : !finalDayGate.fit.evaluable
                  ? "Studio is finishing the verified timing for this day."
                  : "Studio is preparing this day for instant checkout.";



  // Canvas → YOUR DAY continuity. Same derived model, same media identities,
  // matched on STRUCTURAL identity from the CURRENT authored route.
  const yourDayVisuals = useMemo(
    () =>
      resolveYourDayVisuals(
        canvasModel ?? null,
        editedStops.map((s) => ({
          label: s.label,
          stopId: s.inventoryStopId ?? null,
          blueprintStopId: s.blueprintStopId ?? null,
        })),
      ),
    [canvasModel, editedStops],
  );


  // Story themes — derived from the user's choices, used in hero subhead
  // and the "heart of the day" chapter. No invented facts.
  const name = state.firstName?.trim() || null;
  const themeBits: string[] = [];
  if (state.interests.includes("wine") || state.feeling === "wine-food") themeBits.push("wine");
  if (state.interests.includes("coast") || state.feeling === "coastal") themeBits.push("coast");
  if (state.interests.includes("heritage") || state.feeling === "culture")
    themeBits.push("heritage");
  if (state.interests.includes("gastronomy")) themeBits.push("local table");
  if (state.feeling === "romance") themeBits.push("quiet moments");
  const paceBit =
    state.rhythm === "slow"
      ? "a slower rhythm"
      : state.rhythm === "immersive"
        ? "an unhurried arc"
        : state.rhythm === "full"
          ? "a richer arc"
          : "a thoughtful rhythm";

  // ---------- Phase 6E: Signature Story copy ----------
  const yourDayEditorialTitle = (() => {
    const region = skeletonTour?.region?.trim() || null;
    const themes = themeBits.slice(0, 2);
    if (region && themes.length >= 1) return `${region}, through ${themes.join(" and ")}.`;
    if (region) return `A private ${region} day.`;
    return "One private day, in order.";
  })();

  const heroLead = name ? `${name}, this is your Signature.` : "This is your Signature.";
  const heroThemes = themeBits.slice(0, 3);
  const regionName = skeletonTour?.region?.trim() || null;
  const regionPhrase = regionName ? `A private ${regionName} day` : `A private day`;
  const heroSub =
    heroThemes.length >= 2
      ? `${regionPhrase}, shaped around ${heroThemes.slice(0, -1).join(", ")} and ${heroThemes[heroThemes.length - 1]}, held inside ${paceBit}.`
      : heroThemes.length === 1
        ? `${regionPhrase}, shaped around ${heroThemes[0]}, held inside ${paceBit}.`
        : `${regionPhrase}, shaped from your own choices rather than a template.`;
  const heroPickupNamed = !!pickupCity && pickupCity !== "your chosen starting point";
  const heroOrigin = heroPickupNamed
    ? `Composed privately for ${name ?? "you"} — one route, one rhythm, beginning and ending in ${pickupCity}.`
    : `Composed privately for ${name ?? "you"} — one route, one rhythm, shaped only around the day you described.`;

  // Story of the day — generated only from real composed route points.
  const cleanLabel = (s: string) => s.split(/[—–-]/)[0].split(",")[0].trim();
  // A catalog winery name is an assignment candidate, not a confirmed
  // supplier, so traveller-facing surfaces show a generic winery label.
  const wineryDisplayLabels = revealDisplayLabels;
  const displayLabel = (label: string) => {
    const generic = studioDisplayLabel(label, wineryDisplayLabels);
    return generic === label ? cleanLabel(label) : generic;
  };
  const firstStop = editedStops[0] ? displayLabel(editedStops[0].label) : null;
  const lastStop =
    editedStops.length > 1 ? displayLabel(editedStops[editedStops.length - 1].label) : null;
  const middleStop =
    editedStops.length >= 3
      ? displayLabel(editedStops[Math.floor(editedStops.length / 2)].label)
      : null;

  // Pass 2B — one generic-label map covering BOTH the authored route and the
  // swap pool, so a supplier name cannot leak through a candidate either.
  const authorDisplayLabels = buildWineryDisplayLabels([
    ...editedStops.map((p) => ({ label: p.label })),
    ...swapPool.map((c) => ({ label: c.label })),
  ]);
  const authorLabel = (label: string) => studioDisplayLabel(label, authorDisplayLabels);
  const authorText = (text: string) => genericiseWineryText(text, authorDisplayLabels);
  // Guests must be able to tell alternatives apart: drop any candidate whose
  // visible name (accent/case-folded) matches a moment already in the day or
  // an earlier alternative — same place under another catalogue spelling.
  const swapPoolPublic = dedupePublicSwapPool(
    editedStops.map((s) => authorLabel(s.label)),
    swapPool.map((c) => ({
      id: c.label,
      label: authorLabel(c.label),
      story: authorText(c.story ?? ""),
    })),
  );

  const hasNamedPickup = !!pickupCity && pickupCity !== "your chosen starting point";
  const regionForStory = skeletonTour?.region?.trim() || null;
  const towardRegion = regionForStory ? ` toward ${regionForStory}` : "";
  const opening = firstStop
    ? hasNamedPickup
      ? `The day begins from ${pickupCity}, easing${towardRegion} until ${firstStop} sets the tone — quietly, the way a private day should open.`
      : `The day begins quietly, easing${towardRegion} until ${firstStop} sets the tone.`
    : hasNamedPickup
      ? `The day begins from ${pickupCity}, easing${towardRegion} at the pace you asked for.`
      : `The day begins quietly, at the pace you asked for.`;

  // Grammar-safe list joiner ("a", "a and b", "a, b and c").
  const joinList = (items: string[]): string => {
    if (items.length === 0) return "";
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  };
  const themeList = themeBits.slice(0, 3);
  const heartSubject = themeList.length
    ? `${joinList(themeList).charAt(0).toUpperCase()}${joinList(themeList).slice(1)}`
    : "Real Portuguese moments";
  const heartVerb = themeList.length === 1 ? "sits" : "sit";
  const heartTail =
    state.rhythm === "slow" || state.rhythm === "immersive"
      ? ", with space between each moment rather than a rushed checklist"
      : state.rhythm === "full"
        ? ", with each chapter given room to be felt before the next"
        : ", held in a rhythm that moves without rushing";
  const heartMiddle =
    middleStop && middleStop !== firstStop && middleStop !== lastStop
      ? ` ${middleStop} sits at the center, anchoring the day.`
      : "";
  const heart = `${heartSubject} ${heartVerb} at the heart of the day${heartTail}.${heartMiddle}`;

  const closingPlace = lastStop && lastStop !== firstStop ? ` near ${lastStop}` : "";
  const closingReturn = hasNamedPickup ? `, before turning back toward ${pickupCity}` : "";
  const closing =
    state.rhythm === "slow" || state.rhythm === "immersive"
      ? `The final stretch keeps the day close${closingPlace}, ending with room to breathe${closingReturn}.`
      : state.rhythm === "full"
        ? `The final stretch holds one last chapter${closingPlace}, then turns gently${closingReturn}.`
        : `The final stretch settles${closingPlace}, leaving time to land${closingReturn}.`;

  const storyChapters = [
    { eyebrow: "Opening", body: opening },
    { eyebrow: "The heart of the day", body: heart },
    { eyebrow: "Closing note", body: closing },
  ];

  // Signature DNA — small set of chips derived from selected state.
  const dnaChips: string[] = [];
  const feelingLabel = getOptionLabel(FEELINGS, state.feeling);
  if (feelingLabel) dnaChips.push(feelingLabel);
  const companionsLabel = getOptionLabel(COMPANIONS, state.companions);
  if (companionsLabel) dnaChips.push(companionsLabel);
  for (const id of state.interests.slice(0, 3)) {
    const l = getOptionLabel(INTERESTS, id);
    if (l) dnaChips.push(l);
  }
  const rhythmLabel = getOptionLabel(RHYTHMS, state.rhythm);
  if (rhythmLabel) dnaChips.push(rhythmLabel);
  if (state.investment) {
    const invLabel = getOptionLabel(INVESTMENT_TIERS, state.investment);
    if (invLabel) dnaChips.push(invLabel);
  }
  if (pickupCity && state.pickup && state.pickup !== "other") {
    dnaChips.push(`From ${pickupCity}`);
  }

  // ---------- Daypart timeline ----------
  // Pure labels derived from stop count + rhythm — no invented facts.
  const dayparts: string[] = (() => {
    const n = editedStops.length;
    if (n <= 2) return ["Morning", "Late afternoon"];
    if (n === 3) return ["Morning", "Midday", "Late afternoon"];
    if (n === 4) return ["Morning", "Midday", "Afternoon", "Sunset"];
    return ["Morning", "Midday", "Afternoon", "Sunset", "Evening"];
  })();

  // Hard guard: if the resolved Signature is incomplete, render a safe
  // fallback instead of the cinematic reveal. No invented stops / photos.
  if (!revealValidation.ok) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="This day needs one more adjustment"
        data-testid="studio-v3-reveal-fallback"
        data-missing={revealValidation.missing.join(",")}
        className="relative w-full max-w-[560px] px-5 pb-12 pt-10 text-center"
      >
        <BackLink onClick={onBack} />
        <p
          className="mt-6 text-[11px] uppercase tracking-[0.28em] font-bold"
          style={{ color: "var(--gold)" }}
        >
          — YES Studio
        </p>
        <h2
          className="mt-3 text-[1.55rem] sm:text-[1.8rem] font-semibold leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          This day needs one more adjustment.
        </h2>
        <p
          className="mt-4 text-[14px] leading-[1.6]"
          style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
        >
          Studio is resolving this against verified, bookable tour inventory. Your answers are kept.
        </p>
        <div className="mt-7 flex flex-col items-center gap-3">
          <CtaButton onClick={onRefine} variant="primary">
            Build my bookable day
          </CtaButton>
          <button
            type="button"
            onClick={onBack}
            className="text-[11px] uppercase tracking-[0.24em] font-semibold underline-offset-4 hover:underline"
            style={{ color: "color-mix(in oklab, var(--charcoal) 65%, transparent)" }}
          >
            Adjust my answers
          </button>
        </div>
      </div>
    );
  }

  // Product-flow contract (canonical — see docs/studio-north-star.md):
  //   storyboard   → "Your Day" (this component): the UNIFIED surface that
  //                  owns edit moments + add-ons AND its inline story/reveal
  //                  chapter, with the single Living Canvas as the live
  //                  manifestation. `map` and `confirmation` are legacy
  //                  hydration aliases canonicalized to storyboard — they are
  //                  NOT separate live phases.
  // Testid `studio-v3-reveal` is preserved for backward compatibility;
  // `data-studio-v3-screen="refine"` is the stable product-level hook.

  return (
    <div
      className="relative w-full max-w-[640px] px-5 pb-12"
      data-testid="studio-v3-reveal"
      data-studio-v3-screen="refine"
      data-reveal-region={skeletonTour?.region ?? ""}
      data-reveal-tour={skeletonTour?.id ?? ""}
      data-reveal-stops={editedStops.length}
      data-destination-intent={state.destinationIntent ?? ""}
      style={{ animation: "studioV3RiseIn 620ms ease-out both" }}
    >
      {/* ---------- Fase 4 — Cinematic 3-beat composing reveal ---------- */}
      {composing ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Composing your Signature"
          data-testid="studio-v3-compose-overlay"
          data-beat={composeBeat}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center"
          style={{ background: "var(--ivory)" }}
        >
          {/* Beat 1 — hero photo of the resolved Signature, fades in. */}
          {skeletonTour?.img ? (
            <div
              className="relative w-full max-w-[460px] overflow-hidden rounded-[4px]"
              style={{
                aspectRatio: "16 / 11",
                boxShadow: "0 24px 60px -28px rgba(0,0,0,0.45)",
                opacity: composeBeat >= 1 ? 1 : 0,
                transform: composeBeat >= 1 ? "scale(1)" : "scale(1.03)",
                transition: "opacity 900ms ease-out, transform 1400ms ease-out",
              }}
            >
              <img
                src={skeletonTour.img}
                alt={skeletonTour.title ? `${skeletonTour.title} — the Signature day you selected` : "The Signature day you selected"}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ filter: "saturate(0.92) contrast(1.02)" }}
              />
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.32) 100%)",
                }}
              />
              <p
                className="absolute left-4 bottom-3 text-[11px] uppercase tracking-[0.3em] font-semibold"
                style={{ color: "color-mix(in oklab, var(--ivory) 92%, transparent)" }}
              >
                <span style={{ color: "var(--gold)" }}>—</span> Composing your Signature
              </p>
            </div>
          ) : (
            <p
              className="text-[11px] uppercase tracking-[0.32em] font-semibold"
              style={{ color: "color-mix(in oklab, var(--charcoal) 55%, transparent)" }}
            >
              <span style={{ color: "var(--gold)" }}>—</span> Composing your Signature
            </p>
          )}

          {/* Beat 2 — italic "why it fits" line. */}
          <p
            className="mt-6 text-[19px] sm:text-[23px] leading-[1.3] italic max-w-[420px] [text-wrap:pretty]"
            style={{
              fontFamily: "var(--font-serif)",
              color: "color-mix(in oklab, var(--charcoal) 86%, transparent)",
              opacity: composeBeat >= 2 ? 1 : 0,
              transform: composeBeat >= 2 ? "translateY(0)" : "translateY(10px)",
              transition: "opacity 700ms ease-out, transform 700ms ease-out",
            }}
          >
            {name ? `${name}, ` : ""}one route, one rhythm — shaped only around the day you
            described.
          </p>

          {/* Beat 3 — trust whisper. */}
          <p
            className="mt-5 text-[11px] uppercase tracking-[0.28em] font-semibold"
            style={{
              color: "color-mix(in oklab, var(--teal) 78%, transparent)",
              opacity: composeBeat >= 3 ? 1 : 0,
              transform: composeBeat >= 3 ? "translateY(0)" : "translateY(6px)",
              transition: "opacity 600ms ease-out, transform 600ms ease-out",
            }}
          >
            {INSTANT_CONFIRMATION}
          </p>

          <span
            aria-hidden
            className="mt-6 inline-block h-px w-12"
            style={{ background: "color-mix(in oklab, var(--gold) 70%, transparent)" }}
          />
        </div>
      ) : null}

      <BackLink onClick={onBack} />
      {/* A real exit to the operational preflight, not just the previous
          editorial beat. This lets guests correct date, party and pickup
          after the unified Your Day reveal, before any payment. */}
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onRefine}
          data-testid="studio-v3-edit-operational"
          className="min-h-[44px] px-2 text-[12px] font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--teal)]"
          style={{ color: "var(--teal)" }}
        >
          Edit date, guests &amp; pickup
        </button>
      </div>

      {/* ---------- 1. Header — same `Your Day` framing as the map beat ----------
        Refine is not a new wizard step; it is the same surface, now editable.
        Shared eyebrow + title treatment via YourDayFrame. */}
      <YourDayFrame
        className="pt-10"
        title={
          <span data-testid="studio-v3-signature-hero">
            {name ? `${name}\u2019s day.` : "Your day."}
            {" "}<br />
            <span className="italic" style={{ color: "var(--teal)" }}>
              {yourDayEditorialTitle}
            </span>
          </span>
        }
      />

      {/* FINAL CLOSURE — the principal visual is the SAME media identity the
          Living Canvas already resolved. Nothing is re-resolved for the end. */}
      {yourDayVisuals.backdrop ? (
        <figure
          data-testid="studio-v3-your-day-hero-media"
          className="mt-6 mx-auto w-full max-w-[560px] lg:max-w-[860px] overflow-hidden rounded-[10px] px-0"
        >
          <img
            src={yourDayVisuals.backdrop.src}
            alt={publicSafeText(yourDayVisuals.backdrop.alt, "A Portuguese landscape")}
            data-media-id={yourDayVisuals.backdrop.id}
            loading="lazy"
            decoding="async"
            className="h-[190px] w-full object-cover sm:h-[280px]"
          />
        </figure>
      ) : null}

      {/* ---------- Unified "Your Signature" card (map · story · edit · DNA · price · add-ons) ----------
        Mobile-first ≤560px column. Desktop widens to give journey copy real
        breathing room (fixes the word-by-word wrap Refine users saw on
        laptop widths). Inner children remain capped at 520px so the
        editorial rhythm stays intentional. */}
      <section
        data-testid="studio-v3-signature-card"
        className="mt-8 mx-auto w-full max-w-[560px] lg:max-w-[860px] xl:max-w-[960px] rounded-[14px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10"
        style={{
          background: "color-mix(in oklab, var(--ivory) 92%, transparent)",
          border: "1px solid color-mix(in oklab, var(--charcoal) 10%, transparent)",
          boxShadow: "0 24px 60px -36px rgba(0,0,0,0.25)",
        }}
      >
        {/* ---------- 2. Truthful route surface (map OR timeline) ----------
            P8 hardening: the unified Your Day only claims a map when every
            kept moment holds a real, coherent coordinate. Otherwise the same
            moments read as the editorial timeline. One map instance only, and
            no driven route line unless real routed geometry exists. */}
        {editedStops.length > 0 ? (
          <UnifiedYourDayRoute
            testId="studio-v3-unified-route"
            moments={unifiedRouteMoments}
            className="mt-8 mx-auto w-full max-w-[520px]"
            mapSlot={
              <div data-testid="studio-v3-reveal-map">
                <RevealRouteMap
                  editedStops={editedStops}
                  resolved={resolved}
                  skeletonTour={skeletonTour ?? null}
                  statePickup={state.pickup}
                  revealedStops={revealedStops}
                  showRoute={false}
                  displayLabels={revealDisplayLabels}

                />
              </div>
            }
          />
        ) : null}

        {editedStops.length > 0 &&
        (yourDayVisuals.byId.size > 0 || yourDayVisuals.byLabel.size > 0) ? (
          <ul
            data-testid="studio-v3-your-day-moment-media"
            className="mx-auto mt-4 flex w-full max-w-[520px] gap-2 overflow-x-auto pb-1"
          >
            {editedStops.map((s, i) => {
              const media = yourDayMediaFor(yourDayVisuals, {
                label: s.label,
                stopId: s.inventoryStopId ?? null,
                blueprintStopId: s.blueprintStopId ?? null,
              });
              if (!media) return null;
              return (
                <li key={`${s.label}-media-${i}`} className="shrink-0">
                  <img
                    src={media.src}
                    alt={publicMomentAltText(s.label, media.alt)}
                    data-media-id={media.id}
                    data-moment-label={studioDisplayLabel(s.label, revealDisplayLabels)}
                    loading="lazy"
                    decoding="async"
                    style={media.focal ? { objectPosition: media.focal } : undefined}
                    className="h-[56px] w-[76px] rounded-[3px] object-cover"
                  />
                </li>
              );
            })}
          </ul>
        ) : null}

        {editedStops.length > 0 ? (
          <div className="mx-auto w-full max-w-[520px]">
            {/* Numbered legend — full names live here so the map stays clean
              and labels never overlap at 393px mobile. */}


            {/* Numbered legend — full names live here so the map stays clean
              and labels never overlap at 393px mobile. */}
            <ol
              className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-1"
              aria-label="Route stops in order"
            >
              {editedStops.map((s, i) => {
                const visible = i < revealedStops;
                return (
                  <li
                    key={`${s.label}-${i}`}
                    className="inline-flex items-center gap-1.5 motion-reduce:!opacity-100 motion-reduce:!translate-y-0"
                    style={{
                      opacity: visible ? 1 : 0,
                      transform: visible ? "translateY(0)" : "translateY(4px)",
                      transition: "opacity 360ms ease-out, transform 360ms ease-out",
                    }}
                  >
                    <span
                      aria-hidden
                      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                      style={{
                        background: "color-mix(in oklab, var(--gold) 28%, transparent)",
                        color: "var(--charcoal)",
                      }}
                    >
                      {i + 1}
                    </span>
                    <span
                      className="text-[11.5px] leading-[1.3] font-semibold"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "color-mix(in oklab, var(--charcoal) 78%, transparent)",
                      }}
                    >
                      {displayLabel(s.label)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}

        {/* ---------- 3. The story of the day (P8 unified surface) ----------
            One lightweight editorial chapter, directly after the ordered
            moments, before any control. Never repeats Director's Read. */}
        {storySlot ? (
          <div data-testid="studio-v3-your-day-story" className="mx-auto mt-8 max-w-[560px]">
            {storySlot}
          </div>
        ) : null}

        {/* Phase C: composer rationale is now merged inline into each stop row
            below (no separate panel). Flag still gates the inline rendering. */}

        {/* ---------- Stops list (editable) ---------- */}

        {editedStops.length > 0 ? (
          <div
            data-testid="studio-v3-stops-editor"
            className="mt-8 sm:mt-10 max-w-[520px] mx-auto px-0 sm:px-1"
          >
            <p
              className="text-center text-[13px] font-medium mb-4 sm:mb-5"
              style={{
                fontFamily: "var(--font-editorial)",
                color: "var(--charcoal)",
              }}
            >
              Your stops
            </p>

            {/* Contextual refine intents — rendered only when the engine can
                really execute them on this day. No decorative chips. */}
            {refineIntents.length > 0 ? (
              <div data-testid="studio-v3-refine-intents" className="mb-4 sm:mb-5">
                <p
                  className="text-center text-[11px] uppercase tracking-[0.24em] font-semibold mb-2.5"
                  style={{ color: "color-mix(in oklab, var(--charcoal) 55%, transparent)" }}
                >
                  Shift the mood
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {refineIntents.map((intent) => (
                    <button
                      key={intent.id}
                      type="button"
                      data-refine-intent={intent.id}
                      onClick={() => applyRefineIntent(intent)}
                      title={intent.detail}
                      aria-label={`${intent.label} — ${intent.detail}`}
                      className="min-h-[44px] rounded-full px-4 py-2 text-[12px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                      style={{
                        border: "1px solid color-mix(in oklab, var(--gold) 55%, transparent)",
                        color: "var(--charcoal)",
                        background: "transparent",
                      }}
                    >
                      {intent.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Discreet feedback of the last real change + single-step undo. */}
            {intentFeedback ? (
              <div
                data-testid="studio-v3-refine-feedback"
                role="status"
                aria-live="polite"
                className="mb-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[12px]"
                style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
              >
                <span
                  data-testid="studio-v3-refine-delta"
                  style={{ fontFamily: "var(--font-editorial)" }}
                >
                  {authorText(intentFeedback)}
                </span>
                {undoSnapshot ? (
                  <button
                    type="button"
                    onClick={undoRefine}
                    data-testid="studio-v3-refine-undo"
                    className="min-h-[44px] px-2 text-[11px] uppercase tracking-[0.22em] font-semibold underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                    style={{ color: "var(--teal)" }}
                  >
                    Undo
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* Pass 2B — refinement lives INSIDE Your Day, through the shared
                RefineAccordion + RefineStopCard pair. One authority: the
                same authored route feeds list, timeline and map. */}
            <RefineAccordion
              open={refineOpen}
              onOpenChange={setRefineOpen}
              count={editedStops.length}
            >
              <ol className="space-y-3 sm:space-y-3">
                {editedStops.map((s, i) => (
                  <RefineStopCard
                    key={`${s.label}-${i}`}
                    testId="studio-v3-stop-row"
                    index={i}
                    total={editedStops.length}
                    label={authorLabel(s.label)}
                    story={s.story ? authorText(s.story) : undefined}
                    reason={
                      /* Pass 2B hardening: derived from the CURRENT stop
                         identity only. The former `composerRationales[i]`
                         fallback was positional and became untruthful after
                         a move/swap/remove. No reason is better than a
                         reason attached to the wrong moment. */
                      resolveMomentReason(s.label, {
                        interests: state.interests,
                        feeling: state.feeling,
                      })
                    }
                    minStops={REFINE_MIN_STOPS}
                    removable={momentOptionality[i]?.removable ?? false}
                    canSwap={swapPoolPublic.length > 0}
                    swapPool={swapPoolPublic}
                    swapOpen={swapOpenIdx === i}
                    onToggleSwap={() => setSwapOpenIdx(swapOpenIdx === i ? null : i)}
                    onMoveEarlier={() => {
                      emitTasteSignal({ type: "reorder", stopKey: s.label });
                      applyAuthoredChange("earlier", applyGesture(editedStops, i, "earlier"));
                    }}
                    onMoveLater={() => {
                      emitTasteSignal({ type: "reorder", stopKey: s.label });
                      applyAuthoredChange("later", applyGesture(editedStops, i, "later"));
                    }}
                    onRemove={() => {
                      // Fail closed: only a proven-optional moment may leave.
                      if (!momentOptionality[i]?.removable) return;
                      emitTasteSignal({
                        type: "remove",
                        stopKey: s.label,
                        priorities: prioritiesForStopName(s.label),
                      });
                      applyAuthoredChange(
                        "remove",
                        applyGesture(editedStops, i, "remove", { minStops: REFINE_MIN_STOPS }),
                      );
                      trackStudio("moment_removed", {
                        phase: "storyboard",
                        via: "card",
                        stops: editedStops.length - 1,
                      });
                    }}
                    onPickSwap={(cand) => {
                      const canonical = swapPool.find((c) => c.label === cand.id);
                      if (!canonical) return;
                      // FINAL CERTIFICATION — a swap must be proven against
                      // the day it would create at THIS position, not against
                      // the pool as a whole. Unproven ⇒ refused.
                      const swapFit = evaluateCandidateFit(
                        fitDayInput,
                        {
                          label: canonical.label,
                          lat: canonical.lat ?? null,
                          lng: canonical.lng ?? null,
                          durationMinutes: canonical.durationMinutes ?? null,
                          durationSource: canonical.durationSource ?? null,
                          stopId:
                            canonical.inventoryStopId ?? canonical.blueprintStopId ?? null,
                        },
                        { replaceAt: i },
                      );
                      if (!swapFit.fits) return;

                      emitTasteSignal({
                        type: "swap",
                        fromKey: s.label,
                        toKey: canonical.label,
                        toPriorities: canonical.priorities,
                      });
                      applyAuthoredChange(
                        "swap",
                        applyGesture(editedStops, i, "swap", {
                          replacement: {
                            label: canonical.label,
                            story: canonical.story,
                            inventoryStopId: canonical.inventoryStopId ?? null,
                            blueprintStopId: canonical.blueprintStopId ?? null,
                            image: canonical.image ?? null,
                            focal: canonical.focal ?? null,
                            lat: canonical.lat ?? null,
                            lng: canonical.lng ?? null,
                            durationMinutes: canonical.durationMinutes ?? null,
                            durationSource: canonical.durationSource ?? null,
                          },
                        }),
                      );
                      setSwapOpenIdx(null);
                      trackStudio("moment_swapped", {
                        phase: "storyboard",
                        via: "card",
                        source: canonical.source,
                      });
                    }}
                  />
                ))}
              </ol>
            </RefineAccordion>

            {/* Add a moment — capped by rhythm; pool stays inside the same Signature. */}
            {canAddMoment ? (
              <div data-testid="studio-v3-add-moment" className="mt-4">
                <button
                  type="button"
                  onClick={() => setAddOpen((v) => !v)}
                  aria-expanded={addOpen}
                  className="w-full rounded-[8px] px-3 py-2.5 text-[12.5px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                  style={{
                    border: "1px dashed color-mix(in oklab, var(--gold) 55%, transparent)",
                    color: "var(--charcoal)",
                    background: "transparent",
                  }}
                >
                  {addOpen ? "Close" : "+ Add one more moment"}
                </button>
                {addOpen ? (
                  <p
                    className="mt-2 text-center text-[11.5px] leading-[1.5]"
                    style={{ color: "color-mix(in oklab, var(--charcoal) 58%, transparent)" }}
                  >
                    Choose a moment that still fits the day's rhythm.
                  </p>
                ) : null}
                {addOpen ? (
                  <ul
                    data-testid="studio-v3-add-pool"
                    className="mt-2 space-y-1 rounded-[8px] p-2"
                    style={{
                      background: "color-mix(in oklab, var(--sand) 35%, transparent)",
                      border: "1px solid color-mix(in oklab, var(--charcoal) 10%, transparent)",
                    }}
                  >
                    {addablePool.slice(0, 6).map((cand) => (
                      <li key={cand.label}>
                        <button
                          type="button"
                          onClick={() => {
                            setEdited((prev) => [
                              ...prev,
                              {
                                label: cand.label,
                                story: cand.story,
                                inventoryStopId: cand.inventoryStopId ?? null,
                                blueprintStopId: cand.blueprintStopId ?? null,
                                image: cand.image ?? null,
                                focal: cand.focal ?? null,
                                lat: cand.lat ?? null,
                                lng: cand.lng ?? null,
                                // Real duration + provenance travel with the
                                // moment when the source already owns them.
                                durationMinutes: cand.durationMinutes ?? null,
                                durationSource: cand.durationSource ?? null,
                              },
                            ]);
                            setAddOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-[6px] text-[12.5px] leading-[1.4] hover:bg-[color:var(--ivory)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                          style={{ color: "var(--charcoal)" }}
                        >
                          <span className="font-semibold">+ {authorLabel(cand.label)}</span>
                          {cand.story ? (
                            <span
                              className="block text-[11.5px]"
                              style={{
                                color: "color-mix(in oklab, var(--charcoal) 60%, transparent)",
                              }}
                            >
                              {authorText(cand.story)}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : swapPool.length > 0 ? (
              <p
                className="mt-3 text-center text-[12px] leading-[1.5]"
                style={{
                  color: "color-mix(in oklab, var(--charcoal) 60%, transparent)",
                }}
              >
                The day is full as it stands. Swap a moment instead of adding one.
              </p>
            ) : null}

            {state.editedRoutePoints ? (
              <div className="mt-3 flex items-center justify-between gap-3 text-[11px] uppercase tracking-[0.22em] font-semibold">
                <span
                  style={{
                    color: "color-mix(in oklab, var(--charcoal) 55%, transparent)",
                  }}
                >
                  <span style={{ color: "var(--gold)" }}>—</span> Edited by you
                </span>
                <button
                  type="button"
                  onClick={() => onStateChange((s) => ({ ...s, editedRoutePoints: null }))}
                  className="px-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                  style={{ color: "var(--charcoal)" }}
                >
                  Reset to suggested
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Signature DNA + Shaping direction removed on Refine — decorative
            content belongs to the final reveal, not the decision page. */}

        {/* Living Atlas intelligence — the grounded reasoning that biased the
            Signature choice, shown after the traveler has seen and shaped the
            day, immediately before the first price surface (P9). */}
        <WhyRouteWorks
          reasons={resolved.livingAtlasReasons ?? []}
          testId="studio-v3-travel-file-reasons"
          className="mx-auto mt-8 max-w-[520px]"
        />

        {/* ---------- Add-ons + Total (SignaturePriceCard refine variant) ---------- */}
        <SignaturePriceCard
          variant="refine"
          // PASS 5 — add-ons are priced from the SAME approved runtime tier-8
          // anchor the Stripe function uses. Missing row => no numeric add-on.
          addOnAnchorEur={resolveStudioAddOnAnchorEur(skeletonTour?.id ?? null, tourPriceTiers)}
          tour={skeletonTour ?? null}

          stopCount={editedStops.length}
          dateExact={safeDate.dateExact}
          onSecure={onSecure}
          onRefine={onRefine}
          journeyTitle={state.journeyTitle}
          guests={state.guests}
          partyConfirmed={state.guests != null}
          adults={state.adults ?? null}
          minorAges={state.minorAges ?? []}
          included={composedDayInclusions({
            verified: skeletonTour?.id ? getTourContent(skeletonTour.id).included : [],
            stopLabels: editedStops.map((p) => p.label),
            dates: [safeDate.dateExact],
          })}
          showAddOns={true}
          selectedAddOnIds={selectedAddOnIds}
          onAddOnsChange={onAddOnsChange}
          resolvedPerPaxEur={resolvedPerPaxEur}
          resolvedTotalEur={resolvedTotalEur}
          resolvedBaseTotalEur={resolvedBaseTotalEur}
          resolvedAddOnsTotalEur={resolvedAddOnsTotalEur}
          resolvedComposableTotalEur={resolvedComposableTotalEur}
          remainingMinutes={
            revealLegsLoading
              ? null
              : canonicalBaseFit.evaluable
                ? // BASE route remaining minutes, BEFORE selected add-ons —
                  // the card's own cumulative add-on budget subtracts those.
                  canonicalBaseFit.remainingMin
                : summarizeDay({
                    stops: editedStops.map((p) => {
                      const ep = p as {
                        label: string;
                        story: string;
                        lat?: number | null;
                        lng?: number | null;
                      };
                      return {
                        label: ep.label,
                        lat: ep.lat ?? null,
                        lng: ep.lng ?? null,
                        kind: inferKind(ep.label),
                      };
                    }),
                    drivesMin: revealLegMinutes ?? undefined,
                    region: skeletonTour?.region ?? null,
                  }).remainingMin
          }
          itineraryStops={editedStops.map((p) => revealLabel((p as { label: string }).label))}
          dwellHours={(() => {
            if (revealLegsLoading) return null;
            // Same canonical base-route total the remaining time comes from.
            const totalMin = canonicalBaseFit.evaluable
              ? canonicalBaseFit.totalMin
              : (summarizeDay({
                  stops: editedStops.map((p) => {
                    const ep = p as {
                      label: string;
                      story: string;
                      lat?: number | null;
                      lng?: number | null;
                    };
                    return {
                      label: ep.label,
                      lat: ep.lat ?? null,
                      lng: ep.lng ?? null,
                      kind: inferKind(ep.label),
                    };
                  }),
                  drivesMin: revealLegMinutes ?? undefined,
                  region: skeletonTour?.region ?? null,
                }).totalMin ?? 0);
            return totalMin > 0 ? Math.round((totalMin / 60) * 10) / 10 : null;
          })()}

          onGuestsChange={(n) =>
            onStateChange((s) => ({
              ...s,
              guests: Math.min(12, Math.max(1, Math.round(n))),
              guestsInferred: false,
            }))
          }
        />
      </section>
      {/* ---------- /Unified "Your Signature" card ---------- */}

      {/* ---------- CTA stack — Continue + Save my signature ---------- */}
      <div ref={ctaStackRef} className="mt-10 sm:mt-12 flex flex-col items-center gap-4">
        {pending ? (
          <BookingCtaSkeleton className="w-full max-w-[380px]" />
        ) : (
          <CtaButton
            type="button"
            onClick={() => {
              if (!canReserve) return;
              onSecure();
            }}
            variant="primary"
            size="md"
            className="w-full max-w-[380px]"
            aria-label={CTA_MAKE_IT_REAL}
            data-testid="studio-v3-handoff-primary"
            data-reserve-blocked={!canReserve}
            data-day-certified={canReserve ? "true" : "false"}
            // Machine-readable cause of a closed gate, for regression tests.
            data-reserve-gate={[
              canProceedToLogistics
                ? "structure:ok"
                : editedStops.length < REFINE_MIN_STOPS
                  ? "structure:too-few"
                  : !revealValidation.ok
                    ? "structure:unvalidated"
                    : dayHardRejected
                      ? "structure:rejected"
                      : "structure:closed-moment",
              finalDayGate.bookable ? "time:ok" : `time:${finalDayGate.fit.evaluable ? "over" : "not-evaluable"}`,
              frozenDayAllowsCheckout(frozenDayDoorToDoor) ? "door:ok" : "door:blocked",
            ].join(",")}
            disabled={!canReserve}
          >
            {CTA_MAKE_IT_REAL}
          </CtaButton>
        )}

        {!canReserve && reserveBlockedReason ? (
          <p
            data-testid="studio-v3-reserve-blocked-reason"
            className="max-w-[380px] text-center text-[12.5px] leading-relaxed"
            style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
          >
            {reserveBlockedReason}
          </p>
        ) : null}

        {!canReserve && state.dateExact && suggestedDates.length > 0 ? (
          <div data-testid="studio-v3-other-dates" className="flex w-full max-w-[380px] flex-col items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[color:var(--charcoal)]">
              Try another date
            </p>
            <div className="flex w-full gap-2">
              {suggestedDates.map((iso) => (
                <button
                  key={iso}
                  type="button"
                  data-testid="studio-v3-other-date"
                  onClick={() => {
                    repairedRouteSignature.current = null;
                    onStateChange((s) => ({ ...s, dateExact: iso, dateMode: "exact" }));
                  }}
                  className="min-h-[44px] flex-1 rounded-full border border-[color:var(--charcoal)]/20 px-2 text-[13px] text-[color:var(--charcoal)] transition-colors duration-150 hover:border-[color:var(--teal)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
                >
                  {new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {canReserve ? (
          <button
            type="button"
            onClick={() => setRefineOpen(true)}
            data-testid="studio-v3-your-day-edit"
            className="min-h-[44px] px-3 text-[11px] font-semibold uppercase tracking-[0.22em] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--gold)]"
            style={{ color: "color-mix(in oklab, var(--charcoal) 62%, transparent)" }}
          >
            Refine one detail
          </button>
        ) : null}

        {canReserve ? (
          <StudioDayWhatsApp
            title={journeyTitle ?? "My private Portugal day"}
            stops={editedStops.map((p) => revealLabel(p.label))}
            date={state.dateExact}
            totalEur={resolvedTotalEur ?? null}
          />
        ) : null}
        <SaveSignatureButton state={state} journeyTitle={journeyTitle} />
      </div>

      {/* ---------- Quiet secondary footer — other directions ---------- */}
      {footerSlot ? <div className="mt-12">{footerSlot}</div> : null}

      {/* ---------- Your Day reserve bar — the primary action, always at hand ----------
          Appears only while the surface's own CTA is scrolled out of view
          and the day is reservable. Same gate, same handler, same price —
          no second path, no new booking logic. */}
      {(() => {
        const reserveBarVisible = !composing && !pending && canReserve && !ctaInView;
        const barDateLabel = (() => {
          if (safeDate.dateExact) {
            try {
              // Compact form: the bar has ~140px for facts, so the full
              // "Saturday, 14 November" would truncate the guest count.
              return new Intl.DateTimeFormat("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
              }).format(new Date(safeDate.dateExact + "T00:00:00"));
            } catch {
              return safeDate.dateExact;
            }
          }
          if (state.dateMode === "flexible") return "Flexible date";
          if (state.dateMode === "undecided") return "Date to confirm";
          return null;
        })();
        // Compact party fact for the bar — the full adult/child split stays
        // on the price card and checkout, per the shared formatter rule.
        const barGuestsTotal =
          typeof state.guests === "number" && state.guests > 0
            ? state.guests
            : (state.adults ?? 0) + (state.minorAges?.length ?? 0);
        const barGuestsLabel =
          barGuestsTotal > 0
            ? `${barGuestsTotal} ${barGuestsTotal === 1 ? "guest" : "guests"}`
            : null;
        return (
          <>
            {reserveBarVisible ? <div aria-hidden className="h-20" /> : null}
            <YourDayReserveBar
              totalEur={resolvedTotalEur}
              dateLabel={barDateLabel}
              guestsLabel={barGuestsLabel}
              visible={reserveBarVisible}
              onReserve={() => {
                trackStudio("reserve_bar_cta", { phase: "storyboard" });
                onSecure();
              }}
            />
          </>
        );
      })()}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="pb-4 border-b"
      style={{ borderColor: "color-mix(in oklab, var(--charcoal) 10%, transparent)" }}
    >
      <p
        className="text-[11px] uppercase tracking-[0.26em] font-semibold"
        style={{ color: "var(--gold)" }}
      >
        {label}
      </p>
      <p
        className="mt-1.5 text-[14px] leading-[1.4]"
        style={{ color: "color-mix(in oklab, var(--charcoal) 85%, transparent)" }}
      >
        {value}
      </p>
    </div>
  );
}

/**
 * ReactionOverlay — full-viewport cinematic beat shown between phases.
 * Sits above the next phase (which is already mounted under it) and
 * gracefully dissolves on its own. Inline animation; no styles.css edits.
 */
function ReactionOverlay({
  reaction,
  state,
  onDismiss,
}: {
  reaction: Reaction;
  state: StudioV3State;
  onDismiss: () => void;
}) {
  // Match the cap used in playReaction so the overlay never visually
  // lingers past the moment the underlying phase becomes the focus.
  const rawHold = reaction.holdMs ?? 2400;
  const ceiling =
    reaction.kind === "map-beat"
      ? 2600
      : reaction.kind === "interests" || reaction.kind === "rhythm"
        ? 2200
        : 1400;
  const hold = Math.min(rawHold, ceiling);


  // Surrender pointer events shortly after the beat lands so taps fall through
  // to the next phase already mounted underneath. This fixes the mobile bug
  // where the user sees the next question but the old cinematic overlay still
  // intercepts taps, especially around Guests → Investment.
  const [clickThrough, setClickThrough] = useState(false);
  useEffect(() => {
    setClickThrough(false);
    const t = window.setTimeout(() => setClickThrough(true), Math.min(900, hold * 0.35));
    return () => window.clearTimeout(t);
  }, [hold, reaction]);
  // `pointerEvents: none` on the overlay root is NOT enough: the cinematic
  // beats render their own interactive children (map pins carry
  // `pointer-events-auto`), which keep swallowing taps aimed at the phase
  // already mounted underneath. `inert` neutralises the whole subtree —
  // pointer events, focus and the a11y tree — the moment the beat surrenders.
  const passThroughStyle = clickThrough ? { pointerEvents: "none" as const } : {};
  const inertWhenPassThrough = (clickThrough ? { inert: true } : {}) as { inert?: boolean };

  // Atmosphere beat — Creation Storytelling layer (Phase 1). Renders a
  // full-bleed image wash with a single italic line, no postcard chrome.
  if (reaction.kind === "atmosphere") {
    return (
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Continue"
        {...inertWhenPassThrough}
        key={`${reaction.eyebrow}-${reaction.message}`}
        className="fixed inset-0 z-40 flex items-center justify-center cursor-pointer focus:outline-none"
        style={{
          background: "var(--charcoal)",
          animation: `studioV3ReactionFade ${hold}ms ease-out both`,
          ...passThroughStyle,
        }}
      >
        <AtmosphereBeat
          imageSrc={reaction.bgImage}
          videoSrc={reaction.bgVideo}
          eyebrow={reaction.eyebrow}
          line={reaction.message}
        />
        <ReactionContextFooter line={reaction.contextLine} tone="dark" />
        <style>{`
          @keyframes studioV3ReactionFade {
            0% { opacity: 0; }
            8% { opacity: 1; }
            94% { opacity: 1; }
            100% { opacity: 0; }
          }
        `}</style>
      </button>
    );
  }

  // Map-beat — dark editorial map panel with origin / route / numbered
  // pins. Used between Pickup, Interests and Rhythm choices.
  // NOTE: must NOT be a <button>: <MapBeat> renders interactive pin
  // <button>s inside, and button-in-button is invalid HTML (React
  // hydration error). Use a role="button" div instead.
  if (reaction.kind === "map-beat") {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onDismiss}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onDismiss();
          }
        }}
        aria-label="Continue"
        {...inertWhenPassThrough}
        key={`${reaction.eyebrow}-${reaction.message}`}
        className="fixed inset-0 z-40 flex items-center justify-center cursor-pointer focus:outline-none"
        style={{
          background: "var(--charcoal)",
          animation: `studioV3ReactionFade ${hold}ms ease-out both`,
          ...passThroughStyle,
        }}
      >
        <MapBeat
          mode={reaction.mapMode ?? "origin"}
          originLabel={reaction.originLabel}
          routeLabels={reaction.routeLabels}
          regionKey={reaction.regionKey ?? null}
          originCoord={reaction.originCoord ?? null}
          rhythm={reaction.rhythmBucket ?? null}
          eyebrow={reaction.eyebrow}
          line={reaction.message}
        />
        <ReactionContextFooter line={reaction.contextLine} tone="dark" />

        <style>{`
          @keyframes studioV3ReactionFade {
            0% { opacity: 0; }
            8% { opacity: 1; }
            94% { opacity: 1; }
            100% { opacity: 0; }
          }
        `}</style>
      </div>
    );
  }

  // Per-kind soft "postcard" gradient using brand tokens only.
  // No external imagery: warm scenic washes drawn from --ivory / --sand /
  // --gold-soft / --teal-2. Acts as the visual layer behind/above the copy.
  // Region-aware pickup wash — Sintra leans forest-teal, Arrábida coastal,
  // Alentejo warm gold/sand, Comporta soft sand. Still token-only, no stock.
  const pickupBgByRegion: Record<string, string> = {
    "sintra-cascais":
      "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 90%, transparent) 0%, color-mix(in oklab, var(--teal-2, var(--teal)) 22%, transparent) 100%)",
    "arrabida-setubal":
      "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 90%, transparent) 0%, color-mix(in oklab, var(--teal) 18%, transparent) 60%, color-mix(in oklab, var(--gold-soft, var(--gold)) 22%, transparent) 100%)",
    alentejo:
      "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 90%, transparent) 0%, color-mix(in oklab, var(--gold-soft, var(--gold)) 30%, transparent) 55%, color-mix(in oklab, var(--sand) 68%, transparent) 100%)",
    "comporta-troia":
      "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 92%, transparent) 0%, color-mix(in oklab, var(--sand) 72%, transparent) 60%, color-mix(in oklab, var(--gold-soft, var(--gold)) 22%, transparent) 100%)",
    lisbon:
      "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 92%, transparent) 0%, color-mix(in oklab, var(--teal-2, var(--teal)) 18%, transparent) 100%)",
  };
  const postcardBg =
    reaction.kind === "feeling"
      ? "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 88%, transparent) 0%, color-mix(in oklab, var(--sand) 70%, transparent) 55%, color-mix(in oklab, var(--gold-soft, var(--gold)) 40%, transparent) 100%)"
      : reaction.kind === "pickup"
        ? (reaction.regionKey && pickupBgByRegion[reaction.regionKey]) ||
          "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 92%, transparent) 0%, color-mix(in oklab, var(--teal-2, var(--teal)) 18%, transparent) 100%)"
        : reaction.kind === "interests"
          ? "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 90%, transparent) 0%, color-mix(in oklab, var(--gold-soft, var(--gold)) 32%, transparent) 60%, color-mix(in oklab, var(--sand) 65%, transparent) 100%)"
          : reaction.kind === "considerations"
            ? "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 94%, transparent) 0%, color-mix(in oklab, var(--sand) 72%, transparent) 100%)"
            : "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 92%, transparent) 0%, color-mix(in oklab, var(--teal-2, var(--teal)) 16%, transparent) 60%, color-mix(in oklab, var(--gold-soft, var(--gold)) 26%, transparent) 100%)";

  return (
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Continue"
      {...inertWhenPassThrough}
      key={`${reaction.eyebrow}-${reaction.message}`}
      className="fixed inset-0 z-40 flex items-center justify-center px-6 cursor-pointer focus:outline-none"
      style={{
        background: "color-mix(in oklab, var(--ivory) 92%, transparent)",
        backdropFilter: "blur(2px)",
        animation: `studioV3ReactionFade ${hold}ms ease-out both`,
        ...passThroughStyle,
      }}
    >
      <div className="w-full max-w-[480px] text-center">
        <p
          className="text-[11px] uppercase tracking-[0.28em] font-semibold inline-flex items-center gap-1.5 mx-auto"
          style={{ color: "color-mix(in oklab, var(--charcoal) 58%, transparent)" }}
          data-testid="studio-v3-voice-mark"
        >
          <span className="font-bold tracking-[0.32em]" style={{ color: "var(--teal)" }}>
            YES
          </span>
          <span style={{ color: "var(--gold)" }}>—</span>
          <span>{reaction.eyebrow}</span>
        </p>

        {/* ---------- Map preview panel ---------- */}
        <MapPreviewPanel reaction={reaction} fallbackBg={postcardBg} />

        {/* ---------- Story copy ---------- */}
        <p
          className="mt-6 text-[20px] sm:text-[24px] leading-[1.3] italic whitespace-pre-line text-balance"
          style={{
            fontFamily: "var(--font-serif)",
            color: "var(--charcoal)",
            animation: "studioV3RiseIn 620ms ease-out 160ms both",
          }}
        >
          {reaction.message}
        </p>

        {/* Optional bridge subline under the message — quiet, italic. */}
        {reaction.postcardSubline ? (
          <p
            className="mt-4 text-[12.5px] italic"
            style={{
              fontFamily: "var(--font-serif)",
              color: "color-mix(in oklab, var(--charcoal) 58%, transparent)",
              animation: "studioV3RiseIn 640ms ease-out 260ms both",
            }}
          >
            {reaction.postcardSubline}
          </p>
        ) : null}

        {/* Regional voice — only renders once a Signature resolves, so the
            tone of the place enters the transition itself. Never invented. */}
        {(() => {
          if (!state.feeling || !state.companions || !state.rhythm) return null;
          const resolved = resolveStudioV3Route({
            feeling: state.feeling,
            companions: state.companions,
            rhythm: state.rhythm,
            interests: state.interests,
            pickup: state.pickup,
            occasion: state.occasion,
            investment: state.investment,
            destinationIntent: state.destinationIntent,
            dateExact: state.dateExact,
            questionHistory: state.questionHistory,
          });
          const tour = resolved?.skeletonTourKey
            ? signatureTours.find((t) => t.id === resolved.skeletonTourKey)
            : null;
          if (!tour) return null;
          const voice = regionalVoiceFor(tour.region);
          if (voice.eyebrow === "PORTUGAL VOICE") return null;
          return (
            <p
              className="mt-4 inline-flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[0.26em] font-bold"
              style={{
                color: "var(--teal)",
                animation: "studioV3RiseIn 540ms ease-out 360ms both",
              }}
              data-testid="studio-v3-region-voice"
            >
              <span style={{ color: "var(--gold)" }} aria-hidden>
                —
              </span>
              <span>{voice.eyebrow}</span>
            </p>
          );
        })()}

        {reaction.detail ? (
          <p
            className="mt-3 text-[11px] uppercase tracking-[0.24em] font-semibold"
            style={{
              color: "color-mix(in oklab, var(--charcoal) 60%, transparent)",
              animation: "studioV3RiseIn 540ms ease-out 260ms both",
            }}
          >
            <span style={{ color: "var(--gold)" }}>—</span> {reaction.detail}
          </p>
        ) : null}

        {/* Anticipation, once. The already-computed contextualTeaser lands
            here as a quiet closing line inside the beat that is already on
            screen — NextTeaser stays silent (P4), so no persistent copy
            layer is reintroduced. */}
        <ReactionContextFooter line={reaction.contextLine} tone="light" />
      </div>

      <style>{`
        @keyframes studioV3ReactionFade {
          0% { opacity: 0; }
          6% { opacity: 1; }
          94% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </button>
  );
}

/**
 * P10 concierge visibility (presentation only).
 *
 * Names, once, what YES actually chose while delegation is active — built
 * strictly from the resolved labels already on state. It reads nothing new,
 * decides nothing, and never changes what was delegated.
 */
function delegatedChoiceSummary(state: StudioV3State): {
  line: string;
  adjustPhase: "interests" | "rhythm";
  adjustLabel: string;
} | null {
  if (!isDelegationActive(state)) return null;
  const delegated = state.decidedForMe ?? [];
  const interestsDelegated = delegated.includes("interests");
  const rhythmDelegated = delegated.includes("rhythm");
  if (!interestsDelegated && !rhythmDelegated) return null;

  const interestLabels = interestsDelegated
    ? (state.interests ?? [])
        .map((id) => getOptionLabel(INTERESTS, id))
        .filter((l): l is string => Boolean(l))
        .map((l) => l.toLowerCase())
    : [];
  const rhythmLabel = rhythmDelegated
    ? (getOptionLabel(RHYTHMS, state.rhythm) ?? null)?.toLowerCase()
    : null;

  const parts: string[] = [];
  if (interestLabels.length > 0) {
    const list =
      interestLabels.length === 1
        ? interestLabels[0]
        : `${interestLabels.slice(0, -1).join(", ")} and ${interestLabels[interestLabels.length - 1]}`;
    parts.push(list);
  }
  if (rhythmLabel) parts.push(`a ${rhythmLabel} pace`);
  if (parts.length === 0) return null;

  const adjustPhase: "interests" | "rhythm" = interestLabels.length > 0 ? "interests" : "rhythm";
  return {
    line: `Chosen for you — ${parts.join(", at ")}.`,
    adjustPhase,
    adjustLabel: adjustPhase === "interests" ? "Adjust the chosen moments" : "Adjust the pace",
  };
}

/**
 * ReactionContextFooter — the single place the beat's anticipation line is
 * rendered. One quiet footer, one testid, whichever mutually-exclusive beat
 * variant is on screen. Brand tokens only, never interactive.
 */
function ReactionContextFooter({
  line,
  tone,
}: {
  line?: string | null;
  tone: "dark" | "light";
}) {
  if (!line) return null;
  return (
    <p
      data-testid="studio-v3-reaction-context"
      aria-hidden={false}
      className={
        tone === "dark"
          ? "pointer-events-none absolute inset-x-0 bottom-7 mx-auto max-w-[420px] px-6 text-center text-[11.5px] leading-[1.5]"
          : "mt-6 text-[11.5px] leading-[1.5]"
      }
      style={{
        fontFamily: "var(--font-body)",
        color:
          tone === "dark"
            ? "color-mix(in oklab, var(--ivory) 62%, transparent)"
            : "color-mix(in oklab, var(--charcoal) 48%, transparent)",
        animation: "studioV3RiseIn 560ms ease-out 420ms both",
      }}
    >
      {line}
    </p>
  );
}

/**
 * MapPreviewPanel — a lightweight, abstract map-like canvas used inside
 * reaction beats to suggest the journey forming. No real geography, no
 * external map library, no invented coordinates — just brand tokens, a
 * faint hairline grid, an origin dot and thematic pins.
 *
 * TODO: Later phase — when the full Map is ready earlier in the flow,
 * consider replacing this with a constrained preview of BuilderMap. For
 * now BuilderMap internals must not change, so we render this locally.
 */
function MapPreviewPanel({ reaction, fallbackBg }: { reaction: Reaction; fallbackBg: string }) {
  // Short acknowledgement beats opt out of the schematic canvas entirely.
  if (reaction.hidePanel) return null;
  const isInterests = reaction.kind === "interests" && reaction.chips && reaction.chips.length > 0;
  const showMap =
    reaction.kind === "pickup" ||
    reaction.kind === "interests" ||
    reaction.kind === "rhythm" ||
    reaction.kind === "investment";

  // Map-like ivory background with subtle teal/gold gradients.
  const mapBg = showMap
    ? "linear-gradient(135deg, color-mix(in oklab, var(--ivory) 96%, transparent) 0%, color-mix(in oklab, var(--sand) 60%, transparent) 55%, color-mix(in oklab, var(--teal-2, var(--teal)) 10%, transparent) 100%)"
    : fallbackBg;

  // Pin positions for the interests preview. Stable, abstract — these are
  // thematic pins, not confirmed stops, and they are deliberately spread
  // so the canvas reads as a map, not a tag row.
  const pinPositions: Array<{ x: number; y: number }> = [
    { x: 22, y: 38 },
    { x: 58, y: 28 },
    { x: 72, y: 62 },
    { x: 38, y: 70 },
  ];

  // FINAL CLOSURE — rhythm shapes PACING, never route length. No stop-count
  // dots: the beat now reads as spacing along one continuous line.
  const rhythmGapPx =
    reaction.kind === "rhythm"
      ? reaction.rhythmBucket === "slow"
        ? 26
        : reaction.rhythmBucket === "balanced"
          ? 18
          : 12
      : 0;

  return (
    <div
      aria-hidden
      className="mt-5 mx-auto relative overflow-hidden"
      style={{
        width: "100%",
        maxWidth: "420px",
        aspectRatio: isInterests ? "4 / 3" : "16 / 9",
        background: mapBg,
        border: "1px solid color-mix(in oklab, var(--charcoal) 8%, transparent)",
        borderRadius: "2px",
        boxShadow: "0 14px 40px -22px rgba(46,46,46,0.28)",
        animation: "studioV3RiseIn 600ms ease-out both",
      }}
    >
      {/* Hairline gold rule, mirrors the editorial system. */}
      <div
        aria-hidden
        className="absolute left-1/2 top-3 h-px w-8 -translate-x-1/2"
        style={{ background: "var(--gold)" }}
      />

      {/* ---------- Atmospheric image wash ----------
          Existing project asset, low opacity, ivory veil on top so text and
          map markers stay readable. Wash sits beneath the grid + dots. */}
      {reaction.bgImage ? (
        <>
          <img
            src={reaction.bgImage}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            style={{
              opacity: 0.62,
              filter: "saturate(0.85) contrast(0.95)",
            }}
          />
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--ivory) 68%, transparent) 0%, color-mix(in oklab, var(--ivory) 50%, transparent) 50%, color-mix(in oklab, var(--ivory) 78%, transparent) 100%)",
            }}
          />
        </>
      ) : null}

      {/* Faint hairline grid — reads as a map surface, not a postcard. */}
      {showMap ? (
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, color-mix(in oklab, var(--charcoal) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--charcoal) 6%, transparent) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
            opacity: 0.55,
            maskImage: "radial-gradient(ellipse at center, black 55%, transparent 95%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 55%, transparent 95%)",
          }}
        />
      ) : null}

      {/* ---------- Pickup: origin + dashed route fading to ghost destination ---------- */}
      {reaction.kind === "pickup" ? (
        <>
          {/* Quiet "Route forming" eyebrow, top-left of the canvas. */}
          <p
            className="absolute left-5 top-5 text-[11px] uppercase tracking-[0.28em] font-semibold"
            style={{ color: "color-mix(in oklab, var(--charcoal) 50%, transparent)" }}
          >
            Route forming
          </p>

          <div className="absolute inset-x-5 bottom-5 flex items-center gap-2.5">
            {/* Origin dot — double ring for weight. */}
            <span
              aria-hidden
              className="inline-block shrink-0 relative"
              style={{
                width: 12,
                height: 12,
                borderRadius: "999px",
                background: "var(--gold)",
                boxShadow:
                  "0 0 0 5px color-mix(in oklab, var(--gold) 20%, transparent), 0 0 0 9px color-mix(in oklab, var(--gold) 10%, transparent)",
              }}
            />
            <span
              className="text-[11px] uppercase tracking-[0.22em] font-semibold whitespace-nowrap"
              style={{ color: "var(--charcoal)" }}
            >
              Origin · {reaction.originLabel ?? "your start"}
            </span>
            {/* Dashed hairline route, extending further. */}
            <span
              aria-hidden
              className="flex-1 h-px"
              style={{
                backgroundImage:
                  "linear-gradient(to right, color-mix(in oklab, var(--charcoal) 42%, transparent) 0%, color-mix(in oklab, var(--charcoal) 22%, transparent) 60%, color-mix(in oklab, var(--charcoal) 10%, transparent) 100%)",
                backgroundSize: "6px 1px",
                backgroundRepeat: "repeat-x",
              }}
            />
            {/* Ghost destination — unlabeled, half-opacity, dashed border. */}
            <span
              aria-hidden
              className="inline-block shrink-0"
              style={{
                width: 8,
                height: 8,
                borderRadius: "999px",
                background: "transparent",
                border: "1px dashed color-mix(in oklab, var(--charcoal) 35%, transparent)",
                opacity: 0.7,
              }}
            />
          </div>
        </>
      ) : null}

      {/* ---------- Interests: thematic pins, connected to origin by hairlines ---------- */}
      {isInterests ? (
        <>
          {/* Faint hairlines from origin to each pin — SVG so we can draw
              true diagonals without new components. */}
          <svg
            aria-hidden
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {reaction.chips!.slice(0, 4).map((label, i) => {
              const p = pinPositions[i];
              return (
                <line
                  key={`line-${label}`}
                  x1={10}
                  y1={82}
                  x2={p.x}
                  y2={p.y}
                  stroke="color-mix(in oklab, var(--charcoal) 22%, transparent)"
                  strokeWidth={0.35}
                  strokeDasharray="1.2 1.6"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>

          {/* Origin anchor — gold, bottom-left. */}
          <span
            aria-hidden
            className="absolute"
            style={{
              left: "10%",
              top: "82%",
              transform: "translate(-50%, -50%)",
              width: 10,
              height: 10,
              borderRadius: "999px",
              background: "var(--gold)",
              boxShadow:
                "0 0 0 4px color-mix(in oklab, var(--gold) 18%, transparent), 0 0 0 7px color-mix(in oklab, var(--gold) 9%, transparent)",
            }}
          />
          {reaction.chips!.slice(0, 4).map((label, i) => {
            const p = pinPositions[i];
            return (
              <div
                key={label}
                className="absolute flex items-center gap-1.5"
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -50%)" }}
              >
                <span
                  aria-hidden
                  className="inline-block"
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "999px",
                    background: "color-mix(in oklab, var(--teal) 80%, transparent)",
                    boxShadow: "0 0 0 3px color-mix(in oklab, var(--teal) 14%, transparent)",
                  }}
                />
                <span
                  className="text-[11px] uppercase tracking-[0.2em] font-semibold whitespace-nowrap"
                  style={{
                    color: "color-mix(in oklab, var(--charcoal) 82%, transparent)",
                  }}
                >
                  {label}
                </span>
              </div>
            );
          })}
          {reaction.chipsTail ? (
            <p
              className="absolute inset-x-0 bottom-2 text-center text-[11px] italic"
              style={{
                fontFamily: "var(--font-serif)",
                color: "color-mix(in oklab, var(--charcoal) 55%, transparent)",
              }}
            >
              {reaction.chipsTail}
            </p>
          ) : null}
        </>
      ) : null}

      {/* ---------- Rhythm: origin + pacing (spacing, never stop count) ---------- */}
      {reaction.kind === "rhythm" ? (
        <div
          data-testid="studio-v3-rhythm-pacing"
          className="absolute inset-x-5 bottom-5 flex items-center gap-2"
        >
          <span
            aria-hidden
            className="inline-block shrink-0"
            style={{
              width: 9,
              height: 9,
              borderRadius: "999px",
              background: "var(--gold)",
              boxShadow: "0 0 0 4px color-mix(in oklab, var(--gold) 18%, transparent)",
            }}
          />
          <span
            aria-hidden
            className="flex-1"
            style={{
              height: 1,
              backgroundImage:
                "linear-gradient(to right, color-mix(in oklab, var(--teal) 60%, transparent) 0 6px, transparent 6px)",
              backgroundSize: `${rhythmGapPx}px 1px`,
              backgroundRepeat: "repeat-x",
            }}
          />

          {reaction.postcardCaption ? (
            <span
              className="ml-2 text-[11px] uppercase tracking-[0.22em] font-semibold"
              style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
            >
              {reaction.postcardCaption}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* ---------- Investment: origin + moment dots + faint route + ghost end ---------- */}
      {reaction.kind === "investment" ? (
        <>
          <p
            className="absolute left-5 top-5 text-[11px] uppercase tracking-[0.28em] font-semibold"
            style={{ color: "color-mix(in oklab, var(--charcoal) 50%, transparent)" }}
          >
            The route can take shape
          </p>
          <div className="absolute inset-x-5 bottom-5 flex items-center gap-2">
            {/* Origin */}
            <span
              aria-hidden
              className="inline-block shrink-0"
              style={{
                width: 10,
                height: 10,
                borderRadius: "999px",
                background: "var(--gold)",
                boxShadow:
                  "0 0 0 4px color-mix(in oklab, var(--gold) 18%, transparent), 0 0 0 7px color-mix(in oklab, var(--gold) 9%, transparent)",
              }}
            />
            {/* Three teal moment dots along the arc, separated by hairlines. */}
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex items-center gap-2 flex-1">
                <span
                  aria-hidden
                  className="flex-1 h-px"
                  style={{
                    background:
                      "linear-gradient(to right, color-mix(in oklab, var(--charcoal) 28%, transparent), color-mix(in oklab, var(--charcoal) 18%, transparent))",
                  }}
                />
                <span
                  aria-hidden
                  className="inline-block shrink-0"
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "999px",
                    background: "color-mix(in oklab, var(--teal) 78%, transparent)",
                    boxShadow: "0 0 0 3px color-mix(in oklab, var(--teal) 12%, transparent)",
                  }}
                />
              </span>
            ))}
            {/* Tail hairline + ghost destination (unlabeled, dashed). */}
            <span
              aria-hidden
              className="flex-1 h-px"
              style={{
                backgroundImage:
                  "linear-gradient(to right, color-mix(in oklab, var(--charcoal) 22%, transparent), color-mix(in oklab, var(--charcoal) 8%, transparent))",
                backgroundSize: "6px 1px",
                backgroundRepeat: "repeat-x",
              }}
            />
            <span
              aria-hidden
              className="inline-block shrink-0"
              style={{
                width: 8,
                height: 8,
                borderRadius: "999px",
                background: "transparent",
                border: "1px dashed color-mix(in oklab, var(--charcoal) 35%, transparent)",
                opacity: 0.7,
              }}
            />
          </div>
        </>
      ) : null}

      {/* ---------- Fallback: quiet caption (feeling / considerations) ---------- */}
      {!showMap && reaction.postcardCaption ? (
        <div className="absolute inset-x-5 bottom-5">
          <p
            className="text-[11px] uppercase tracking-[0.24em] font-semibold text-left"
            style={{ color: "color-mix(in oklab, var(--charcoal) 70%, transparent)" }}
          >
            <span style={{ color: "var(--gold)" }}>—</span> {reaction.postcardCaption}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Phase 7A — Saveable Signature                                      */
/* ------------------------------------------------------------------ */

function SaveSignatureButton({
  state,
  journeyTitle,
}: {
  state: StudioV3State;
  journeyTitle: string;
}) {
  const save = useServerFn(saveStudioV3Signature);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const onSave = useCallback(async () => {
    if (status === "saving" || status === "saved") return;
    setStatus("saving");
    try {
      const res = await save({
        data: {
          journeyTitle,
          skeletonTourKey: state.tourId ?? null,
          state: state as unknown as Record<string, unknown>,
        },
      });
      setToken(res.token);
      setStatus("saved");
    } catch (e) {
      console.error("[studio-v3 save]", e);
      setStatus("error");
    }
  }, [save, status, journeyTitle, state]);

  if (status === "saved" && token) {
    const link =
      typeof window !== "undefined"
        ? `${window.location.origin}/studio?saved=${token}`
        : `/studio?saved=${token}`;
    return (
      <div
        data-testid="studio-v3-saved-confirmation"
        className="mt-2 w-full max-w-[420px] motion-safe:[animation:studioV3RiseIn_520ms_ease-out_both]"
      >
        <span aria-hidden="true" className="gold-rule mb-4 max-w-[3rem] mx-auto block" />
        <span className="flex items-center justify-center gap-2.5 text-[11px] uppercase tracking-[0.28em] font-semibold text-[color:var(--charcoal-soft)]">
          <span
            aria-hidden="true"
            className="inline-block h-[6px] w-[6px] rounded-full bg-[color:var(--gold)]"
          />
          Saved
        </span>
        <h3 className="serif mt-3 text-[1.6rem] leading-[1.14] tracking-[-0.014em] text-[color:var(--charcoal)] font-normal text-balance text-center">
          Your Signature is saved
        </h3>
        <p className="mt-3 text-[13px] leading-[1.55] text-[color:var(--charcoal-soft)] max-w-md mx-auto text-center">
          You can return to this private story anytime.
        </p>
        <div className="mt-5 flex flex-col items-center gap-3">
          <CtaButton
            variant="ghost"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                /* clipboard blocked — link still visible below */
              }
            }}
            iconLeading={<Check size={13} aria-hidden className="text-[color:var(--gold)]" />}
            icon={null}
          >
            {copied ? "Copied" : "Copy link"}
          </CtaButton>
          <p
            className="text-[11px] font-mono break-all text-center"
            style={{ color: "color-mix(in oklab, var(--charcoal) 55%, transparent)" }}
          >
            {link}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full">
      <CtaButton
        variant="ghost"
        size="sm"
        onClick={onSave}
        loading={status === "saving"}
        loadingLabel="Saving…"
        error={status === "error" ? 1 : 0}
        icon={null}
        aria-label="Save this Signature for later"
        data-testid="studio-v3-save-signature"
      >
        {status === "error" ? "Try saving again" : "Save this Signature"}
      </CtaButton>
      {status === "error" ? (
        <p
          role="status"
          aria-live="polite"
          data-testid="studio-v3-save-error"
          className="mt-3 max-w-[340px] text-center text-[12px] leading-[1.5] [text-wrap:pretty] text-[color:var(--text-muted)]"
        >
          We couldn't save this Signature just now. Please try again, or use{" "}
          <span style={{ color: "var(--gold)", fontWeight: 600 }}>Say YES</span> and we'll keep the
          details with your request.
        </p>
      ) : null}
    </div>
  );
}

function StudioAutoStart({ onStart }: { onStart: () => void }) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void import("@/lib/analytics-ga4").then((m) => m.gaStudioStart());
    onStart();
  }, [onStart]);
  // Visible opening frame painted by SSR, so a slow phone never sees an empty
  // page while the Studio becomes interactive.
  return (
    <main aria-label="YES Studio" data-testid="studio-v3-root" data-phase="intro">
      <div
        aria-hidden="true"
        data-testid="studio-v3-opening-frame"
        className="container-x flex min-h-[100svh] flex-col items-center justify-center py-16 text-center"
      >
        <span className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--charcoal-soft)]">
          YES Studio
        </span>
        <p className="mt-4 font-display text-[32px] leading-[1.15] text-[color:var(--charcoal)] md:text-[44px]">
          Design your private Portugal day.
        </p>
        <span className="mt-8 block h-px w-16 bg-[color:var(--gold)]" />
      </div>
    </main>
  );
}
