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
var AbacGuard_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbacGuard = exports.AbacAction = exports.AbacResource = exports.ABAC_ACTION_KEY = exports.ABAC_RESOURCE_KEY = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const prisma_service_1 = require("../../prisma/prisma.service");
exports.ABAC_RESOURCE_KEY = 'abac_resource';
exports.ABAC_ACTION_KEY = 'abac_action';
const AbacResource = (resource) => {
    const { SetMetadata } = require('@nestjs/common');
    return SetMetadata(exports.ABAC_RESOURCE_KEY, resource);
};
exports.AbacResource = AbacResource;
const AbacAction = (action) => {
    const { SetMetadata } = require('@nestjs/common');
    return SetMetadata(exports.ABAC_ACTION_KEY, action);
};
exports.AbacAction = AbacAction;
let AbacGuard = AbacGuard_1 = class AbacGuard {
    reflector;
    prisma;
    logger = new common_1.Logger(AbacGuard_1.name);
    constructor(reflector, prisma) {
        this.reflector = reflector;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const resource = this.reflector.getAllAndOverride(exports.ABAC_RESOURCE_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        const action = this.reflector.getAllAndOverride(exports.ABAC_ACTION_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!resource || !action) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.ForbiddenException('User not authenticated');
        }
        const policies = await this.prisma.accessPolicy.findMany({
            where: {
                company_id: user.company_id,
                resource,
                action: action,
                is_active: true,
            },
            orderBy: {
                priority: 'desc',
            },
        });
        if (!policies.length) {
            return true;
        }
        for (const policy of policies) {
            const policyData = {
                id: policy.id.toString(),
                resource: policy.resource,
                action: policy.action,
                effect: policy.action === 'allow' ? 'allow' : 'deny',
                conditions: policy.conditions ? JSON.parse(policy.conditions) : undefined,
                scope: undefined,
            };
            const matches = await this.evaluatePolicy(policyData, user, request);
            if (matches) {
                if (policyData.effect === 'deny') {
                    this.logger.warn({
                        type: 'abac_access_denied',
                        userId: user.id,
                        companyId: user.company_id,
                        resource,
                        action,
                        policyId: policy.id,
                        effect: 'deny',
                        timestamp: new Date().toISOString(),
                    });
                    throw new common_1.ForbiddenException('Access denied by policy');
                }
                else {
                    this.logger.debug({
                        type: 'abac_access_granted',
                        userId: user.id,
                        companyId: user.company_id,
                        resource,
                        action,
                        policyId: policy.id,
                        effect: 'allow',
                        timestamp: new Date().toISOString(),
                    });
                    return true;
                }
            }
        }
        this.logger.warn({
            type: 'abac_no_matching_policy',
            userId: user.id,
            companyId: user.company_id,
            resource,
            action,
            timestamp: new Date().toISOString(),
        });
        throw new common_1.ForbiddenException('No matching access policy found');
    }
    async evaluatePolicy(policy, user, request) {
        if (!policy.conditions || policy.conditions.length === 0) {
            return true;
        }
        for (const condition of policy.conditions) {
            const contextValue = this.getContextValue(condition.field, user, request);
            const matches = this.evaluateCondition(contextValue, condition.operator, condition.value);
            if (!matches) {
                return false;
            }
        }
        return true;
    }
    getContextValue(field, user, request) {
        switch (field) {
            case 'user.id':
                return user.id;
            case 'user.company_id':
                return user.company_id;
            case 'user.email':
                return user.email;
            case 'request.method':
                return request.method;
            case 'request.path':
                return request.path;
            case 'request.ip':
                return request.ip;
            case 'time.hour':
                return new Date().getHours();
            case 'time.day_of_week':
                return new Date().getDay();
            default:
                return null;
        }
    }
    evaluateCondition(contextValue, operator, expectedValue) {
        switch (operator) {
            case 'eq':
                return contextValue === expectedValue;
            case 'ne':
                return contextValue !== expectedValue;
            case 'in':
                return Array.isArray(expectedValue) && expectedValue.includes(contextValue);
            case 'nin':
                return Array.isArray(expectedValue) && !expectedValue.includes(contextValue);
            case 'gt':
                return contextValue > expectedValue;
            case 'gte':
                return contextValue >= expectedValue;
            case 'lt':
                return contextValue < expectedValue;
            case 'lte':
                return contextValue <= expectedValue;
            case 'contains':
                return typeof contextValue === 'string' && contextValue.includes(expectedValue);
            default:
                return false;
        }
    }
};
exports.AbacGuard = AbacGuard;
exports.AbacGuard = AbacGuard = AbacGuard_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        prisma_service_1.PrismaService])
], AbacGuard);
//# sourceMappingURL=abac.guard.js.map