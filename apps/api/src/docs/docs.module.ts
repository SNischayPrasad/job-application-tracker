import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import type { Response } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationsModule } from '../applications/applications.module';
import { ApplicationsService } from '../applications/applications.service';

const STORAGE = resolve(process.env.STORAGE_DIR ?? join(process.cwd(), 'storage', 'docs'));
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(['.pdf', '.doc', '.docx', '.txt', '.md', '.rtf', '.odt']);
const KINDS = new Set(['resume', 'cover', 'portfolio', 'other']);

/**
 * Local-disk storage driver. Document.url holds an object key, so the same rows work
 * with an S3/MinIO driver (see README › File storage) issuing signed URLs instead.
 */
@Injectable()
export class DocsService {
  constructor(private prisma: PrismaService, private apps: ApplicationsService) {}

  async upload(userId: string, applicationId: string, kind: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('file is required');
    if (!KINDS.has(kind)) throw new BadRequestException(`kind must be one of ${[...KINDS].join(', ')}`);
    const ext = extname(file.originalname).toLowerCase();
    if (!ALLOWED.has(ext)) throw new BadRequestException(`File type ${ext} not allowed`);
    await this.apps.assertOwned(userId, applicationId);
    const key = `${userId}/${randomUUID()}${ext}`;
    await mkdir(join(STORAGE, userId), { recursive: true });
    await writeFile(join(STORAGE, key), file.buffer);
    return this.prisma.document.create({
      data: { applicationId, kind, filename: file.originalname.slice(0, 200), url: key, size: file.size },
    });
  }

  private async owned(userId: string, id: string) {
    const d = await this.prisma.document.findFirst({ where: { id, application: { userId } } });
    if (!d) throw new NotFoundException('Document not found');
    return d;
  }

  async download(userId: string, id: string, res: Response) {
    const d = await this.owned(userId, id);
    const path = resolve(STORAGE, d.url);
    if (!path.startsWith(STORAGE)) throw new NotFoundException();
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(d.filename)}"`);
    createReadStream(path).on('error', () => res.status(404).end()).pipe(res);
  }

  async remove(userId: string, id: string) {
    const d = await this.owned(userId, id);
    await this.prisma.document.delete({ where: { id } });
    await unlink(resolve(STORAGE, d.url)).catch(() => undefined);
    return { ok: true };
  }
}

@Controller('docs')
@UseGuards(JwtGuard)
export class DocsController {
  constructor(private docs: DocsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  upload(
    @UserId() userId: string,
    @Body('applicationId') applicationId: string,
    @Body('kind') kind: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.docs.upload(userId, applicationId, kind ?? 'other', file);
  }

  @Get(':id/download')
  download(@UserId() userId: string, @Param('id') id: string, @Res() res: Response) {
    return this.docs.download(userId, id, res);
  }

  @Delete(':id')
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.docs.remove(userId, id);
  }
}

@Module({ imports: [ApplicationsModule], controllers: [DocsController], providers: [DocsService] })
export class DocsModule {}
