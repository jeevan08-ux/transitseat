import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min,} from 'class-validator';
import { BUS_TYPES } from '../../inventory/dto/create-bus.dto';

export const SORT_OPTIONS = ['departure', 'price'] as const;

export class SearchTripsDto {
  @ApiProperty({ example: 'Coimbatore' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  from!: string;

  @ApiProperty({ example: 'Chennai' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  to!: string;

  @ApiProperty({ example: '2026-12-20' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ApiPropertyOptional({ enum: BUS_TYPES })
  @IsOptional()
  @IsIn(BUS_TYPES)
  busType?: (typeof BUS_TYPES)[number];

  @ApiPropertyOptional({ enum: SORT_OPTIONS, default: 'departure' })
  @IsOptional()
  @IsIn(SORT_OPTIONS)
  sort: (typeof SORT_OPTIONS)[number] = 'departure';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 10;
}