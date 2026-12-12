import crypto from 'crypto';
import { UserProfile } from '../types';

export interface AuthSession {
  token: string;
  user: UserProfile;
  expiresAt: number;
  createdAt: string;
}

export interface UserCredential {
  email: string;
  passwordHash: string; // format: salt:hash
  user: UserProfile;
}

/**
 * Hash a plain text password using PBKDF2 with 100,000 iterations and sha256
 */
export function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Constant-time password verification against stored salt:hash
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [salt, originalHash] = storedHash.split(':');
    if (!salt || !originalHash) return false;
    const testHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha256').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(testHash, 'hex'), Buffer.from(originalHash, 'hex'));
  } catch {
    return false;
  }
}

/**
 * Generate cryptographically secure random session tokens (256-bit entropy)
 */
export function generateSecureToken(): string {
  return `sess_${crypto.randomBytes(32).toString('hex')}`;
}
