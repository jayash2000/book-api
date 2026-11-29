import z from 'zod';

export const createBookSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    author: z.string().trim().min(1).max(255),
    isbn: z.string().trim().min(1).max(20).optional(),
    totalCopies: z.number().int().min(0).default(1),
    availableCopies: z.number().int().min(0).default(1),
  })
  .strict()
  .superRefine((data, ctx) => {
    const availableCopies = data.availableCopies ?? data.totalCopies;

    if (availableCopies > data.totalCopies) {
      ctx.addIssue({
        code: 'custom',
        path: ['availableCopies'],
        message: 'Available copies cannot exceed total copies',
      });
    }
  });

export const updateBookSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    author: z.string().trim().min(1).max(255).optional(),
    isbn: z.string().trim().min(1).max(20).nullable().optional(),
    totalCopies: z.number().int().min(0).optional(),
    availableCopies: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const bookIdSchema = z.uuid();

export type CreateBookInput = z.infer<typeof createBookSchema>;

export type UpdateBookInput = z.infer<typeof updateBookSchema>;
