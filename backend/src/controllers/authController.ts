// backend/src/controllers/authController.ts
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-force-update';

export const register = async (req: Request, res: Response): Promise<void> => {
    const { email, password, fullName, rollNo, dept, year } = req.body;
    try {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            res.status(400).json({ error: 'Email already registered' });
            return;
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                fullName,
                rollNo,
                dept,
                year: year ? Number(year) : null,
                metrics: { create: {} }
            }
        });

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, dept: user.dept },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.status(201).json({ token, user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role } });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        // Bug 6H fix: block disabled / non-ACTIVE accounts before issuing a token
        if (user.status !== 'ACTIVE') {
            res.status(403).json({ error: 'Account is disabled. Please contact your administrator.' });
            return;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        const [token] = await Promise.all([
            jwt.sign(
                { id: user.id, email: user.email, role: user.role, dept: user.dept },
                JWT_SECRET,
                { expiresIn: '30d' }
            ),
            prisma.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() }
            }),
            prisma.session.create({
                data: { userId: user.id }
            })
        ]);

        res.json({ token, user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role } });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const getMe = async (req: any, res: Response): Promise<void> => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { metrics: true }
        });
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const { passwordHash: _pw, ...rest } = user;
        res.json(rest);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
