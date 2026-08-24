import { Queue, type JobsOptions } from "bullmq";
import IORedis from "ioredis";

/**
 * Dedicated Redis connection for BullMQ. BullMQ requires
 * `maxRetriesPerRequest: null` on its connection (it manages retries itself),
 * which is incompatible with the app's shared `server/db/redis.ts` client
 * (tuned for fail-open caching/rate-limiting) — so notifications get their
 * own lazy connection instead of reusing that singleton.
 */
let connection: IORedis | null = null;
function getConnection(): IORedis {
  if (connection) return connection;
  connection = new IORedis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });
  connection.on("error", (err) => {
    console.error("[notify-queue] redis connection error:", err.message);
  });
  return connection;
}

export type NotificationJob =
  | { type: "email"; to: string; subject: string; html: string }
  | { type: "sms"; to: string; body: string };

const QUEUE_NAME = "notifications";
let queue: Queue<NotificationJob> | null = null;
function getQueue(): Queue<NotificationJob> {
  if (queue) return queue;
  queue = new Queue<NotificationJob>(QUEUE_NAME, { connection: getConnection() });
  return queue;
}

const DEFAULT_JOB_OPTS: JobsOptions = {
  attempts: 5,
  backoff: { type: "exponential", delay: 5000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

/**
 * Enqueue a notification job. Fire-and-forget by design: a failed enqueue
 * (Redis down, etc.) is caught and logged here — it must NEVER throw or
 * block the caller (an order/contact-form submission must still succeed).
 * Actual delivery + retry/backoff happens later in the worker process
 * (`server/notify/worker.ts`), fully decoupled from the HTTP request.
 */
export async function enqueueNotification(job: NotificationJob): Promise<void> {
  try {
    await getQueue().add(job.type, job, DEFAULT_JOB_OPTS);
  } catch (err) {
    console.error("[notify-queue] failed to enqueue (dropped):", (err as Error).message);
  }
}

export { QUEUE_NAME, getConnection as getQueueConnection };
