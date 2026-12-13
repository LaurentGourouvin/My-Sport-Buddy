import { Controller, Get, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';
import { AuthService } from '../application/auth.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard, SESSION_COOKIE } from '../infrastructure/auth/jwt-auth.guard';
import { APP_CONFIG, AppConfig } from '../infrastructure/config';
import { CurrentUser } from './current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  google(): void {
    // Redirection vers Google gérée par Passport.
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async callback(@Req() req: Request & { user: AuthUser }, @Res() res: Response): Promise<void> {
    try {
      const token = await this.auth.createSession(req.user);
      this.setSessionCookie(res, token);
      res.redirect(this.config.appUrl);
    } catch {
      res.redirect(`${this.config.appUrl}/login?error=forbidden`);
    }
  }

  @Get('options')
  options(): { devLogin: boolean } {
    return { devLogin: this.auth.devLoginEnabled };
  }

  @Get('dev-login')
  async devLogin(@Res() res: Response): Promise<void> {
    const token = await this.auth.createDevSession();
    this.setSessionCookie(res, token);
    res.redirect(this.config.appUrl);
  }

  private setSessionCookie(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: this.config.appUrl.startsWith('https'),
      sameSite: 'lax',
      maxAge: 30 * 24 * 3600 * 1000,
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser): AuthUser {
    return { email: user.email, name: user.name, picture: user.picture };
  }

  @Post('logout')
  logout(@Res() res: Response): void {
    res.clearCookie(SESSION_COOKIE);
    res.status(204).send();
  }
}
