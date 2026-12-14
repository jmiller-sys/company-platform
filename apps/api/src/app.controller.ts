import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  async health() {
    const departments = await this.prisma.department.count();
    return { status: 'ok', database: 'connected', departments };
  }
}

