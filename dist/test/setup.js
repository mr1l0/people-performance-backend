"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.cleanDatabase = cleanDatabase;
const testing_1 = require("@nestjs/testing");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../src/prisma/prisma.service");
const configuration_1 = __importDefault(require("../src/config/configuration"));
let prisma;
beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'mysql://test:test@localhost:3306/people_performance_test';
    const moduleRef = await testing_1.Test.createTestingModule({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                load: [configuration_1.default],
                envFilePath: ['.env.test', '.env'],
            }),
        ],
        providers: [prisma_service_1.PrismaService],
    }).compile();
    exports.prisma = prisma = moduleRef.get(prisma_service_1.PrismaService);
    await prisma.$connect();
});
beforeEach(async () => {
    await cleanDatabase();
});
afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
});
async function cleanDatabase() {
    if (!prisma)
        return;
    try {
        await prisma.auditLog.deleteMany();
        await prisma.accessPolicy.deleteMany();
        await prisma.userRole.deleteMany();
        await prisma.rolePermission.deleteMany();
        await prisma.accessPermission.deleteMany();
        await prisma.accessRole.deleteMany();
        await prisma.session.deleteMany();
        await prisma.appUser.deleteMany();
        await prisma.team.deleteMany();
        await prisma.orgUnit.deleteMany();
        await prisma.company.deleteMany();
    }
    catch (error) {
        console.warn('Error cleaning database:', error);
    }
}
global.testUtils = {
    createTestCompany: async (data = {}) => {
        return prisma.company.create({
            data: {
                name: 'Test Company',
                domain: 'test.com',
                settings: {},
                isActive: true,
                ...data,
            },
        });
    },
    createTestUser: async (companyId, data = {}) => {
        return prisma.appUser.create({
            data: {
                email: 'test@test.com',
                password_hash: '$argon2id$v=19$m=65536,t=3,p=4$hash',
                first_name: 'Test',
                last_name: 'User',
                company_id: BigInt(companyId),
                is_active: true,
                ...data,
            },
        });
    },
    createTestRole: async (companyId, data = {}) => {
        return prisma.accessRole.create({
            data: {
                name: 'test-role',
                displayName: 'Test Role',
                description: 'Test role for testing',
                companyId,
                isActive: true,
                ...data,
            },
        });
    },
};
//# sourceMappingURL=setup.js.map