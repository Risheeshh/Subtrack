import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as authController from '../controllers/auth.controller.js';
import authenticate from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  googleSignInSchema,
  loginSchema,
  registerSchema,
} from '../validators/auth.validators.js';

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many authentication attempts. Try again later.',
    },
  },
});

router.use(authRateLimit);
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(authController.register),
);
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post(
  '/google',
  validate(googleSignInSchema),
  asyncHandler(authController.googleSignIn),
);
router.get('/me', authenticate, asyncHandler(authController.getCurrentUser));

export default router;
