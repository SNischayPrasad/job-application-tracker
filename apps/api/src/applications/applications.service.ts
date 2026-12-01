import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Stage } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { fetchSkills } from '../nlp/nlp.client';
import { guessRoleAndCompany, matchScore } from '../nlp/keywords';
import { CreateApplicationDto, QuickAddDto, UpdateApplicationDto, UpdateStageDto } from './applications.dto';

const LIST_INCLUDE = {
  company: true,
  tasks: { where: { done: false }, orderBy: { dueAt: 'asc' as const }, take: 1 },
  _count: { select: { tasks: true, docs: true, notes: true } },
} satisfies Prisma.ApplicationInclude;

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  /** Upserts a company by (case-insensitive) name. Companies are shared reference data. */
  async companyId(name?: string): Promise<string | undefined> {
    const n = name?.trim();
    if (!n) return undefined;
    const existing = await this.prisma.company.findFirst({ where: { name: { equals: n, mode: 'insensitive' } } });
    if (existing) return existing.id;
    return (await this.prisma.company.create({ data: { name: n } })).id;
  }

  async list(userId: string, q?: { search?: string; stage?: string; tag?: string }) {
    const where: Prisma.ApplicationWhereInput = { userId };
    if (q?.stage) where.stage = q.stage as Stage;
    if (q?.tag) where.tags = { has: q.tag };
    if (q?.search) {
      const s = q.search;
      where.OR = [
        { roleTitle: { contains: s, mode: 'insensitive' } },
        { location: { contains: s, mode: 'insensitive' } },
        { source: { contains: s, mode: 'insensitive' } },
        { company: { name: { contains: s, mode: 'insensitive' } } },
        { skills: { has: s.toLowerCase() } },
      ];
    }
    return this.prisma.application.findMany({ where, include: LIST_INCLUDE, orderBy: { updatedAt: 'desc' } });
  }

  async get(userId: string, id: string) {
    const app = await this.prisma.application.findFirst({
      where: { id, userId },
      include: {
        company: true,
        tasks: { orderBy: [{ done: 'asc' }, { dueAt: 'asc' }] },
        docs: { orderBy: { createdAt: 'desc' } },
        notes: { orderBy: { createdAt: 'desc' } },
        contacts: true,
        events: { orderBy: { at: 'asc' } },
      },
    });
    if (!app) throw new NotFoundException('Application not found');
    return app;
  }

  /** Row-level ownership check used by every nested resource. */
  async assertOwned(userId: string, id: string) {
    const n = await this.prisma.application.count({ where: { id, userId } });
    if (!n) throw new NotFoundException('Application not found');
  }

  async create(userId: string, dto: CreateApplicationDto) {
    const { companyName, appliedAt, ...rest } = dto;
    const stage = dto.stage ?? 'SAVED';
    const skills = dto.jdText ? (await fetchSkills(dto.jdText)).skills : [];
    return this.prisma.application.create({
      data: {
        ...rest,
        stage,
        skills,
        userId,
        companyId: await this.companyId(companyName),
        appliedAt: appliedAt ? new Date(appliedAt) : stage !== 'SAVED' ? new Date() : null,
        events: { create: { from: null, to: stage, note: 'Created' } },
      },
      include: LIST_INCLUDE,
    });
  }

  async update(userId: string, id: string, dto: UpdateApplicationDto) {
    await this.assertOwned(userId, id);
    const { companyName, ...rest } = dto;
    const data: Prisma.ApplicationUncheckedUpdateInput = { ...rest };
    if (companyName !== undefined) data.companyId = (await this.companyId(companyName)) ?? null;
    if (dto.jdText !== undefined) data.skills = (await fetchSkills(dto.jdText)).skills;
    return this.prisma.application.update({ where: { id }, data, include: LIST_INCLUDE });
  }

  async updateStage(userId: string, id: string, dto: UpdateStageDto) {
    const app = await this.prisma.application.findFirst({ where: { id, userId } });
    if (!app) throw new NotFoundException('Application not found');
    if (app.stage === dto.stage) return this.prisma.application.findUnique({ where: { id }, include: LIST_INCLUDE });
    return this.prisma.application.update({
      where: { id },
      data: {
        stage: dto.stage,
        statusNote: dto.note ?? app.statusNote,
        appliedAt: app.appliedAt ?? (dto.stage !== 'SAVED' ? new Date() : null),
        events: { create: { from: app.stage, to: dto.stage, note: dto.note } },
      },
      include: LIST_INCLUDE,
    });
  }

  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    await this.prisma.application.delete({ where: { id } });
    return { ok: true };
  }

  async addNote(userId: string, id: string, content: string) {
    await this.assertOwned(userId, id);
    return this.prisma.note.create({ data: { applicationId: id, content } });
  }

  async removeNote(userId: string, id: string, noteId: string) {
    await this.assertOwned(userId, id);
    await this.prisma.note.deleteMany({ where: { id: noteId, applicationId: id } });
    return { ok: true };
  }

  async extractSkills(userId: string, id: string) {
    const app = await this.prisma.application.findFirst({ where: { id, userId } });
    if (!app) throw new NotFoundException('Application not found');
    const { skills, source } = await fetchSkills(app.jdText ?? '');
    const updated = await this.prisma.application.update({ where: { id }, data: { skills } });
    return { skills: updated.skills, source };
  }

  async match(userId: string, id: string, resumeText: string) {
    const app = await this.prisma.application.findFirst({ where: { id, userId } });
    if (!app) throw new NotFoundException('Application not found');
    return matchScore(app.skills, resumeText);
  }

  async quickAdd(userId: string, dto: QuickAddDto) {
    const guess = guessRoleAndCompany(dto.jdText ?? '', dto.url);
    return this.create(userId, {
      roleTitle: guess.roleTitle ?? 'Untitled role',
      companyName: guess.companyName,
      url: dto.url || undefined,
      jdText: dto.jdText,
      stage: 'SAVED',
      source: dto.url ? sourceFromUrl(dto.url) : 'Quick Add',
    });
  }
}

export function sourceFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname;
    if (host.includes('linkedin')) return 'LinkedIn';
    if (host.includes('indeed')) return 'Indeed';
    if (host.includes('greenhouse') || host.includes('lever') || host.includes('ashby')) return 'Careers page';
    if (host.includes('wellfound') || host.includes('angel')) return 'Wellfound';
    return 'Careers page';
  } catch {
    return 'Quick Add';
  }
}
