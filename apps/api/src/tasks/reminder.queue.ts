import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { deliverReminder } from '../worker/deliver';
import { PrismaService } from '../prisma/prisma.service';

export const REMINDER_LEAD_MS = 30 * 60 * 1000; // 30 minutes before due

/**
 * Schedules reminder jobs. Uses BullMQ + Redis when REDIS_HOST is set (the worker in
 * src/worker/reminder.worker.ts processes them); otherwise falls back to an in-process
 * timer so local development works without Redis.
 */
@Injectable()
export class ReminderQueue implements OnModuleDestroy {
  private log = new Logger('ReminderQueue');
  private queue?: Queue;
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(private prisma: PrismaService) {
    if (process.env.REDIS_HOST) {
      this.queue = new Queue('reminders', {
        connection: { host: process.env.REDIS_HOST, port: Number(process.env.REDIS_PORT ?? 6379) },
      });
      this.log.log(`BullMQ queue "reminders" on ${process.env.REDIS_HOST}`);
    } else {
      this.log.warn('REDIS_HOST not set — using in-process reminder timers');
    }
  }

  async schedule(userId: string, taskId: string, dueAt: Date) {
    const delay = Math.max(0, dueAt.getTime() - Date.now() - REMINDER_LEAD_MS);
    if (this.queue) {
      await this.queue.remove(taskId).catch(() => undefined);
      await this.queue.add('notify', { userId, taskId }, { delay, jobId: taskId, removeOnComplete: true, attempts: 3 });
      return;
    }
    this.cancel(taskId);
    if (delay > 2_147_000_000) return; // beyond setTimeout range; re-scheduled on next boot/update
    this.timers.set(
      taskId,
      setTimeout(() => {
        this.timers.delete(taskId);
        deliverReminder(this.prisma, taskId).catch((e) => this.log.error(e));
      }, delay),
    );
  }

  async cancel(taskId: string) {
    if (this.queue) await this.queue.remove(taskId).catch(() => undefined);
    const t = this.timers.get(taskId);
    if (t) clearTimeout(t);
    this.timers.delete(taskId);
  }

  async onModuleDestroy() {
    this.timers.forEach(clearTimeout);
    await this.queue?.close();
  }
}
