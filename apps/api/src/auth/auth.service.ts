import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });

    const passwordOk =
      user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const permissions = user.role.permissions.map((rp) => rp.permission.key);
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions,
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'login',
        entity: 'User',
        entityId: String(user.id),
      },
    });

    return {
      accessToken,
      user: { id: user.id, email: user.email, role: user.role.name, permissions },
    };
  }
}