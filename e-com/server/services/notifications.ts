/**
 * Notification facade. Every function here is synchronous-looking but only
 * ENQUEUES work (`enqueueNotification`) — it never awaits an actual send, so
 * a slow/failing email or SMS provider can never fail or delay the order/
 * contact-form request that triggered it. Delivery + retry/backoff happens
 * in the separate worker process (`server/notify/worker.ts`).
 *
 * With no RESEND_API_KEY/SMTP_HOST/TWILIO_* configured, the worker logs
 * "would send" and no-ops — safe to run in dev without any provider creds.
 */
import { enqueueNotification } from "@/server/notify/queue";
import {
  orderReceivedEmail,
  orderConfirmedEmail,
  orderShippedEmail,
  contactForwardEmail,
} from "@/server/notify/templates";

export interface OrderNotificationPayload {
  orderNumber: string;
  customerName: string;
  total: number; // paisa
  phone: string;
  email?: string | null;
}

/** Notify the customer that an order was received (order-received email/SMS). */
export function notifyOrderReceived(payload: OrderNotificationPayload): void {
  console.log(
    `[notify] Order received — #${payload.orderNumber}, phone: ${payload.phone}, total: ${payload.total} paisa`
  );

  void enqueueNotification({
    type: "sms",
    to: payload.phone,
    body: `Skin Store: order #${payload.orderNumber} received, total Rs ${(payload.total / 100).toFixed(0)}. We'll confirm by call/SMS before dispatch.`,
  });

  if (payload.email) {
    const { subject, html } = orderReceivedEmail(payload);
    void enqueueNotification({ type: "email", to: payload.email, subject, html });
  }
}

/** Notify the customer that their order status changed (confirmed/shipped). */
export function notifyOrderStatusChanged(
  order: { orderNumber: string; customerName: string; phone: string; email?: string | null; trackingNumber?: string | null },
  newStatus: string
): void {
  console.log(`[notify] Order #${order.orderNumber} status -> ${newStatus} (phone: ${order.phone})`);

  if (newStatus === "CONFIRMED") {
    void enqueueNotification({
      type: "sms",
      to: order.phone,
      body: `Skin Store: order #${order.orderNumber} is confirmed and being prepared.`,
    });
    if (order.email) {
      const { subject, html } = orderConfirmedEmail(order);
      void enqueueNotification({ type: "email", to: order.email, subject, html });
    }
  } else if (newStatus === "SHIPPED") {
    void enqueueNotification({
      type: "sms",
      to: order.phone,
      body: order.trackingNumber
        ? `Skin Store: order #${order.orderNumber} has shipped. Tracking: ${order.trackingNumber}`
        : `Skin Store: order #${order.orderNumber} has shipped.`,
    });
    if (order.email) {
      const { subject, html } = orderShippedEmail(order);
      void enqueueNotification({ type: "email", to: order.email, subject, html });
    }
  } else {
    void enqueueNotification({
      type: "sms",
      to: order.phone,
      body: `Skin Store: order #${order.orderNumber} status update — ${newStatus}.`,
    });
  }
}

export interface ContactMessagePayload {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
}

/** Forward a contact-form submission to the support inbox. */
export function notifyContactMessage(payload: ContactMessagePayload): void {
  console.log(`[notify] Contact message from ${payload.name} <${payload.email}>: ${payload.message}`);

  const inbox = process.env.SUPPORT_INBOX_EMAIL;
  if (inbox) {
    const { subject, html } = contactForwardEmail(payload);
    void enqueueNotification({ type: "email", to: inbox, subject, html });
  }
}
