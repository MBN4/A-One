/**
 * Pluggable SMS sender. TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN +
 * TWILIO_FROM_NUMBER configured -> sends via Twilio (has Pakistan coverage).
 * Otherwise logs "would send" and returns (dev no-op).
 */
export async function sendSms(to: string, body: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!sid || !token || !from) {
    console.log(`[sms] no provider configured — would send to ${to}: "${body}"`);
    return;
  }

  // Lazy import: keeps the twilio SDK out of the hot request path and out of
  // environments that never send SMS.
  const twilio = (await import("twilio")).default;
  const client = twilio(sid, token);
  await client.messages.create({ to, from, body });
}
