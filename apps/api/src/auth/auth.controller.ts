import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { LoginDto } from './login.dto.js';

const COOKIE = 'refresh_token';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: false, // set to true when the site runs on HTTPS
  path: '/auth',
};

type CookieResponse = {
  cookie: (name: string, value: string, options: object) => void;
  clearCookie: (name: string, options: object) => void;
};

function readCookie(header: string | undefined, name: string) {
  const part = header
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : undefined;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: CookieResponse,
  ) {
    const { refreshToken, ...session } = await this.auth.login(
      dto.email,
      dto.password,
    );
    res.cookie(COOKIE, refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return session;
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Req() req: { headers: { cookie?: string } }) {
    return this.auth.refresh(readCookie(req.headers.cookie, COOKIE));
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: CookieResponse) {
    res.clearCookie(COOKIE, cookieOptions);
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: { user: unknown }) {
    return req.user;
  }
}