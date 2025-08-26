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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const supertest_1 = __importDefault(require("supertest"));
const argon2 = __importStar(require("argon2"));
const app_module_1 = require("./../src/app.module");
const prisma_service_1 = require("../src/prisma/prisma.service");
const test_data_seed_1 = require("../src/database/seeds/test-data.seed");
describe('AppController (e2e)', () => {
    let app;
    let prisma;
    let testDataSeed;
    let testData;
    let accessTokenCompany1;
    let accessTokenCompany2;
    beforeAll(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [app_module_1.AppModule],
        }).compile();
        app = moduleFixture.createNestApplication();
        prisma = moduleFixture.get(prisma_service_1.PrismaService);
        await app.init();
        testDataSeed = new test_data_seed_1.TestDataSeed(prisma);
        testData = await testDataSeed.seedTestData();
    });
    afterAll(async () => {
        await testDataSeed.cleanupTestData();
        await app.close();
    });
    describe('Health Check', () => {
        it('/health (GET)', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/health')
                .expect(200)
                .expect((res) => {
                expect(res.body).toHaveProperty('status', 'ok');
                expect(res.body).toHaveProperty('database');
            });
        });
    });
    describe('Authentication', () => {
        it('/v1/auth/login (POST) - should login successfully for company 1', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'admin@testcompany1.com',
                password: testData.credentials.password,
            })
                .expect(201)
                .expect((res) => {
                expect(res.body).toHaveProperty('access_token');
                expect(res.body).toHaveProperty('refresh_token');
                expect(res.body).toHaveProperty('expires_in');
                accessTokenCompany1 = res.body.access_token;
            });
        });
        it('/v1/auth/login (POST) - should login successfully for company 2', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'admin@testcompany2.com',
                password: testData.credentials.password,
            })
                .expect(201)
                .expect((res) => {
                expect(res.body).toHaveProperty('access_token');
                expect(res.body).toHaveProperty('refresh_token');
                expect(res.body).toHaveProperty('expires_in');
                accessTokenCompany2 = res.body.access_token;
            });
        });
        it('/v1/auth/login (POST) - should fail with invalid credentials', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'admin@testcompany1.com',
                password: 'wrongpassword',
            })
                .expect(401);
        });
        it('/v1/auth/me (GET) - should return user info', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/auth/me')
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .expect(200)
                .expect((res) => {
                expect(res.body).toHaveProperty('id');
                expect(res.body).toHaveProperty('email', 'admin@testcompany1.com');
                expect(res.body).toHaveProperty('first_name', 'Admin');
                expect(res.body).toHaveProperty('last_name', 'User');
            });
        });
        it('/v1/auth/me (GET) - should fail without token', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/auth/me')
                .expect(401);
        });
    });
    describe('Users', () => {
        it('/v1/users (GET) - should return users list for company 1', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/users')
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .expect(200)
                .expect((res) => {
                expect(res.body).toHaveProperty('data');
                expect(res.body).toHaveProperty('meta');
                expect(Array.isArray(res.body.data)).toBe(true);
                expect(res.body.data.length).toBe(4);
                const emails = res.body.data.map((user) => user.email);
                expect(emails).toContain('admin@testcompany1.com');
                expect(emails).toContain('manager@testcompany1.com');
                expect(emails).toContain('employee1@testcompany1.com');
                expect(emails).toContain('employee2@testcompany1.com');
            });
        });
        it('/v1/users/:id (GET) - should return specific user', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get(`/v1/users/${testData.users.employee1}`)
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .expect(200)
                .expect((res) => {
                expect(res.body).toHaveProperty('id');
                expect(res.body).toHaveProperty('email', 'employee1@testcompany1.com');
                expect(res.body).toHaveProperty('first_name', 'João');
                expect(res.body).toHaveProperty('last_name', 'Santos');
            });
        });
        it('/v1/users/:id (GET) - should fail for non-existent user', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/users/999999')
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .expect(404);
        });
        it('/v1/users (POST) - should create new user', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/users')
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .send({
                email: 'newuser@testcompany1.com',
                password: 'NewPassword123!',
                first_name: 'New',
                last_name: 'User',
            })
                .expect(201)
                .expect((res) => {
                expect(res.body).toHaveProperty('id');
                expect(res.body).toHaveProperty('email', 'newuser@testcompany1.com');
                expect(res.body).toHaveProperty('first_name', 'New');
                expect(res.body).toHaveProperty('last_name', 'User');
            });
        });
        it('/v1/users (POST) - should fail with invalid data', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/users')
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .send({
                email: 'invalid-email',
                password: '123',
            })
                .expect(400);
        });
        it('/v1/users/:id (PATCH) - should update user', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .patch(`/v1/users/${testData.users.employee1}`)
                .set('Authorization', `Bearer ${accessTokenCompany1}`)
                .send({
                first_name: 'Updated',
                last_name: 'Name',
            })
                .expect(200)
                .expect((res) => {
                expect(res.body).toHaveProperty('first_name', 'Updated');
                expect(res.body).toHaveProperty('last_name', 'Name');
            });
        });
    });
    describe('Multi-tenant Security', () => {
        let otherCompanyUserId;
        let otherCompanyToken;
        beforeAll(async () => {
            const otherCompany = await prisma.company.create({
                data: {
                    name: 'Other Company',
                    domain: 'other.com',
                    timezone: 'America/Sao_Paulo',
                    locale: 'pt-BR',
                    min_response_threshold: 5,
                    is_active: true,
                },
            });
            const hashedPassword = await argon2.hash('password123');
            const otherUser = await prisma.appUser.create({
                data: {
                    email: 'other@other.com',
                    password_hash: hashedPassword,
                    first_name: 'Other',
                    last_name: 'User',
                    company_id: otherCompany.id,
                    is_active: true,
                },
            });
            otherCompanyUserId = otherUser.id.toString();
            const loginResponse = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'other@other.com',
                password: 'password123',
            });
            otherCompanyToken = loginResponse.body.access_token;
        });
        afterAll(async () => {
            await prisma.session.deleteMany({ where: { user_id: BigInt(otherCompanyUserId) } });
            const otherUser = await prisma.appUser.findUnique({
                where: { id: BigInt(otherCompanyUserId) },
                select: { company_id: true },
            });
            await prisma.appUser.delete({ where: { id: BigInt(otherCompanyUserId) } });
            if (otherUser) {
                await prisma.company.delete({ where: { id: otherUser.company_id } });
            }
        });
        it('should not access users from other company', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get(`/v1/users/${testData.users.employee1}`)
                .set('Authorization', `Bearer ${otherCompanyToken}`)
                .expect(404);
        });
        it('should only see users from own company in list', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/users')
                .set('Authorization', `Bearer ${otherCompanyToken}`)
                .expect(200);
            const userEmails = response.body.data.map((user) => user.email);
            expect(userEmails).toContain('other@other.com');
            expect(userEmails).not.toContain('admin@testcompany1.com');
        });
    });
});
//# sourceMappingURL=app.e2e-spec.js.map