import { expect, it } from 'vitest';
import { sessionDeadline, sessionLifetime } from './session';
it('limita sessões novas e antigas a 45 minutos, sem ampliar prazos menores', () => {
  const createdAt = new Date('2026-12-11T12:00:00Z');
  expect(sessionLifetime).toBe(2700000);
  expect(sessionDeadline({ createdAt, expiresAt: new Date('2026-12-18T12:00:00Z') }).toISOString()).toBe('2026-12-11T12:45:00.000Z');
  expect(sessionDeadline({ createdAt, expiresAt: new Date('2026-12-11T12:10:00Z') }).toISOString()).toBe('2026-12-11T12:10:00.000Z');
});
