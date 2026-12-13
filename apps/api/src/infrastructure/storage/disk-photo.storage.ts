import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PhotoStorage } from '../../domain/body';
import { APP_CONFIG, AppConfig } from '../config';

/** Photos sur le disque du serveur (volume Docker en production). Jamais servies en statique : l'API vérifie le propriétaire. */
@Injectable()
export class DiskPhotoStorage implements PhotoStorage, OnModuleInit {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async onModuleInit(): Promise<void> {
    await mkdir(this.config.photosDir, { recursive: true, mode: 0o700 });
  }

  /** Le nom vient toujours du serveur (uuid), basename() est une ceinture de plus contre « ../ ». */
  private path(fileName: string): string {
    return join(this.config.photosDir, basename(fileName));
  }

  write(fileName: string, data: Buffer): Promise<void> {
    return writeFile(this.path(fileName), data, { mode: 0o600, flag: 'wx' });
  }

  read(fileName: string): Promise<Buffer> {
    return readFile(this.path(fileName));
  }

  remove(fileName: string): Promise<void> {
    return rm(this.path(fileName), { force: true });
  }
}
