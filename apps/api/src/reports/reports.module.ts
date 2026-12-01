import { Controller, Get, Module, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { computeMetrics } from './metrics';

@Controller('reports')
@UseGuards(JwtGuard)
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  @Get('summary')
  async summary(@UserId() userId: string) {
    const apps = await this.prisma.application.findMany({
      where: { userId },
      select: { stage: true, source: true, appliedAt: true, createdAt: true, skills: true, events: { orderBy: { at: 'asc' } } },
    });
    const metrics = computeMetrics(apps);

    // Parameterised raw query (tagged template) — never string-interpolate user input.
    const perWeekRaw = await this.prisma.$queryRaw<{ week: Date; cnt: bigint }[]>(Prisma.sql`
      select date_trunc('week', coalesce("appliedAt", "createdAt")) as week, count(*)::bigint as cnt
      from "Application" where "userId" = ${userId}
      group by 1 order by 1 desc limit 12
    `);
    const perWeek = perWeekRaw
      .map((r) => ({ week: r.week.toISOString().slice(0, 10), cnt: Number(r.cnt) }))
      .reverse();

    const skillCounts = new Map<string, number>();
    for (const a of apps) for (const s of a.skills) skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1);
    const topSkills = [...skillCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([skill, count]) => ({ skill, count }));

    const now = new Date();
    const [openTasks, overdue, dueThisWeek] = await Promise.all([
      this.prisma.task.count({ where: { done: false, application: { userId } } }),
      this.prisma.task.count({ where: { done: false, dueAt: { lt: now }, application: { userId } } }),
      this.prisma.task.count({ where: { done: false, dueAt: { gte: now, lt: new Date(now.getTime() + 7 * 86_400_000) }, application: { userId } } }),
    ]);

    return { ...metrics, perWeek, topSkills, tasks: { open: openTasks, overdue, dueThisWeek } };
  }
}

@Module({ controllers: [ReportsController] })
export class ReportsModule {}
