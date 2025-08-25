import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';

export const ABAC_RESOURCE_KEY = 'abac_resource';
export const ABAC_ACTION_KEY = 'abac_action';

export const AbacResource = (resource: string) => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata(ABAC_RESOURCE_KEY, resource);
};

export const AbacAction = (action: string) => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata(ABAC_ACTION_KEY, action);
};

interface PolicyCondition {
  field: string;
  operator: 'eq' | 'ne' | 'in' | 'nin' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains';
  value: any;
}

interface AccessPolicy {
  id: string;
  resource: string;
  action: string;
  effect: 'allow' | 'deny';
  conditions?: PolicyCondition[];
  scope?: 'company' | 'org_unit' | 'team' | 'individual';
}

@Injectable()
export class AbacGuard implements CanActivate {
  private readonly logger = new Logger(AbacGuard.name);

  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const resource = this.reflector.getAllAndOverride<string>(ABAC_RESOURCE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const action = this.reflector.getAllAndOverride<string>(ABAC_ACTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!resource || !action) {
      return true; // No ABAC policies required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Get applicable access policies
    const policies = await this.prisma.accessPolicy.findMany({
      where: {
        company_id: user.company_id,
        resource,
        action: action as any,
        is_active: true,
      },
      orderBy: {
        priority: 'desc', // Higher priority first
      },
    });

    if (!policies.length) {
      return true; // No policies defined, allow by default
    }

    // Evaluate policies in priority order
    for (const policy of policies) {
      const policyData: AccessPolicy = {
        id: policy.id.toString(),
        resource: policy.resource,
        action: policy.action,
        effect: policy.action === 'allow' ? 'allow' : 'deny',
        conditions: policy.conditions ? JSON.parse(policy.conditions as string) as PolicyCondition[] : undefined,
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
          throw new ForbiddenException('Access denied by policy');
        } else {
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

    // No matching policies found, deny by default for explicit ABAC resources
    this.logger.warn({
      type: 'abac_no_matching_policy',
      userId: user.id,
      companyId: user.company_id,
      resource,
      action,
      timestamp: new Date().toISOString(),
    });
    throw new ForbiddenException('No matching access policy found');
  }

  private async evaluatePolicy(
    policy: AccessPolicy,
    user: any,
    request: any,
  ): Promise<boolean> {
    // If no conditions, policy applies to all
    if (!policy.conditions || policy.conditions.length === 0) {
      return true;
    }

    // Evaluate all conditions (AND logic)
    for (const condition of policy.conditions) {
      const contextValue = this.getContextValue(condition.field, user, request);
      const matches = this.evaluateCondition(contextValue, condition.operator, condition.value);
      
      if (!matches) {
        return false;
      }
    }

    return true;
  }

  private getContextValue(field: string, user: any, request: any): any {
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

  private evaluateCondition(contextValue: any, operator: string, expectedValue: any): boolean {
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
}