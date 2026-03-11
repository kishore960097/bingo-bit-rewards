// backend/src/routes/adminRoutes.ts
import { Router } from 'express';
import { getDashboardStats, getStudentsList, updateStudentWallet, getStudentDetail } from '../controllers/adminController';
import { authenticate, authorizeAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/students', getStudentsList);
router.get('/students/:id', getStudentDetail);           // NEW: individual student detail
router.post('/students/:id/wallet', updateStudentWallet);

export default router;
