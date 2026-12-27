import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { SiteShell, PageHero, HoloCard, StatusPill } from "@/components/uf";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Headphones } from "lucide-react";

import { usePageMeta } from "@/hooks/use-page-meta";
type Transmission = Doc<"transmissions"> & {
  coverUrl?: string | null;
  fileUrl?: string | null;
};

// Resolve which source actually plays: an operator-uploaded video file first,
// falling back to an external URL (YouTube / Vimeo / direct .mp4 link).
function playableUrl(t: Transmission): string | null {
  return t.fileUrl ?? t.videoUrl ?? null;
}

// Audio vs video (#29): a transmission is audio when it carries an audioUrl
// (podcast episodes, mission recordings, audio lore deep-dives).
function kindOf(t: Transmission): "audio" | "video" {
  return t.audioUrl ? "audio" : "video";
}

// A podcast is a TYPE, not a format: episodes can be audio-only or full
// video. Drives the Podcasts tab grouping and the card badges.
function isPodcast(t: Transmission): boolean {
  return t.transmissionType === "podcast";
}

// Tab membership: the Podcasts tab gathers every audio-format row PLUS any
// podcast-typed video episodes; the Video tab keeps all video-format rows
// (podcast videos appear in both — they are still watchable videos).
function inTab(t: Transmission, tab: TabKey): boolean {
  if (tab === "all") return true;
  if (tab === "audio") return kindOf(t) === "audio" || isPodcast(t);
  return kindOf(t) === "video";
}

function embedUrl(url: string): { kind: "embed"; src: string } | { kind: "video"; src: string } | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: "embed", src: `https://www.youtube.com/embed/${yt[1]}` };
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return { kind: "embed", src: `https://player.vimeo.com/video/${vimeo[1]}` };
  if (/\.(mp4|webm|ogg|ogv|m4v)(\?.*)?$/i.test(url)) return { kind: "video", src: url };
  return null;
}

export function Player({ url, title, directVideo, autoPlay, captionsUrl }: { url: string; title: string; directVideo?: boolean; autoPlay?: boolean; captionsUrl?: string | null }) {
  // Operator-uploaded files (Convex storage URLs) are always direct video.
  if (directVideo) {
    return (
      <video
        src={url}
        controls
        autoPlay={autoPlay}
        preload="metadata"
        crossOrigin={captionsUrl ? "anonymous" : undefined}
        className="absolute inset-0 h-full w-full object-contain bg-black"
      >
        {captionsUrl ? (
          <track kind="captions" src={captionsUrl} srcLang="en" label="English captions" default />
        ) : null}
      </video>
    );
  }
  const parsed = embedUrl(url);
  if (!parsed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <a href={url} target="_blank" rel="noopener noreferrer" className="uf-btn uf-btn--primary">
          Watch on external site
        </a>
      </div>
    );
  }
  if (parsed.kind === "embed") {
    const src = autoPlay
      ? `${parsed.src}${parsed.src.includes("?") ? "&" : "?"}autoplay=1`
      : parsed.src;
    return (
      <iframe
        src={src}
        title={title}
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <video
      src={parsed.src}
      controls
      autoPlay={autoPlay}
      preload="metadata"
      crossOrigin={captionsUrl ? "anonymous" : undefined}
      className="absolute inset-0 h-full w-full object-contain bg-black"
    >
      {captionsUrl ? (
        <track kind="captions" src={captionsUrl} srcLang="en" label="English captions" default />
      ) : null}
    </video>
  );
}

// Written transcript under a video or audio block (accessibility, WCAG 1.2.1).
function Transcript({ text }: { text?: string | null }) {
  if (!text?.trim()) return null;
  return (
    <details className="mt-3 rounded-md border border-[color:var(--uf-border)] bg-black/30 p-3 text-sm text-uf-muted">
      <summary className="cursor-pointer text-uf-text">Read transcript</summary>
      <p className="mt-2 whitespace-pre-line leading-relaxed">{text}</p>
    </details>
  );
}

