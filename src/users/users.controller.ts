import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { GetUsersDto } from './dto/get-users.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard, Roles } from '../auth/guards/rbac.guard';
import { AbacGuard, AbacResource, AbacAction } from '../auth/guards/abac.guard';

interface AuthenticatedRequest {
  user: {
    id: string;
    company_id: string;
  };
}

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('admin', 'hr', 'manager')
  @AbacResource('user')
  @AbacAction('read')
  @ApiOperation({ summary: 'Get all users' })
  @ApiQuery({ type: GetUsersDto })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              first_name: { type: 'string' },
              last_name: { type: 'string' },
              avatar_url: { type: 'string', nullable: true },
              is_active: { type: 'boolean' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' },
              employments: { type: 'array' },
              team_members: { type: 'array' },
            },
          },
        },
        meta: {
          type: 'object',
          properties: {
            count: { type: 'number' },
            nextCursor: { type: 'string', nullable: true },
          },
        },
      },
    },
  })
  async findAll(
    @Query() query: GetUsersDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findAll(request.user.company_id, query);
  }

  @Get(':id')
  @Roles('admin', 'hr', 'manager', 'employee')
  @AbacResource('user')
  @AbacAction('read')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            avatar_url: { type: 'string', nullable: true },
            is_active: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
            employments: { type: 'array' },
            team_members: { type: 'array' },
            user_roles: { type: 'array' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async findOne(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const user = await this.usersService.findOne(id, request.user.company_id);
    return { data: user };
  }

  @Post()
  @Roles('admin', 'hr')
  @AbacResource('user')
  @AbacAction('create')
  @ApiOperation({ summary: 'Create new user' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            avatar_url: { type: 'string', nullable: true },
            is_active: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: 'User with this email already exists',
  })
  async create(
    @Body() createUserDto: CreateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const user = await this.usersService.create(
      request.user.company_id,
      createUserDto,
    );
    return { data: user };
  }

  @Patch(':id')
  @Roles('admin', 'hr', 'employee')
  @AbacResource('user')
  @AbacAction('update')
  @ApiOperation({ summary: 'Update user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            avatar_url: { type: 'string', nullable: true },
            is_active: { type: 'boolean' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const user = await this.usersService.update(
      id,
      request.user.company_id,
      updateUserDto,
    );
    return { data: user };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @Roles('admin', 'hr')
  @AbacResource('user')
  @AbacAction('deactivate')
  @ApiOperation({ summary: 'Deactivate user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User deactivated successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            is_active: { type: 'boolean' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async deactivate(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const user = await this.usersService.deactivate(
      id,
      request.user.company_id,
    );
    return { data: user };
  }
}
