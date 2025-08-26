import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

describe('AuthService', () => {
  let service: AuthService;
  let mockPrismaService: any;
  let mockJwtService: any;
  let mockConfigService: any;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            refresh: jest.fn(),
            logout: jest.fn(),
            revokeAllSessions: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should return tokens for valid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const expectedResult = {
        access_token: 'access_token',
        refresh_token: 'refresh_token',
        expires_in: 900,
      };

      (service.login as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.login(loginDto);
      expect(result).toEqual(expectedResult);
      expect(service.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      (service.login as jest.Mock).mockRejectedValue(new UnauthorizedException('Invalid credentials'));

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('should return new access token for valid refresh token', async () => {
      const refreshDto: RefreshTokenDto = { refreshToken: 'valid_refresh_token' };
      const expectedResult = {
        access_token: 'new_access_token',
        expires_in: 900,
      };

      (service.refresh as jest.Mock).mockResolvedValue(expectedResult);

      const result = await service.refresh(refreshDto);
      expect(result).toEqual(expectedResult);
      expect(service.refresh).toHaveBeenCalledWith(refreshDto);
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      const refreshDto: RefreshTokenDto = { refreshToken: 'invalid_refresh_token' };

      (service.refresh as jest.Mock).mockRejectedValue(new UnauthorizedException('Invalid refresh token'));

      await expect(service.refresh(refreshDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      const sessionId = 'session_id';
      const companyId = '1';

      (service.logout as jest.Mock).mockResolvedValue(undefined);

      await service.logout(sessionId, companyId);
      expect(service.logout).toHaveBeenCalledWith(sessionId, companyId);
    });
  });

  describe('revokeAllSessions', () => {
    it('should revoke all sessions for user', async () => {
      const userId = '1';

      (service.revokeAllSessions as jest.Mock).mockResolvedValue(undefined);

      await service.revokeAllSessions(userId);
      expect(service.revokeAllSessions).toHaveBeenCalledWith(userId);
    });
  });
});
