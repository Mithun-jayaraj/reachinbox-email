import { Client } from '@elastic/elasticsearch';
import { env } from './env.js';
import { logger } from './logger.js';

export const esClient = new Client({
  node: env.ELASTICSEARCH_URL,
  requestTimeout: 30000,
});

export const EMAIL_INDEX = 'emails';

export async function initializeElasticsearch() {
  try {
    const info = await esClient.info();
    logger.info({ version: info.version?.number }, 'Elasticsearch connected');

    await ensureEmailIndex();
  } catch (err) {
    logger.error({ err }, 'Elasticsearch initialization failed');
    throw err;
  }
}

async function ensureEmailIndex() {
  try {
    const exists = await esClient.indices.exists({ index: EMAIL_INDEX });
    if (!exists) {
      await esClient.indices.create({
        index: EMAIL_INDEX,
        body: {
          mappings: {
            properties: {
              id: { type: 'keyword' },
              recipient: {
                type: 'text',
                analyzer: 'standard',
                fields: { keyword: { type: 'keyword' } },
              },
              sender: {
                type: 'text',
                analyzer: 'standard',
                fields: { keyword: { type: 'keyword' } },
              },
              subject: { type: 'text', analyzer: 'standard' },
              body: { type: 'text', analyzer: 'standard' },
              status: { type: 'keyword' },
              scheduledAt: { type: 'date' },
              sentAt: { type: 'date' },
              campaignId: { type: 'keyword' },
              senderId: { type: 'keyword' },
              userId: { type: 'keyword' },
              createdAt: { type: 'date' },
              previewUrl: { type: 'keyword', index: false },
              messageId: { type: 'keyword', index: false },
            },
          },
          settings: {
            number_of_shards: 1,
            number_of_replicas: 0,
          },
        },
      });
      logger.info({ index: EMAIL_INDEX }, 'Elasticsearch index created');
    } else {
      logger.info({ index: EMAIL_INDEX }, 'Elasticsearch index already exists');
    }
  } catch (err) {
    if (err && err.meta && err.meta.body && err.meta.body.error && err.meta.body.error.type === 'resource_already_exists_exception') {
      logger.info({ index: EMAIL_INDEX }, 'Elasticsearch index already exists');
    } else {
      throw err;
    }
  }
}
