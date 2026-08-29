import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { emailQueue } from '../queues/emailQueue.js';

const router = express.Router();

// ── GET /api/queue/stats ──────────────────────────────────────────────────────
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const counts = await emailQueue.getJobCounts();

    res.json({
      success: true,
      data: {
        waiting: counts.waiting,
        active: counts.active,
        delayed: counts.delayed,
        completed: counts.completed,
        failed: counts.failed,
        paused: counts.paused || 0,
        total: counts.waiting + counts.active + counts.delayed + counts.completed + counts.failed,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/queue/pause ─────────────────────────────────────────────────────
router.post('/pause', authenticate, async (req, res, next) => {
  try {
    await emailQueue.pause();
    res.json({ success: true, message: 'Queue paused successfully' });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/queue/resume ────────────────────────────────────────────────────
router.post('/resume', authenticate, async (req, res, next) => {
  try {
    await emailQueue.resume();
    res.json({ success: true, message: 'Queue resumed successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
