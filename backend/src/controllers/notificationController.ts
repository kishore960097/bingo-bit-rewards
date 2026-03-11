// backend/src/controllers/notificationController.ts
import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user!.id;
        const userDept = req.user!.dept;

        const notifications = await prisma.notification.findMany({
            where: {
                OR: [
                    { targetDept: null },
                    { targetDept: userDept },
                    { targetDept: `DIRECT::${userId}` }
                ]
            },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });

        res.json(notifications);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const createNotification = async (req: AuthRequest, res: Response): Promise<void> => {
    const { title, message, type, targetDept, targetYear } = req.body;
    try {
        if (req.user?.role !== 'ADMIN') {
            res.status(403).json({ error: 'Admin only' });
            return;
        }

        const notification = await prisma.notification.create({
            data: {
                title,
                message,
                type: type || 'UPDATE',
                targetDept: targetDept || null,
                targetYear: targetYear ? Number(targetYear) : null,
                senderEmail: req.user.email,
            }
        });

        res.status(201).json(notification);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
