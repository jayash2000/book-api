import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.route('/register').post(authController.register);
router.route('/login').post(authController.login);
router.route('/me').get(authenticate, authController.me);

export default router;
