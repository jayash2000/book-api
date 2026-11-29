ALTER TABLE "books"
ADD CONSTRAINT "books_total_copies_nonnegative"
CHECK ("totalCopies" >= 0);

ALTER TABLE "books"
ADD CONSTRAINT "books_available_copies_valid"
CHECK (
  "availableCopies" >= 0
  AND "availableCopies" <= "totalCopies"
);