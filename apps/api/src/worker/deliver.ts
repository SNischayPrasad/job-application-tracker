import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { taskToIcs } from '../tasks/ics';

export const REMINDER_DIR = process.env.REMINDER_DIR ?? join(process.cwd(), 'storage', 'reminders');

/**
 * Delivers one reminder: builds an ICS invite and stores it (email provider stub).
 * Swap the `writeFile` for SES/SendGrid/Resend to email it as an attachment.
 */
export async function deliverReminder(prisma: PrismaClient, taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { application: { include: { company: true, user: true } } },
  });
  if (!task || task.done) return null;

  const ics = taskToIcs({
    id: task.id,
    title: task.title,
    dueAt: task.dueAt,
    roleTitle: task.application.roleTitle,
    companyName: task.application.company?.name,
    url: task.application.url,
  });
  await mkdir(REMINDER_DIR, { recursive: true });
  const file = join(REMINDER_DIR, `${task.id}.ics`);
  await writeFile(file, ics);
  await prisma.task.update({ where: { id: task.id }, data: { remindedAt: new Date() } });
  console.log(`[reminder] ${task.application.user.email}: "${task.title}" due ${task.dueAt.toISOString()} -> ${file}`);
  return file;
}
