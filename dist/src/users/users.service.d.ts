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
export declare class UsersService {
    private readonly prisma;
    private readonly authService;
    private readonly logger;
    constructor(prisma: PrismaService, authService: AuthService);
    findAll(companyId: string, query: GetUsersDto): Promise<PaginatedUsers>;
    findOne(id: string, companyId: string): Promise<{
        id: bigint;
        email: string;
        first_name: string;
        last_name: string;
        avatar_url: string | null;
        is_active: boolean;
        created_at: Date;
        updated_at: Date;
        roles: {
            role: {
                description: string | null;
                id: bigint;
                name: string;
            };
            granted_at: Date;
        }[];
        employments: {
            jobTitle: {
                description: string | null;
                id: bigint;
                name: string;
            };
            orgUnit: {
                description: string | null;
                id: bigint;
                name: string;
            } | null;
            id: bigint;
            start_date: Date;
            end_date: Date | null;
        }[];
        teamMemberships: {
            team: {
                description: string | null;
                id: bigint;
                name: string;
            };
            role: import(".prisma/client").$Enums.TeamRole;
            joined_at: Date | null;
        }[];
    }>;
    create(companyId: string, createUserDto: CreateUserDto): Promise<{
        id: bigint;
        email: string;
        first_name: string;
        last_name: string;
        avatar_url: string | null;
        is_active: boolean;
        created_at: Date;
    }>;
    update(id: string, companyId: string, updateUserDto: UpdateUserDto): Promise<{
        id: bigint;
        email: string;
        first_name: string;
        last_name: string;
        avatar_url: string | null;
        is_active: boolean;
        updated_at: Date;
    }>;
    deactivate(id: string, companyId: string): Promise<{
        id: bigint;
        email: string;
        first_name: string;
        last_name: string;
        is_active: boolean;
    }>;
}
