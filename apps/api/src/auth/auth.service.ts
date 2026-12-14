import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service.js';

const userInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private async session(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: userInclude,
    });
    if (!user || !user.isActive) throw new UnauthorizedException();

    const permissions = user.role.permissions.map((rp) => rp.permission.key);
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions,
    });
    return {
      accessToken,
      user: { id: user.id, email: user.email, role: user.role.name, permissions },
    };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    const passwordOk =
      user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' },
    );

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'login',
        entity: 'User',
        entityId: String(user.id),
      },
    });

    return { ...(await this.session(user.id)), refreshToken };
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException();
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number; type?: string }>(
        refreshToken,
      );
      if (payload.type !== 'refresh') throw new UnauthorizedException();
      return await this.session(payload.sub);
    } catch {
      throw new UnauthorizedException();
    }
  }
}