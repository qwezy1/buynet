import {
  BadRequestException,
  Controller,
  Module,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/** Каталог с загруженными файлами (в Docker можно переопределить UPLOADS_DIR). */
export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || 'uploads');

export function ensureUploadsDir() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 МБ
const MAX_FILES = 8;

@Controller('uploads')
export class UploadsController {
  /** Загрузка до 8 изображений за раз; возвращает относительные URL. */
  @Post()
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          ensureUploadsDir();
          cb(null, UPLOADS_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
          cb(null, `${crypto.randomUUID()}${ext}`);
        },
      }),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          cb(new BadRequestException('Можно загружать только изображения'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  upload(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Файлы не переданы');
    }
    return { urls: files.map((f) => `/uploads/${f.filename}`) };
  }
}

@Module({
  controllers: [UploadsController],
})
export class UploadsModule {}
