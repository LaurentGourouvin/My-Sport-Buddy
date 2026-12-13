import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ReminderService } from '../application/reminder.service';
import { Locale } from '../domain/locale';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { PushSubscribeDto, PushUnsubscribeDto } from './dto';
import { Lang } from './locale.decorator';

/** Notifications : abonnement des appareils. L'heure du rappel est dans le profil (reminderTime). */
@Controller('push')
@UseGuards(JwtAuthGuard)
export class ReminderController {
  constructor(private readonly reminders: ReminderService) {}

  @Get()
  status(@CurrentUser() user: AuthUser) {
    return this.reminders.status(user.email);
  }

  @Post('subscription')
  subscribe(@CurrentUser() user: AuthUser, @Body() dto: PushSubscribeDto, @Lang() locale: Locale) {
    return this.reminders.subscribe(user.email, dto, locale);
  }

  @Delete('subscription')
  unsubscribe(@CurrentUser() user: AuthUser, @Body() dto: PushUnsubscribeDto) {
    return this.reminders.unsubscribe(user.email, dto.endpoint);
  }

  @Post('test')
  @HttpCode(200)
  test(@CurrentUser() user: AuthUser) {
    return this.reminders.sendTest(user.email);
  }
}
