import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DepartmentsModule } from './departments/departments.module.js';

@Module({
  imports: [PrismaModule, AuthModule, DepartmentsModule],
  controllers: [AppController],
})
export class AppModule {}