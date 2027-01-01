import { useEffect, useRef, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { SiteShell, PageHero, HoloCard, NeonButton } from "@/components/uf";
import { ScrollReveal, ScaleReveal } from "@/hooks/use-scroll-reveal";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import {
  REVIEWS_FAQ,
  GOOGLE_REVIEW_ENABLED,
  googleReviewUrl,
} from "@/lib/reviews";

const PAGE_URL = "https://starforcebase1198.com/reviews";

declare global {
  /** Injected by the TrustBox bootstrap script in index.html. */
  interface Window {
    Trustpilot?: {
      loadFromElement: (element: HTMLElement, force?: boolean) => void;
    };
  }
}

/**
 * Trustpilot TrustBox — "Review Collector" bar (the free-plan widget; the
 * account-bound template/business-unit ids come from Trustpilot's snippet and
 * must never be guessed).
 *
 * The bootstrap script in index.html loads async and only defines
 * window.Trustpilot, so — per Trustpilot's single-page-application guide —
 * the effect waits for it and then asks Trustpilot to render into this div.
 * Trustpilot's loadFromElement skips a container whose first child is already
 * its iframe, so the script's own auto-scan, StrictMode's double effect, and
 * this effect can all fire without ever double-rendering the bar.
 *
 * Placement matters more than styling here: the widget's canvas paints white
 * inside Trustpilot's cross-origin iframe (nothing inside it can be styled
 * from this side), and a white box mid-page reads as a bug on this dark
 * theme. It therefore lives at the very BOTTOM of /reviews — an exit badge
 * after the FAQ, where a small white element reads as an outbound link
 * rather than a page centerpiece. The sf-glass frame and the sub-750px
 * width (Trustpilot paints white around its content above that) keep it at
 * chip scale.
 */
function TrustBox() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = ref.current;
      if (cancelled || !el) {
        window.clearInterval(timer);
        return;
      }
      if (!window.Trustpilot) {
        // Async script still in flight — poll for ~5s, then give up quietly.
        if (++tries >= 50) window.clearInterval(timer);
        return;
      }
      window.clearInterval(timer);
      window.Trustpilot.loadFromElement(el);
    }, 100);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="sf-glass mx-auto mt-8 w-full max-w-[340px] overflow-hidden rounded-xl p-1.5">
      <div
        ref={ref}
        className="trustpilot-widget"
        data-locale="en-US"
        data-template-id="56278e9abfbbba0bdcd568bc"
        data-businessunit-id="6ada88aef9e712e2988df4ae"
        data-style-height="52px"
        data-style-width="100%"
      >
        <a
          href="https://www.trustpilot.com/review/starforcebase1198.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Trustpilot
        </a>
      </div>
    </div>
  );
}

/** Star row — the number lives in `aria-label`, the glyphs are decorative. */
function StarRow({ value }: { value: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={
            i <= value
              ? "h-3.5 w-3.5 text-[var(--uf-gold)]"
              : "h-3.5 w-3.5 text-[var(--uf-muted)] opacity-40"
          }
          fill="currentColor"
        />
      ))}
    </span>
  );
}

