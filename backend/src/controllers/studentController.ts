// backend/src/controllers/studentController.ts
import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const POINTS_PER_RP = 30;

/**
 * GET /api/student/dashboard
 * Returns an aggregated snapshot of the authenticated student's data.
 * Response shape matches the frontend's expected format.
 */
export const getStudentDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.id;
    if (!userId) {
        res.status(401).json({ error: 'Auth required' });
        return;
    }

    try {
        // Fetch all data concurrently
        const [user, metrics, recentScans, claims, notifications] = await Promise.all([
            // Profile
            prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    email: true,
                    fullName: true,
                    role: true,
                    rollNo: true,
                    dept: true,
                    year: true,
                    status: true,
                    createdAt: true,
                },
            }),
            // Metrics
            prisma.studentMetric.findUnique({ where: { userId } }),
            // Recent Scans (last 20)
            prisma.scanLog.findMany({
                where: { userId },
                orderBy: { scannedAt: 'desc' },
                take: 20,
                select: {
                    id: true,
                    barcode: true,
                    points: true,
                    source: true,
                    scannedAt: true,
                    dayKey: true,
                },
            }),
            // Claim history (last 12)
            prisma.rpClaim.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: 12,
                select: {
                    id: true,
                    ipUsed: true,
                    rpClaimed: true,
                    createdAt: true,
                    monthKey: true,
                    yearKey: true,
                },
            }),
            // Notifications relevant to this student (direct, dept-wide, or all)
            prisma.notification.findMany({
                where: {
                    OR: [
                        { targetDept: null },
                        { targetDept: req.user?.dept ?? undefined },
                        { targetDept: `DIRECT::${userId}` },
                    ],
                },
                orderBy: { createdAt: 'desc' },
                take: 20,
                select: {
                    id: true,
                    title: true,
                    message: true,
                    type: true,
                    createdAt: true,
                },
            }),
        ]);

        if (!user) {
            res.status(404).json({ error: 'Student not found' });
            return;
        }

        res.json({
            profile: {
                id: user.id,
                name: user.fullName,
                email: user.email,
                role: user.role,
                rollNo: user.rollNo ?? null,
                dept: user.dept ?? null,
                year: user.year ?? null,
                status: user.status,
            },
            metrics: {
                impactPoints: metrics?.impactTotal ?? 0,
                rewardPoints: metrics?.impactTotal ?? 0,       // alias for backward compat
                walletBalance: metrics?.rpWallet ?? 0,
                todayImpact: metrics?.todayImpact ?? 0,
                scansToday: metrics?.scansToday ?? 0,
                streakDays: metrics?.streakDays ?? 0,
            },
            recentScans,
            notifications,
            claims,
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * POST /api/student/claim-rp
 * Converts impact points into RP wallet balance.
 * Body: { points: number }
 */
export const claimRewardPoints = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.id;
    if (!userId) { res.status(401).json({ error: 'Auth required' }); return; }

    const points = Number(req.body?.points);
    if (!points || isNaN(points) || points <= 0) {
        res.status(400).json({ error: 'Invalid points value' });
        return;
    }

    const claimedRp = Math.floor(points / POINTS_PER_RP);
    if (claimedRp <= 0) {
        res.status(400).json({ error: `Minimum ${POINTS_PER_RP} impact points required to claim 1 RP` });
        return;
    }

    try {
        const metrics = await prisma.studentMetric.findUnique({ where: { userId } });
        if (!metrics) { res.status(404).json({ error: 'Student metrics not found' }); return; }
        if (metrics.impactTotal < points) {
            res.status(400).json({ error: 'Insufficient impact points' }); return;
        }

        const now = new Date();
        const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const yearKey = String(now.getFullYear());

        const result = await prisma.$transaction(async (tx) => {
            const claim = await tx.rpClaim.create({
                data: { userId, ipUsed: points, rpClaimed: claimedRp, monthKey, yearKey },
            });
            const updated = await tx.studentMetric.update({
                where: { userId },
                data: {
                    impactTotal: { decrement: points },
                    rpWallet: { increment: claimedRp },
                },
            });
            return { claim, metric: updated };
        });

        res.json({
            ok: true,
            claimedRp,
            deductedPoints: points,
            newImpactTotal: result.metric.impactTotal,
            newRpWallet: result.metric.rpWallet,
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
