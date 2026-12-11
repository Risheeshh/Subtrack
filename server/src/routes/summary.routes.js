import { Router } from 'express';
import { getSummaryController } from '../controllers/summary.controller.js';
import authenticate from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = Router();

router.get('/', authenticate, asyncHandler(getSummaryController));

export default router;
