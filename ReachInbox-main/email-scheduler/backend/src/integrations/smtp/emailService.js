import nodemailer from 'nodemailer';
import { logger } from '../../config/logger.js';
import { env } from '../../config/env.js';

// Cache of transporters per sender ID
const transporterCache = new Map();

/**
 * Create or return a cached Nodemailer transporter for a sender.
 * If sender has Ethereal credentials, uses them.
 * Otherwise creates a fresh Ethereal test account.
 */
export async function getTransporter(sender) {
  const cacheKey = sender.id;

  if (transporterCache.has(cacheKey)) {
    return transporterCache.get(cacheKey);
  }

  let config;

  if (sender.smtpHost && sender.smtpPass) {
    config = {
      host: sender.smtpHost,
      port: sender.smtpPort || (sender.smtpHost.includes('gmail') ? 465 : 587),
      secure: sender.smtpPort === 465 || sender.smtpHost.includes('gmail'),
      pool: true,
      maxConnections: 3,
      auth: {
        user: sender.smtpUser || sender.email,
        pass: sender.smtpPass,
      },
    };
  } else if (sender.etherealUser && sender.etherealPassword) {
    config = {
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      auth: {
        user: sender.etherealUser,
        pass: sender.etherealPassword,
      },
    };
  } else if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    // Global SMTP fallback
    config = {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      pool: true,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    };
  } else {
    // Auto-create Ethereal account for development
    const testAccount = await nodemailer.createTestAccount();
    logger.info(
      { user: testAccount.user, senderId: sender.id },
      'Created Ethereal test account for sender'
    );

    config = {
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    };
  }

  const transporter = nodemailer.createTransport(config);

  // Verify connection
  try {
    await transporter.verify();
    logger.info({ senderId: sender.id }, 'SMTP transporter verified');
  } catch (err) {
    logger.error({ err, senderId: sender.id }, 'SMTP verification failed');
    throw err;
  }

  transporterCache.set(cacheKey, transporter);
  return transporter;
}

/**
 * Clear cached transporter for a sender (e.g., on credential update).
 */
export function clearTransporterCache(senderId) {
  transporterCache.delete(senderId);
}

/**
 * Send an email via the sender's SMTP transporter.
 * Returns { messageId, previewUrl }.
 */
export async function sendEmail({ sender, to, subject, body }) {
  const transporter = await getTransporter(sender);

  const fromAddress = sender.displayName
    ? `"${sender.displayName}" <${sender.email}>`
    : sender.email;

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    html: body,
    text: body.replace(/<[^>]*>/g, ''), // strip HTML for plain text
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);

  logger.info(
    {
      messageId: info.messageId,
      to,
      senderId: sender.id,
      previewUrl: previewUrl || 'N/A',
    },
    'Email sent via SMTP'
  );

  return {
    messageId: info.messageId,
    previewUrl: previewUrl || null,
  };
}
