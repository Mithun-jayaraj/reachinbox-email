/**
 * Seed script for demo/development purposes.
 * Run with: npm run seed
 *
 * Creates:
 *  - 1 test user (demo@emailscheduler.dev)
 *  - 2 senders with Ethereal accounts
 *  - 1 sample campaign with 5 emails
 */
import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import nodemailer from 'nodemailer';

async function seed() {
  logger.info('Starting seed...');

  // Create test accounts
  const [account1, account2] = await Promise.all([
    nodemailer.createTestAccount(),
    nodemailer.createTestAccount(),
  ]);

  // Upsert demo user
  const user = await prisma.user.upsert({
    where: { email: 'demo@emailscheduler.dev' },
    update: {},
    create: {
      googleId: 'demo_google_id_' + Date.now(),
      name: 'Demo User',
      email: 'demo@emailscheduler.dev',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=demo',
    },
  });

  logger.info({ userId: user.id }, 'Demo user created/found');

  // Create 2 senders
  const sender1 = await prisma.sender.upsert({
    where: { userId_email: { userId: user.id, email: 'sales@acmecorp.dev' } },
    update: {},
    create: {
      userId: user.id,
      email: 'sales@acmecorp.dev',
      displayName: 'Acme Sales',
      hourlyLimit: 100,
      etherealUser: account1.user,
      etherealPassword: account1.pass,
    },
  });

  const sender2 = await prisma.sender.upsert({
    where: { userId_email: { userId: user.id, email: 'newsletter@acmecorp.dev' } },
    update: {},
    create: {
      userId: user.id,
      email: 'newsletter@acmecorp.dev',
      displayName: 'Acme Newsletter',
      hourlyLimit: 200,
      etherealUser: account2.user,
      etherealPassword: account2.pass,
    },
  });

  logger.info({ sender1: sender1.email, sender2: sender2.email }, 'Senders created');

  // Create a sample campaign
  const now = new Date();
  const startTime = new Date(now.getTime() + 60 * 1000); // 1 min from now

  const campaign = await prisma.emailCampaign.create({
    data: {
      userId: user.id,
      senderId: sender1.id,
      subject: 'Welcome to Acme Corp!',
      body: '<h1>Welcome!</h1><p>We are excited to have you on board.</p>',
      startTime,
      delayBetweenEmails: 2000,
      hourlyLimit: 100,
      totalRecipients: 5,
    },
  });

  const recipients = [
    'alice@example.com',
    'bob@example.com',
    'carol@example.com',
    'david@example.com',
    'eve@example.com',
  ];

  await prisma.email.createMany({
    data: recipients.map((recipient, i) => ({
      campaignId: campaign.id,
      senderId: sender1.id,
      recipient,
      subject: campaign.subject,
      body: campaign.body,
      scheduledAt: new Date(startTime.getTime() + i * 2000),
      status: 'scheduled',
    })),
    skipDuplicates: true,
  });

  logger.info({ campaignId: campaign.id }, 'Sample campaign created with 5 emails');

  console.log('\n✅ Seed complete!');
  console.log(`\n📧 Demo User: ${user.email} (ID: ${user.id})`);
  console.log(`📤 Sender 1: ${sender1.email}`);
  console.log(`📤 Sender 2: ${sender2.email}`);
  console.log(`📋 Campaign: "${campaign.subject}" (ID: ${campaign.id})`);
  console.log('\n⚠️  To log in, use Google OAuth with real credentials.');
  console.log(
    '   For demo purposes, you can temporarily create a dev login endpoint\n   or use the demo user ID directly in your JWT.\n'
  );

  await prisma.$disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
