import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata(ROLES_KEY, roles);
};

@Injectable()
export class RbacGuard implements CanActivate {
  private readonly logger = new Logger(RbacGuard.name);

  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true; // No roles required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Get user roles with permissions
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
      throw new ForbiddenException('User has no assigned roles');
    }

    // Check if user has any of the required roles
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
      throw new ForbiddenException('Insufficient permissions');
    }

    // Add roles and permissions to request for further use
    request.userRoles = userRoles;
    request.userPermissions = userRoles.flatMap(ur =>
      ur.role.permissions.map(rp => rp.permission.action),
    );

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
}
