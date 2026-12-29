import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsInt,IsNumber, Matches, Max, Min,} from 'class-validator';

export class CreateScheduleDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  routeId!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  busId!: number;

  @ApiProperty({ example: '22:00', description: 'India time, 24 hour clock' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'departureTime must be HH:MM in 24 hour time',
  })
  departureTime!: string;

  @ApiProperty({ example: [1, 5], description: '0 = Sunday ... 6 = Saturday' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek!: number[];

  @ApiProperty({ example: 750 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(100000)
  price!: number;
}