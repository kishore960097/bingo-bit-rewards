// backend/src/controllers/adminController.ts
import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const totalStudents = await prisma.user.count({ where: { role: 'STUDENT' } });
        const walletSum = await prisma.studentMetric.aggregate({ _sum: { rpWallet: true } });
        const totalScans = await prisma.scanLog.count();
        const lastSync = await prisma.syncLog.findFirst({ orderBy: { startedAt: 'desc' }, take: 1 });
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const totalLoginsToday = await prisma.user.count({
            where: {
                role: 'STUDENT',
                lastLoginAt: { gte: today }
            }
        });

        res.json({
            totalStudents,
            systemRP: walletSum._sum.rpWallet || 0,
            totalScans,
            totalLoginsToday,
            lastSyncAt: lastSync?.startedAt || null,
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const getStudentsList = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Fix: Cast req.query values to string to avoid TS errors
        const search = (req.query.search as string || '').trim();
        const page = req.query.page as string || '1';
        const limit = req.query.limit as string || '50';
        const dept = (req.query.dept as string || '').trim();
        const year = req.query.year as string || '';

        const skip = (Number(page) - 1) * Number(limit);
        const yearFilter = year ? Number(year) : null;

        const andConditions: any[] = [{ role: 'STUDENT' }];
        if (dept) andConditions.push({ dept: { contains: dept } });
        if (yearFilter) andConditions.push({ year: yearFilter });

        if (search) {
            andConditions.push({
                OR: [
                    { fullName: { contains: search } },
                    { email: { contains: search } },
                    { rollNo: { contains: search } },
                    { dept: { contains: search } },
                    { id: { contains: search } },
                ]
            });
        }

        const whereClause = andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

        const [rawStudents, totalItems] = await Promise.all([
            prisma.user.findMany({
                where: whereClause,
                include: { metrics: true },
                skip,
                take: Number(limit),
                orderBy: [
                    { metrics: { rpWallet: 'desc' } },
                    { createdAt: 'desc' },
                ],
            }),
            prisma.user.count({ where: whereClause }),
        ]);

        const students = rawStudents.map(({ passwordHash: _pw, tokenVersion: _tv, ...rest }: any) => rest);
        res.json({ data: students, totalItems, page: Number(page) });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const updateStudentWallet = async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const { mode, value } = req.body;

    if (!['ADD', 'REMOVE'].includes(mode)) {
        res.status(400).json({ error: 'mode must be ADD or REMOVE' });
        return;
    }
    const v = Number(value);
    if (isNaN(v) || v < 0) {
        res.status(400).json({ error: 'value must be a non-negative integer' });
        return;
    }

    try {
        const result = await prisma.$transaction(async (tx: any) => {
            const metric = await tx.studentMetric.findUnique({ where: { userId: id } });
            if (!metric) throw new Error('Student metrics not found');

            let newBalance: number;
            if (mode === 'ADD') {
                newBalance = metric.rpWallet + v;
            } else {
                newBalance = Math.max(0, metric.rpWallet - v);
            }

            const updated = await tx.studentMetric.update({
                where: { userId: id },
                data: { rpWallet: newBalance },
            });

            await tx.auditLog.create({
                data: {
                    actorUserId: req.user!.id,
                    action: `WALLET_${mode}`,
                    targetUserId: id,
                    metadataJson: JSON.stringify({ mode, value: v, before: metric.rpWallet, after: newBalance }),
                }
            });

            await tx.notification.create({
                data: {
                    title: mode === 'ADD' ? 'RP Added to Your Wallet' : 'RP Removed from Your Wallet',
                    message: mode === 'ADD'
                        ? `RP added: +${v} to your wallet by Admin. New balance: ${newBalance} RP.`
                        : `RP removed: -${Math.min(v, metric.rpWallet)} from your wallet by Admin. New balance: ${newBalance} RP.`,
                    type: 'UPDATE',
                    targetDept: `DIRECT::${id}`,
                    senderEmail: req.user?.email || 'admin',
                }
            });

            return updated;
        });

        res.json({ ok: true, rpWallet: result.rpWallet });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

/**
 * GET /api/admin/students/:id
 * Returns full detail for a single student: profile, metrics, scan history, RP claims.
 * Required for admin UI to show the student detail/drawer view.
 */
export const getStudentDetail = async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    try {
        const user = await prisma.user.findUnique({
            where: { id },
            include: { metrics: true },
        });

        if (!user || user.role !== 'STUDENT') {
            res.status(404).json({ error: 'Student not found' });
            return;
        }

        const [recentScans, claims, auditLogs, sessions] = await Promise.all([
            prisma.scanLog.findMany({
                where: { userId: id },
                orderBy: { scannedAt: 'desc' },
                take: 30,
                select: { id: true, barcode: true, points: true, source: true, scannedAt: true, dayKey: true },
            }),
            prisma.rpClaim.findMany({
                where: { userId: id },
                orderBy: { createdAt: 'desc' },
                take: 20,
                select: { id: true, ipUsed: true, rpClaimed: true, createdAt: true, monthKey: true, yearKey: true },
            }),
            prisma.auditLog.findMany({
                where: { targetUserId: id },
                orderBy: { createdAt: 'desc' },
                take: 20,
                select: { id: true, action: true, metadataJson: true, createdAt: true, actorUserId: true },
            }),
            prisma.session.findMany({
                where: { userId: id },
                orderBy: { sessionStart: 'desc' },
                take: 10,
            }),
        ]);

        const { passwordHash: _pw, tokenVersion: _tv, ...profile } = user as any;

        res.json({
            profile,
            metrics: user.metrics ?? {
                impactTotal: 0, todayImpact: 0, scansToday: 0,
                rpWallet: 0, streakDays: 0, lastActiveDayKey: null,
            },
            recentScans,
            claims,
            auditLogs,
            sessions,
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
