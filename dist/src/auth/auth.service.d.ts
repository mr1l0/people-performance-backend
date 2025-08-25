import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
export interface JwtPayload {
    sub: string;
    email: string;
    companyId: string;
    sessionId: string;
    iat?: number;
    exp?: number;
}
export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly configService;
    private readonly logger;
    constructor(prisma: PrismaService, jwtService: JwtService, configService: ConfigService);
    login(loginDto: LoginDto, userAgent?: string, ip?: string): Promise<AuthTokens>;
    refresh(refreshDto: RefreshTokenDto, userAgent?: string, ip?: string): Promise<AuthTokens>;
    logout(sessionId: string, userId: string): Promise<void>;
    revokeAllSessions(userId: string): Promise<void>;
    validateUser(payload: JwtPayload): Promise<any>;
    hashPassword(password: string): Promise<string>;
}
