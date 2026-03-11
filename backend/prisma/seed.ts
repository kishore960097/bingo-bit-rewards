import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const passwordHash = await bcrypt.hash('123456', 10);

    // Seed Admin
    await prisma.user.upsert({
        where: { email: 'admin' },
        update: {
            passwordHash,
            role: 'ADMIN',
            status: 'ACTIVE',
        },
        create: {
            email: 'admin',
            passwordHash,
            fullName: 'Administrator',
            role: 'ADMIN',
            status: 'ACTIVE',
            metrics: { create: {} }
        },
    });

    // Seed Student
    await prisma.user.upsert({
        where: { email: 'student@bitsathy.ac.in' },
        update: {
            passwordHash,
            role: 'STUDENT',
            status: 'ACTIVE',
        },
        create: {
            email: 'student@bitsathy.ac.in',
            passwordHash,
            fullName: 'John Doe',
            role: 'STUDENT',
            status: 'ACTIVE',
            metrics: { create: {} }
        },
    });

    console.log('✅ Seed completed: admin / 123456 and student@bitsathy.ac.in / 123456');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
