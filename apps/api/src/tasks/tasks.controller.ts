import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto } from './tasks.dto';

@Controller('tasks')
@UseGuards(JwtGuard)
export class TasksController {
  constructor(private tasks: TasksService) {}

  @Get()
  list(@UserId() userId: string, @Query('open') open?: string) {
    return this.tasks.list(userId, { open: open === 'true' });
  }

  @Get('calendar.ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="job-tracker.ics"')
  calendar(@UserId() userId: string) {
    return this.tasks.calendar(userId);
  }

  @Post()
  create(@UserId() userId: string, @Body() dto: CreateTaskDto) {
    return this.tasks.createTask(userId, dto);
  }

  @Patch(':id')
  update(@UserId() userId: string, @Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasks.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.tasks.remove(userId, id);
  }

  @Get(':id/ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="reminder.ics"')
  ics(@UserId() userId: string, @Param('id') id: string) {
    return this.tasks.ics(userId, id);
  }
}
