// backend/src/routes/studentRoutes.ts
import { Router } from 'express';
import { getStudentDashboard, claimRewardPoints } from '../controllers/studentController';
import { authenticate, authorizeStudent } from '../middleware/auth';

const router = Router();

// All student routes require authentication and STUDENT role
router.use(authenticate, authorizeStudent);

router.get('/dashboard', getStudentDashboard);
router.post('/claim-rp', claimRewardPoints);

export default router;
