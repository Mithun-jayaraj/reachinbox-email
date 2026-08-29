import { Queue } from 'bullmq';
import { createBullMQConnection } from '../config/redis.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export const EMAIL_QUEUE_NAME = 'email-sending';

// BullMQ queue instance (shared)
export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: createBullMQConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, // 5s, 10s, 20s
    },
    removeOnComplete: {
      age: 24 * 60 * 60, // keep for 24h
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 60 * 60, // keep failed for 7 days
      count: 5000,
    },
  },
});

emailQueue.on('error', (err) => {
  logger.error({ err }, 'Email queue error');
});

/**
 * Add an email job to the queue with a delay (ms from now).
 * Returns the created job.
 */
export async function enqueueEmail(emailId, delayMs = 0) {
  const job = await emailQueue.add(
    'send-email',
    { emailId },
    {
      delay: delayMs,
      jobId: emailId, // Use emailId as jobId for idempotency
    }
  );

  logger.info({ emailId, delayMs, jobId: job.id }, 'Email job enqueued');
  return job;
}
