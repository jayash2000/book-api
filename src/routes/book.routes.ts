import { Router } from 'express';
import * as bookController from '../controllers/book.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router
  .route('/')
  .post(authenticate, requireRole('ADMIN'), bookController.createBook)
  .get(bookController.getBooks);

router
  .route('/:id')
  .get(bookController.getBook)
  .patch(authenticate, requireRole('ADMIN'), bookController.updateBook)
  .delete(authenticate, requireRole('ADMIN'), bookController.deleteBook);

export default router;
