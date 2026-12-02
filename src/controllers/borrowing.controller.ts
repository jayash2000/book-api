import type { NextFunction, Request, Response } from 'express';

import z from 'zod';

import { borrowBookSchema, borrowIdSchema } from '../schemas/borrowing.schema';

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

    const parsed = borrowBookSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid borrowing request',
          details: z.treeifyError(parsed.error),
        },
      });
    }

    const borrowing = await borrowingService.borrowBook(
      req.auth.userId,
      parsed.data.bookId,
    );

    return res.status(200).json({
      message: `You've borrowed ${borrowing.book.title}`,
      data: borrowing,
    });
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
