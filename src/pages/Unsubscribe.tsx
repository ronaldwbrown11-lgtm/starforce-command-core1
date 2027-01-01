import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { SiteShell, PageHero, HoloCard, NeonButton } from "@/components/uf";
import { usePageMeta } from "@/hooks/use-page-meta";

/** Public unsubscribe page linked from every newsletter and digest email. */
export default function Unsubscribe() {
  const [params] = useSearchParams();
  const unsubscribe = useMutation(api.newsletter.unsubscribe);
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  usePageMeta({
    title: "Unsubscribe — Star Force Base 1198",
    description: "Stop the Star Force Base 1198 newsletter and weekly digest emails.",
    noindex: true,
  });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await unsubscribe({ email: email.trim() });
      setDone(true);
      toast.success("You are unsubscribed.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update your email settings.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteShell>
      <PageHero
        eyebrow="Fleet Dispatch"
        title="Unsubscribe"
        lead="Stop the briefing dossier follow-up and the Monday fleet digest."
      />
      <section className="uf-section mx-auto max-w-[620px] px-4 pb-20 sm:px-6 lg:px-12">
        <HoloCard>
          {done ? (
            <p role="status" className="text-sm text-uf-muted">
              You will no longer receive newsletter emails at{" "}
              <strong className="text-uf-text">{email}</strong>. You can sign up
              again at any time from the opening page.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4">
              <label className="text-xs uppercase tracking-[0.16em] text-uf-muted">
                Email address
                <input
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-md border border-[color:var(--uf-border)] bg-[rgba(16,24,39,0.6)] px-3 py-2 text-sm normal-case tracking-normal text-uf-text"
                />
              </label>
              <div>
                <NeonButton variant="primary" type="submit" disabled={busy} loading={busy}>
                  Unsubscribe
                </NeonButton>
              </div>
            </form>
          )}
        </HoloCard>
      </section>
    </SiteShell>
  );
}
