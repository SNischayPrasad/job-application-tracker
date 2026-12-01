import { Stage } from '@prisma/client';
import { IsArray, IsDateString, IsEnum, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class CreateApplicationDto {
  @IsString() @MinLength(1) @MaxLength(160) roleTitle!: string;
  @IsOptional() @IsString() @MaxLength(120) companyName?: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsString() @MaxLength(60) source?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) url?: string;
  @IsOptional() @IsString() @MaxLength(120) salaryNote?: string;
  @IsOptional() @IsEnum(Stage) stage?: Stage;
  @IsOptional() @IsString() @MaxLength(20000) jdText?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsDateString() appliedAt?: string;
}

export class UpdateApplicationDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(160) roleTitle?: string;
  @IsOptional() @IsString() @MaxLength(120) companyName?: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsString() @MaxLength(60) source?: string;
  @IsOptional() @IsString() url?: string;
  @IsOptional() @IsString() @MaxLength(120) salaryNote?: string;
  @IsOptional() @IsString() @MaxLength(500) statusNote?: string;
  @IsOptional() @IsString() @MaxLength(20000) jdText?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
}

export class UpdateStageDto {
  @IsEnum(Stage) stage!: Stage;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class CreateNoteDto {
  @IsString() @MinLength(1) @MaxLength(5000) content!: string;
}

export class QuickAddDto {
  @IsOptional() @IsString() url?: string;
  @IsOptional() @IsString() @MaxLength(20000) jdText?: string;
}

export class MatchDto {
  @IsString() @MaxLength(30000) resumeText!: string;
}
