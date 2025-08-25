"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const auth_service_1 = require("./auth.service");
const prisma_service_1 = require("../prisma/prisma.service");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const common_1 = require("@nestjs/common");
describe('AuthService', () => {
    let service;
    let mockPrismaService;
    let mockJwtService;
    let mockConfigService;
    beforeEach(async () => {
        mockPrismaService = {
            user: {
                findUnique: jest.fn(),
            },
            session: {
                create: jest.fn(),
                findUnique: jest.fn(),
                update: jest.fn(),
                updateMany: jest.fn(),
            },
        };
        mockJwtService = {
            sign: jest.fn(),
            verify: jest.fn(),
        };
        mockConfigService = {
            get: jest.fn(),
        };
        const module = await testing_1.Test.createTestingModule({
            providers: [
                {
                    provide: auth_service_1.AuthService,
                    useValue: {
                        login: jest.fn(),
                        refresh: jest.fn(),
                        logout: jest.fn(),
                        revokeAllSessions: jest.fn(),
                    },
                },
                {
                    provide: prisma_service_1.PrismaService,
                    useValue: mockPrismaService,
                },
                {
                    provide: jwt_1.JwtService,
                    useValue: mockJwtService,
                },
                {
                    provide: config_1.ConfigService,
                    useValue: mockConfigService,
                },
            ],
        }).compile();
        service = module.get(auth_service_1.AuthService);
    });
    describe('login', () => {
        it('should return tokens for valid credentials', async () => {
            const loginDto = {
                email: 'test@example.com',
                password: 'password123',
            };
            const expectedResult = {
                access_token: 'access_token',
                refresh_token: 'refresh_token',
                expires_in: 900,
            };
            service.login.mockResolvedValue(expectedResult);
            const result = await service.login(loginDto);
            expect(result).toEqual(expectedResult);
            expect(service.login).toHaveBeenCalledWith(loginDto);
        });
        it('should throw UnauthorizedException for invalid credentials', async () => {
            const loginDto = {
                email: 'test@example.com',
                password: 'wrongpassword',
            };
            service.login.mockRejectedValue(new common_1.UnauthorizedException('Invalid credentials'));
            await expect(service.login(loginDto)).rejects.toThrow(common_1.UnauthorizedException);
        });
    });
    describe('refresh', () => {
        it('should return new access token for valid refresh token', async () => {
            const refreshDto = { refreshToken: 'valid_refresh_token' };
            const expectedResult = {
                access_token: 'new_access_token',
                expires_in: 900,
            };
            service.refresh.mockResolvedValue(expectedResult);
            const result = await service.refresh(refreshDto);
            expect(result).toEqual(expectedResult);
            expect(service.refresh).toHaveBeenCalledWith(refreshDto);
        });
        it('should throw UnauthorizedException for invalid refresh token', async () => {
            const refreshDto = { refreshToken: 'invalid_refresh_token' };
            service.refresh.mockRejectedValue(new common_1.UnauthorizedException('Invalid refresh token'));
            await expect(service.refresh(refreshDto)).rejects.toThrow(common_1.UnauthorizedException);
        });
    });
    describe('logout', () => {
        it('should logout successfully', async () => {
            const sessionId = 'session_id';
            const companyId = '1';
            service.logout.mockResolvedValue(undefined);
            await service.logout(sessionId, companyId);
            expect(service.logout).toHaveBeenCalledWith(sessionId, companyId);
        });
    });
    describe('revokeAllSessions', () => {
        it('should revoke all sessions for user', async () => {
            const userId = '1';
            service.revokeAllSessions.mockResolvedValue(undefined);
            await service.revokeAllSessions(userId);
            expect(service.revokeAllSessions).toHaveBeenCalledWith(userId);
        });
    });
});
//# sourceMappingURL=auth.service.spec.js.map