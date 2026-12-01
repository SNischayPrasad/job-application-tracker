import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { ApplicationsService } from './applications.service';
import {
  CreateApplicationDto,
  CreateNoteDto,
  MatchDto,
  QuickAddDto,
  UpdateApplicationDto,
  UpdateStageDto,
} from './applications.dto';

@Controller('applications')
@UseGuards(JwtGuard)
export class ApplicationsController {
  constructor(private appService: ApplicationsService) {}

  @Get()
  list(@UserId() userId: string, @Query('search') search?: string, @Query('stage') stage?: string, @Query('tag') tag?: string) {
    return this.appService.list(userId, { search, stage, tag });
  }

  @Post()
  create(@UserId() userId: string, @Body() dto: CreateApplicationDto) {
    return this.appService.create(userId, dto);
  }

  @Post('quick-add')
  quickAdd(@UserId() userId: string, @Body() dto: QuickAddDto) {
    return this.appService.quickAdd(userId, dto);
  }

  @Get(':id')
  get(@UserId() userId: string, @Param('id') id: string) {
    return this.appService.get(userId, id);
  }

  @Patch(':id')
  update(@UserId() userId: string, @Param('id') id: string, @Body() dto: UpdateApplicationDto) {
    return this.appService.update(userId, id, dto);
  }

  @Patch(':id/stage')
  updateStage(@UserId() userId: string, @Param('id') id: string, @Body() dto: UpdateStageDto) {
    return this.appService.updateStage(userId, id, dto);
  }

  @Delete(':id')
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.appService.remove(userId, id);
  }

  @Post(':id/notes')
  addNote(@UserId() userId: string, @Param('id') id: string, @Body() dto: CreateNoteDto) {
    return this.appService.addNote(userId, id, dto.content);
  }

  @Delete(':id/notes/:noteId')
  removeNote(@UserId() userId: string, @Param('id') id: string, @Param('noteId') noteId: string) {
    return this.appService.removeNote(userId, id, noteId);
  }

  @Post(':id/skills')
  extract(@UserId() userId: string, @Param('id') id: string) {
    return this.appService.extractSkills(userId, id);
  }

  @Post(':id/match')
  match(@UserId() userId: string, @Param('id') id: string, @Body() dto: MatchDto) {
    return this.appService.match(userId, id, dto.resumeText);
  }
}
