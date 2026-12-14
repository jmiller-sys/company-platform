import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/permissions.guard.js';
import { RequirePermissions } from '../auth/permissions.decorator.js';
import { PrismaService } from '../prisma.service.js';
import { CreateDepartmentDto } from './create-department.dto.js';

@Controller('departments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DepartmentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('departments.read')
  list() {
    return this.prisma.department.findMany({ orderBy: { name: 'asc' } });
  }

  @Post()
  @RequirePermissions('departments.write')
  create(@Body() dto: CreateDepartmentDto) {
    return this.prisma.department.create({
      data: { name: dto.name, description: dto.description },
    });
  }
}