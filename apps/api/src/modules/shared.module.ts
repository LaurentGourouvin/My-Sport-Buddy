import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { APP_CONFIG, loadConfig } from '../infrastructure/config';

const config = loadConfig();

@Global()
@Module({
  imports: [JwtModule.register({ secret: config.jwtSecret, signOptions: { expiresIn: '30d' } })],
  providers: [{ provide: APP_CONFIG, useValue: config }, JwtAuthGuard],
  exports: [APP_CONFIG, JwtModule, JwtAuthGuard],
})
export class SharedModule {}
