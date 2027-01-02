import { Download, Printer } from "lucide-react";
import { Link } from "react-router";
import { SiteShell, PageHero, HoloCard, NeonButton } from "@/components/uf";
import { usePageMeta } from "@/hooks/use-page-meta";

/**
 * Public briefing dossier — the free lead magnet offered on the opening page
 * and sent in the newsletter welcome email. Canon-safe: uses only confirmed
 * canon references (Rita DeAngelo, Graviton Propulsion System, Star Force: War
 * Front, 30th Century Man: The Star Force Files) and no invented specs.
 */
export default function Dossier() {
  usePageMeta({
    title: "Briefing Dossier — Star Force Base 1198",
    description:
      "A declassified briefing on Star Force Base 1198: operational context, the Rita DeAngelo service record, and a separate technical record on graviton propulsion.",
    canonical: "https://starforcebase1198.com/dossier",
  });

  return (
    <SiteShell>
      <PageHero
        eyebrow="Declassified / Public Briefing"
        title="Star Force Base 1198 — Briefing Dossier"
        lead="A short briefing for new personnel: the 30th-century frontier, the Rita DeAngelo service record, and a separate technical record on graviton propulsion."
        primary={{ label: "Get new briefings", href: "/#newsletter", variant: "primary" }}
        secondary={{ label: "Explore the archive", href: "/stories", variant: "ghost" }}
      />

      <section className="uf-section mx-auto max-w-[900px] px-4 pb-20 sm:px-6 lg:px-12">
        <HoloCard>
          <header className="border-b border-[color:var(--uf-border)] pb-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--uf-cyan)]">
              Star Force Base 1198 — Restricted Archive
            </p>
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-uf-muted text-xs uppercase tracking-[0.14em]">
                  Document ID
                </dt>
                <dd className="font-mono">SF-1198-CMD-004 · SF-1198-CMD-005</dd>
              </div>
              <div>
                <dt className="text-uf-muted text-xs uppercase tracking-[0.14em]">
                  Clearance
                </dt>
                <dd>Declassified / Public Briefing</dd>
              </div>
              <div>
                <dt className="text-uf-muted text-xs uppercase tracking-[0.14em]">
                  Authorizing officer
                </dt>
                <dd>Command Archives, Sector 1198</dd>
              </div>
              <div>
                <dt className="text-uf-muted text-xs uppercase tracking-[0.14em]">
                  Subject
                </dt>
                <dd>Welcome Briefing &amp; Priority Subject File: The 30th-Century Frontier</dd>
              </div>
            </dl>
          </header>

          <article className="mt-6 grid gap-8 text-sm leading-7">
            <section aria-labelledby="dossier-section-1">
              <h2
                id="dossier-section-1"
                className="text-base font-semibold uppercase tracking-[0.12em] text-[var(--uf-gold)]"
              >
                Section 1 — Operational Context
              </h2>
              <p className="mt-2 text-uf-muted">
                If you are reading this file, you have been granted Level-1 access
                to the historical and tactical records of Star Force Base 1198.
              </p>
              <p className="mt-2 text-uf-muted">
                By the 30th century, humanity's survival no longer hinges on
                planetary borders. It is decided in the deep-space corridors
                between star systems. From the deployment of graviton propulsion
                drives to frontline engagements fought by Star Force and Ultra
                Force units, this dossier collects key background intelligence
                normally kept with active fleet personnel.
              </p>
            </section>

            <section aria-labelledby="dossier-section-2">
              <h2
                id="dossier-section-2"
                className="text-base font-semibold uppercase tracking-[0.12em] text-[var(--uf-gold)]"
              >
                Section 2 — Service Record: Rita DeAngelo
              </h2>
              <dl className="mt-2 grid gap-1">
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Name:</dt>
                  <dd className="font-semibold">Rita DeAngelo</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Rank:</dt>
                  <dd>Lieutenant Commander</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Service Number:</dt>
                  <dd>SF-OMEGA-7741-RD</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Current Assignment:</dt>
                  <dd>CO, U.S.S. Starina V 5th Fleet</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Augmentation:</dt>
                  <dd>OMEGA - Full Cybernetic Frame (99.4% Neural Integration)</dd>
                </div>
              </dl>
              <p className="mt-3 text-uf-muted">
                Starforce Academy enrollment in 2989. Fighter pilot in the 7th
                Tactical Wing. Flight instructor at Lontoc Starbase Academy.
                Survived the Battle of Lontoc Corridor and completed the OMEGA
                Cybernetic Reconstruction Program. Chief Helmsman of the
                U.S.S. Necromancer, then field promotion to Captain. Commanding
                Officer of the U.S.S. Starina V since 2998.
              </p>
              <blockquote className="mt-3 border-l-2 border-[var(--uf-gold)] bg-[rgba(16,24,39,0.45)] px-4 py-3 text-uf-text">
                “Captain DeAngelo commands with the precision of a surgeon and
                the instincts of a predator.”
                <footer className="mt-1 text-xs text-uf-muted">
                  — Fleet Admiral Maren Okafor, Psych Profile assessment
                </footer>
              </blockquote>
            </section>

            <section aria-labelledby="dossier-section-3">
              <h2
                id="dossier-section-3"
                className="text-base font-semibold uppercase tracking-[0.12em] text-[var(--uf-gold)]"
              >
                Section 3 — Separate Record: Graviton Propulsion
              </h2>
              <p className="mt-2 text-xs uppercase tracking-[0.14em] text-uf-muted">
                Separate record · Document SF-1198-CMD-005 · File Type:
                Technical Record
              </p>
              <dl className="mt-3 grid gap-1">
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Designation:</dt>
                  <dd className="font-semibold">Graviton Propulsion System</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-uf-muted">Classification:</dt>
                  <dd>Strategic fleet asset</dd>
                </div>
              </dl>
              <p className="mt-3 text-uf-muted">
                Conventional thrust engines made multi-system transit impractical
                for sustained military campaigns. Graviton drives manipulate
                localized gravity wells. This lets capital ships and
                rapid-response vessels cross vast distances while reducing
                inertial strain on the crew.
              </p>
              <h3 className="mt-4 text-sm font-semibold text-uf-text">
                Known limitations &amp; field risks
              </h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-uf-muted">
                <li>
                  <strong className="text-uf-text">Signature detection:</strong>{" "}
                  High-output graviton maneuvers leave a measurable distortion
                  trail. Enemy sensors can track it if it is not properly masked.
                </li>
                <li>
                  <strong className="text-uf-text">Power allocation:</strong>{" "}
                  Engaging combat shields at maximum output during a jump
                  transition risks critical capacitor overload.
                </li>
              </ul>
            </section>

            <section aria-labelledby="dossier-section-4">
              <h2
                id="dossier-section-4"
                className="text-base font-semibold uppercase tracking-[0.12em] text-[var(--uf-gold)]"
              >
                Section 4 — Next Dispatches
              </h2>
              <ul className="mt-2 grid gap-2 text-uf-muted">
                <li>
                  <Link to="/fleet-registry" className="text-[var(--uf-cyan)]">
                    Full fleet &amp; personnel registries
                  </Link>
                </li>
                <li>
                  <Link to="/stories" className="text-[var(--uf-cyan)]">
                    Stories from the fleet
                  </Link>
                </li>
                <li>
                  <Link to="/map" className="text-[var(--uf-cyan)]">
                    Star Atlas
                  </Link>
                </li>
                <li>
                  <Link to="/honor" className="text-[var(--uf-cyan)]">
                    Wall of Honor
                  </Link>
                </li>
                <li>
                  <Link to="/first-watch" className="text-[var(--uf-cyan)]">
                    Start First Watch
                  </Link>
                </li>
              </ul>
              <p className="mt-3 text-uf-muted">
                Featured reading:{" "}
                <em>30th Century Man: The Star Force Files</em> and{" "}
                <em>Star Force: War Front</em> by Ron Brown.
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.16em] text-uf-muted">
                End of transmission
              </p>
            </section>
          </article>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--uf-border)] pt-5">
            <p className="max-w-md text-xs text-uf-muted">
              Keep this dossier on file. New declassified dispatches go out with
              the Monday fleet digest.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/dossier.pdf" download className="uf-btn uf-btn--ghost">
                <span>
                  <Download className="mr-2 inline h-4 w-4" aria-hidden />
                  Service Record PDF
                </span>
              </a>
              <a
                href="/graviton-record.pdf"
                download
                className="uf-btn uf-btn--ghost"
              >
                <span>
                  <Download className="mr-2 inline h-4 w-4" aria-hidden />
                  Graviton Record PDF
                </span>
              </a>
              <NeonButton variant="ghost" type="button" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" aria-hidden />
                Print / save as PDF
              </NeonButton>
              <Link to="/#newsletter">
                <NeonButton variant="primary">Get it by email</NeonButton>
              </Link>
            </div>
          </footer>
        </HoloCard>
      </section>
    </SiteShell>
  );
}
