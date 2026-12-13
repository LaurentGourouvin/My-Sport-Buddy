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
    return this.sign(user);
  }

  /** Développement local sans identifiants Google. Désactivé si NODE_ENV=production. */
  async createDevSession(): Promise<string> {
    const email = this.config.devLoginEmail;
    if (!email) throw new ForbiddenException('Connexion de développement désactivée');
    return this.sign({ email, name: 'Dev Local' });
  }

  get devLoginEnabled(): boolean {
    return this.config.devLoginEmail !== null;
  }

  private sign(user: AuthUser): Promise<string> {
    return this.jwt.signAsync({ email: user.email.toLowerCase(), name: user.name, picture: user.picture });
  }
}
