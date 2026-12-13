import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthUser, isEmailAllowed } from '../domain/user';
import { APP_CONFIG, AppConfig } from '../infrastructure/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Inscriptions fermées : refuse tout e-mail hors liste blanche. */
  async createSession(user: AuthUser): Promise<string> {
    if (!isEmailAllowed(user.email, this.config.allowedEmails)) {
      throw new ForbiddenException('Accès réservé');
    }
    return this.jwt.signAsync({ email: user.email.toLowerCase(), name: user.name, picture: user.picture });
  }
}
