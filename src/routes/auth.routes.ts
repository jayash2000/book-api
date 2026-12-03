import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

import * as rateLimiter from '../middlewares/rate-limit.middleware';

const router = Router();

router
  .route('/register')
  .post(rateLimiter.registrationLimiter, authController.register);

router
  .route('/login')
  .post(
    rateLimiter.loginIPLimiter,
    rateLimiter.loginAccountLimiter,
    authController.login,
  );

router.route('/me').get(authenticate, authController.me);

export default router;
