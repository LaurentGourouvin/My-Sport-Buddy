import {
  Body, Controller, Delete, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, Query, StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { BodyService, MAX_PHOTO_BYTES } from '../application/body.service';
import { AuthUser } from '../domain/user';
import { JwtAuthGuard } from '../infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { AddPhotoDto, BodyCompareQueryDto, SaveMeasurementsDto } from './dto';

/** Fichier reçu par multer (en mémoire : il est vérifié avant d'être écrit sur le disque). */
interface UploadedImage {
  buffer: Buffer;
}

/** Mensurations et photos de progression. Les photos sont privées : servies uniquement à leur propriétaire. */
@Controller('body')
@UseGuards(JwtAuthGuard)
export class BodyController {
  constructor(private readonly body: BodyService) {}

  @Get()
  overview(@CurrentUser() user: AuthUser) {
    return this.body.overview(user.email);
  }

  @Get('compare')
  compare(@CurrentUser() user: AuthUser, @Query() q: BodyCompareQueryDto) {
    return this.body.compare(user.email, q.from, q.to);
  }

  @Post('measurements')
  saveMeasurements(@CurrentUser() user: AuthUser, @Body() dto: SaveMeasurementsDto) {
    return this.body.saveMeasurements(user.email, dto.date, dto.values);
  }

  @Delete('measurements/:id')
  @HttpCode(204)
  deleteMeasurement(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.body.deleteMeasurement(user.email, id);
  }

  @Post('photos')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 5 } }))
  addPhoto(@CurrentUser() user: AuthUser, @Body() dto: AddPhotoDto, @UploadedFile() file: UploadedImage | undefined) {
    return this.body.addPhoto(user.email, dto.date, dto.pose, file?.buffer);
  }

  @Get('photos/:id')
  // Une photo ne change jamais pour un id donné ; « private » : aucun cache partagé (proxy) ne la garde.
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<StreamableFile> {
    const { data, contentType } = await this.body.photoFile(user.email, id);
    return new StreamableFile(data, { type: contentType, length: data.length, disposition: 'inline' });
  }

  @Delete('photos/:id')
  @HttpCode(204)
  deletePhoto(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.body.deletePhoto(user.email, id);
  }
}
