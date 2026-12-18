import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = process.env.NEW_ADMIN_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error('Set NEW_ADMIN_PASSWORD to at least 12 characters');
  }
  await prisma.user.update({
    where: { email: 'admin@company.local' },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });
  await prisma.user.updateMany({
    where: { email: 'employee@company.local' },
    data: { isActive: false },
  });
  console.log('Admin password changed. Test employee account deactivated.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());