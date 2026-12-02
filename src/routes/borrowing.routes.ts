import { Router } from 'express';

import * as borrowingController from '../controllers/borrowing.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router
  .route('/')
  .post(authenticate, borrowingController.borrow)
  .get(authenticate, borrowingController.getMyBorrowings);

router.route('/:id/return').patch(authenticate, borrowingController.returnBook);

export default router;
