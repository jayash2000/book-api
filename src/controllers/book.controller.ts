import type { Request, Response, NextFunction } from 'express';

import * as bookService from '../services/book.service';

import {
  bookIdSchema,
  createBookSchema,
  updateBookSchema,
} from '../schemas/book.schema';

import z from 'zod';

import { AppError } from '../utils/app-error';

export async function createBook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = createBookSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid request body',
          details: z.treeifyError(parsed.error),
        },
      });
    }

    const book = await bookService.createBook(parsed.data);

    return res.status(200).json({ data: book });
  } catch (error) {
    next(error);
  }
}

export async function getBook(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = bookIdSchema.safeParse(req.params.id);

    if (!parsed.success) {
      throw new AppError(400, 'Invalid book ID');
    }

    const book = await bookService.getBookById(parsed.data);

    return res.status(200).json({ data: book });
  } catch (error) {
    next(error);
  }
}

export async function getBooks(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 1);
    const search = req.query.search;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new AppError(400, 'Invalid pagination parameters');
    }

    if (search !== undefined && typeof search !== 'string') {
      throw new AppError(400, 'Search must be a string');
    }

    const result = await bookService.listBooks(page, limit, search);

    return res.status(200).json({ result });
  } catch (error) {
    next(error);
  }
}

export async function updateBook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = bookIdSchema.safeParse(req.params.id);

    if (!id.success) {
      throw new AppError(400, 'Invalid book ID');
    }

    const parsed = updateBookSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid request body',
          details: z.treeifyError(parsed.error),
        },
      });
    }

    const book = await bookService.updateBook(id.data, parsed.data);

    return res.status(200).json({ data: book });
  } catch (error) {
    next(error);
  }
}

export async function deleteBook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = bookIdSchema.safeParse(req.params.id);

    if (!parsed.success) {
      throw new AppError(400, 'Invalid book ID');
    }

    await bookService.deleteBook(parsed.data);

    res.status(200).json({
      message: `Book [ID:${parsed.data}] deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
}
