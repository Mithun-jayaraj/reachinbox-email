import { prisma } from '../config/database.js';
import { emailQueue, enqueueEmail } from '../queues/emailQueue.js';
import { indexEmail } from '../integrations/elasticsearch/esService.js';
import { logger } from '../config/logger.js';

/**
 * Create a campaign and schedule all emails as BullMQ delayed jobs.
 *
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.senderId
 * @param {string} params.subject
 * @param {string} params.body
 * @param {Date}   params.startTime
 * @param {number} params.delayBetweenEmails - ms between sends
 * @param {number} params.hourlyLimit
 * @param {string[]} params.recipients - validated, deduped list
 */
export async function createCampaign({
  userId,
  senderId,
  subject,
  body,
  startTime,
  delayBetweenEmails,
  hourlyLimit,
  recipients,
}) {
  // Verify sender belongs to user
  const sender = await prisma.sender.findFirst({
    where: { id: senderId, userId },
  });

  if (!sender) {
    const err = new Error('Sender not found or access denied');
    err.status = 404;
    throw err;
  }

  const now = new Date();
  const scheduleStart = new Date(startTime);

  // ── Create campaign ──────────────────────────────────────────────────────
  const campaign = await prisma.emailCampaign.create({
    data: {
      userId,
      senderId,
      subject,
      body,
      startTime: scheduleStart,
      delayBetweenEmails,
      hourlyLimit,
      totalRecipients: recipients.length,
    },
  });

  logger.info(
    { campaignId: campaign.id, recipients: recipients.length },
    'Campaign created'
  );

  // ── Create email records + enqueue BullMQ jobs ─────────────────────────────
  const emailsToCreate = recipients.map((recipient, index) => ({
    campaignId: campaign.id,
    senderId,
    recipient,
    subject,
    body,
    scheduledAt: new Date(scheduleStart.getTime() + index * delayBetweenEmails),
    status: 'scheduled',
  }));

  // Bulk insert email records
  await prisma.email.createMany({
    data: emailsToCreate,
    skipDuplicates: true, // Handles idempotency on retry
  });

  // Fetch created emails to get their IDs
  const createdEmails = await prisma.email.findMany({
    where: { campaignId: campaign.id },
    orderBy: { scheduledAt: 'asc' },
  });

  // ── Enqueue BullMQ delayed jobs ─────────────────────────────────────────
  const jobPromises = createdEmails.map(async (email, index) => {
    const delayFromNow = Math.max(0, email.scheduledAt.getTime() - now.getTime());

    try {
      const job = await enqueueEmail(email.id, delayFromNow);

      // Store BullMQ job ID in DB
      await prisma.email.update({
        where: { id: email.id },
        data: { bullJobId: job.id },
      });

      // Index in Elasticsearch
      await indexEmail(email, sender);

      return job;
    } catch (err) {
      logger.error({ err, emailId: email.id }, 'Failed to enqueue email job');
      throw err;
    }
  });

  await Promise.all(jobPromises);

  logger.info(
    { campaignId: campaign.id, jobsCreated: createdEmails.length },
    'Campaign emails scheduled'
  );

  return {
    campaign,
    emailsScheduled: createdEmails.length,
  };
}

/**
 * Get all campaigns for a user with summary stats.
 */
export async function getCampaigns(userId, { page = 1, limit = 20 } = {}) {
  const [campaigns, total] = await Promise.all([
    prisma.emailCampaign.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        sender: { select: { email: true, displayName: true } },
        _count: { select: { emails: true } },
      },
    }),
    prisma.emailCampaign.count({ where: { userId } }),
  ]);

  return { campaigns, total, page, limit };
}

/**
 * Get a single campaign with email stats.
 */
export async function getCampaignById(campaignId, userId) {
  const campaign = await prisma.emailCampaign.findFirst({
    where: { id: campaignId, userId },
    include: {
      sender: { select: { email: true, displayName: true } },
      emails: {
        orderBy: { scheduledAt: 'asc' },
        take: 100,
      },
    },
  });

  if (!campaign) {
    const err = new Error('Campaign not found');
    err.status = 404;
    throw err;
  }

  return campaign;
}

/**
 * Reschedule a campaign by updating its start time and recreating BullMQ jobs.
 */
export async function rescheduleCampaign(campaignId, userId, { startTime, delayBetweenEmails }) {
  const campaign = await prisma.emailCampaign.findFirst({
    where: { id: campaignId, userId },
  });

  if (!campaign) {
    const err = new Error('Campaign not found');
    err.status = 404;
    throw err;
  }

  const newStart = new Date(startTime);
  const now = new Date();
  
  // Find all scheduled emails
  const emails = await prisma.email.findMany({
    where: { campaignId, status: 'scheduled' },
    orderBy: { scheduledAt: 'asc' },
  });

  if (emails.length === 0) {
    return { success: true, message: 'No scheduled emails to reschedule.' };
  }

  // Use the new delay or fallback to original
  const delay = delayBetweenEmails ?? campaign.delayBetweenEmails;

  // Remove existing BullMQ jobs and update DB
  const jobPromises = emails.map(async (email, index) => {
    if (email.bullJobId) {
      try {
        await emailQueue.remove(email.bullJobId);
      } catch (err) {
        logger.warn({ err, bullJobId: email.bullJobId }, 'Failed to remove old bull job');
      }
    }

    const newScheduledAt = new Date(newStart.getTime() + index * delay);
    const delayFromNow = Math.max(0, newScheduledAt.getTime() - now.getTime());

    // Create new job
    const job = await enqueueEmail(email.id, delayFromNow);

    // Update DB
    await prisma.email.update({
      where: { id: email.id },
      data: {
        scheduledAt: newScheduledAt,
        bullJobId: job.id,
      },
    });
  });

  await Promise.all(jobPromises);

  // Update campaign record
  await prisma.emailCampaign.update({
    where: { id: campaignId },
    data: {
      startTime: newStart,
      delayBetweenEmails: delay,
    },
  });

  return {
    success: true,
    message: `Rescheduled ${emails.length} emails.`,
    emailsScheduled: emails.length,
  };
}
