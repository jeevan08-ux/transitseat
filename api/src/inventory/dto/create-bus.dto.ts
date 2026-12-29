import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export const BUS_TYPES = ['SEATER', 'SLEEPER'] as const;

export const REGISTRATION_PATTERN = /^[A-Za-z]{2}[ -]?\d{2}[ -]?[A-Za-z]{1,3}[ -]?\d{4}$/;

export class CreateBusDto {
  @ApiProperty({ example: 'Kovai Express' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'TN38AB1234' })
  @IsString()
  @Matches(REGISTRATION_PATTERN, {
    message: 'registrationNo must look like TN38AB1234',
  })
  registrationNo!: string;

  @ApiProperty({ enum: BUS_TYPES })
  @IsIn(BUS_TYPES)
  type!: (typeof BUS_TYPES)[number];

  @ApiProperty({ minimum: 1, maximum: 20 })
  @IsInt()
  @Min(1)
  @Max(20)
  rows!: number;
}