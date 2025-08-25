import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
export declare const ABAC_RESOURCE_KEY = "abac_resource";
export declare const ABAC_ACTION_KEY = "abac_action";
export declare const AbacResource: (resource: string) => any;
export declare const AbacAction: (action: string) => any;
export declare class AbacGuard implements CanActivate {
    private reflector;
    private prisma;
    private readonly logger;
    constructor(reflector: Reflector, prisma: PrismaService);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private evaluatePolicy;
    private getContextValue;
    private evaluateCondition;
}
