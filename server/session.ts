export const sessionLifetime = 45 * 60 * 1000;
export function sessionDeadline(session: { createdAt: Date; expiresAt: Date }) {
  return new Date(Math.min(session.expiresAt.getTime(), session.createdAt.getTime() + sessionLifetime));
}
