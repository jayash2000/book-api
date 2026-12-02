import z from 'zod';

export const borrowBookSchema = z.strictObject({
  bookId: z.uuid(),
});

export const borrowIdSchema = z.uuid();

export const idempotencyKeySchema = z.uuid();

export type BorrowInput = z.infer<typeof borrowBookSchema>;
