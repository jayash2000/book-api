import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/app-error';

const LOAN_DURATION_DAYS = 14;

export async function borrowBook(userId: string, bookId: string) {
  return prisma.$transaction(
    async (tx) => {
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
      dueAt.setUTCDate(dueAt.getUTCDate() + LOAN_DURATION_DAYS);

      // create the borrowing record inside the same transaction
      return tx.borrowings.create({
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
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 5000,
    },
  );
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
