import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { DemoDataService } from '../application/demo-data.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';

/** Outils de développement. Le service refuse tout compte autre que DEV_LOGIN_EMAIL (désactivé en production). */
@Controller('dev')
@UseGuards(JwtAuthGuard)
export class DevController {
  constructor(private readonly demo: DemoDataService) {}

  @Post('demo-data')
  @HttpCode(200)
  demoData(@CurrentUser() user: AuthUser) {
    return this.demo.generate(user.email);
  }
}
