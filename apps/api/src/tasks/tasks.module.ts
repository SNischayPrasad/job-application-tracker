import { Module } from '@nestjs/common';
import { ApplicationsModule } from '../applications/applications.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { ReminderQueue } from './reminder.queue';

@Module({
  imports: [ApplicationsModule],
  controllers: [TasksController],
  providers: [TasksService, ReminderQueue],
})
export class TasksModule {}
