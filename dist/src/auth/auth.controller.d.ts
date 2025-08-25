import { Request } from 'express';
import { AuthService, AuthTokens } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
interface AuthenticatedRequest extends Request {
    user: {
        id: string;
        email: string;
        company_id: string;
        sessionId: string;
    };
}
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(loginDto: LoginDto, request: Request): Promise<{
        data: AuthTokens;
    }>;
    refresh(refreshDto: RefreshTokenDto, request: Request): Promise<{
        data: AuthTokens;
    }>;
    logout(request: AuthenticatedRequest): Promise<void>;
    revokeAll(request: AuthenticatedRequest): Promise<void>;
    getMe(request: AuthenticatedRequest): Promise<{
        data: {
            id: string;
            email: string;
            company_id: string;
        };
    }>;
}
export {};
