import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { createCampaign, getCampaigns, getCampaignById, rescheduleCampaign } from '../services/campaignService.js';

const router = express.Router();

// Validation schema
const createCampaignSchema = z.object({
  subject: z.string().min(1).max(998),
  body: z.string().min(1).max(100000),
  startTime: z.string().datetime({ offset: true }),
  delayBetweenEmails: z.number().int().min(0).max(86400000 * 365).default(2000), // Max 1 year
  hourlyLimit: z.number().int().min(1).max(10000).default(100),
  senderId: z.string().cuid(),
  recipients: z
    .array(z.string().email())
    .min(1, 'At least one recipient required')
    .max(10000, 'Maximum 10,000 recipients per campaign'),
});

// ── POST /api/campaigns ───────────────────────────────────────────────────────
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createCampaignSchema.parse(req.body);

    // Deduplicate recipients
    const uniqueRecipients = [...new Set(data.recipients)];

    const result = await createCampaign({
      userId: req.user.id,
      senderId: data.senderId,
      subject: data.subject,
      body: data.body,
      startTime: new Date(data.startTime),
      delayBetweenEmails: data.delayBetweenEmails,
      hourlyLimit: data.hourlyLimit,
      recipients: uniqueRecipients,
    });

    res.status(201).json({
      success: true,
      data: result,
      message: `Campaign created with ${result.emailsScheduled} emails scheduled`,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/campaigns ────────────────────────────────────────────────────────
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const result = await getCampaigns(req.user.id, { page, limit });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/campaigns/:id ────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const campaign = await getCampaignById(req.params.id, req.user.id);
    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/campaigns/:id/reschedule ─────────────────────────────────────────
const rescheduleSchema = z.object({
  startTime: z.string().datetime({ offset: true }),
  delayBetweenEmails: z.number().int().min(0).max(86400000 * 365).optional(),
});

router.put('/:id/reschedule', authenticate, async (req, res, next) => {
  try {
    const data = rescheduleSchema.parse(req.body);
    const result = await rescheduleCampaign(req.params.id, req.user.id, data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
