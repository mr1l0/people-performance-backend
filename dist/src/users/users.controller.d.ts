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
