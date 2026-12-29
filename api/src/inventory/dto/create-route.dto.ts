import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty,IsString, Max, MaxLength, Min, ValidateNested,} from 'class-validator';

export const STOP_TYPES = ['BOARDING', 'DROPPING'] as const;

export class StopDto {
  @ApiProperty({ enum: STOP_TYPES })
  @IsIn(STOP_TYPES)
  type!: (typeof STOP_TYPES)[number];

  @ApiProperty({ example: 'Gandhipuram' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: -30 })
  @IsInt()
  @Min(-180)
  @Max(180)
  offsetMinutes!: number;
}

export class CreateRouteDto {
  @ApiProperty({ example: 'Coimbatore' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  originCity!: string;

  @ApiProperty({ example: 'Chennai' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  destinationCity!: string;

  @ApiProperty({ example: 500 })
  @IsInt()
  @Min(1)
  @Max(5000)
  distanceKm!: number;

  @ApiProperty({ example: 600 })
  @IsInt()
  @Min(30)
  @Max(2880)
  durationMinutes!: number;

  @ApiProperty({ type: [StopDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => StopDto)
  stops!: StopDto[];
}