import { prisma } from '../config/database.js';
import { searchEmails } from '../integrations/elasticsearch/esService.js';

/**
 * Get paginated emails with filters.
 */
export async function getEmails(userId, { status, page = 1, limit = 20, senderId } = {}) {
  const where = {
    campaign: { userId },
    ...(status && { status }),
    ...(senderId && { senderId }),
  };

  const [emails, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: { scheduledAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        sender: { select: { email: true, displayName: true } },
        campaign: { select: { id: true, subject: true } },
      },
    }),
    prisma.email.count({ where }),
  ]);

  return { emails, total, page, limit };
}

/**
 * Get a single email by ID (with ownership check).
 */
export async function getEmailById(emailId, userId) {
  const email = await prisma.email.findFirst({
    where: { id: emailId, campaign: { userId } },
    include: {
      sender: { select: { email: true, displayName: true } },
      campaign: true,
    },
  });

  if (!email) {
    const err = new Error('Email not found');
    err.status = 404;
    throw err;
  }

  return email;
}

/**
 * Search emails via Elasticsearch.
 */
export async function searchUserEmails(userId, params) {
  return searchEmails(params);
}

/**
 * Get email statistics for dashboard.
 */
export async function getEmailStats(userId) {
  const stats = await prisma.email.groupBy({
    by: ['status'],
    where: { campaign: { userId } },
    _count: { status: true },
  });

  const result = {
    scheduled: 0,
    processing: 0,
    sent: 0,
    failed: 0,
    rate_limited: 0,
  };

  stats.forEach((s) => {
    result[s.status] = s._count.status;
  });

  result.total = Object.values(result).reduce((a, b) => a + b, 0);

  return result;
}
