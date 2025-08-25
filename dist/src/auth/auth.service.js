"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const argon2 = __importStar(require("argon2"));
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
let AuthService = AuthService_1 = class AuthService {
    prisma;
    jwtService;
    configService;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(prisma, jwtService, configService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    async login(loginDto, userAgent, ip) {
        const { email, password } = loginDto;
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
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const isPasswordValid = await argon2.verify(user.password_hash, password);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const sessionId = (0, crypto_1.randomBytes)(32).toString('hex');
        const refreshToken = (0, crypto_1.randomBytes)(64).toString('hex');
        const refreshTokenHash = await argon2.hash(refreshToken);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() +
            parseInt(this.configService.get('JWT_REFRESH_EXPIRATION_DAYS', '7')));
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
        const payload = {
            sub: user.id.toString(),
            email: user.email,
            companyId: user.company_id.toString(),
            sessionId,
        };
        const accessToken = this.jwtService.sign(payload);
        const expiresIn = parseInt(this.configService.get('JWT_ACCESS_EXPIRATION_SECONDS', '900'));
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
    async refresh(refreshDto, userAgent, ip) {
        const { refreshToken } = refreshDto;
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
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
        const isTokenValid = await argon2.verify(session.refresh_token, refreshToken);
        if (!isTokenValid) {
            await this.prisma.session.update({
                where: { id: session.id },
                data: { is_active: false },
            });
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
        const newRefreshToken = (0, crypto_1.randomBytes)(64).toString('hex');
        const newRefreshTokenHash = await argon2.hash(newRefreshToken);
        const newExpiresAt = new Date();
        newExpiresAt.setDate(newExpiresAt.getDate() +
            parseInt(this.configService.get('JWT_REFRESH_EXPIRATION_DAYS', '7')));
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
        const payload = {
            sub: session.user.id.toString(),
            email: session.user.email,
            companyId: session.user.company_id.toString(),
            sessionId: session.id,
        };
        const accessToken = this.jwtService.sign(payload);
        const expiresIn = parseInt(this.configService.get('JWT_ACCESS_EXPIRATION_SECONDS', '900'));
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
    async logout(sessionId, userId) {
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
    async revokeAllSessions(userId) {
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
    async validateUser(payload) {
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
    async hashPassword(password) {
        return argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 2 ** 16,
            timeCost: 3,
            parallelism: 1,
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map