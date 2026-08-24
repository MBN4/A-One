import { notifyContactMessage } from "@/server/services/notifications";
import type { ContactMessageInput } from "@/server/validators/contact";

/** Handles a contact-form submission. Real delivery is Step 12 work — for now
 *  this just logs/"queues" via the notifications stub. */
export function submit(input: ContactMessageInput): { ok: true } {
  notifyContactMessage(input);
  return { ok: true };
}
