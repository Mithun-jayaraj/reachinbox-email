import { esClient, EMAIL_INDEX } from '../../config/elasticsearch.js';
import { logger } from '../../config/logger.js';

/**
 * Index a single email document into Elasticsearch.
 * Called after scheduling, sending, or failing an email.
 */
export async function indexEmail(email, sender) {
  try {
    await esClient.index({
      index: EMAIL_INDEX,
      id: email.id,
      document: {
        id: email.id,
        recipient: email.recipient,
        sender: sender?.email || email.senderId,
        senderDisplay: sender?.displayName || sender?.email,
        subject: email.subject,
        body: email.body,
        status: email.status,
        scheduledAt: email.scheduledAt,
        sentAt: email.sentAt || null,
        campaignId: email.campaignId,
        senderId: email.senderId,
        userId: sender?.userId || null,
        createdAt: email.createdAt,
        previewUrl: email.previewUrl || null,
        messageId: email.messageId || null,
      },
    });

    logger.debug({ emailId: email.id, status: email.status }, 'Email indexed in Elasticsearch');
  } catch (err) {
    // Don't let ES errors fail the email flow — log and continue
    logger.error({ err, emailId: email.id }, 'Failed to index email in Elasticsearch');
  }
}

/**
 * Search emails in Elasticsearch.
 * Supports full-text search + filter by status, sender, date range.
 */
export async function searchEmails({
  q,
  status,
  sender,
  from: dateFrom,
  to: dateTo,
  page = 1,
  limit = 20,
}) {
  const must = [];
  const filter = [];

  if (q) {
    must.push({
      multi_match: {
        query: q,
        fields: ['recipient^2', 'subject^2', 'body', 'sender'],
        fuzziness: 'AUTO',
      },
    });
  }

  if (status) {
    filter.push({ term: { status } });
  }

  if (sender) {
    filter.push({ term: { 'sender.keyword': sender } });
  }

  if (dateFrom || dateTo) {
    const range = { scheduledAt: {} };
    if (dateFrom) range.scheduledAt.gte = dateFrom;
    if (dateTo) range.scheduledAt.lte = dateTo;
    filter.push({ range });
  }

  const query =
    must.length > 0 || filter.length > 0
      ? { bool: { must: must.length > 0 ? must : [{ match_all: {} }], filter } }
      : { match_all: {} };

  const result = await esClient.search({
    index: EMAIL_INDEX,
    from: (page - 1) * limit,
    size: limit,
    query,
    sort: [{ scheduledAt: { order: 'desc' } }],
  });

  const hits = result.hits.hits.map((hit) => hit._source);
  const total = result.hits.total?.value ?? 0;

  return { hits, total, page, limit };
}
