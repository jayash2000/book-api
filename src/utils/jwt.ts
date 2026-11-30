import jwt from 'jsonwebtoken';
import { env } from '../config/env';

type TokenUser = {
  id: string;
  role: 'USER' | 'ADMIN';
};

function durationToSeconds(duration: string): number {
  const match = /^([1-9]\d*)([smhd])$/.exec(duration);

  if (!match) {
    throw new Error('Invalid JWT expiration duration');
  }

  const amount = Number(match[1]);

  if (!Number.isSafeInteger(amount)) {
    throw new Error('Invalid JWT expiration duration');
  }

  switch (match[2]) {
    case 's':
      return amount;
    case 'm':
      return amount * 60;
    case 'h':
      return amount * 60 * 60;
    case 'd':
      return amount * 60 * 60 * 24;
    default:
      throw new Error('Unsupported JWT expiration unit');
  }
}

export function generateAccessToken(user: TokenUser): string {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: user.id,   // user identifier
    issuer: 'book-api', // token issuer
    audience: 'book-api-client',    // intended token audience
    expiresIn: durationToSeconds(env.JWT_EXPIRES_IN),
  });
}
