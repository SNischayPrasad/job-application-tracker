import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationsService } from '../applications/applications.service';
import { ReminderQueue } from './reminder.queue';
import { tasksToIcs, taskToIcs } from './ics';
import { CreateTaskDto, UpdateTaskDto } from './tasks.dto';

const WITH_APP = { application: { select: { id: true, roleTitle: true, url: true, stage: true, company: true } } };

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private apps: ApplicationsService,
    private reminders: ReminderQueue,
  ) {}

  list(userId: string, opts: { open?: boolean }) {
    return this.prisma.task.findMany({
      where: { application: { userId }, ...(opts.open ? { done: false } : {}) },
      include: WITH_APP,
      orderBy: [{ done: 'asc' }, { dueAt: 'asc' }],
    });
  }

  async createTask(userId: string, dto: CreateTaskDto) {
    await this.apps.assertOwned(userId, dto.applicationId);
    const task = await this.prisma.task.create({ data: { ...dto, dueAt: new Date(dto.dueAt) }, include: WITH_APP });
    await this.reminders.schedule(userId, task.id, task.dueAt);
    return task;
  }

  private async owned(userId: string, id: string) {
    const t = await this.prisma.task.findFirst({ where: { id, application: { userId } }, include: WITH_APP });
    if (!t) throw new NotFoundException('Task not found');
    return t;
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    await this.owned(userId, id);
    const t = await this.prisma.task.update({
      where: { id },
      data: { ...dto, dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined },
      include: WITH_APP,
    });
    if (t.done) await this.reminders.cancel(t.id);
    else await this.reminders.schedule(userId, t.id, t.dueAt);
    return t;
  }

  async remove(userId: string, id: string) {
    await this.owned(userId, id);
    await this.reminders.cancel(id);
    await this.prisma.task.delete({ where: { id } });
    return { ok: true };
  }

  async ics(userId: string, id: string) {
    const t = await this.owned(userId, id);
    return taskToIcs({ id: t.id, title: t.title, dueAt: t.dueAt, roleTitle: t.application.roleTitle, companyName: t.application.company?.name, url: t.application.url });
  }

  async calendar(userId: string) {
    const ts = await this.list(userId, { open: true });
    return tasksToIcs(
      ts.map((t) => ({ id: t.id, title: t.title, dueAt: t.dueAt, roleTitle: t.application.roleTitle, companyName: t.application.company?.name, url: t.application.url })),
    );
  }
}
