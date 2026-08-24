/** Server-side email templates. Kept dependency-free (inline styles only —
 *  most email clients strip <style> blocks / external CSS). */

function pkr(paisa: number): string {
  return `Rs ${(paisa / 100).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

function wrap(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#F7F5F0;font-family:Arial,Helvetica,sans-serif;color:#1A1A1A;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F5F0;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:8px;overflow:hidden;">
          <tr><td style="background:#1A1A1A;padding:20px 24px;">
            <span style="color:#FFFFFF;font-size:18px;font-weight:bold;">Skin Store</span>
          </td></tr>
          <tr><td style="padding:24px;">
            <h1 style="font-size:18px;margin:0 0 12px;">${title}</h1>
            ${bodyHtml}
          </td></tr>
          <tr><td style="padding:16px 24px;background:#F7F5F0;font-size:11px;color:#6B6B6B;">
            Skin Store — Beauty &amp; Skincare in Pakistan
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export function orderReceivedEmail(order: {
  orderNumber: string;
  customerName: string;
  total: number;
}): { subject: string; html: string } {
  return {
    subject: `We've received your order #${order.orderNumber}`,
    html: wrap(
      `Thanks, ${order.customerName}!`,
      `<p style="font-size:14px;line-height:1.6;">
        Your order <strong>#${order.orderNumber}</strong> has been received and is being reviewed.
        Total: <strong>${pkr(order.total)}</strong> (Cash on Delivery unless paid online).
      </p>
      <p style="font-size:14px;line-height:1.6;">We'll call or SMS you to confirm before dispatch.</p>`
    ),
  };
}

export function orderConfirmedEmail(order: {
  orderNumber: string;
  customerName: string;
}): { subject: string; html: string } {
  return {
    subject: `Order #${order.orderNumber} confirmed`,
    html: wrap(
      `Your order is confirmed`,
      `<p style="font-size:14px;line-height:1.6;">
        Hi ${order.customerName}, order <strong>#${order.orderNumber}</strong> is confirmed and being prepared for dispatch.
      </p>`
    ),
  };
}

export function orderShippedEmail(order: {
  orderNumber: string;
  customerName: string;
  trackingNumber?: string | null;
}): { subject: string; html: string } {
  return {
    subject: `Order #${order.orderNumber} has shipped`,
    html: wrap(
      `Your order is on its way`,
      `<p style="font-size:14px;line-height:1.6;">
        Hi ${order.customerName}, order <strong>#${order.orderNumber}</strong> has shipped.
      </p>
      ${
        order.trackingNumber
          ? `<p style="font-size:14px;line-height:1.6;">Tracking number: <strong>${order.trackingNumber}</strong></p>`
          : ""
      }`
    ),
  };
}

export function contactForwardEmail(payload: {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
}): { subject: string; html: string } {
  return {
    subject: `New contact message from ${payload.name}`,
    html: wrap(
      `New contact form message`,
      `<p style="font-size:14px;"><strong>From:</strong> ${payload.name} &lt;${payload.email}&gt;</p>
       ${payload.phone ? `<p style="font-size:14px;"><strong>Phone:</strong> ${payload.phone}</p>` : ""}
       <p style="font-size:14px;white-space:pre-wrap;">${payload.message}</p>`
    ),
  };
}

export function otpSmsBody(code: string): string {
  return `Your Skin Store verification code is ${code}. It expires in 5 minutes.`;
}
