import {
  IsOptional,
  IsString,
  IsBoolean,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetUsersDto {
  @ApiPropertyOptional({
    description: 'Number of users to return',
    minimum: 1,
    maximum: 200,
    default: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
    limit?: number = 50;

  @ApiPropertyOptional({
    description: 'Cursor for pagination',
    example: 'user_id_123',
  })
  @IsOptional()
  @IsString()
    cursor?: string;

  @ApiPropertyOptional({
    description: 'Filter by team ID',
    example: 'team_id_123',
  })
  @IsOptional()
  @IsString()
    teamId?: string;

  @ApiPropertyOptional({
    description: 'Filter by manager ID',
    example: 'user_id_456',
  })
  @IsOptional()
  @IsString()
    managerId?: string;

  @ApiPropertyOptional({
    description: 'Filter by active status',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }: { value: any }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
    isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Search in name and email',
    example: 'john',
  })
  @IsOptional()
  @IsString()
    search?: string;

  @ApiPropertyOptional({
    description: 'Sort field and order (prefix with - for desc)',
    example: '-created_at',
    default: '-created_at',
  })
  @IsOptional()
  @IsString()
    sort?: string = '-created_at';
}
