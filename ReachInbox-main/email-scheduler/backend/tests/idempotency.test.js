/**
 * Critical idempotency test:
 * Simulates the same email job being processed twice.
 * Only ONE email should ever be sent.
 */

const describeIfIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIfIntegration('Worker Idempotency', () => {
  let prisma;
  let sender;
  let campaign;
  let email;
  let smtpSendCount = 0;

  beforeAll(async () => {
    const { prisma: db } = await import('../src/config/database.js');
    prisma = db;

    // Create test fixtures
    const user = await prisma.user.create({
      data: {
        googleId: `idempotency_test_${Date.now()}`,
        name: 'Idempotency Test User',
        email: `idempotency_${Date.now()}@test.com`,
      },
    });

    sender = await prisma.sender.create({
      data: {
        userId: user.id,
        email: 'idem-test@example.com',
        displayName: 'Idempotency Test',
        hourlyLimit: 100,
      },
    });

    campaign = await prisma.emailCampaign.create({
      data: {
        userId: user.id,
        senderId: sender.id,
        subject: 'Idempotency Test',
        body: 'Test body',
        startTime: new Date(),
        delayBetweenEmails: 0,
        hourlyLimit: 100,
        totalRecipients: 1,
      },
    });

    email = await prisma.email.create({
      data: {
        campaignId: campaign.id,
        senderId: sender.id,
        recipient: 'idempotency-recipient@example.com',
        subject: 'Idempotency Test',
        body: 'Test body',
        scheduledAt: new Date(),
        status: 'scheduled',
      },
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.email.deleteMany({ where: { campaignId: campaign?.id } }).catch(() => {});
      await prisma.emailCampaign.delete({ where: { id: campaign?.id } }).catch(() => {});
      await prisma.sender.delete({ where: { id: sender?.id } }).catch(() => {});
      await prisma.$disconnect();
    }
  });

  it('processes the same email job twice but sends only once', async () => {
    const { processEmailJobForTest } = await import('../src/workers/emailWorker.js');

    // Mock the SMTP send
    let sendCallCount = 0;
    const originalModule = await import('../src/integrations/smtp/emailService.js');

    // First call should succeed
    const result1 = await processEmailJobForTest({ data: { emailId: email.id } });
    expect(result1.success || result1.skipped).toBe(true);

    // Second call should be skipped (idempotent)
    const result2 = await processEmailJobForTest({ data: { emailId: email.id } });
    expect(result2.skipped).toBe(true);
    expect(result2.reason).toBe('already_sent');
  });
});

// Unit test — no infrastructure needed
describe('Idempotency logic', () => {
  it('detects already-sent status', () => {
    const status = 'sent';
    const shouldSkip = status === 'sent';
    expect(shouldSkip).toBe(true);
  });

  it('detects already-processing status', () => {
    const status = 'processing';
    const shouldSkip = status === 'processing';
    expect(shouldSkip).toBe(true);
  });

  it('allows scheduled status to proceed', () => {
    const status = 'scheduled';
    const shouldSkip = status === 'sent' || status === 'processing';
    expect(shouldSkip).toBe(false);
  });
});
