// backend/src/controllers/scanController.ts
import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const DAILY_SCAN_LIMIT = 6;
const POINTS_PER_SCAN = 10;

function isoDay(d = new Date()) {
    return d.toISOString().split('T')[0];
}

export const addScan = async (req: AuthRequest, res: Response): Promise<void> => {
    const { barcode, source } = req.body;
    const userId = req.user?.id;
    if (!userId) {
        res.status(401).json({ error: 'Auth required' });
        return;
    }

    try {
        const today = isoDay();

        const result = await prisma.$transaction(async (tx) => {
            // Bug 6F fix: Duplicate check MUST be per-user to match schema @@unique([userId, barcode]).
            // Previously checked globally — blocked all students if one had scanned the barcode.
            const existing = await tx.scanLog.findFirst({ where: { barcode, userId } });
            if (existing) {
                throw new Error('ALREADY_SCANNED');
            }

            let metrics = await tx.studentMetric.findUnique({ where: { userId } });
            if (!metrics) {
                metrics = await tx.studentMetric.create({ data: { userId } });
            }

            let scansToday = metrics.scansToday;
            let todayImpact = metrics.todayImpact;
            let streakDays = metrics.streakDays;

            if (metrics.lastActiveDayKey !== today) {
                scansToday = 0;
                todayImpact = 0;

                const lastDate = metrics.lastActiveDayKey ? new Date(metrics.lastActiveDayKey) : null;
                const now = new Date(today);
                if (lastDate && (now.getTime() - lastDate.getTime()) === 86400000) {
                    streakDays += 1;
                } else if (!lastDate || (now.getTime() - lastDate.getTime()) > 86400000) {
                    streakDays = 1;
                }
            }

            if (scansToday >= DAILY_SCAN_LIMIT) {
                throw new Error('DAILY_LIMIT_REACHED');
            }

            const scan = await tx.scanLog.create({
                data: {
                    barcode,
                    userId,
                    points: POINTS_PER_SCAN,
                    source: source || 'CAMERA',
                    dayKey: today,
                }
            });

            await tx.studentMetric.update({
                where: { userId },
                data: {
                    impactTotal: metrics.impactTotal + POINTS_PER_SCAN,
                    todayImpact: todayImpact + POINTS_PER_SCAN,
                    scansToday: scansToday + 1,
                    streakDays,
                    lastActiveDayKey: today
                }
            });

            return { scan, awarded: POINTS_PER_SCAN };
        });

        res.json({ ok: true, awarded: result.awarded, scan: result.scan });
    } catch (err: any) {
        if (err.message === 'ALREADY_SCANNED') {
            res.status(409).json({ error: 'ALREADY_SCANNED', message: 'This barcode has already been scanned.' });
            return;
        }
        // Bug 6G fix: DAILY_LIMIT_REACHED was falling through to 500 — now returns 429
        if (err.message === 'DAILY_LIMIT_REACHED') {
            res.status(429).json({ error: 'DAILY_LIMIT_REACHED', message: `Daily scan limit of ${DAILY_SCAN_LIMIT} reached. Try again tomorrow.` });
            return;
        }
        res.status(500).json({ error: err.message });
    }
};

export const getScanHistory = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.id;
    if (!userId) {
        res.status(401).json({ error: 'Auth required' });
        return;
    }
    try {
        const scans = await prisma.scanLog.findMany({
            where: { userId },
            orderBy: { scannedAt: 'desc' },
            take: 50,
        });
        res.json(scans);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
