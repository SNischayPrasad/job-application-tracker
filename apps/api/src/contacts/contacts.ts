import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard';
import { UserId } from '../common/user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationsModule } from '../applications/applications.module';
import { ApplicationsService } from '../applications/applications.service';

export class ContactDto {
  @IsString() @MinLength(1) @MaxLength(120) name!: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
  @IsOptional() @IsString() companyName?: string;
  @IsOptional() @IsString() applicationId?: string;
}

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService, private apps: ApplicationsService) {}

  list(userId: string, search?: string) {
    return this.prisma.contact.findMany({
      where: {
        userId,
        ...(search
          ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { company: { name: { contains: search, mode: 'insensitive' } } }] }
          : {}),
      },
      include: { company: true, application: { select: { id: true, roleTitle: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: ContactDto) {
    const { companyName, applicationId, ...rest } = dto;
    if (applicationId) await this.apps.assertOwned(userId, applicationId);
    return this.prisma.contact.create({
      data: { ...rest, userId, applicationId, companyId: await this.apps.companyId(companyName) },
      include: { company: true },
    });
  }

  async update(userId: string, id: string, dto: Partial<ContactDto>) {
    if (!(await this.prisma.contact.count({ where: { id, userId } }))) throw new NotFoundException();
    const { companyName, applicationId, ...rest } = dto;
    if (applicationId) await this.apps.assertOwned(userId, applicationId);
    return this.prisma.contact.update({
      where: { id },
      data: { ...rest, applicationId, ...(companyName !== undefined ? { companyId: (await this.apps.companyId(companyName)) ?? null } : {}) },
      include: { company: true },
    });
  }

  async remove(userId: string, id: string) {
    await this.prisma.contact.deleteMany({ where: { id, userId } });
    return { ok: true };
  }
}

@Controller('contacts')
@UseGuards(JwtGuard)
export class ContactsController {
  constructor(private contacts: ContactsService) {}

  @Get() list(@UserId() u: string, @Query('search') s?: string) { return this.contacts.list(u, s); }
  @Post() create(@UserId() u: string, @Body() dto: ContactDto) { return this.contacts.create(u, dto); }
  @Patch(':id') update(@UserId() u: string, @Param('id') id: string, @Body() dto: ContactDto) { return this.contacts.update(u, id, dto); }
  @Delete(':id') remove(@UserId() u: string, @Param('id') id: string) { return this.contacts.remove(u, id); }
}

@Module({ imports: [ApplicationsModule], controllers: [ContactsController], providers: [ContactsService] })
export class ContactsModule {}
