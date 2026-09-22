import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCustomerDto {
  @ApiProperty({ example: 'Antonio Aranda' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'lococarioco@mongo.db' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '666666666', required: false })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === null || value === undefined || value === '') return undefined;
    return String(value).trim();
  })
  @IsString()
  phone?: string;

  @ApiProperty({ default: null })
  @IsOptional()
  businessId?: number;

  
}
