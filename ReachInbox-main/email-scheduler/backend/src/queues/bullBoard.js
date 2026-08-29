import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter.js';
import { ExpressAdapter } from '@bull-board/express';
import { emailQueue } from './emailQueue.js';
import { requireAdmin } from '../middleware/auth.js';
import { logger } from '../config/logger.js';

export function setupBullBoard(app) {
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/admin/queues');

  createBullBoard({
    queues: [new BullMQAdapter(emailQueue)],
    serverAdapter,
  });

  // Protect with admin middleware
  app.use('/admin/queues', requireAdmin, serverAdapter.getRouter());

  logger.info('Bull Board mounted at /admin/queues');
}
