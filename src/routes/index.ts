import { Router } from 'express';
import healthRoutes from './health.routes.js';
import bookRoutes from './book.routes.js';
import authRoutes from './auth.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/books', bookRoutes);
router.use('/auth', authRoutes);

export default router;
