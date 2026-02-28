import * as db from '../db';
import { UserProfile, UserSession } from '../types';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export const createUserSession = async (user: UserProfile, deviceId = 'web-terminal'): Promise<UserSession> => {
  const now = Date.now();
  const session: UserSession = {
    id: `SES-${now}-${Math.random().toString(36).slice(2, 8)}`,
    userId: user.id,
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + SESSION_TTL_MS,
    deviceId
  };

  await db.saveSession(session);
  await db.saveAuditEvent({
    id: `AUD-${now}-${Math.random().toString(36).slice(2, 8)}`,
    actorUserId: user.id,
    action: 'login',
    targetType: 'session',
    targetId: session.id,
    timestamp: now,
    sessionId: session.id,
    deviceId,
    metadata: { role: user.role }
  });

  return session;
};

export const closeUserSession = async (session: UserSession, actorUserId: string): Promise<UserSession> => {
  const closed: UserSession = {
    ...session,
    closedAt: Date.now(),
    lastActivityAt: Date.now()
  };

  await db.saveSession(closed);
  await db.saveAuditEvent({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actorUserId,
    action: 'logout',
    targetType: 'session',
    targetId: session.id,
    timestamp: Date.now(),
    sessionId: session.id,
    metadata: { shiftAutoClosed: false }
  });

  return closed;
};

export const touchSession = async (session: UserSession): Promise<UserSession> => {
  const next = { ...session, lastActivityAt: Date.now() };
  await db.saveSession(next);
  return next;
};
