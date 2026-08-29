/**
 * Worker entry point — runs independently from the API server.
 * Start with: npm run worker
 */
import dotenv from 'dotenv';
dotenv.config();

import { logger } from '../config/logger.js';
import { prisma } from '../config/database.js';
import { getRedisClient } from '../config/redis.js';
import { initializeElasticsearch } from '../config/elasticsearch.js';
import { createEmailWorker } from './emailWorker.js';

async function startWorker() {
  try {
    await prisma.$connect();
    logger.info('Worker: PostgreSQL connected');

    const redis = getRedisClient();
    await redis.ping();
    logger.info('Worker: Redis connected');

    await initializeElasticsearch();
    logger.info('Worker: Elasticsearch connected');

    const worker = createEmailWorker();

    const shutdown = async (signal) => {
      logger.info({ signal }, 'Worker shutdown signal received');
      await worker.close();
      await prisma.$disconnect();
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    logger.info('🔧 Email worker running and listening for jobs');
  } catch (err) {
    logger.error({ err }, 'Worker failed to start');
    process.exit(1);
  }
}

startWorker();
