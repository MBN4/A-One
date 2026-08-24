/**
 * Notification worker — a SEPARATE long-running process (not part of the
 * Next.js request lifecycle). Run it with `npm run worker` (dev) or as its
 * own container/PM2 process in production (see docker-compose.yml /
 * ecosystem.config.js). Consumes the `notifications` BullMQ queue and
 * performs the actual email/SMS send, with BullMQ's built-in retry/backoff
 * (5 attempts, exponential starting at 5s — configured in queue.ts).
 *
 * A send failure here is logged and retried by BullMQ; it never propagates
 * back to whatever HTTP request originally enqueued the job (that request
 * has long since returned 200/201).
 */
import "dotenv/config";
import { Worker, type Job } from "bullmq";
import { getQueueConnection, QUEUE_NAME, type NotificationJob } from "./queue";
import { sendEmail } from "./email";
import { sendSms } from "./sms";

async function processJob(job: Job<NotificationJob>): Promise<void> {
  const data = job.data;
  if (data.type === "email") {
    await sendEmail({ to: data.to, subject: data.subject, html: data.html });
  } else if (data.type === "sms") {
    await sendSms(data.to, data.body);
  }
}

const worker = new Worker<NotificationJob>(QUEUE_NAME, processJob, {
  connection: getQueueConnection(),
  concurrency: 5,
});

worker.on("completed", (job) => {
  console.log(`[notify-worker] sent ${job.data.type} -> ${job.data.to} (job ${job.id})`);
});

worker.on("failed", (job, err) => {
  console.error(
    `[notify-worker] FAILED ${job?.data.type} -> ${job?.data.to} (job ${job?.id}, attempt ${job?.attemptsMade}):`,
    err.message
  );
});

console.log("[notify-worker] listening on queue:", QUEUE_NAME);

process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});
