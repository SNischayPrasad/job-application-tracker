/**
 * Standalone BullMQ worker. Run with `npm run worker` (after `npm run build`)
 * alongside the API when REDIS_HOST is configured.
 */
import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { deliverReminder } from './deliver';

const prisma = new PrismaClient();
const connection = { host: process.env.REDIS_HOST ?? 'localhost', port: Number(process.env.REDIS_PORT ?? 6379) };

const worker = new Worker(
  'reminders',
  async (job) => {
    const { taskId } = job.data as { userId: string; taskId: string };
    return deliverReminder(prisma, taskId);
  },
  { connection, concurrency: 5 },
);

worker.on('completed', (job) => console.log(`[worker] job ${job.id} done`));
worker.on('failed', (job, err) => console.error(`[worker] job ${job?.id} failed`, err));
console.log(`[worker] listening on redis ${connection.host}:${connection.port}`);

process.on('SIGTERM', async () => {
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});
