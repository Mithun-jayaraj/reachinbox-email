import axios from 'axios';
import { prisma } from '../../config/database.js';
import { getRedisClient } from '../../config/redis.js';
import { getSlackAlertKey } from '../../services/rateLimitService.js';
import { logger } from '../../config/logger.js';

const SLACK_API_BASE = 'https://slack.com/api';

/**
 * Send a Slack rate-limit notification for a sender.
 * Uses Redis SET NX for deduplication — sends at most once per sender per hour.
 */
export async function sendRateLimitNotification({ userId, sender, hourlyLimit, currentWindow }) {
  try {
    const connection = await prisma.slackConnection.findUnique({ where: { userId } });

    if (!connection) {
      logger.debug({ userId }, 'No Slack connection — skipping notification');
      return;
    }

    const redis = getRedisClient();
    const dedupeKey = getSlackAlertKey(sender.id);

    // NX = set only if not exists — atomic deduplication
    const set = await redis.set(dedupeKey, '1', 'EX', 2 * 60 * 60, 'NX');

    if (!set) {
      logger.debug({ senderId: sender.id }, 'Slack alert already sent for this hour — skipping');
      return;
    }

    const now = new Date();
    const hourStart = `${String(now.getUTCHours()).padStart(2, '0')}:00`;
    const hourEnd = `${String(now.getUTCHours() + 1).padStart(2, '0')}:00`;

    const message = {
      channel: '#general',
      text: `⚠️ *Email Rate Limit Reached*\n\n• *Sender:* ${sender.email}\n• *Hourly limit:* ${hourlyLimit}\n• *Current window:* ${hourStart}–${hourEnd} UTC\n\nQueued emails will continue in the next available window.`,
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: '⚠️ Email Rate Limit Reached',
          },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Sender:*\n${sender.email}` },
            { type: 'mrkdwn', text: `*Hourly Limit:*\n${hourlyLimit}` },
            { type: 'mrkdwn', text: `*Display Name:*\n${sender.displayName}` },
            { type: 'mrkdwn', text: `*Time Window:*\n${hourStart}–${hourEnd} UTC` },
          ],
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: 'Queued emails will automatically continue in the next available hour window.',
            },
          ],
        },
      ],
    };

    const response = await axios.post(`${SLACK_API_BASE}/chat.postMessage`, message, {
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.data.ok) {
      throw new Error(`Slack API error: ${response.data.error}`);
    }

    logger.info({ senderId: sender.id, ts: response.data.ts }, 'Slack rate-limit notification sent');
  } catch (err) {
    // Slack failures must NEVER crash the worker
    logger.error({ err }, 'Failed to send Slack notification');
  }
}

/**
 * Exchange Slack OAuth code for access token.
 */
export async function exchangeSlackCode(code, redirectUri) {
  const response = await axios.post(
    `${SLACK_API_BASE}/oauth.v2.access`,
    new URLSearchParams({
      client_id: process.env.SLACK_CLIENT_ID,
      client_secret: process.env.SLACK_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  if (!response.data.ok) {
    throw new Error(`Slack OAuth error: ${response.data.error}`);
  }

  return response.data;
}
