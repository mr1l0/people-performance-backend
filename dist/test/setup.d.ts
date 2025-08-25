import { PrismaService } from '../src/prisma/prisma.service';
declare let prisma: PrismaService;
declare function cleanDatabase(): Promise<void>;
export { prisma, cleanDatabase };
declare global {
    var testUtils: {
        createTestCompany: (data?: any) => Promise<any>;
        createTestUser: (companyId: string, data?: any) => Promise<any>;
        createTestRole: (companyId: string, data?: any) => Promise<any>;
    };
}
