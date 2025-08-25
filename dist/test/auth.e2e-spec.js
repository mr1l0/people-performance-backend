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
const config_1 = require("@nestjs/config");
const supertest_1 = __importDefault(require("supertest"));
const app_module_1 = require("../src/app.module");
const prisma_service_1 = require("../src/prisma/prisma.service");
const configuration_1 = __importDefault(require("../src/config/configuration"));
const argon2 = __importStar(require("argon2"));
describe('AuthController (e2e)', () => {
    let app;
    let prisma;
    let testCompany;
    let testUser;
    beforeAll(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [
                config_1.ConfigModule.forRoot({
                    isGlobal: true,
                    load: [configuration_1.default],
                    envFilePath: ['.env.test', '.env'],
                }),
                app_module_1.AppModule,
            ],
        }).compile();
        app = moduleFixture.createNestApplication();
        prisma = moduleFixture.get(prisma_service_1.PrismaService);
        await app.init();
        testCompany = await global.testUtils.createTestCompany({
            name: 'E2E Test Company',
            domain: 'e2etest.com',
        });
        const passwordHash = await argon2.hash('password123');
        testUser = await global.testUtils.createTestUser(testCompany.id, {
            email: 'test@e2etest.com',
            passwordHash,
            firstName: 'E2E',
            lastName: 'Test',
        });
    });
    afterAll(async () => {
        await app.close();
    });
    describe('/v1/auth/login (POST)', () => {
        it('should login with valid credentials', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'test@e2etest.com',
                password: 'password123',
            })
                .expect(200);
            expect(response.body).toHaveProperty('data');
            expect(response.body.data).toHaveProperty('accessToken');
            expect(response.body.data).toHaveProperty('refreshToken');
            expect(response.body.data).toHaveProperty('user');
            expect(response.body.data.user.email).toBe('test@e2etest.com');
            expect(response.body.data.user).not.toHaveProperty('passwordHash');
        });
        it('should reject invalid credentials', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'test@e2etest.com',
                password: 'wrongpassword',
            })
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
        });
        it('should reject non-existent user', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'nonexistent@e2etest.com',
                password: 'password123',
            })
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
        });
        it('should validate request body', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'invalid-email',
                password: '123',
            })
                .expect(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('VALIDATION_ERROR');
        });
    });
    describe('/v1/auth/refresh (POST)', () => {
        let refreshToken;
        beforeEach(async () => {
            const loginResponse = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'test@e2etest.com',
                password: 'password123',
            });
            refreshToken = loginResponse.body.data.refreshToken;
        });
        it('should refresh token with valid refresh token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/refresh')
                .send({
                refreshToken,
            })
                .expect(200);
            expect(response.body).toHaveProperty('data');
            expect(response.body.data).toHaveProperty('accessToken');
            expect(response.body.data).toHaveProperty('refreshToken');
            expect(response.body.data.refreshToken).not.toBe(refreshToken);
        });
        it('should reject invalid refresh token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/refresh')
                .send({
                refreshToken: 'invalid-token',
            })
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('INVALID_TOKEN');
        });
    });
    describe('/v1/auth/me (GET)', () => {
        let accessToken;
        beforeEach(async () => {
            const loginResponse = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'test@e2etest.com',
                password: 'password123',
            });
            accessToken = loginResponse.body.data.accessToken;
        });
        it('should return current user with valid token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/auth/me')
                .set('Authorization', `Bearer ${accessToken}`)
                .expect(200);
            expect(response.body).toHaveProperty('data');
            expect(response.body.data.email).toBe('test@e2etest.com');
            expect(response.body.data).not.toHaveProperty('passwordHash');
        });
        it('should reject request without token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/auth/me')
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('UNAUTHORIZED');
        });
        it('should reject request with invalid token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .get('/v1/auth/me')
                .set('Authorization', 'Bearer invalid-token')
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('UNAUTHORIZED');
        });
    });
    describe('/v1/auth/logout (POST)', () => {
        let accessToken;
        beforeEach(async () => {
            const loginResponse = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/login')
                .send({
                email: 'test@e2etest.com',
                password: 'password123',
            });
            accessToken = loginResponse.body.data.accessToken;
        });
        it('should logout successfully', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/logout')
                .set('Authorization', `Bearer ${accessToken}`)
                .expect(200);
            expect(response.body).toHaveProperty('data');
            expect(response.body.data.message).toBe('Logged out successfully');
        });
        it('should reject logout without token', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/v1/auth/logout')
                .expect(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error.code).toBe('UNAUTHORIZED');
        });
    });
});
//# sourceMappingURL=auth.e2e-spec.js.map