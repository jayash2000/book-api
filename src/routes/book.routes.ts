import { Router } from 'express';
import * as bookController from '../controllers/book.controller';

const router = Router();

router.route('/').post(bookController.createBook).get(bookController.getBooks);

router
  .route('/:id')
  .get(bookController.getBook)
  .patch(bookController.updateBook)
  .delete(bookController.deleteBook);

export default router;
