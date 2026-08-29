import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getEmails, getEmailById, searchUserEmails, getEmailStats } from '../services/emailService.js';

const router = express.Router();

// ── GET /api/emails/search ────────────────────────────────────────────────────
router.get('/search', authenticate, async (req, res, next) => {
  try {
    const { q, status, sender, from, to, page, limit } = req.query;
    const result = await searchUserEmails(req.user.id, {
      q,
      status,
      sender,
      from,
      to,
      page: parseInt(page) || 1,
      limit: Math.min(parseInt(limit) || 20, 100),
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/emails/stats ─────────────────────────────────────────────────────
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const stats = await getEmailStats(req.user.id);
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/emails ───────────────────────────────────────────────────────────
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, page, limit, senderId } = req.query;
    const result = await getEmails(req.user.id, {
      status,
      senderId,
      page: parseInt(page) || 1,
      limit: Math.min(parseInt(limit) || 20, 100),
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/emails/:id ───────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const email = await getEmailById(req.params.id, req.user.id);
    res.json({ success: true, data: email });
  } catch (err) {
    next(err);
  }
});

export default router;
