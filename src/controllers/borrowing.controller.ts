import type { NextFunction, Request, Response } from 'express';

import z from 'zod';

import {
  borrowBookSchema,
  borrowIdSchema,
  idempotencyKeySchema,
} from '../schemas/borrowing.schema';

import * as borrowingService from '../services/borrowing.service';

export async function borrow(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        error: {
          message: 'Authentication required',
        },
      });
    }

    const parsedBody = borrowBookSchema.safeParse(req.body);

    if (!parsedBody.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid borrowing request',
          details: z.treeifyError(parsedBody.error),
        },
      });
    }

    const parsedKey = idempotencyKeySchema.safeParse(
      req.get('Idempotency-Key'),
    );

    if (!parsedKey.success) {
      return res.status(400).json({
        error: {
          message: 'A valid UUID Idempotency-Key header is required',
        },
      });
    }

    const result = await borrowingService.borrowBook(
      req.auth.userId,
      parsedBody.data.bookId,
      parsedKey.data,
    );

    res.setHeader('Idempotency-Replayed', String(result.replayed));

    return res.status(200).json(result.body);
  } catch (error) {
    next(error);
  }
}

export async function getMyBorrowings(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        error: {
          message: 'Authentication required',
        },
      });
    }

    const borrowings = await borrowingService.getMyBorrowings(req.auth.userId);

    return res.status(200).json({
      data: borrowings,
    });
  } catch (error) {
    next(error);
  }
}

export async function returnBook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        error: {
          message: 'Authentication required',
        },
      });
    }

    const parsed = borrowIdSchema.safeParse(req.params.id);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid borrowing ID',
        },
      });
    }

    const borrowing = await borrowingService.returnBook(
      req.auth.userId,
      parsed.data,
    );

    return res.status(200).json({
      message: `Book ${borrowing?.book.title} returned successfully`,
      data: borrowing,
    });
  } catch (error) {
    next(error);
  }
}
