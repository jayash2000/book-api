import type { RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

function unauthorized(res: Response, message = 'Authentication required') {
  res.setHeader('WWW-Authenticate', 'Bearer realm="book-api"');

  return res.status(401).json({
    error: { message },
  });
}

export const authenticate: RequestHandler = (req, res, next) => {
  const authorization = req.header('authorization');

  const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);

  if (!match) {
    return unauthorized(res);
  }

  const token = match[1];

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'book-api',
      audience: 'book-api-client',
    });

    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      (payload.role !== 'USER' && payload.role !== 'ADMIN')
    ) {
      return unauthorized(res, 'Invalid access token');
    }

    req.auth = {
      userId: payload.sub,
      role: payload.role,
    };

    return next();
  } catch (error) {
    return unauthorized(res, 'Invalid or expired access token');
  }
};

export function requireRole(
  ...allowedRoles: Array<'USER' | 'ADMIN'>
): RequestHandler {
  return (req, res, next) => {
    if (!req.auth) {
      return unauthorized(res);
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({
        error: {
          message: 'You do not have permission to perform this action',
        },
      });
    }

    return next();
  };
}
