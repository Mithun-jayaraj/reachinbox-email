import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL,
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const avatar = profile.photos?.[0]?.value;

          if (!email) {
            return done(new Error('No email from Google profile'));
          }

          // Upsert user — find or create
          const user = await prisma.user.upsert({
            where: { googleId: profile.id },
            update: {
              name: profile.displayName,
              email,
              avatar,
            },
            create: {
              googleId: profile.id,
              name: profile.displayName,
              email,
              avatar,
            },
          });

          logger.info({ userId: user.id, email: user.email }, 'Google OAuth: user authenticated');
          done(null, user);
        } catch (err) {
          logger.error({ err }, 'Google OAuth error');
          done(err);
        }
      }
    )
  );
} else {
  logger.warn('Google OAuth credentials not configured — Google login disabled');
}