export default function Reviews() {
  usePageMeta({
    title: "Fleet Reviews | Star Force Base 1198",
    description:
      "Reviews from Star Force Base 1198 members, approved by an operator before publishing — plus how to add yours.",
    canonical: PAGE_URL,
  });

  return (
    <SiteShell>
      <PageHero
        eyebrow="Fleet Reviews"
        title="What the fleet says after the debrief."
        lead="Reviews from signed-in members. Every review waits for operator approval before it appears here."
        primary={{ label: "Join the base", href: "/auth", variant: "primary" }}
        secondary={{ label: "Read fleet stories", href: "/stories", variant: "ghost" }}
      />

      {/* ---- CTA band ---------------------------------------------------- */}
      <section className="uf-section max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-12">
        <HoloCard>
          <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <span className="uf-eyebrow uf-eyebrow--gold">
                Send your own
              </span>
              <h2 className="mt-2 text-2xl font-semibold">
                Two minutes. Your words, not ours.
              </h2>
              <p className="text-uf-muted mt-2 text-sm leading-6 max-w-xl">
                Log what actually happened — your first featured entry, a sector
                you charted, a promotion you earned. Specific beats flattering,
                and nobody is paid or credited for a review.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href="#transmit">
                <NeonButton variant="primary">Send yours</NeonButton>
              </a>
              {GOOGLE_REVIEW_ENABLED ? (
                <a
                  href={googleReviewUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <NeonButton variant="ghost">Leave a Google review</NeonButton>
                </a>
              ) : null}
              <Link to="/first-watch">
                <NeonButton variant="ghost">Start First Watch</NeonButton>
              </Link>
            </div>
          </div>
        </HoloCard>
      </section>

      {/* ---- Submit your own ------------------------------------------------ */}
      <section
        id="transmit"
        className="uf-section max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-12"
      >
        <header className="mb-6">
          <span className="uf-eyebrow">Transmit yours</span>
          <h2 className="text-3xl font-semibold mt-2">Add your call sign to the log.</h2>
          <p className="text-uf-muted text-sm mt-2 max-w-2xl">
            Every submission lands in the operator queue first. Nothing renders
            until it&apos;s approved, and nobody is paid or credited for one.
          </p>
        </header>
        <SubmitReviewForm />
      </section>

      {/* ---- Approved member submissions ---------------------------------- */}
      <MemberReviews />

      {/* ---- FAQ — rendered open so crawlers see the answers -------------- */}
      <section className="uf-section max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-12 pb-20">
        <header className="mb-6">
          <span className="uf-eyebrow">Standing questions</span>
          <h2 className="text-3xl font-semibold mt-2">
            Before you transmit.
          </h2>
        </header>
        <div className="grid gap-4">
          {REVIEWS_FAQ.map((entry, idx) => (
            <ScrollReveal key={entry.question} staggerIndex={idx}>
              <HoloCard>
                <h3 className="text-base font-semibold">{entry.question}</h3>
                <p className="text-uf-muted mt-2 text-sm leading-6">
                  {entry.answer}
                </p>
              </HoloCard>
            </ScrollReveal>
          ))}
        </div>

        {/* Trustpilot exit badge — deliberately last, so the widget's white
            canvas sits at the page boundary, never mid-page. */}
        <TrustBox />
      </section>
    </SiteShell>
  );
}

// ---------------------------------------------------------------------------
// Member reviews — Convex-backed and operator-approved.
// ---------------------------------------------------------------------------

const FIELD =
  "mt-1 w-full rounded-md border border-[color:var(--uf-border)] px-3 py-2 text-sm bg-[rgba(16,24,39,0.5)]";
const LABEL = "text-xs uppercase tracking-[0.16em] text-uf-muted";

function SubmitReviewForm() {
  const { isAuthenticated, isLoading } = useAuth();
  const submit = useMutation(api.siteReviews.submit);
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [callSign, setCallSign] = useState("");
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return <div className="uf-skeleton" style={{ height: 260 }} />;
  }

  if (!isAuthenticated) {
    return (
      <HoloCard>
        <p className="text-uf-muted text-sm">
          Sign in to transmit a review — the log only carries attributed
          entries.{' '}
          <Link to="/auth?returnTo=/reviews" className="text-[var(--uf-cyan)]">
            Open auth
          </Link>
        </p>
      </HoloCard>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await submit({
        headline: headline.trim(),
        body: body.trim(),
        rating,
        callSign: callSign.trim() || undefined,
        role: role.trim() || undefined,
      });
      setHeadline("");
      setBody("");
      setCallSign("");
      setRole("");
      toast.success("Transmission received — pending operator review.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <HoloCard>
      <form className="grid gap-4" onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={LABEL}>
            Headline
            <input
              className={FIELD}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              required
              minLength={6}
              maxLength={120}
              placeholder="What changed for you on the base?"
            />
          </label>
          <label className={LABEL}>
            Rating
            <select
              className={FIELD}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={LABEL}>
          Your transmission
          <textarea
            className={FIELD}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            minLength={40}
            maxLength={2000}
            rows={6}
            placeholder="What actually happened — your first featured entry, a sector you charted, a promotion you earned."
          />
        </label>
        <p className="text-uf-muted -mt-2 text-xs">
          {body.trim().length} characters · minimum 40
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={LABEL}>
            Call sign (optional)
            <input
              className={FIELD}
              value={callSign}
              onChange={(e) => setCallSign(e.target.value)}
              maxLength={40}
              placeholder="Your call sign"
            />
          </label>
          <label className={LABEL}>
            Duty station (optional)
            <input
              className={FIELD}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              maxLength={60}
              placeholder="Your duty station"
            />
          </label>
        </div>
        <div>
          <NeonButton variant="primary" type="submit" disabled={busy} loading={busy}>
            Send for review
          </NeonButton>
        </div>
      </form>
    </HoloCard>
  );
}

function MemberReviews() {
  const reviews = useQuery(api.siteReviews.listApproved, { limit: 24 });
  if (!reviews || reviews.length === 0) return null;

  return (
    <section className="uf-section max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
      <header className="mb-6">
        <span className="uf-eyebrow">Fresh from the fleet</span>
        <h2 className="text-3xl font-semibold mt-2">
          Member reviews, approved and published.
        </h2>
        <p className="text-uf-muted text-sm mt-2 max-w-2xl">
          Sent through the form and cleared by an operator before publishing.
        </p>
      </header>
      <div className="uf-grid uf-grid--3">
        {reviews.map((review, idx) => {
          const day = new Date(review.createdAt).toISOString().slice(0, 10);
          return (
            <ScaleReveal key={review.id} staggerIndex={idx % 3}>
              <HoloCard className="flex h-full flex-col">
                <div className="flex items-center justify-between gap-3">
                  <StarRow value={review.rating} />
                  <time className="font-mono text-[11px] text-uf-muted" dateTime={day}>
                    {day}
                  </time>
                </div>
                <h3 className="mt-3 text-base font-semibold leading-6">
                  {review.headline}
                </h3>
                <p className="text-uf-muted mt-2 flex-1 text-sm leading-6">
                  {review.body}
                </p>
                <footer className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-sm font-semibold">{review.authorName}</span>
                  {review.callSign ? (
                    <span className="text-xs text-[var(--uf-cyan)]">
                      “{review.callSign}”
                    </span>
                  ) : null}
                  {review.role ? (
                    <span className="text-xs text-uf-muted">{review.role}</span>
                  ) : null}
                </footer>
              </HoloCard>
            </ScaleReveal>
          );
        })}
      </div>
    </section>
  );
}
