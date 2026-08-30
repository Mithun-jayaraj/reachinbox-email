import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/database.js';
import { getRedisClient } from './config/redis.js';
import { initializeElasticsearch } from './config/elasticsearch.js';
async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    logger.info('PostgreSQL connected');

    // Test Redis connection
    const redis = getRedisClient();
    await redis.ping();
    logger.info('Redis ping OK');

    // Initialize Elasticsearch (non-blocking)
    initializeElasticsearch().catch(err => {
      logger.error({ err }, 'Elasticsearch initialization failed, continuing without search');
    });

    const server = app.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          env: env.NODE_ENV,
          bullBoard: `http://localhost:${env.PORT}/admin/queues`,
        },
        `🚀 Email Scheduler API running`
      );
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info({ signal }, 'Shutdown signal received');

      server.close(async () => {
        logger.info('HTTP server closed');
        await prisma.$disconnect();
        logger.info('Database disconnected');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
}

startServer();
