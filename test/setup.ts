import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service';
import configuration from '../src/config/configuration';

// Global test setup
let prisma: PrismaService;

beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'mysql://test:test@localhost:3306/people_performance_test';
  
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        load: [configuration],
        envFilePath: ['.env.test', '.env'],
      }),
    ],
    providers: [PrismaService],
  }).compile();

  prisma = moduleRef.get<PrismaService>(PrismaService);
  
  // Connect to test database
  await prisma.$connect();
});

beforeEach(async () => {
  // Clean database before each test
  await cleanDatabase();
});

afterAll(async () => {
  // Cleanup after all tests
  await cleanDatabase();
  await prisma.$disconnect();
});

// Helper function to clean database
async function cleanDatabase() {
  if (!prisma) return;
  
  try {
    // Delete in reverse order of dependencies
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
  } catch (error) {
    console.warn('Error cleaning database:', error);
  }
}

// Export helper functions for tests
export { prisma, cleanDatabase };

// Global test utilities
global.testUtils = {
  createTestCompany: async (data: any = {}) => {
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
  
  createTestUser: async (companyId: string, data: any = {}) => {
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
  
  createTestRole: async (companyId: string, data: any = {}) => {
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

// Type declaration for global test utilities
declare global {
  var testUtils: {
    createTestCompany: (data?: any) => Promise<any>;
    createTestUser: (companyId: string, data?: any) => Promise<any>;
    createTestRole: (companyId: string, data?: any) => Promise<any>;
  };
}