import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_SEATS_PER_BOOKING, SEAT_LABEL_PATTERN } from '../seat-selection';

export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;

export class PassengerDto {
  @ApiProperty({ example: '1A' })
  @IsString()
  @Matches(SEAT_LABEL_PATTERN, { message: 'seatLabel is not a valid seat' })
  seatLabel!: string;

  @ApiProperty({ example: 'Asha Kumar' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ minimum: 1, maximum: 120 })
  @IsInt()
  @Min(1)
  @Max(120)
  age!: number;

  @ApiProperty({ enum: GENDERS })
  @IsIn(GENDERS)
  gender!: (typeof GENDERS)[number];
}

export class CreateBookingDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  tripId!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  boardingStopId!: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  droppingStopId!: number;

  @ApiProperty({ type: [PassengerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SEATS_PER_BOOKING)
  @ValidateNested({ each: true })
  @Type(() => PassengerDto)
  passengers!: PassengerDto[];

  @ApiProperty({ example: 'asha@example.com' })
  @IsEmail()
  contactEmail!: string;

  @ApiProperty({ example: '9876543210' })
  @Matches(/^[6-9]\d{9}$/, {
    message: 'contactPhone must be a 10 digit Indian mobile number',
  })
  contactPhone!: string;
}