import { UsersService } from './users.service';
import { GetUsersDto } from './dto/get-users.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
interface AuthenticatedRequest {
    user: {
        id: string;
        company_id: string;
    };
}
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    findAll(query: GetUsersDto, request: AuthenticatedRequest): Promise<import("./users.service").PaginatedUsers>;
    findOne(id: string, request: AuthenticatedRequest): Promise<{
        data: {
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
                    id: bigint;
                    name: string;
                    description: string | null;
                };
                granted_at: Date;
            }[];
            employments: {
                id: bigint;
                start_date: Date;
                end_date: Date | null;
                jobTitle: {
                    id: bigint;
                    name: string;
                    description: string | null;
                };
                orgUnit: {
                    id: bigint;
                    name: string;
                    description: string | null;
                } | null;
            }[];
            teamMemberships: {
                role: import(".prisma/client").$Enums.TeamRole;
                joined_at: Date | null;
                team: {
                    id: bigint;
                    name: string;
                    description: string | null;
                };
            }[];
        };
    }>;
    create(createUserDto: CreateUserDto, request: AuthenticatedRequest): Promise<{
        data: {
            id: bigint;
            email: string;
            first_name: string;
            last_name: string;
            avatar_url: string | null;
            is_active: boolean;
            created_at: Date;
        };
    }>;
    update(id: string, updateUserDto: UpdateUserDto, request: AuthenticatedRequest): Promise<{
        data: {
            id: bigint;
            email: string;
            first_name: string;
            last_name: string;
            avatar_url: string | null;
            is_active: boolean;
            updated_at: Date;
        };
    }>;
    deactivate(id: string, request: AuthenticatedRequest): Promise<{
        data: {
            id: bigint;
            email: string;
            first_name: string;
            last_name: string;
            is_active: boolean;
        };
    }>;
}
export {};
