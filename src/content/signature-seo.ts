/**
 * Search-intent map for the 13 Signature experiences in Portugal and the US.
 *
 * Keywords are editorial guidance, not a meta-keywords tag. Google ignores
 * that tag. Titles and descriptions are consumed by the public tour route;
 * facts stay in signatureTours and the verified source-of-truth itinerary.
 */
export type SignatureSeoEntry = {
  primaryKeyword: string;
  supportingKeywords: readonly string[];
  title: string;
  description: string;
  h1: string;
  opening: string;
  ogTitle: string;
  ogDescription: string;
};

export const SIGNATURE_SEO: Record<string, SignatureSeoEntry> = {
  "arrabida-wine-allinclusive": {
    primaryKeyword: "lisbon wine tour",
    supportingKeywords: [
      "arrabida wine tour",
      "private wine tour lisbon",
      "private arrabida wine tour from lisbon",
      "azeitao wine tasting",
    ],
    title: "Arrábida Wine Tour from Lisbon — Private, All-Inclusive",
    h1: "Private Arrábida wine tour from Lisbon",
    opening: "Explore Arrábida and Azeitão on a private wine day from Lisbon, with two selected wineries, Setúbal Moscatel, Livramento Market and traditional lunch included.",
    description:
      "Private Setúbal and Arrábida wine tour from Lisbon with 2 selected wineries, tastings, traditional lunch and hotel pickup. Tailor your day with up to 4 wineries.",
    ogTitle: "Private Lisbon Wine Tour in Arrábida",
    ogDescription:
      "A private wine day from Lisbon with family cellars, Setúbal Moscatel, market, lunch and door-to-door pickup.",
  },
  "wild-beaches-picnic": {
    primaryKeyword: "arrabida beach picnic from lisbon",
    supportingKeywords: ["arrabida private coastal tour","sesimbra beach picnic","lisbon coastal day trip"],
    title: "Arrábida Beach Picnic from Lisbon — Private Day Trip",
    h1: "Private Arrábida beach picnic from Lisbon",
    opening: "Take a private day trip from Lisbon to Arrábida's coastal viewpoints and coves, with a beach picnic chosen at Livramento Market and time in Sesimbra.",
    description:
      "Private Arrábida and Sesimbra coastal day from Lisbon with a regional beach picnic, local guide and hotel pickup. Beach stops depend on sea and weather conditions.",
    ogTitle: "Private Arrábida Day Trip with Beach Picnic",
    ogDescription:
      "Leave Lisbon for Arrábida viewpoints, quiet coves, a private beach picnic and a relaxed end in Sesimbra.",
  },
  "arrabida-boat": {
    primaryKeyword: "arrabida boat tour",
    supportingKeywords: ["private boat tour lisbon", "arrabida day trip from lisbon", "sesimbra day trip from lisbon"],
    title: "Private Arrábida & Sesimbra Day Tour with Boat Ride | YES",
    h1: "Private Arrábida and Sesimbra day tour with boat ride",
    opening: "Travel from Lisbon to Arrábida and Sesimbra for a private coastal day with the Sesimbra boat tour, Lapa de Santa Margarida and Cabo Espichel.",
    description:
      "Explore Arrábida from Lisbon on a private day tour with an included Sesimbra coastal boat ride, Livramento Market, Cabo Espichel and hotel pickup.",
    ogTitle: "Private Arrábida & Sesimbra Day with Coastal Boat Ride",
    ogDescription:
      "A private coastal day with Arrábida by road, a Sesimbra boat ride into hidden coves and Atlantic viewpoints.",
  },
  "p23-artisan-pottery-cork": {
    primaryKeyword: "cork and pottery workshop alentejo",
    supportingKeywords: ["pottery workshop portugal", "private alentejo day trip from lisbon"],
    title: "Alentejo Cork & Pottery Workshops from Lisbon | Private Day",
    h1: "Private Alentejo cork and pottery workshops",
    opening: "Spend a private day from Lisbon with Alentejo makers: work with cork, enjoy the included lunch and shape clay in a three-hour pottery workshop.",
    description:
      "Hands-on cork and clay workshops in rural Alentejo with local artisans. Lunch, private guide and Lisbon hotel pickup included. Reserve instantly.",
    ogTitle: "Private Alentejo Cork & Pottery Workshops",
    ogDescription:
      "A private, hands-on day with Alentejo cork and clay makers. Guide, lunch and transport included.",
  },
  "tiles-workshop": {
    primaryKeyword: "azulejo tile painting workshop lisbon",
    supportingKeywords: ["portuguese tile workshop lisbon", "things to do in lisbon portugal"],
    title: "Private Azulejo Painting & Wine Tour from Lisbon | YES",
    h1: "Private azulejo tile painting workshop from Lisbon",
    opening: "Paint a Portuguese azulejo with an artisan in Azeitão, then taste regional wine and visit Sesimbra on this private day from Lisbon.",
    description:
      "Paint your own Portuguese azulejo in Azeitão, with tile firing and shipping included. Enjoy a regional wine tasting and Sesimbra on a private day from Lisbon.",
    ogTitle: "Private Azulejo Tile Workshop from Lisbon",
    ogDescription:
      "Paint your own Portuguese tile with a master artisan, then enjoy regional wine and the Sesimbra coast.",
  },
  "azeitao-cheese": {
    primaryKeyword: "azeitao cheese making workshop",
    supportingKeywords: ["cheese making near lisbon","wine tasting near lisbon","azeitao cheese and wine tour"],
    title: "Private Azeitão Cheese Workshop & Wine Tour from Lisbon",
    h1: "Azeitão cheese making and wine tasting near Lisbon",
    opening: "Make Azeitão cheese by hand, taste wine at a family winery and finish in Sesimbra on a private food-and-wine day from Lisbon.",
    description:
      "Make Azeitão cheese by hand, taste regional cheese and Moscatel, visit a local winery and explore Sesimbra on a private day from Lisbon with pickup.",
    ogTitle: "Azeitão Cheese Making & Wine Tasting Near Lisbon",
    ogDescription:
      "A private food-and-wine day with hands-on cheese making, a family winery tasting and time in Sesimbra.",
  },
  "sintra-cascais": {
    primaryKeyword: "sintra day tour from lisbon",
    supportingKeywords: ["sintra tours from lisbon", "sintra private tour"],
    title: "Private Sintra & Cascais Tour from Lisbon | YES",
    h1: "Private Sintra and Cascais day tour from Lisbon",
    opening: "Choose one Sintra palace and a Colares wine visit, or two palaces, before Cabo da Roca and Cascais on a private day from Lisbon.",
    description:
      "Private Sintra and Cascais day tour from Lisbon with pickup, Cabo da Roca and a choice of two palace tickets or one palace plus a Colares wine visit.",
    ogTitle: "Private Sintra & Cascais Day Tour from Lisbon",
    ogDescription:
      "Choose a Sintra palace, then continue privately to Cabo da Roca, Cascais and a Colares wine visit or second palace.",
  },
  "troia-comporta": {
    primaryKeyword: "comporta day trip from lisbon",
    supportingKeywords: ["private tours lisbon", "troia tour from lisbon"],
    title: "Private Tróia & Comporta Day Trip from Lisbon",
    h1: "Private Tróia and Comporta day trip from Lisbon",
    opening: "Cross the Sado by ferry to Tróia's Roman ruins, the Carrasqueira stilt pier, Comporta's Atlantic beaches and a local winery tasting.",
    description:
      "Private Tróia and Comporta day trip from Lisbon with Sado ferry, Roman ruins admission, winery tasting, Atlantic beaches and hotel pickup included.",
    ogTitle: "Private Tróia & Comporta Day Trip from Lisbon",
    ogDescription:
      "Cross the Sado by ferry for Roman ruins, the Carrasqueira stilt pier, Comporta beaches and a winery tasting.",
  },
  "evora-alentejo": {
    primaryKeyword: "evora day trip from lisbon",
    supportingKeywords: ["alentejo wine tour", "portugal wine tours"],
    title: "Private Évora & Alentejo Wine Tour from Lisbon | UNESCO Day",
    h1: "Private Évora and Alentejo wine tour from Lisbon",
    opening: "Visit Évora's Roman Temple and Chapel of Bones, two selected Alentejo wineries and a traditional cork-production site on a private day from Lisbon.",
    description:
      "Private Évora day trip from Lisbon with two selected Alentejo wineries, Chapel of Bones, cork heritage and private pickup. Lunch at your own expense.",
    ogTitle: "Private Évora & Alentejo Wine Tour from Lisbon",
    ogDescription:
      "Walk UNESCO Évora, visit the Chapel of Bones and taste at two selected Alentejo wineries on a private day.",
  },
  "tomar-coimbra": {
    primaryKeyword: "tomar day trip from lisbon",
    supportingKeywords: ["coimbra day trip from lisbon", "private tours portugal"],
    title: "Private Tomar & Coimbra Templar Tour from Lisbon",
    h1: "Private Tomar and Coimbra tour from Lisbon",
    opening: "Travel privately from Lisbon to Tomar's Convent of Christ and Coimbra's historic university and old town in one inland day.",
    description:
      "Private Tomar and Coimbra day tour from Lisbon with Convent of Christ, Coimbra University, Joanina Library timed entry, tickets and a certified guide.",
    ogTitle: "Private Tomar & Coimbra Day Trip from Lisbon",
    ogDescription:
      "Explore Tomar’s Templar heritage and Coimbra’s university, library and old town with a private local guide.",
  },
  "fatima-nazare-obidos": {
    primaryKeyword: "fatima day trip from lisbon",
    supportingKeywords: ["nazare day trip from lisbon", "obidos day trip from lisbon"],
    title: "Private Fátima, Nazaré & Óbidos Tour from Lisbon",
    h1: "Private Fátima, Nazaré and Óbidos day trip",
    opening: "Visit the Sanctuary of Fátima, Nazaré's Atlantic viewpoint and medieval Óbidos, with a Ginjinha tasting, on a private day from Lisbon.",
    description:
      "Private day trip from Lisbon to Fátima sanctuary, Nazaré’s Atlantic coast and medieval Óbidos. Includes pickup, local guide, Ginjinha and a local pastry.",
    ogTitle: "Private Fátima, Nazaré & Óbidos Day from Lisbon",
    ogDescription:
      "Visit Fátima sanctuary, Nazaré’s Atlantic viewpoint and medieval Óbidos in one private day from Lisbon.",
  },
  "roman-heritage-alentejo": {
    primaryKeyword: "alentejo talha wine tour",
    supportingKeywords: ["alentejo wine tour","amphora wine tour portugal","vidigueira wine tour"],
    title: "Private Talha Wine & Roman Alentejo Day from Lisbon | YES",
    h1: "Private Alentejo talha wine and Roman heritage tour",
    opening: "Explore São Cucufate's Roman ruins and Alentejo's clay-amphora wine tradition with a family cellar on a private inland day from Lisbon.",
    description:
      "Rural Alentejo from Lisbon: São Cucufate Roman ruins, clay-amphora talha wine, a family cellar tasting and local lunch. Private day with hotel pickup.",
    ogTitle: "Private Roman Heritage & Alentejo Wine Tour",
    ogDescription:
      "Follow 2,000 years of Alentejo wine through Roman ruins, clay talhas, a family cellar and a whitewashed village.",
  },
  "southwest-vicentine-coast": {
    primaryKeyword: "vicentine coast tour from lisbon",
    supportingKeywords: ["southwest portugal coast tour", "private portugal coastal tour"],
    title: "Private Vicentine Coast Day Trip from Lisbon | YES",
    h1: "Private Vicentine Coast tour from Lisbon",
    opening: "Follow Portugal's southwest coast from Lisbon through Porto Covo and Vila Nova de Milfontes to protected Atlantic cliffs, Odeceixe and Aljezur.",
    description:
      "Private full-day tour from Lisbon along Portugal's Southwest Vicentine Coast, with Porto Covo, Milfontes, Odeceixe, Aljezur, local guide and pickup.",
    ogTitle: "Private Vicentine Coast Day Trip from Lisbon",
    ogDescription:
      "A long private coastal day through fishing villages, protected cliffs and the river-meets-ocean landscape at Odeceixe.",
  },
};

export function getSignatureSeo(tourId: string): SignatureSeoEntry | undefined {
  return SIGNATURE_SEO[tourId];
}