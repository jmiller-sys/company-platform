import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const permissionKeys = [
  'users.read', 'users.write',
  'roles.manage',
  'employees.read', 'employees.write',
  'departments.read', 'departments.write',
  'clients.read', 'clients.write',
  'finance.read', 'finance.write',
  'audit.read',
];

const rolePermissions: Record<string, string[]> = {
  Admin: permissionKeys,
  HR: ['employees.read', 'employees.write', 'departments.read'],
  Finance: ['finance.read', 'finance.write', 'clients.read', 'employees.read'],
  Manager: ['employees.read', 'departments.read', 'clients.read', 'finance.read'],
  Employee: ['departments.read'],
};

const departments = [
  'Management', 'HR', 'Finance', 'Sales', 'Operations',
  'Customer Support', 'Marketing', 'IT', 'Procurement',
];

async function main() {
  for (const key of permissionKeys) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  const allPermissions = await prisma.permission.findMany();

  for (const [name, keys] of Object.entries(rolePermissions)) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    for (const key of keys) {
      const permission = allPermissions.find((p) => p.key === key)!;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  for (const name of departments) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'Admin' } });
  const management = await prisma.department.findUniqueOrThrow({ where: { name: 'Management' } });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.local' },
    update: {},
    create: {
      email: 'admin@company.local',
      passwordHash: await bcrypt.hash('ChangeMe123!', 10),
      roleId: adminRole.id,
    },
  });

  await prisma.employee.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      firstName: 'System',
      lastName: 'Admin',
      jobTitle: 'Administrator',
      departmentId: management.id,
      userId: admin.id,
    },
  });

    const employeeRole = await prisma.role.findUniqueOrThrow({ where: { name: 'Employee' } });
  await prisma.user.upsert({
    where: { email: 'employee@company.local' },
    update: {},
    create: {
      email: 'employee@company.local',
      passwordHash: await bcrypt.hash('ChangeMe123!', 10),
      roleId: employeeRole.id,
    },
  });console.log('Seed finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());