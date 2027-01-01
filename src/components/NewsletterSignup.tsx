import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { Mail, Send } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { NeonButton } from "@/components/uf";

/**
 * Opening-page newsletter sign-up — free briefing dossier + Monday digest.
 * No account required. The welcome email is sent by Convex after sign-up.
 */
export default function NewsletterSignup() {
  const subscribe = useMutation(api.newsletter.subscribe);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await subscribe({ email: email.trim() });
      setSent(true);
      toast.success("Dossier sent — check your inbox.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not sign you up. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="newsletter"
      aria-labelledby="newsletter-title"
      className="relative px-4 pb-8 sm:px-6 lg:px-12"
    >
      <div className="uf-container">
        <div
          className="mx-auto grid w-full max-w-5xl gap-6 rounded-md border border-[color:var(--uf-border)] p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8"
          style={{
            background:
              "radial-gradient(600px 300px at 15% 20%, rgba(0,229,255,0.16), transparent 65%), linear-gradient(135deg, rgba(0,229,255,0.08), rgba(139,92,246,0.10))",
          }}
        >
          <div className="min-w-0">
            <span className="uf-eyebrow flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" aria-hidden />
              Free briefing dossier
            </span>
            <h2 id="newsletter-title" className="mt-2 text-2xl md:text-3xl font-semibold">
              Start with the declassified dossier.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-uf-muted">
              Get the Star Force Base 1198 briefing dossier by email. It includes
              the Kai Meridian personnel file, the graviton propulsion technology
              note, and links into the archive.
            </p>
            <p className="mt-2 text-xs text-uf-muted">
              Then one email each Monday with new stories, lore, videos, missions,
              and upcoming events. Unsubscribe anytime.
            </p>
            <p className="mt-2 text-xs">
              <Link to="/dossier" className="text-[var(--uf-cyan)]">
                Preview the dossier
              </Link>
            </p>
          </div>

          <div className="w-full md:w-[340px]">
            {sent ? (
              <div
                role="status"
                className="rounded-md border border-[rgba(45,255,136,0.4)] bg-[rgba(45,255,136,0.08)] p-4 text-sm"
              >
                <p className="font-semibold">Dossier sent.</p>
                <p className="mt-1 text-uf-muted text-xs">
                  Check your inbox for the briefing.{" "}
                  <Link to="/dossier" className="text-[var(--uf-cyan)]">
                    Read it now
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="grid gap-3">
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
                <NeonButton variant="primary" type="submit" disabled={busy} loading={busy}>
                  <Send className="mr-2 h-4 w-4" aria-hidden />
                  Send me the dossier
                </NeonButton>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
