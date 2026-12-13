import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from '../application/auth.service';
import { GoogleStrategy } from '../infrastructure/auth/google.strategy';
import { AuthController } from '../presentation/auth.controller';

@Module({
  imports: [PassportModule.register({ session: false })],
  controllers: [AuthController],
  providers: [AuthService, GoogleStrategy],
})
export class AuthModule {}
