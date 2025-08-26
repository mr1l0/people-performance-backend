import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { TestDataSeed } from '../src/database/seeds/test-data.seed';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testDataSeed: TestDataSeed;
  let testData: any;
  let accessTokenCompany1: string;
  let accessTokenCompany2: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);

    await app.init();

    // Seed test data
    testDataSeed = new TestDataSeed(prisma);
    testData = await testDataSeed.seedTestData();
  });

  afterAll(async () => {
    // Cleanup test data
    await testDataSeed.cleanupTestData();
    await app.close();
  });

  describe('Health Check', () => {
    it('/health (GET)', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({
          email: 'admin@testcompany1.com',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('/v1/auth/me (GET) - should return user info', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .get('/v1/auth/me')
        .expect(401);
    });
  });

  describe('Users', () => {
    it('/v1/users (GET) - should return users list for company 1', () => {
      return request(app.getHttpServer())
        .get('/v1/users')
        .set('Authorization', `Bearer ${accessTokenCompany1}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBe(4); // 4 users in company 1

          // Check that all users belong to company 1
          const emails = res.body.data.map((user: any) => user.email);
          expect(emails).toContain('admin@testcompany1.com');
          expect(emails).toContain('manager@testcompany1.com');
          expect(emails).toContain('employee1@testcompany1.com');
          expect(emails).toContain('employee2@testcompany1.com');
        });
    });

    it('/v1/users/:id (GET) - should return specific user', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .get('/v1/users/999999')
        .set('Authorization', `Bearer ${accessTokenCompany1}`)
        .expect(404);
    });

    it('/v1/users (POST) - should create new user', () => {
      return request(app.getHttpServer())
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
      return request(app.getHttpServer())
        .post('/v1/users')
        .set('Authorization', `Bearer ${accessTokenCompany1}`)
        .send({
          email: 'invalid-email',
          password: '123', // too short
        })
        .expect(400);
    });

    it('/v1/users/:id (PATCH) - should update user', () => {
      return request(app.getHttpServer())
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
    let otherCompanyUserId: string;
    let otherCompanyToken: string;

    beforeAll(async () => {
      // Create another company and user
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

      // Login as other company user
      const loginResponse = await request(app.getHttpServer())
        .post('/v1/auth/login')
        .send({
          email: 'other@other.com',
          password: 'password123',
        });
      otherCompanyToken = loginResponse.body.access_token;
    });

    afterAll(async () => {
      // Cleanup other company data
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
      return request(app.getHttpServer())
        .get(`/v1/users/${testData.users.employee1}`)
        .set('Authorization', `Bearer ${otherCompanyToken}`)
        .expect(404); // Should not find user from different company
    });

    it('should only see users from own company in list', async () => {
      const response = await request(app.getHttpServer())
        .get('/v1/users')
        .set('Authorization', `Bearer ${otherCompanyToken}`)
        .expect(200);

      // Should only see users from other company, not test company
      const userEmails = response.body.data.map((user: any) => user.email);
      expect(userEmails).toContain('other@other.com');
      expect(userEmails).not.toContain('admin@testcompany1.com');
    });
  });
});
