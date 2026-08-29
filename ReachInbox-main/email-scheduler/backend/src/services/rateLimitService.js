import { getRedisClient } from '../config/redis.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Redis key for per-sender hourly rate limit counter.
 * Format: email-rate:{senderId}:{YYYY-MM-DD-HH}
 */
function getRateLimitKey(senderId, date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hour = String(date.getUTCHours()).padStart(2, '0');
  return `email-rate:${senderId}:${year}-${month}-${day}-${hour}`;
}

/**
 * Redis key for Slack alert deduplication.
 * Format: slack-alert:{senderId}:{YYYY-MM-DD-HH}
 */
export function getSlackAlertKey(senderId, date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hour = String(date.getUTCHours()).padStart(2, '0');
  return `slack-alert:${senderId}:${year}-${month}-${day}-${hour}`;
}

/**
 * Get the start of the next UTC hour as a Date.
 */
export function getNextHourStart(date = new Date()) {
  const next = new Date(date);
  next.setUTCMinutes(0, 0, 0);
  next.setUTCHours(next.getUTCHours() + 1);
  return next;
}

/**
 * Get delay in ms until the next hour starts.
 */
export function getMsUntilNextHour(date = new Date()) {
  const next = getNextHourStart(date);
  return next.getTime() - date.getTime();
}

/**
 * Atomically check and increment the hourly rate limit counter for a sender.
 *
 * Returns:
 *   { allowed: true, count }  — send is permitted
 *   { allowed: false, count } — rate limit exceeded, slot released
 *
 * Uses INCR + EXPIRE for atomicity across multiple workers/instances.
 */
export async function checkAndIncrementRateLimit(senderId, hourlyLimit) {
  const redis = getRedisClient();
  const key = getRateLimitKey(senderId);

  // Atomic increment
  const count = await redis.incr(key);

  // Set TTL on first increment (2h for safety margin)
  if (count === 1) {
    await redis.expire(key, 2 * 60 * 60);
  }

  if (count > hourlyLimit) {
    // Release the slot — we won't send
    await redis.decr(key);
    logger.info({ senderId, hourlyLimit, count }, 'Rate limit exceeded');
    return { allowed: false, count: count - 1 };
  }

  logger.debug({ senderId, hourlyLimit, count }, 'Rate limit check passed');
  return { allowed: true, count };
}

/**
 * Get current count for a sender's hourly window (read-only).
 */
export async function getCurrentRateLimitCount(senderId, date = new Date()) {
  const redis = getRedisClient();
  const key = getRateLimitKey(senderId, date);
  const count = await redis.get(key);
  return parseInt(count || '0', 10);
}
