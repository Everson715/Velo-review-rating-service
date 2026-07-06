import { IsUUID, IsInt, Min, Max, IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateReviewDto {
  @IsUUID()
  @IsNotEmpty()
  trip_id: string;

  @IsUUID()
  @IsNotEmpty()
  rated_id: string;

  @IsInt()
  @Min(1)
  @Max(5)
  @IsNotEmpty()
  rating: number;

  @IsString()
  @IsOptional()
  comment?: string;
}
