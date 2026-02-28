import { UserProfile, UserRole } from '../types';

export const requireRole = (user: UserProfile | null | undefined, role: UserRole): void => {
  if (!user || user.role !== role) {
    throw new Error('Unauthorized action');
  }
};
