// backend/src/routes/scanRoutes.ts
import { Router } from 'express';
import { addScan, getScanHistory } from '../controllers/scanController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/scan', authenticate, addScan);
router.get('/history', authenticate, getScanHistory);

export default router;
