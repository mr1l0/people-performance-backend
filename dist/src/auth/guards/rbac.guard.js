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
var RbacGuard_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RbacGuard = exports.Roles = exports.ROLES_KEY = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const prisma_service_1 = require("../../prisma/prisma.service");
exports.ROLES_KEY = 'roles';
const Roles = (...roles) => {
    const { SetMetadata } = require('@nestjs/common');
    return SetMetadata(exports.ROLES_KEY, roles);
};
exports.Roles = Roles;
let RbacGuard = RbacGuard_1 = class RbacGuard {
    reflector;
    prisma;
    logger = new common_1.Logger(RbacGuard_1.name);
    constructor(reflector, prisma) {
        this.reflector = reflector;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const requiredRoles = this.reflector.getAllAndOverride(exports.ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!requiredRoles) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.ForbiddenException('User not authenticated');
        }
        const userRoles = await this.prisma.userRole.findMany({
            where: {
                user_id: user.id,
                company_id: user.company_id,
                is_active: true,
            },
            include: {
                role: {
                    include: {
                        permissions: {
                            include: {
                                permission: true,
                            },
                        },
                    },
                },
            },
        });
        if (!userRoles.length) {
            this.logger.warn({
                type: 'rbac_no_roles',
                userId: user.id,
                companyId: user.company_id,
                requiredRoles,
                timestamp: new Date().toISOString(),
            });
            throw new common_1.ForbiddenException('User has no assigned roles');
        }
        const userRoleNames = userRoles.map(ur => ur.role.name);
        const hasRequiredRole = requiredRoles.some(role => userRoleNames.includes(role));
        if (!hasRequiredRole) {
            this.logger.warn({
                type: 'rbac_access_denied',
                userId: user.id,
                companyId: user.company_id,
                userRoles: userRoleNames,
                requiredRoles,
                timestamp: new Date().toISOString(),
            });
            throw new common_1.ForbiddenException('Insufficient permissions');
        }
        request.userRoles = userRoles;
        request.userPermissions = userRoles.flatMap(ur => ur.role.permissions.map(rp => rp.permission.action));
        this.logger.debug({
            type: 'rbac_access_granted',
            userId: user.id,
            companyId: user.company_id,
            userRoles: userRoleNames,
            requiredRoles,
            timestamp: new Date().toISOString(),
        });
        return true;
    }
};
exports.RbacGuard = RbacGuard;
exports.RbacGuard = RbacGuard = RbacGuard_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        prisma_service_1.PrismaService])
], RbacGuard);
//# sourceMappingURL=rbac.guard.js.map