import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';

import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

export interface JwtPayload {
  sub: string; // user id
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

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(loginDto: LoginDto, userAgent?: string, ip?: string): Promise<AuthTokens> {
    const { email, password } = loginDto;

    // Find user with company info
    const user = await this.prisma.appUser.findFirst({
      where: {
        email: email.toLowerCase(),
        is_active: true,
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            is_active: true,
          },
        },
      },
    });

    if (!user || !user.company?.is_active) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await argon2.verify(user.password_hash, password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Create session
    const sessionId = randomBytes(32).toString('hex');
    const refreshToken = randomBytes(64).toString('hex');
    const refreshTokenHash = await argon2.hash(refreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(
      expiresAt.getDate() +
      parseInt(this.configService.get<string>('JWT_REFRESH_EXPIRATION_DAYS', '7')),
    );

    await this.prisma.session.create({
      data: {
        id: sessionId,
        user_id: user.id,
        company_id: user.company_id,
        refresh_token: refreshTokenHash,
        expires_at: expiresAt,
        user_agent: userAgent,
        ip_address: ip,
        is_active: true,
      },
    });

    // Generate access token
    const payload: JwtPayload = {
      sub: user.id.toString(),
      email: user.email,
      companyId: user.company_id.toString(),
      sessionId,
    };

    const accessToken = this.jwtService.sign(payload);
    const expiresIn = parseInt(
      this.configService.get<string>('JWT_ACCESS_EXPIRATION_SECONDS', '900'),
    ); // 15 minutes

    this.logger.log({
      type: 'user_login',
      userId: user.id,
      companyId: user.company_id,
      sessionId,
      ip,
      userAgent,
      timestamp: new Date().toISOString(),
    });

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  async refresh(refreshDto: RefreshTokenDto, userAgent?: string, ip?: string): Promise<AuthTokens> {
    const { refreshToken } = refreshDto;

    // Find active session
    const session = await this.prisma.session.findFirst({
      where: {
        is_active: true,
        expires_at: {
          gt: new Date(),
        },
      },
      include: {
        user: {
          include: {
            company: {
              select: {
                id: true,
                is_active: true,
              },
            },
          },
        },
      },
    });

    if (!session || !session.user.company?.is_active) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Verify refresh token
    const isTokenValid = await argon2.verify(session.refresh_token, refreshToken);
    if (!isTokenValid) {
      // Invalidate session on invalid token
      await this.prisma.session.update({
        where: { id: session.id },
        data: { is_active: false },
      });
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Generate new tokens
    const newRefreshToken = randomBytes(64).toString('hex');
    const newRefreshTokenHash = await argon2.hash(newRefreshToken);

    const newExpiresAt = new Date();
    newExpiresAt.setDate(
      newExpiresAt.getDate() +
      parseInt(this.configService.get<string>('JWT_REFRESH_EXPIRATION_DAYS', '7')),
    );

    // Update session
    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refresh_token: newRefreshTokenHash,
        expires_at: newExpiresAt,
        user_agent: userAgent,
        ip_address: ip,
        updated_at: new Date(),
      },
    });

    // Generate new access token
    const payload: JwtPayload = {
      sub: session.user.id.toString(),
      email: session.user.email,
      companyId: session.user.company_id.toString(),
      sessionId: session.id,
    };

    const accessToken = this.jwtService.sign(payload);
    const expiresIn = parseInt(
      this.configService.get<string>('JWT_ACCESS_EXPIRATION_SECONDS', '900'),
    );

    this.logger.log({
      type: 'token_refresh',
      userId: session.user.id,
      companyId: session.user.company_id,
      sessionId: session.id,
      ip,
      userAgent,
      timestamp: new Date().toISOString(),
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn,
    };
  }

  async logout(sessionId: string, userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        user_id: BigInt(userId),
        is_active: true,
      },
      data: {
        is_active: false,
        updated_at: new Date(),
      },
    });

    this.logger.log({
      type: 'user_logout',
      userId,
      sessionId,
      timestamp: new Date().toISOString(),
    });
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        user_id: BigInt(userId),
        is_active: true,
      },
      data: {
        is_active: false,
        updated_at: new Date(),
      },
    });

    this.logger.log({
      type: 'all_sessions_revoked',
      userId,
      timestamp: new Date().toISOString(),
    });
  }

  async validateUser(payload: JwtPayload): Promise<any> {
    const session = await this.prisma.session.findFirst({
      where: {
        id: payload.sessionId,
        user_id: BigInt(payload.sub),
        is_active: true,
        expires_at: {
          gt: new Date(),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            first_name: true,
            last_name: true,
            company_id: true,
            is_active: true,
          },
        },
      },
    });

    if (!session || !session.user.is_active) {
      return null;
    }

    return {
      ...session.user,
      sessionId: session.id,
    };
  }

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16, // 64 MB
      timeCost: 3,
      parallelism: 1,
    });
  }
}
