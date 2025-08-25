import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GetUsersDto } from './dto/get-users.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthService } from '../auth/auth.service';

export interface PaginatedUsers {
  data: any[];
  meta: {
    count: number;
    nextCursor?: string;
    prevCursor?: string;
  };
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async findAll(companyId: string, query: GetUsersDto): Promise<PaginatedUsers> {
    const {
      limit = 50,
      cursor,
      teamId,
      managerId,
      isActive,
      search,
      sort = '-created_at',
    } = query;

    const where: any = {
      company_id: BigInt(companyId),
    };

    if (teamId) {
      where.teamMemberships = {
        some: {
          team_id: BigInt(teamId),
          is_active: true,
        },
      };
    }

    if (managerId) {
      where.employments = {
        some: {
          manager_id: BigInt(managerId),
          is_active: true,
        },
      };
    }

    if (typeof isActive === 'boolean') {
      where.is_active = isActive;
    }

    if (search) {
      where.OR = [
        { first_name: { contains: search, mode: 'insensitive' } },
        { last_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (cursor) {
      where.id = {
        lt: BigInt(cursor),
      };
    }

    // Parse sort parameter
    const [sortField, sortOrder] = sort.startsWith('-')
      ? [sort.substring(1), 'desc']
      : [sort, 'asc'];

    const users = await this.prisma.appUser.findMany({
      where,
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        avatar_url: true,
        is_active: true,
        created_at: true,
        updated_at: true,
        employments: {
          where: { is_current: true },
          select: {
            jobTitle: {
              select: {
                id: true,
                name: true,
              },
            },
            orgUnit: {
              select: {
                id: true,
                name: true,
              },
            },

          },
          take: 1,
        },
        teamMemberships: {
          where: { is_active: true },
          select: {
            team: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        [sortField]: sortOrder,
      },
      take: limit + 1, // Get one extra to check if there's a next page
    });

    const hasNextPage = users.length > limit;
    const data = hasNextPage ? users.slice(0, -1) : users;
    const nextCursor = hasNextPage ? data[data.length - 1].id.toString() : undefined;

    return {
      data,
      meta: {
        count: data.length,
        ...(nextCursor && { nextCursor }),
      },
    };
  }

  async findOne(id: string, companyId: string) {
    const user = await this.prisma.appUser.findFirst({
      where: {
        id: BigInt(id),
        company_id: BigInt(companyId),
      },
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        avatar_url: true,
        is_active: true,
        created_at: true,
        updated_at: true,
        employments: {
          where: { is_current: true },
          select: {
            id: true,
            start_date: true,
            end_date: true,
            jobTitle: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
            orgUnit: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },

          },
        },
        teamMemberships: {
          where: { is_active: true },
          select: {
            role: true,
            joined_at: true,
            team: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
        roles: {
          where: { is_active: true },
          select: {
            granted_at: true,
            role: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async create(companyId: string, createUserDto: CreateUserDto) {
    const { password, ...userData } = createUserDto;
    const passwordHash = await this.authService.hashPassword(password);

    const user = await this.prisma.appUser.create({
      data: {
        ...userData,
        email: userData.email.toLowerCase(),
        password_hash: passwordHash,
        company_id: BigInt(companyId),
        is_active: true,
      },
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        avatar_url: true,
        is_active: true,
        created_at: true,
      },
    });

    this.logger.log({
      type: 'user_created',
      userId: user.id,
      companyId,
      email: user.email,
      timestamp: new Date().toISOString(),
    });

    return user;
  }

  async update(id: string, companyId: string, updateUserDto: UpdateUserDto) {
    const { password, ...updateData } = updateUserDto;
    
    const data: any = {
      ...updateData,
      updated_at: new Date(),
    };

    if (password) {
      data.password_hash = await this.authService.hashPassword(password);
    }

    if (updateData.email) {
      data.email = updateData.email.toLowerCase();
    }

    const user = await this.prisma.appUser.update({
      where: {
        id: BigInt(id),
        company_id: BigInt(companyId),
      },
      data,
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        avatar_url: true,
        is_active: true,
        updated_at: true,
      },
    });

    this.logger.log({
      type: 'user_updated',
      userId: user.id,
      companyId,
      timestamp: new Date().toISOString(),
    });

    return user;
  }

  async deactivate(id: string, companyId: string) {
    const user = await this.prisma.appUser.update({
      where: {
        id: BigInt(id),
        company_id: BigInt(companyId),
      },
      data: {
        is_active: false,
        updated_at: new Date(),
      },
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        is_active: true,
      },
    });

    // Revoke all user sessions
    await this.authService.revokeAllSessions(id);

    this.logger.log({
      type: 'user_deactivated',
      userId: user.id,
      companyId,
      timestamp: new Date().toISOString(),
    });

    return user;
  }
}