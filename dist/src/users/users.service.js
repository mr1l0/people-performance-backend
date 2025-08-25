"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var UsersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const auth_service_1 = require("../auth/auth.service");
let UsersService = UsersService_1 = class UsersService {
    prisma;
    authService;
    logger = new common_1.Logger(UsersService_1.name);
    constructor(prisma, authService) {
        this.prisma = prisma;
        this.authService = authService;
    }
    async findAll(companyId, query) {
        const { limit = 50, cursor, teamId, managerId, isActive, search, sort = '-created_at', } = query;
        const where = {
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
            take: limit + 1,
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
    async findOne(id, companyId) {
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
            throw new common_1.NotFoundException('User not found');
        }
        return user;
    }
    async create(companyId, createUserDto) {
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
    async update(id, companyId, updateUserDto) {
        const { password, ...updateData } = updateUserDto;
        const data = {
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
    async deactivate(id, companyId) {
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
        await this.authService.revokeAllSessions(id);
        this.logger.log({
            type: 'user_deactivated',
            userId: user.id,
            companyId,
            timestamp: new Date().toISOString(),
        });
        return user;
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = UsersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        auth_service_1.AuthService])
], UsersService);
//# sourceMappingURL=users.service.js.map