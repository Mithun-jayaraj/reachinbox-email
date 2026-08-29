import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';

/**
 * Authenticate requests via HTTP-only JWT cookie or Authorization header.
 * Attaches req.user on success.
 */
export async function authenticate(req, res, next) {
  try {
    // Try cookie first, then Authorization header
    let token = req.signedCookies?.auth_token || req.cookies?.auth_token;

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not found' },
      });
    }

    req.user = user;
    next();
  } catch (err) {
    logger.warn({ err }, 'Authentication failed');
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' },
    });
  }
}

/**
 * Admin middleware — checks X-Admin-Secret header.
 */
export function requireAdmin(req, res, next) {
  if (env.NODE_ENV === 'development') return next();
  const secret = req.headers['x-admin-secret'] || req.query.secret;
  if (!secret || secret !== env.ADMIN_SECRET) {
    return res.status(403).send('Forbidden: Admin access required. Add ?secret=YOUR_ADMIN_SECRET to the URL.');
  }
  next();
}
