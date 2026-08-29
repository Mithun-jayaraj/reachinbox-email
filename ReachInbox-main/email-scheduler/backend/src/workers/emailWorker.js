import { Worker } from 'bullmq';
import { createBullMQConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { EMAIL_QUEUE_NAME, emailQueue } from '../queues/emailQueue.js';
import { sendEmail } from '../integrations/smtp/emailService.js';
import { indexEmail } from '../integrations/elasticsearch/esService.js';
import { sendRateLimitNotification } from '../integrations/slack/slackService.js';
import {
  checkAndIncrementRateLimit,
  getMsUntilNextHour,
} from '../services/rateLimitService.js';

/**
 * Process a single email job.
 *
 * Flow:
 *  1. Load email from DB
 *  2. Idempotency check — skip if already sent
 *  3. Atomic status transition: scheduled → processing
 *  4. Rate limit check (Redis atomic INCR)
 *  5. If rate-limited: reschedule to next hour, mark DB as rate_limited
 *  6. Send via SMTP
 *  7. Mark sent in DB
 *  8. Index in Elasticsearch
 */
async function processEmailJob(job) {
  const { emailId } = job.data;
  const jobLog = logger.child({ jobId: job.id, emailId });

  jobLog.info('Email job started');

  // ── Step 1: Load email from DB ──────────────────────────────────────────────
  const email = await prisma.email.findUnique({
    where: { id: emailId },
    include: { sender: true, campaign: true },
  });

  if (!email) {
    jobLog.warn('Email not found in DB — discarding job');
    return { skipped: true, reason: 'email_not_found' };
  }

  // ── Step 2: Idempotency check ───────────────────────────────────────────────
  if (email.status === 'sent') {
    jobLog.info('Email already sent — skipping (idempotent)');
    return { skipped: true, reason: 'already_sent' };
  }

  if (email.status === 'processing') {
    jobLog.warn('Email already processing — another worker may be handling it');
    return { skipped: true, reason: 'already_processing' };
  }

  // ── Step 3: Atomic status transition: scheduled/rate_limited → processing ───
  // updateMany with WHERE ensures only one worker wins (no race condition)
  const transitioned = await prisma.email.updateMany({
    where: {
      id: emailId,
      status: { in: ['scheduled', 'rate_limited'] },
    },
    data: {
      status: 'processing',
      attempts: { increment: 1 },
    },
  });

  if (transitioned.count === 0) {
    jobLog.warn({ currentStatus: email.status }, 'Failed to acquire processing lock — another worker won');
    return { skipped: true, reason: 'lost_race' };
  }

  jobLog.info('Acquired processing lock');

  // ── Step 4: Rate limit check ────────────────────────────────────────────────
  const hourlyLimit = email.campaign.hourlyLimit || email.sender.hourlyLimit;
  const { allowed } = await checkAndIncrementRateLimit(email.senderId, hourlyLimit);

  if (!allowed) {
    jobLog.info({ senderId: email.senderId, hourlyLimit }, 'Rate limit reached — rescheduling');

    // Release processing lock → rate_limited
    await prisma.email.update({
      where: { id: emailId },
      data: { status: 'rate_limited' },
    });

    // Update ES
    await indexEmail({ ...email, status: 'rate_limited' }, email.sender);

    // Send Slack notification (deduplicated)
    await sendRateLimitNotification({
      userId: email.campaign.userId,
      sender: email.sender,
      hourlyLimit,
      currentWindow: new Date(),
    });

    // Reschedule to next hour
    const delayMs = getMsUntilNextHour();
    const newJob = await emailQueue.add(
      'send-email',
      { emailId },
      {
        delay: delayMs,
        jobId: `${emailId}-retry-${Date.now()}`, // unique job for retry
      }
    );

    jobLog.info({ delayMs, newJobId: newJob.id }, 'Email rescheduled to next hour');
    return { rescheduled: true, delayMs };
  }

  // ── Step 5: Send email via SMTP ─────────────────────────────────────────────
  try {
    const { messageId, previewUrl } = await sendEmail({
      sender: email.sender,
      to: email.recipient,
      subject: email.subject,
      body: email.body,
    });

    // ── Step 6: Mark sent ───────────────────────────────────────────────────
    const sentEmail = await prisma.email.update({
      where: { id: emailId },
      data: {
        status: 'sent',
        sentAt: new Date(),
        messageId,
        previewUrl,
        errorMessage: null,
      },
    });

    jobLog.info({ messageId, previewUrl }, 'Email sent successfully');

    // ── Step 7: Index in Elasticsearch ─────────────────────────────────────
    await indexEmail(sentEmail, email.sender);

    return { success: true, messageId };
  } catch (smtpErr) {
    jobLog.error({ err: smtpErr }, 'SMTP send failed');

    // Mark failed in DB
    await prisma.email.update({
      where: { id: emailId },
      data: {
        status: 'failed',
        errorMessage: smtpErr.message,
      },
    });

    await indexEmail({ ...email, status: 'failed', errorMessage: smtpErr.message }, email.sender);

    // Re-throw so BullMQ can handle retry with backoff
    throw smtpErr;
  }
}

/**
 * Create and start the BullMQ worker.
 */
export function createEmailWorker() {
  const concurrency = env.WORKER_CONCURRENCY;

  const worker = new Worker(EMAIL_QUEUE_NAME, processEmailJob, {
    connection: createBullMQConnection(),
    concurrency,
    limiter: {
      // Global minimum delay between job starts across ALL workers
      // Uses BullMQ's built-in rate limiter backed by Redis
      max: 1,
      duration: env.MIN_EMAIL_DELAY_MS,
    },
  });

  worker.on('completed', (job, result) => {
    logger.info({ jobId: job.id, result }, 'Job completed');
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Job failed');
  });

  worker.on('error', (err) => {
    logger.error({ err }, 'Worker error');
  });

  worker.on('active', (job) => {
    logger.debug({ jobId: job.id }, 'Job active');
  });

  worker.on('stalled', (jobId) => {
    logger.warn({ jobId }, 'Job stalled');
  });

  logger.info({ concurrency, minDelayMs: env.MIN_EMAIL_DELAY_MS }, 'Email worker started');

  return worker;
}
