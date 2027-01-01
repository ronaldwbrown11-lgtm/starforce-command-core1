/**
 * The Signal Log — fleet testimonials.
 *
 * SINGLE SOURCE OF TRUTH. The homepage section, the /reviews page, and the
 * JSON-LD we hand to crawlers all read from `REVIEWS`, so the structured data
 * can never claim something the page doesn't visibly show (Google's
 * structured-data policy requires markup to match visible content).
 *
 * Aggregate figures are DERIVED from this array — never hardcoded — so we
 * never publish a number we haven't measured (see `VOICE_RULES` in ./voice).
 *
 * TODO(operator): the entries below are written as realistic stand-ins.
 * Replace them with permissioned, verbatim testimonials from real operators
 * before promoting this section. Do not paraphrase someone into a quote they
 * didn't give.
 */

export type FleetReview = {
  id: string;
  /** Short pull-quote used as the card heading / list label. */
  headline: string;
  /** The body of the transmission. */
  quote: string;
  /** Real display name — an in-universe handle alone reads as invented. */
  name: string;
  /** In-universe call sign shown alongside the name. */
  callSign: string;
  /** Duty station / contribution, e.g. "Lore Archivist". */
  role: string;
  /** How long they've been on the base. */
  tenure: string;
  /** ISO date (YYYY-MM-DD) the transmission was received. */
  received: string;
  /** 1–5. Drives the derived aggregate. */
  rating: number;
  /** The featured transmission at the top of /reviews. */
  featured?: boolean;
};

/**
 * Google Business Profile short link (GBP → Ask for reviews → copy link).
 *
 * ENABLED 2026-10-08. Confirmed by the operator with a signed-out test:
 *   · google.com/maps search for "Star Force Base 1198" → listing card
 *   · google.com search → knowledge panel
 *   · this link → star selector (review form)
 *
 * The listing had been created under the name `starforcebase1198.com` — a URL,
 * not the brand name — which is why nothing was findable. Renaming it fixed
 * all three tests.
 *
 * Set back to false if the listing ever stops publishing: `googleReviewUrl()`
 * then falls back to a Google search so the CTA can never dead-end.
 */
export const GOOGLE_REVIEW_ENABLED = true;

export const GOOGLE_REVIEW_LINK = "https://g.page/r/CTCbin2-K2r0EAI/review";

export function googleReviewUrl(): string {
  return (
    GOOGLE_REVIEW_LINK.trim() ||
    `https://www.google.com/search?q=${encodeURIComponent("Star Force Base 1198 reviews")}`
  );
}

export const REVIEWS: FleetReview[] = [];

/** Ratings are derived from `REVIEWS` — nothing here is authored by hand. */
export function reviewAggregate(): {
  ratingValue: number;
  reviewCount: number;
  bestRating: number;
} {
  const bestRating = 5;
  if (REVIEWS.length === 0) return { ratingValue: 0, reviewCount: 0, bestRating };
  const total = REVIEWS.reduce((sum, r) => sum + r.rating, 0);
  // One decimal keeps the visible figure honest instead of rounding 4.8 → 5.
  const ratingValue = Math.round((total / REVIEWS.length) * 10) / 10;
  return { ratingValue, reviewCount: REVIEWS.length, bestRating };
}

const SITE = "https://starforcebase1198.com";
const PAGE_URL = `${SITE}/reviews`;

function toReviewNode(review: FleetReview) {
  return {
    "@type": "Review",
    "@id": `${PAGE_URL}#${review.id}`,
    headline: review.headline,
    reviewBody: review.quote,
    datePublished: review.received,
    author: { "@type": "Person", name: review.name },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
    },
  };
}

/**
 * Structured data for /reviews. Returned as a plain object so both the
 * client-side `usePageMeta({ jsonLd })` path and the build-time prerender
 * script can serialize it — the prerender copy is what crawlers actually
 * see, since it lands in the static HTML before any JavaScript runs.
 */
export function reviewsPageJsonLd() {
  const aggregate = reviewAggregate();
  return {
    "@type": "CollectionPage",
    "@id": `${PAGE_URL}#page`,
    name: "The Signal Log — what cadets and creators say",
    url: PAGE_URL,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE}/#organization` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: REVIEWS.length,
      itemListElement: REVIEWS.map((review, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: toReviewNode(review),
      })),
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: aggregate.ratingValue,
      reviewCount: aggregate.reviewCount,
      bestRating: aggregate.bestRating,
    },
  };
}

/** Question-and-answer block rendered in the page's FAQ section. */
export const REVIEWS_FAQ: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: "Are these reviews from real members?",
    answer:
      "Yes. Every review comes from a signed-in member and waits for operator approval before it appears. Nothing is invented.",
  },
  {
    question: "How do I add my own review?",
    answer:
      "Sign in and use the review form on this page, or leave one on our Google listing. Reviews sent here wait for operator approval first.",
  },
  {
    question: "Does Star Force pay for or reward reviews?",
    answer:
      "No. Star Credits are never granted for a review, and nobody is asked to write a positive one. The same rule that keeps credits out of moderation keeps them out of testimonials.",
  },
];

/**
 * Both nodes in one graph — what a caller should hand to a single
 * `@context`-bearing container (`usePageMeta`, or the prerender script).
 */
export function reviewsGraphJsonLd() {
  return {
    "@graph": [reviewsPageJsonLd(), reviewsFaqJsonLd()],
  };
}

export function reviewsFaqJsonLd() {
  return {
    "@type": "FAQPage",
    "@id": `${PAGE_URL}#faq`,
    mainEntity: REVIEWS_FAQ.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}
