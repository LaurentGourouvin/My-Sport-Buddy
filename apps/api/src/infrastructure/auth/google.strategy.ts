import { Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import { AuthUser } from '../../domain/user';
import { APP_CONFIG, AppConfig } from '../config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    super({
      clientID: config.google.clientId || 'missing-client-id',
      clientSecret: config.google.clientSecret || 'missing-client-secret',
      callbackURL: config.google.callbackUrl,
      scope: ['email', 'profile'],
    });
  }

  validate(_accessToken: string, _refreshToken: string, profile: Profile): AuthUser {
    const email = profile.emails?.find((e) => e.verified !== false)?.value ?? '';
    return { email, name: profile.displayName, picture: profile.photos?.[0]?.value };
  }
}
