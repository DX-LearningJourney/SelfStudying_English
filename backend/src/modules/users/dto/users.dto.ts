import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ExamType, LevelType } from '@prisma/client';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  quote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @IsEnum(ExamType)
  targetExam?: ExamType;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  targetScore?: string;

  @IsOptional()
  @IsEnum(LevelType)
  currentLevel?: LevelType;
}

export class UpdateSocialLinksDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  facebook?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  instagram?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  threads?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  x?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  linkedin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  youtube?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  github?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;
}

export class CreateProfilePostDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  mood?: string;
}

export class UpdateGoalDto {
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(200)
  wordsPerDay?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(180)
  minutesPerDay?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  weeklySessions?: number;

  @IsOptional()
  @IsDateString()
  targetDate?: string | null;
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsIn(['light', 'dark', 'system'])
  theme?: string;

  @IsOptional()
  @IsIn(['teal', 'navy', 'emerald', 'indigo', 'amber', 'rose'])
  accent?: string;

  @IsOptional()
  @IsIn(['warm', 'slate', 'clean'])
  bgPreset?: string;

  @IsOptional()
  @IsIn(['comfortable', 'compact'])
  density?: string;

  @IsOptional()
  @IsIn(['vi', 'en'])
  locale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  reminderTime?: string | null;

  @IsOptional()
  @IsBoolean()
  audioAutoplay?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(2.0)
  audioSpeed?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxReplays?: number | null;

  @IsOptional()
  @IsIn(['vi', 'en', 'both'])
  explainLang?: string;

  @IsOptional()
  @IsBoolean()
  showOnRanking?: boolean;

  @IsOptional()
  @IsBoolean()
  showStreak?: boolean;
}

export class OnboardingDto {
  @IsEnum(ExamType)
  targetExam: ExamType;

  @IsOptional()
  @IsString()
  targetScore?: string;

  @IsEnum(LevelType)
  currentLevel: LevelType;

  @IsInt()
  @Min(5)
  @Max(100)
  wordsPerDay: number;

  @IsInt()
  @Min(5)
  @Max(120)
  minutesPerDay: number;

  @IsOptional()
  @IsDateString()
  targetDate?: string | null;
}
