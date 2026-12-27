import { LegalPage } from "@/components/uf/LegalPage";

import { usePageMeta } from "@/hooks/use-page-meta";

const CONTACT_EMAIL = "admin@starforcebase1198.com";

export default function Accessibility() {
  usePageMeta({
    title: "Accessibility Statement — Star Force Base 1198",
    description:
      "How Star Force Base 1198 works toward WCAG 2.2 level AA, what we have built, known gaps, and how to report an accessibility problem.",
    noindex: false,
  });

  return (
    <LegalPage
      eyebrow="Accessibility"
      title="Accessibility Statement"
      lead="How Star Force Base 1198 works to make the site usable for everyone, including people with disabilities."
      updated="December 2026"
      sections={[
        {
          heading: "Our commitment",
          body: (
            <>
              <p>
                Star Force Base 1198 ("we", "us") is a public website. We want
                every visitor to read, watch, listen, and take part, including
                people with disabilities.
              </p>
              <p>
                The Americans with Disabilities Act (ADA) asks websites to be
                accessible. The widely used standard for web accessibility is
                the Web Content Accessibility Guidelines (WCAG), published by
                the W3C. We aim to meet WCAG 2.2 level AA.
              </p>
              <p>
                We do not claim full compliance today. This page explains what
                we have done, what we still need to fix, and how to tell us
                about a problem.
              </p>
            </>
          ),
        },
        {
          heading: "What the site already does",
          body: (
            <>
              <p>
                <strong>Keyboard access.</strong> Navigation, menus, forms, and
                player controls work without a mouse. A "Skip to content" link
                lets keyboard users jump past the header to the page content.
              </p>
              <p>
                <strong>Visible focus.</strong> Controls show a visible focus
                outline when you move to them with the keyboard.
              </p>
              <p>
                <strong>Structure.</strong> Pages use headings, landmarks, and
                lists so screen readers can move through them. Buttons and
                images that convey meaning have text labels. Decorative images
                are hidden from screen readers.
              </p>
              <p>
                <strong>Motion.</strong> Animations reduce or stop when your
                device asks for reduced motion. The page also works at larger
                text sizes and at 200% zoom.
              </p>
              <p>
                <strong>Language.</strong> The site has an English and Spanish
                toggle, and page language is marked for screen readers.
              </p>
            </>
          ),
        },
        {
          heading: "Media: captions and transcripts",
          body: (
            <>
              <p>
                Videos can carry a caption file (WebVTT) and a written
                transcript. Audio episodes can carry a written transcript. When
                present, the video player shows captions, and a "Read
                transcript" section appears with the media.
              </p>
              <p>
                Operators add these in the Operator Console under Content →
                Transmissions ("Captions file URL" and "Transcript"). We are
                still adding captions and transcripts to older transmissions.
              </p>
              <p>
                If you need a transcript for a specific transmission before it
                is posted, email us and we will send it to you.
              </p>
            </>
          ),
        },
        {
          heading: "Known gaps",
          body: (
            <>
              <p>
                Not all existing videos and audio episodes have captions or
                transcripts yet.
              </p>
              <p>
                Some pages include third-party content, such as YouTube or
                Vimeo video players and the Trustpilot review widget. We do not
                control how those services handle accessibility. We can provide
                the same information in another format on request.
              </p>
              <p>
                The 3D Star Atlas and galaxy map are visual tools. They may be
                hard to use with a screen reader or with limited motor control.
                We are reviewing them for keyboard use and text alternatives.
              </p>
              <p>
                Some smaller text uses muted colors on dark backgrounds. We are
                checking these colors to meet the WCAG contrast levels.
              </p>
            </>
          ),
        },
        {
          heading: "Feedback and contact",
          body: (
            <>
              <p>
                If you find a page you cannot use, or something that blocks you,
                tell us. Email{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=Accessibility`}
                  className="text-uf-cyan underline"
                >
                  {CONTACT_EMAIL}
                </a>{" "}
                and put "Accessibility" in the subject line.
              </p>
              <p>
                Please include the page address, what you tried to do, and what
                happened. We aim to reply within 5 business days. If you need
                content in another format, ask us and we will work with you.
              </p>
              <p>
                You can also report a problem through the Support page. We keep
                a record of reports and fixes.
              </p>
            </>
          ),
        },
        {
          heading: "Formal reports and buyers",
          body: (
            <p>
              If you need an Accessibility Conformance Report (often called a
              VPAT) for a purchase, a school, or a public agency, email{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=Accessibility%20report%20request`}
                className="text-uf-cyan underline"
              >
                {CONTACT_EMAIL}
              </a>{" "}
              and tell us what you need. We will prepare one that describes the
              site as it is today.
            </p>
          ),
        },
        {
          heading: "Ongoing review",
          body: (
            <p>
              We check the site with automated accessibility tools and with
              manual keyboard and screen-reader checks. We update this page
              when we fix a gap or change how the site works. If a change makes
              something harder to use, we want to know.
            </p>
          ),
        },
      ]}
    />
  );
}
