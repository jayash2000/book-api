import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/app-error.js';
import { Prisma } from '../../generated/prisma/client.js';

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: {
        message: error.message,
      },
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: {
          message: 'A record with this unique value already exists',
        },
      });
    }

    if (error.code === 'P2003') {
      return res.status(409).json({
        error: {
          message: 'This operation conflicts with related records',
        },
      });
    }

    if (error.code === 'P2025') {
      return res.status(404).json({
        error: {
          message: 'Record not found',
        },
      });
    }
  }

  logger.error({ err: error, path: req.path }, 'Unhandled application error');

  res.status(500).json({
    error: {
      message: 'Internal server error',
    },
  });
}
