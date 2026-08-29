import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { exchangeSlackCode } from '../integrations/slack/slackService.js';
import { logger } from '../config/logger.js';

const router = express.Router();

const SLACK_SCOPES = ['chat:write', 'chat:write.public', 'channels:read'];

// ── GET /api/slack/connect ────────────────────────────────────────────────────
router.get('/connect', authenticate, (req, res) => {
  if (!env.SLACK_CLIENT_ID) {
    return res.status(400).json({
      success: false,
      error: { code: 'SLACK_NOT_CONFIGURED', message: 'Slack OAuth is not configured' },
    });
  }

  const params = new URLSearchParams({
    client_id: env.SLACK_CLIENT_ID,
    scope: SLACK_SCOPES.join(','),
    redirect_uri: env.SLACK_REDIRECT_URI,
    state: req.user.id, // Use user ID as state for CSRF protection
  });

  const url = `https://slack.com/oauth/v2/authorize?${params}`;
  res.json({ success: true, data: { url } });
});

// ── GET /api/slack/callback ───────────────────────────────────────────────────
router.get('/callback', async (req, res) => {
  try {
    const { code, state: userId, error } = req.query;

    if (error) {
      return res.redirect(`${env.FRONTEND_URL}/settings?slack_error=${error}`);
    }

    if (!code || !userId) {
      return res.redirect(`${env.FRONTEND_URL}/settings?slack_error=missing_params`);
    }

    const slackData = await exchangeSlackCode(code, env.SLACK_REDIRECT_URI);

    // Upsert Slack connection
    await prisma.slackConnection.upsert({
      where: { userId },
      update: {
        accessToken: slackData.access_token,
        teamId: slackData.team?.id || '',
        teamName: slackData.team?.name || '',
      },
      create: {
        userId,
        accessToken: slackData.access_token,
        teamId: slackData.team?.id || '',
        teamName: slackData.team?.name || '',
      },
    });

    logger.info({ userId, teamName: slackData.team?.name }, 'Slack connected');
    res.redirect(`${env.FRONTEND_URL}/settings?slack_connected=true`);
  } catch (err) {
    logger.error({ err }, 'Slack OAuth callback error');
    res.redirect(`${env.FRONTEND_URL}/settings?slack_error=oauth_failed`);
  }
});

// ── GET /api/slack/status ─────────────────────────────────────────────────────
router.get('/status', authenticate, async (req, res, next) => {
  try {
    const connection = await prisma.slackConnection.findUnique({
      where: { userId: req.user.id },
      select: { id: true, teamId: true, teamName: true, createdAt: true },
    });

    res.json({
      success: true,
      data: {
        connected: !!connection,
        teamId: connection?.teamId || null,
        teamName: connection?.teamName || null,
        connectedAt: connection?.createdAt || null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/slack/disconnect ────────────────────────────────────────────────
router.post('/disconnect', authenticate, async (req, res, next) => {
  try {
    await prisma.slackConnection.deleteMany({ where: { userId: req.user.id } });
    logger.info({ userId: req.user.id }, 'Slack disconnected');
    res.json({ success: true, message: 'Slack disconnected' });
  } catch (err) {
    next(err);
  }
});

export default router;
