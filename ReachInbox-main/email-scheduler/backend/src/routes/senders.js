import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { createSender, getSenders, getSenderById, deleteSender } from '../services/senderService.js';

const router = express.Router();

const createSenderSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(1).max(100),
  hourlyLimit: z.number().int().min(1).max(10000).default(100),
  smtpHost: z.string().optional(),
  smtpPort: z.number().int().optional(),
  smtpUser: z.string().optional(),
  smtpPass: z.string().optional(),
});

// ── POST /api/senders ─────────────────────────────────────────────────────────
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createSenderSchema.parse(req.body);
    const sender = await createSender({ userId: req.user.id, ...data });

    // Never return raw credentials
    const { etherealPassword, smtpPass, ...safeSender } = sender;
    res.status(201).json({ success: true, data: safeSender });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/senders ──────────────────────────────────────────────────────────
router.get('/', authenticate, async (req, res, next) => {
  try {
    const senders = await getSenders(req.user.id);
    res.json({ success: true, data: senders });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/senders/:id ──────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const sender = await getSenderById(req.params.id, req.user.id);
    const { etherealPassword, smtpPass, ...safeSender } = sender;
    res.json({ success: true, data: safeSender });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/senders/:id ───────────────────────────────────────────────────
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await deleteSender(req.params.id, req.user.id);
    res.json({ success: true, message: 'Sender deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
