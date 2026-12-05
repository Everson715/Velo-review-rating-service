import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class ResolveReportDto {
  @IsString()
  @IsOptional()
  moderator_note?: string;

  @IsBoolean()
  @IsOptional()
  hide_review?: boolean;
}
