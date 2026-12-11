import { Router } from 'express';
import authRouter from './auth.routes.js';
import subscriptionRouter from './subscription.routes.js';
import summaryRouter from './summary.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/subscriptions', subscriptionRouter);
router.use('/summary', summaryRouter);

export default router;
