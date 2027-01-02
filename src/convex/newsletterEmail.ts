"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { Resend } from "resend";

// =========================================================================
// Newsletter welcome email — sends the free briefing dossier.
// Best effort: if RESEND_API_KEY is missing, the sign-up still succeeds.
// =========================================================================

const SITE_URL = process.env.SITE_URL ?? "https://starforcebase1198.com";
const FROM =
  process.env.EMAIL_FROM ?? "Star Force Base 1198 <no-reply@starforcebase1198.com>";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dossierHtml(name: string, email: string): string {
  const unsubscribe = `${SITE_URL}/unsubscribe?email=${encodeURIComponent(email)}`;
  const section = (label: string, body: string) =>
    `<tr><td style="padding:16px 28px;border-bottom:1px solid #1E2430">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#00E5FF">${label}</p>
      <div style="font-size:14px;line-height:1.6;color:#B7C3D0">${body}</div>
    </td></tr>`;

  return `<!doctype html><html><body style="margin:0;padding:0;background:#0A0A0C;color:#F5F9FF;font-family:ui-sans-serif,system-ui,Segoe UI,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0C;padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;border:1px solid #1E2430;border-radius:12px;overflow:hidden;background:#111214">
          <tr><td style="padding:20px 28px;border-bottom:1px solid #1E2430;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#00E5FF">Star Force Base 1198 — Briefing Dossier</td></tr>
          <tr><td style="padding:28px 28px 16px">
            <h1 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#F5F9FF">Welcome aboard, ${escapeHtml(name)}</h1>
            <p style="margin:0;font-size:14px;line-height:1.6;color:#B7C3D0">Here is your declassified briefing dossier. Keep it on file. New stories, lore, videos, missions, and events reach your inbox in the Monday digest.</p>
            <p style="margin:10px 0 0;font-size:13px;line-height:1.6;color:#E6D08A">Two PDFs are attached to this email: the Rita DeAngelo service record and the separate graviton propulsion technical record.</p>
            <p style="margin:8px 0 0;font-size:12px;color:#7A8794">Documents: SF-1198-CMD-004 · SF-1198-CMD-005 · Clearance: Declassified / Public Briefing</p>
          </td></tr>
          ${section(
            "Section 1 — Opening Summary",
            `<p style="margin:0">By the 30th century, humanity's survival is decided in the deep-space corridors between star systems. This dossier collects key background intelligence on the ships, people, and technology of Star Force Base 1198: from graviton propulsion drives to frontline engagements fought by Star Force and Ultra Force units.</p>`,
          )}
          ${section(
            "Section 2 — Service Record: Rita DeAngelo",
            `<p style="margin:0 0 6px"><strong style="color:#F5F9FF">Name:</strong> Rita DeAngelo<br/>
            <strong style="color:#F5F9FF">Rank:</strong> Lieutenant Commander<br/>
            <strong style="color:#F5F9FF">Service Number:</strong> SF-OMEGA-7741-RD<br/>
            <strong style="color:#F5F9FF">Current Assignment:</strong> CO, U.S.S. Starina V 5th Fleet<br/>
            <strong style="color:#F5F9FF">Augmentation:</strong> OMEGA - Full Cybernetic Frame (99.4% Neural Integration)</p>
            <p style="margin:0 0 10px">Starforce Academy enrollment in 2989. Fighter pilot in the 7th Tactical Wing. Flight instructor at Lontoc Starbase Academy. Survived the Battle of Lontoc Corridor and completed the OMEGA Cybernetic Reconstruction Program. Chief Helmsman of the U.S.S. Necromancer, then field promotion to Captain. Commanding Officer of the U.S.S. Starina V since 2998. The attached PDF holds the full service record.</p>
            <blockquote style="margin:10px 0 0;padding:10px 14px;border-left:3px solid #E6A817;background:#16181D;border-radius:6px;color:#D7DFE8">“Captain DeAngelo commands with the precision of a surgeon and the instincts of a predator.”<br/><span style="font-size:12px;color:#7A8794">— Fleet Admiral Maren Okafor, Psych Profile assessment</span></blockquote>`,
          )}
          ${section(
            "Section 3 — Technical Record: Graviton Propulsion System (separate record, SF-1198-CMD-005)",
            `<p style="margin:0 0 6px"><strong style="color:#F5F9FF">Designation:</strong> Graviton Propulsion System<br/>
            <strong style="color:#F5F9FF">Classification:</strong> Strategic fleet asset</p>
            <p style="margin:0 0 10px">Conventional thrust engines made multi-system transit impractical for sustained military campaigns. Graviton drives manipulate localized gravity wells. This lets capital ships and rapid-response vessels cross vast distances while reducing inertial strain on the crew.</p>
            <p style="margin:0 0 4px;color:#F5F9FF"><strong>Known limits and field risks</strong></p>
            <p style="margin:0 0 6px"><strong>Signature detection:</strong> High-output graviton maneuvers leave a measurable distortion trail. Enemy sensors can track it if it is not masked.</p>
            <p style="margin:0"><strong>Power allocation:</strong> Engaging combat shields at maximum output during a jump transition risks critical capacitor overload.</p>`,
          )}
          ${section(
            "Section 4 — Next Dispatches",
            `<p style="margin:0 0 8px">Keep this dossier on file. New stories, lore, videos, missions, and events arrive in your Monday digest.</p>
            <p style="margin:0">More files wait on the base. Open the command center when you want to explore.</p>`,
          )}
          <tr><td style="padding:22px 28px 8px">
            <a href="${SITE_URL}/" style="display:inline-block;background:#00E5FF;color:#001018;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:8px">Open the command center</a>
          </td></tr>
          <tr><td style="padding:16px 28px;border-top:1px solid #1E2430;font-size:12px;color:#7A8794">
            You are receiving this because you asked for the briefing dossier from Star Force Base 1198. <a href="${unsubscribe}" style="color:#00E5FF;text-decoration:none">Unsubscribe</a>.
          </td></tr>
        </table>
      </td></tr>
    </table></body></html>`;
}

export const sendWelcomeEmail = internalAction({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return { ok: false, reason: "not_configured" };
    const resend = new Resend(apiKey);
    const displayName =
      args.name?.trim() || args.email.split("@")[0] || "Recruit";
    const attachments: { filename: string; content: Buffer }[] = [];
    const files: { path: string; filename: string }[] = [
      {
        path: "/dossier.pdf",
        filename: "Star-Force-Base-1198-Service-Record-Rita-DeAngelo.pdf",
      },
      {
        path: "/graviton-record.pdf",
        filename: "Star-Force-Base-1198-Technical-Record-Graviton-Propulsion.pdf",
      },
    ];
    for (const file of files) {
      try {
        const res = await fetch(`${SITE_URL}${file.path}`);
        if (res.ok) {
          attachments.push({
            filename: file.filename,
            content: Buffer.from(await res.arrayBuffer()),
          });
        } else {
          console.error("Dossier PDF fetch failed:", file.path, res.status);
        }
      } catch (error) {
        console.error("Dossier PDF fetch failed:", file.path, error);
      }
    }
    try {
      const result = await resend.emails.send({
        from: FROM,
        to: args.email,
        subject: "Your Star Force Base 1198 service record (PDFs attached)",
        html: dossierHtml(displayName, args.email),
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      if (result.error) return { ok: false, reason: "send_failed" };
      return { ok: true };
    } catch (error) {
      console.error("Newsletter welcome email failed:", error);
      return { ok: false, reason: "send_failed" };
    }
  },
});
