import { ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service';
export declare class AppController {
    private readonly configService;
    private readonly prismaService;
    constructor(configService: ConfigService, prismaService: PrismaService);
    healthCheck(): Promise<{
        status: string;
        timestamp: string;
        uptime: number;
        environment: any;
        version: string;
        database: {
            status: string;
            latency: number;
        };
    }>;
}
