import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../lib/prisma';
import { CreateBookInput, UpdateBookInput } from '../schemas/book.schema';
import { AppError } from '../utils/app-error';

export async function createBook(data: CreateBookInput) {
  const availableCopies =
    data.availableCopies === 1 && data.availableCopies !== data.totalCopies
      ? data.totalCopies
      : data.availableCopies;

  return prisma.book.create({
    data: {
      ...data,
      availableCopies,
    },
  });
}

export async function getBookById(id: string) {
  const book = await prisma.book.findUnique({
    where: { id },
  });

  if (!book) {
    throw new AppError(404, 'Book not found');
  }

  return book;
}

export async function listBooks(page: number, limit: number, search?: string) {
  const where: Prisma.BookWhereInput = search
    ? {
        // insenstive => case insensitive
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { author: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  // $transaction => groups the list and count queries into one database transaction.
  const [books, total] = await prisma.$transaction([
    prisma.book.findMany({
      where,
      // offset pagination
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),

    prisma.book.count({ where }),
  ]);

  return {
    data: books,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateBook(id: string, data: UpdateBookInput) {
  const existing = await prisma.book.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, 'Book not found');
  }

  const totalCopies = data.totalCopies ?? existing.totalCopies;
  let availableCopies = data.availableCopies ?? existing.availableCopies;
  const existingBorrowed = existing.totalCopies - existing.availableCopies;

  if (data.totalCopies !== undefined && data.availableCopies === undefined) {
    availableCopies =
      existing.availableCopies + (totalCopies - existing.totalCopies);
  }

  if (totalCopies < 0 || availableCopies < 0) {
    throw new AppError(400, 'Copy counts cannot be negative');
  }

  if (availableCopies > totalCopies) {
    throw new AppError(400, 'Available copies cannot exceed total copies');
  }

  if (totalCopies < existingBorrowed) {
    throw new AppError(
      400,
      'Cannot reduce total copies below the number of borrowed copies',
    );
  }

  if (availableCopies > totalCopies - existingBorrowed) {
    throw new AppError(
      400,
      'Available copies cannot exceed the number of copies not borrowed ',
    );
  }

  return prisma.book.update({
    where: { id },
    data: {
      ...data,
      totalCopies,
      availableCopies,
    },
  });
}

export async function deleteBook(id: string) {
  const existing = await prisma.book.findUnique({
    where: { id },
    include: {
      borrowings: {
        // take only id
        select: { id: true },
        // if at least one borrowing record exist
        take: 1,
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'Book not found');
  }

  if (existing.borrowings.length > 0) {
    throw new AppError(409, 'Cannot delete a book with borrowing records');
  }

  return prisma.book.delete({
    where: { id },
  });
}
