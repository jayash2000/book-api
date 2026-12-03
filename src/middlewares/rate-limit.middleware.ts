import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { createHash } from 'node:crypto';

const defaultRateLimitResponse = {
  error: {
    message: 'Too many requests. Please try again later',
  },
};

const commonOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  message: defaultRateLimitResponse,
};

// 1. General API Limit:
// Maximum 300 requests per IP every 15 minutes
export const apiLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 300,
});

// 2. Login IP Limit:
// Maximum 40 requests per IP every 15 minutes
export const loginIPLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 40,
});

// 3. Login account limit:
// Maximum 5 failed attempts for an email every 15 minutes
export const loginAccountLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 100,
  limit: 5,

  // Successful logins should not consume the failed-login quota.
  skipSuccessfulRequests: true,

  // Using normalized, hased email as the key
  // This catches attempt against the same account from multiple different IP addresses
  keyGenerator: (req) => {
    const body = req.body as
      | {
          email?: unknown;
        }
      | undefined;

    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!email) {
      // invalid or missing email: fall back to IP
      return `ip:${ipKeyGenerator(String(req.ip))}`;
    }

    const emailHash = createHash('sha256').update(email).digest('hex');

    return `account:${emailHash}`;
  },
});

// 4. Registration Limit:
// Maximum 5 registrations request per IP every hour
export const registrationLimiter = rateLimit({
  ...commonOptions,
  windowMs: 60 * 60 * 1000,
  limit: 5,
});
