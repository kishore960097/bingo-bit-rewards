// backend/src/routes/notificationRoutes.ts
import { Router } from 'express';
import { getNotifications, createNotification } from '../controllers/notificationController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, getNotifications);
router.post('/', authenticate, createNotification);

export default router;
