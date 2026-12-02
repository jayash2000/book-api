import { createHash } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/app-error';

const BORROW_OPERATION = 'BORROW_BOOK';
const IDEMPOTENCY_RETENTION_MS = 24 * 60 * 60 * 1000;

type IdempotentBorrowResult = {
  status: number;
  body: Prisma.InputJsonObject;
  replayed: boolean;
};

function hashBorrowRequest(bookId: string): string {
  // include every business-relevant input here if the API grows
  const canonicalRequest = JSON.stringify({
    bookId: bookId.toLowerCase(),
  });

  return createHash('sha256').update(canonicalRequest).digest('hex');
}

export async function borrowBook(
  userId: string,
  bookId: string,
  idempotencyKey: string,
): Promise<IdempotentBorrowResult> {
  const requestHash = hashBorrowRequest(bookId);

  try {
    return await prisma.$transaction(
      async (tx) => {
        const now = new Date();

        // delete all expired existing keys and create a new one
        await tx.idempotencyKey.deleteMany({
          where: {
            userId,
            operation: BORROW_OPERATION,
            key: idempotencyKey,
            expiresAt: {
              lte: now,
            },
          },
        });

        await tx.idempotencyKey.create({
          data: {
            userId,
            operation: BORROW_OPERATION,
            key: idempotencyKey,
            requestHash,
            expiresAt: new Date(now.getTime() + IDEMPOTENCY_RETENTION_MS),
          },
        });

        // atomically reserve one available copy
        const inventoryUpdate = await tx.book.updateMany({
          where: {
            id: bookId,
            availableCopies: {
              gt: 0,
            },
          },
          data: {
            availableCopies: {
              decrement: 1,
            },
          },
        });

        // no row was updated: distinguish missing book from a book that is out of stock
        if (inventoryUpdate.count !== 1) {
          const book = await tx.book.findUnique({
            where: { id: bookId },
            select: { id: true },
          });

          if (!book) {
            throw new AppError(404, 'Book not found');
          }

          throw new AppError(
            409,
            'No copies of this book are currently available',
          );
        }

        const borrowedAt = new Date();

        const dueAt = new Date(borrowedAt);
        dueAt.setUTCDate(dueAt.getUTCDate() + 14);

        // create the borrowing record inside the same transaction
        const borrowing = await tx.borrowings.create({
          data: {
            userId,
            bookId,
            borrowedAt,
            dueAt,
          },

          select: {
            id: true,
            borrowedAt: true,
            dueAt: true,
            returnedAt: true,
            book: {
              select: {
                id: true,
                title: true,
                author: true,
              },
            },
          },
        });

        const responseBody = {
          data: {
            id: borrowing.id,
            borrowedAt: borrowing.borrowedAt.toISOString(),
            dueAt: borrowing.dueAt.toISOString(),
            returnedAt: borrowing.returnedAt?.toISOString() ?? null,
            book: borrowing.book,
          },
        } satisfies Prisma.InputJsonObject;

        // update idempotency record
        await tx.idempotencyKey.update({
          where: {
            userId_operation_key: {
              userId,
              operation: BORROW_OPERATION,
              key: idempotencyKey,
            },
          },
          data: {
            responseStatus: 201,
            responseBody,
          },
        });

        return { status: 201, body: responseBody, replayed: false };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        timeout: 5000,
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const existing = await prisma.idempotencyKey.findUnique({
        where: {
          userId_operation_key: {
            userId,
            operation: BORROW_OPERATION,
            key: idempotencyKey,
          },
        },
      });

      if (!existing) {
        throw error;
      }

      // same key but different input is a client conflict
      if (existing.requestHash !== requestHash) {
        throw new AppError(
          409,
          'This idempotency key was already used with a different request',
        );
      }

      // a successfully committed request should always contain its stored response
      if (existing.responseStatus === null || existing.responseBody === null) {
        throw new AppError(
          409,
          'The previous request has no complete response',
        );
      }

      return {
        status: existing.responseStatus,
        body: existing.responseBody as Prisma.InputJsonObject,
        replayed: true,
      };
    }

    throw error;
  }
}

export async function getMyBorrowings(userId: string) {
  return prisma.borrowings.findMany({
    where: { userId },
    orderBy: { borrowedAt: 'desc' },
    select: {
      id: true,
      borrowedAt: true,
      dueAt: true,
      returnedAt: true,
      book: {
        select: {
          id: true,
          title: true,
          author: true,
        },
      },
    },
  });
}

export async function returnBook(userId: string, borrowingId: string) {
  return prisma.$transaction(
    async (tx) => {
      // only find a borrowing belonging to this user
      const borrowing = await tx.borrowings.findFirst({
        where: {
          id: borrowingId,
          userId,
        },
        select: {
          id: true,
          bookId: true,
          returnedAt: true,
        },
      });

      if (!borrowing) {
        throw new AppError(404, 'Borrowing record not found');
      }

      if (borrowing.returnedAt !== null) {
        throw new AppError(409, 'This book has already been returned');
      }

      // prevent two simultaneous updates
      const returnUpdate = await tx.borrowings.updateMany({
        where: {
          id: borrowingId,
          userId,
          returnedAt: null,
        },
        data: {
          returnedAt: new Date(),
        },
      });

      if (returnUpdate.count !== 1) {
        throw new AppError(409, 'This borrowing has already been returned');
      }

      // restore inventory in this same transaction
      await tx.book.update({
        where: { id: borrowing.bookId },
        data: {
          availableCopies: {
            increment: 1,
          },
        },
      });

      return tx.borrowings.findUnique({
        where: { id: borrowingId },
        select: {
          id: true,
          borrowedAt: true,
          dueAt: true,
          returnedAt: true,
          book: {
            select: {
              id: true,
              title: true,
              author: true,
            },
          },
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 5000,
    },
  );
}
