import express from 'express';
import { prisma } from '../config/database.js';
import { getRedisClient } from '../config/redis.js';
import { esClient } from '../config/elasticsearch.js';

const router = express.Router();

// ── GET /api/health ───────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const services = {
    postgres: 'disconnected',
    redis: 'disconnected',
    elasticsearch: 'disconnected',
  };

  let isHealthy = true;

  // Check PostgreSQL
  try {
    await prisma.$queryRaw`SELECT 1`;
    services.postgres = 'connected';
  } catch {
    isHealthy = false;
  }

  // Check Redis
  try {
    const redis = getRedisClient();
    const pong = await redis.ping();
    services.redis = pong === 'PONG' ? 'connected' : 'degraded';
  } catch {
    isHealthy = false;
  }

  // Check Elasticsearch
  try {
    const health = await esClient.cluster.health({ timeout: '5s' });
    services.elasticsearch =
      health.status === 'red' ? 'degraded' : 'connected';
  } catch {
    services.elasticsearch = 'disconnected';
    // Don't fail health check for ES — it's not critical path
  }

  const status = isHealthy ? 'healthy' : 'degraded';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status,
      services,
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    },
  });
});

export default router;