// Podcast / audio card (#29) — styled player block with an inline <audio>.
function AudioCard({ t }: { t: Transmission }) {
  return (
    <div className="rounded-md border border-[color:var(--uf-border)] bg-black/40 p-4">
      <div className="flex items-center gap-3 mb-3">
        <div
          className="h-10 w-10 rounded-full grid place-items-center"
          style={{ background: "linear-gradient(135deg, rgba(0,229,255,0.2), rgba(139,92,246,0.28))" }}
        >
          <Headphones className="h-5 w-5 text-uf-cyan" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">{t.title}</p>
          <p className="text-xs text-uf-muted mt-0.5">
            {t.transmissionType === "podcast" ? "Podcast" : "Audio briefing"}
            {t.durationSeconds ? ` • ${Math.round(t.durationSeconds / 60)} min` : ""}
          </p>
        </div>
      </div>
      <audio src={t.audioUrl!} controls preload="metadata" className="w-full" />
      <Transcript text={t.transcript} />
    </div>
  );
}

const TABS = [
  { key: "all", label: "All" },
  { key: "video", label: "Video" },
  { key: "audio", label: "Podcasts & Audio" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

// Deep links (nav → Podcasts) select a tab via ?tab=. `audio` and the
// friendlier alias `podcasts` both open the Podcasts & Audio tab.
function tabFromParam(value: string | null): TabKey | null {
  if (value === "audio" || value === "podcasts") return "audio";
  if (value === "video") return "video";
  if (value === "all") return "all";
  return null;
}

export default function Videos() {
  const featured = useQuery(api.content.featuredTransmission);
  const list = useQuery(api.content.listTransmissions, { limit: 12 });
  const [active, setActive] = useState<Transmission | null>(null);
  const [searchParams] = useSearchParams();
  const paramTab = tabFromParam(searchParams.get("tab"));
  const [tab, setTab] = useState<TabKey>(paramTab ?? "all");

  // Re-select when the nav deep link changes (e.g. clicking Podcasts while
  // already on the page). Manual tab clicks keep their own state.
  useEffect(() => {
    if (paramTab) setTab(paramTab);
  }, [paramTab]);

  const filtered = (list ?? []).filter((t) => inTab(t, tab));

  const renderThumb = (t: Transmission) => {
    if (kindOf(t) === "audio") return <AudioCard t={t} />;
    const url = playableUrl(t);
    return url ? (
      <div className="relative aspect-video overflow-hidden">
        <Player url={url} title={t.title} directVideo={!!t.fileUrl} captionsUrl={t.captionsUrl} />
      </div>
    ) : (
      <div
        className="aspect-video mb-3 rounded-md flex items-center justify-center text-uf-muted text-xs uppercase tracking-[0.16em]"
        style={{ background: "linear-gradient(180deg, rgba(0,229,255,0.06), rgba(139,92,246,0.08))" }}
      >
        {t.transmissionType ?? "briefing"}
      </div>
    );
  };
  usePageMeta({
    title: "Transmissions — Star Force Base 1198",
    description: "Watch fleet transmissions, mission briefings, command broadcasts, and listen to fleet podcasts.",
    noindex: false,
  });

  const featuredIsAudio = featured ? kindOf(featured) === "audio" : false;

  return (
    <SiteShell>
      <PageHero
        eyebrow="Transmissions"
        title="Audio/Visual Archive"
        lead="Featured briefings, mission recordings, lore deep-dives, and fleet podcasts."
        primary={{ label: "Submit Story", href: "/submit", variant: "primary" }}
        secondary={{ label: "Watch Featured", href: "#featured", variant: "ghost" }}
      />
      <section id="featured" className="uf-section max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
        {featured === undefined ? (
          <div className="uf-skeleton" style={{ height: 280 }} />
        ) : featured === null ? (
          <div className="uf-empty">No featured transmission yet.</div>
        ) : (
          <HoloCard className="!p-0 overflow-hidden">
            {featuredIsAudio ? (
              <div className="p-6">
                <AudioCard t={featured} />
                <p className="text-uf-muted text-sm mt-4">{featured.description}</p>
              </div>
            ) : (
              <>
                <div className="relative aspect-video bg-black">
                  {playableUrl(featured) ? (
                    <Player
                      url={playableUrl(featured)!}
                      title={featured.title}
                      directVideo={!!featured.fileUrl}
                      captionsUrl={featured.captionsUrl}
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-uf-muted text-[clamp(2rem,5vw,3.5rem)] font-semibold opacity-20 tracking-widest">
                      {featured.title}
                    </span>
                  )}
                </div>
                <div className="p-6">
                  <p className="text-uf-muted text-sm">{featured.description}</p>
                  <Transcript text={featured.transcript} />
                </div>
              </>
            )}
            <header className="p-6 pt-0 flex items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">{featured.title}</h2>
              <div className="flex items-center gap-2 shrink-0">
                {isPodcast(featured) && (
                  <StatusPill variant="violet">Podcast</StatusPill>
                )}
                <StatusPill variant="info">Featured</StatusPill>
              </div>
            </header>
          </HoloCard>
        )}
      </section>
      <section className="uf-section max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="uf-eyebrow">All transmissions</span>
            <h2 className="text-3xl font-semibold mt-2">
              {list === undefined ? "Loading…" : `${filtered.length} transmissions.`}
            </h2>
          </div>
          <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Archive format">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={
                  tab === t.key
                    ? "uf-btn uf-btn--primary text-xs"
                    : "uf-btn uf-btn--ghost text-xs"
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>
        {filtered.length === 0 && list !== undefined ? (
          <div className="uf-empty">
            {tab === "audio"
              ? "No podcasts yet — the Bridge is cutting tape."
              : "No transmissions yet."}
          </div>
        ) : (
          <div className="uf-grid uf-grid--3">
            {filtered.map((t) =>
              kindOf(t) === "audio" ? (
                <HoloCard key={t._id}>
                  <AudioCard t={t} />
                  <p className="text-uf-muted text-sm mt-2">{t.description}</p>
                </HoloCard>
              ) : (
                <HoloCard key={t._id} className={playableUrl(t) ? "cursor-pointer transition-transform hover:-translate-y-1" : ""}>
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => playableUrl(t) && setActive(t)}
                    aria-label={playableUrl(t) ? `Watch ${t.title}` : undefined}
                  >
                    {renderThumb(t)}
                  </button>
                  {isPodcast(t) && (
                    <div className="mt-3">
                      <StatusPill variant="violet">Podcast</StatusPill>
                    </div>
                  )}
                  <h3 className="text-lg font-semibold">{t.title}</h3>
                  <p className="text-uf-muted text-sm mt-2">{t.description}</p>
                  {playableUrl(t) && (
                    <button
                      type="button"
                      className="mt-3 uf-btn uf-btn--ghost text-xs"
                      onClick={() => setActive(t)}
                    >
                      ▶ Watch
                    </button>
                  )}
                </HoloCard>
              ),
            )}
            {list === undefined && [0, 1, 2].map((i) => <div key={i} className="uf-skeleton" style={{ height: 220 }} />)}
          </div>
        )}
      </section>

      {active && playableUrl(active) && kindOf(active) === "video" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          onClick={() => setActive(null)}
        >
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-[color:var(--uf-border)]">
              <Player
                url={playableUrl(active)!}
                title={active.title}
                directVideo={!!active.fileUrl}
                captionsUrl={active.captionsUrl}
              />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">{active.title}</h3>
              <button
                type="button"
                className="uf-btn uf-btn--ghost"
                onClick={() => setActive(null)}
              >
                Close ✕
              </button>
            </div>
            <Transcript text={active.transcript} />
          </div>
        </div>
      )}
    </SiteShell>
  );
}
