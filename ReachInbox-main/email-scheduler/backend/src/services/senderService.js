import { prisma } from '../config/database.js';
import nodemailer from 'nodemailer';
import { logger } from '../config/logger.js';

/**
 * Create a new sender with optional auto-Ethereal credentials.
 */
export async function createSender({ userId, email, displayName, hourlyLimit, smtpHost, smtpPort, smtpUser, smtpPass }) {
  let etherealUser = null;
  let etherealPassword = null;

  // Auto-create Ethereal account only if custom SMTP isn't provided
  if (!smtpHost || !smtpPass) {
    try {
      const testAccount = await nodemailer.createTestAccount();
      etherealUser = testAccount.user;
      etherealPassword = testAccount.pass;
      logger.info({ email }, 'Auto-created Ethereal account for new sender');
    } catch (err) {
      logger.warn({ err }, 'Could not auto-create Ethereal account');
    }
  }

  return prisma.sender.create({
    data: {
      userId,
      email,
      displayName,
      hourlyLimit: hourlyLimit || 100,
      etherealUser,
      etherealPassword,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
    },
  });
}

/**
 * Get all senders for a user.
 */
export async function getSenders(userId) {
  return prisma.sender.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      displayName: true,
      hourlyLimit: true,
      createdAt: true,
      updatedAt: true,
      // Expose these for UI badges
      etherealUser: true,
      smtpHost: true,
      // Never expose etherealPassword or smtpPass
    },
  });
}

/**
 * Get a single sender (ownership check).
 */
export async function getSenderById(senderId, userId) {
  const sender = await prisma.sender.findFirst({
    where: { id: senderId, userId },
  });

  if (!sender) {
    const err = new Error('Sender not found');
    err.status = 404;
    throw err;
  }

  return sender;
}

/**
 * Delete a sender (ownership check).
 */
export async function deleteSender(senderId, userId) {
  // First ensure the sender belongs to the user
  await getSenderById(senderId, userId);
  
  return prisma.sender.delete({
    where: { id: senderId },
  });
}
