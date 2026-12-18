import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/permissions.guard.js';
import { RequirePermissions } from '../auth/permissions.decorator.js';
import { PrismaService } from '../prisma.service.js';
import { CreateUserDto } from './create-user.dto.js';
import { UpdateUserDto } from './update-user.dto.js';

const userSelect = {
  id: true,
  email: true,
  isActive: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
  employee: {
    select: {
      firstName: true,
      lastName: true,
      jobTitle: true,
      department: { select: { id: true, name: true } },
    },
  },
};

type RequestWithUser = {
  user?: { sub?: number | string; id?: number | string; userId?: number | string };
};

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('users.read')
  list() {
    return this.prisma.user.findMany({
      orderBy: { email: 'asc' },
      select: userSelect,
    });
  }

  @Get('roles')
  @RequirePermissions('users.read')
  roles() {
    return this.prisma.role.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
  }

  @Post()
  @RequirePermissions('users.write')
  async create(@Body() dto: CreateUserDto) {
    const email = dto.email.toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email, passwordHash, roleId: dto.roleId },
      });
      await tx.employee.create({
        data: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          jobTitle: dto.jobTitle,
          departmentId: dto.departmentId,
          userId: created.id,
        },
      });
      await tx.auditLog.create({
        data: {
          action: 'user.create',
          entity: 'User',
          entityId: String(created.id),
          details: { email, roleId: dto.roleId },
        },
      });
      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        select: userSelect,
      });
    });
  }

  @Patch(':id')
  @RequirePermissions('users.write')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @Req() req: RequestWithUser,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const currentId = Number(req.user?.sub ?? req.user?.id ?? req.user?.userId);
    const changesOwnRole =
      dto.roleId !== undefined && dto.roleId !== existing.roleId;
    if (currentId === id && (dto.isActive === false || changesOwnRole)) {
      throw new ForbiddenException(
        'You cannot deactivate your own account or change your own role',
      );
    }

    if (dto.roleId !== undefined) {
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) {
        throw new NotFoundException('Role not found');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { roleId: dto.roleId, isActive: dto.isActive },
      });
      await tx.auditLog.create({
        data: {
          userId: Number.isInteger(currentId) ? currentId : undefined,
          action: 'user.update',
          entity: 'User',
          entityId: String(id),
          details: { roleId: dto.roleId, isActive: dto.isActive },
        },
      });
      return tx.user.findUniqueOrThrow({ where: { id }, select: userSelect });
    });
  }
}
