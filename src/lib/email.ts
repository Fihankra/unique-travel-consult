// Transactional email through Resend (https://resend.com). Set RESEND_API_KEY and EMAIL_FROM,
// e.g. EMAIL_FROM="Unique Travel Consult <hello@yourdomain.com>" on a domain verified in Resend.
// Without them, nothing is sent and the dashboard shows links for staff to share themselves.
import { site } from "@/lib/site";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export async function sendEmail({ to, subject, html, text }: { to: string; subject: string; html: string; text: string }): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text, reply_to: site.email }),
      cache: "no-store",
    });
    if (!res.ok) console.error(`Email failed: ${res.status} ${await res.text()}`);
    return res.ok;
  } catch (e) {
    console.error("Email failed", e);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, paragraphs: string[], button?: { label: string; href: string }, footer?: string) {
  const html = `<!doctype html><html><body style="margin:0;background:#f7f7f5;font-family:Inter,Arial,sans-serif;color:#475467">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e5df;border-radius:12px">
<tr><td style="padding:28px 28px 0"><img src="${site.url}/brand/logo.png" alt="${esc(site.name)}" width="150" style="display:block"></td></tr>
<tr><td style="padding:20px 28px 28px">
<h1 style="margin:0 0 12px;font-size:22px;color:#012562">${esc(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${esc(p)}</p>`).join("")}
${button ? `<p style="margin:22px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#012562;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">${esc(button.label)}</a></p><p style="margin:0;font-size:12px;color:#667085">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all">${esc(button.href)}</span></p>` : ""}
${footer ? `<p style="margin:20px 0 0;font-size:13px;color:#667085">${esc(footer)}</p>` : ""}
</td></tr></table>
<p style="font-size:12px;color:#98a2b3;margin:16px 0 0">${esc(site.name)} · ${esc(site.email)}</p>
</td></tr></table></body></html>`;
  const text = [title, "", ...paragraphs, ...(button ? ["", `${button.label}: ${button.href}`] : []), ...(footer ? ["", footer] : [])].join("\n");
  return { html, text };
}

export const emails = {
  portalInvite: (firstName: string, link: string, consultant?: string | null) => ({
    subject: "Your Unique Travel Consult student portal",
    ...layout(
      `Welcome, ${firstName}`,
      [
        "Good news: you've been approved for our study abroad service. Your student portal is ready.",
        `In the portal you can upload your documents, follow your application step by step, and message ${consultant ? `${consultant}, your consultant` : "your consultant"}.`,
        "Use the button below to set your password and sign in.",
      ],
      { label: "Set up my portal", href: link },
      "This link works once and expires soon. If it has expired, reply to this email and we'll send a new one.",
    ),
  }),
  loginLink: (firstName: string, link: string) => ({
    subject: "Your sign-in link for Unique Travel Consult",
    ...layout(
      `Hello ${firstName}`,
      ["Here is a link to sign in to your student portal and choose a new password."],
      { label: "Sign in and set password", href: link },
      "If you didn't ask for this, you can ignore this email.",
    ),
  }),
  newMessage: (firstName: string, from: string, link: string) => ({
    subject: `New message from ${from}`,
    ...layout(`Hello ${firstName}`, [`${from} sent you a message in your student portal.`], { label: "Read the message", href: link }),
  }),
};
