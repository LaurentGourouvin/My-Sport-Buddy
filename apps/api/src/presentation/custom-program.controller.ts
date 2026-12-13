import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { CustomProgramService } from '../application/custom-program.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { CustomProgramDto } from './dto';

@Controller('custom-programs')
@UseGuards(JwtAuthGuard)
export class CustomProgramController {
  constructor(private readonly programs: CustomProgramService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.programs.list(user.email);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.programs.get(user.email, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CustomProgramDto) {
    return this.programs.create(user.email, dto);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CustomProgramDto) {
    return this.programs.update(user.email, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.programs.remove(user.email, id);
  }
}
