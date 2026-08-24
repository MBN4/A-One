import nodemailer from "nodemailer";

/**
 * Pluggable email sender. Provider is chosen from env at call time (not at
 * import time) so tests / different environments can no-op cleanly:
 *   - RESEND_API_KEY set        -> Resend HTTP API
 *   - SMTP_HOST set (no Resend) -> Nodemailer SMTP
 *   - neither set                -> logs "would send" and returns ok (dev no-op)
 */
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

let smtpTransport: ReturnType<typeof nodemailer.createTransport> | null = null;
function getSmtpTransport() {
  if (smtpTransport) return smtpTransport;
  smtpTransport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return smtpTransport;
}

async function sendViaResend(msg: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY!;
  const from = process.env.EMAIL_FROM ?? "Skin Store <orders@skinstore.test>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [msg.to],
      subject: msg.subject,
      html: msg.html,
      reply_to: msg.replyTo,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend API ${res.status}: ${body.slice(0, 300)}`);
  }
}

async function sendViaSmtp(msg: EmailMessage): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "Skin Store <orders@skinstore.test>";
  await getSmtpTransport().sendMail({
    from,
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    replyTo: msg.replyTo,
  });
}

/** Sends a single email. Throws on provider failure — callers (the queue
 *  worker) are responsible for retry/backoff, never the request path. */
export async function sendEmail(msg: EmailMessage): Promise<void> {
  if (process.env.RESEND_API_KEY) {
    return sendViaResend(msg);
  }
  if (process.env.SMTP_HOST) {
    return sendViaSmtp(msg);
  }
  console.log(`[email] no provider configured — would send to ${msg.to}: "${msg.subject}"`);
}
