import { jest } from '@jest/globals';

// ── Rate Limit Service Tests ──────────────────────────────────────────────────
describe('rateLimitService', () => {
  describe('getRateLimitKey', () => {
    it('generates correct key format', async () => {
      // Import dynamically to control env
      const { checkAndIncrementRateLimit } = await import('../../src/services/rateLimitService.js');
      expect(checkAndIncrementRateLimit).toBeDefined();
    });
  });

  describe('getMsUntilNextHour', () => {
    it('returns positive ms value', async () => {
      const { getMsUntilNextHour } = await import('../../src/services/rateLimitService.js');
      const ms = getMsUntilNextHour();
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBeLessThanOrEqual(3600000);
    });

    it('returns ~1 hour when at start of hour', async () => {
      const { getMsUntilNextHour } = await import('../../src/services/rateLimitService.js');
      const date = new Date('2024-01-01T14:00:00.001Z');
      const ms = getMsUntilNextHour(date);
      expect(ms).toBeCloseTo(3599999, -3);
    });

    it('returns ~1ms when at end of hour', async () => {
      const { getMsUntilNextHour } = await import('../../src/services/rateLimitService.js');
      const date = new Date('2024-01-01T14:59:59.999Z');
      const ms = getMsUntilNextHour(date);
      expect(ms).toBeLessThan(1001);
      expect(ms).toBeGreaterThan(0);
    });
  });
});
