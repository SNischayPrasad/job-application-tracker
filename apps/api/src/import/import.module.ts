import { BadRequestException, Body, Controller, Get, Header, Module, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { parse } from 'csv-parse/sync';
import { Stage } from '@prisma/client';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { isStage } from '../common/stages';
import { ApplicationsModule } from '../applications/applications.module';
import { ApplicationsService } from '../applications/applications.service';
import { PrismaService } from '../prisma/prisma.service';

type Row = Record<string, string | undefined>;

const ALIASES: Record<string, string[]> = {
  company: ['company', 'company name', 'employer', 'organization'],
  roleTitle: ['roletitle', 'role', 'title', 'position', 'job title'],
  url: ['url', 'link', 'job url', 'posting'],
  stage: ['stage', 'status'],
  location: ['location', 'city'],
  source: ['source', 'via', 'channel'],
  appliedAt: ['appliedat', 'applied', 'date applied', 'applied on'],
};

function pick(row: Row, field: string): string | undefined {
  const keys = Object.keys(row);
  for (const alias of ALIASES[field]) {
    const k = keys.find((x) => x.trim().toLowerCase() === alias);
    if (k && row[k]?.trim()) return row[k]!.trim();
  }
  return undefined;
}

@Controller('import')
@UseGuards(JwtGuard)
export class ImportController {
  constructor(private apps: ApplicationsService, private prisma: PrismaService) {}

  @Get('template.csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="job-tracker-template.csv"')
  template() {
    return 'company,roleTitle,url,stage,location,source,appliedAt\nAcme,Software Engineer,https://acme.com/jobs/1,APPLIED,Remote,LinkedIn,2026-11-20\n';
  }

  @Post('csv')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async importCsv(@UserId() userId: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('file is required');
    let rows: Row[];
    try {
      rows = parse(file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    } catch (e) {
      throw new BadRequestException(`Invalid CSV: ${(e as Error).message}`);
    }
    return this.ingest(userId, rows);
  }

  @Post('json')
  async importJson(@UserId() userId: string, @Body() body: { rows: Row[] }) {
    if (!Array.isArray(body?.rows)) throw new BadRequestException('Expected { rows: [...] }');
    return this.ingest(userId, body.rows);
  }

  private async ingest(userId: string, rows: Row[]) {
    if (rows.length > 1000) throw new BadRequestException('Max 1000 rows per import');
    let imported = 0;
    const errors: { row: number; error: string }[] = [];
    for (const [i, row] of rows.entries()) {
      const roleTitle = pick(row, 'roleTitle');
      if (!roleTitle) {
        errors.push({ row: i + 2, error: 'missing roleTitle' });
        continue;
      }
      const rawStage = pick(row, 'stage')?.toUpperCase().replace(/\s+/g, '');
      const stage: Stage = rawStage && isStage(rawStage) ? rawStage : 'APPLIED';
      const appliedRaw = pick(row, 'appliedAt');
      const appliedAt = appliedRaw && !isNaN(Date.parse(appliedRaw)) ? new Date(appliedRaw).toISOString() : undefined;
      const url = pick(row, 'url');
      try {
        await this.apps.create(userId, {
          roleTitle,
          companyName: pick(row, 'company'),
          url: url && /^https?:\/\//.test(url) ? url : undefined,
          stage,
          location: pick(row, 'location'),
          source: pick(row, 'source') ?? 'CSV import',
          appliedAt,
        });
        imported++;
      } catch (e) {
        errors.push({ row: i + 2, error: (e as Error).message });
      }
    }
    return { imported, skipped: errors.length, errors: errors.slice(0, 50) };
  }
}

@Module({ imports: [ApplicationsModule], controllers: [ImportController] })
export class ImportModule {}
