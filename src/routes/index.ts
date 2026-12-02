import { Router } from 'express';
import healthRoutes from './health.routes.js';
import bookRoutes from './book.routes.js';
import authRoutes from './auth.routes.js';
import borrowingRoutes from './borrowing.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/books', bookRoutes);
router.use('/auth', authRoutes);
router.use('/borrowings', borrowingRoutes);

export default router;
