import express from 'express';
import passport from 'passport';
import { authenticate } from '../middleware/auth.js';
import { generateToken, setAuthCookie, clearAuthCookie } from '../services/authService.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get('/me', authenticate, (req, res) => {
  const { id, name, email, avatar, createdAt } = req.user;
  res.json({
    success: true,
    data: { id, name, email, avatar, createdAt },
  });
});

// ── GET /api/auth/google ──────────────────────────────────────────────────────
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })
);

// ── GET /api/auth/google/callback ─────────────────────────────────────────────
router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${env.FRONTEND_URL}/login?error=oauth_failed`,
  }),
  (req, res) => {
    const token = generateToken(req.user);
    setAuthCookie(res, token);
    logger.info({ userId: req.user.id }, 'User logged in via Google OAuth');
    res.redirect(`${env.FRONTEND_URL}/dashboard`);
  }
);

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
router.post('/logout', authenticate, (req, res) => {
  clearAuthCookie(res);
  logger.info({ userId: req.user.id }, 'User logged out');
  res.json({ success: true, message: 'Logged out successfully' });
});

// ── GET /api/auth/dev-login (Demo only) ───────────────────────────────────────
if (env.NODE_ENV === 'development') {
  router.get('/dev-login', async (req, res, next) => {
    try {
      const { prisma } = await import('../config/database.js');
      const user = await prisma.user.findUnique({ where: { email: 'demo@emailscheduler.dev' } });
      if (!user) return res.status(404).json({ success: false, message: 'Run npm run seed first' });
      
      const token = generateToken(user);
      setAuthCookie(res, token);
      logger.info({ userId: user.id }, 'User logged in via Dev Login');
      res.redirect(`${env.FRONTEND_URL}/dashboard`);
    } catch (err) {
      next(err);
    }
  });
}

export default router;
