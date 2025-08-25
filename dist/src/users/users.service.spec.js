"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const users_service_1 = require("./users.service");
const prisma_service_1 = require("../prisma/prisma.service");
const common_1 = require("@nestjs/common");
describe('UsersService', () => {
    let service;
    let prismaService;
    const mockUser = {
        id: BigInt(1),
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        company_id: BigInt(1),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        teamMemberships: [],
    };
    const mockPrismaService = {
        user: {
            findMany: jest.fn(),
            findUnique: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            count: jest.fn(),
        },
    };
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [
                {
                    provide: users_service_1.UsersService,
                    useValue: {
                        findAll: jest.fn(),
                        findOne: jest.fn(),
                        create: jest.fn(),
                        update: jest.fn(),
                        deactivate: jest.fn(),
                    },
                },
                {
                    provide: prisma_service_1.PrismaService,
                    useValue: mockPrismaService,
                },
            ],
        }).compile();
        service = module.get(users_service_1.UsersService);
        prismaService = module.get(prisma_service_1.PrismaService);
    });
    describe('findAll', () => {
        it('should return paginated users for a company', async () => {
            const companyId = '1';
            const query = { limit: 10 };
            const expectedResult = {
                data: [mockUser],
                meta: { nextCursor: null, count: 1 },
            };
            service.findAll.mockResolvedValue(expectedResult);
            const result = await service.findAll(companyId, query);
            expect(result).toEqual(expectedResult);
            expect(service.findAll).toHaveBeenCalledWith(companyId, query);
        });
    });
    describe('findOne', () => {
        it('should return a user by id', async () => {
            const userId = '1';
            const companyId = '1';
            service.findOne.mockResolvedValue(mockUser);
            const result = await service.findOne(userId, companyId);
            expect(result).toEqual(mockUser);
            expect(service.findOne).toHaveBeenCalledWith(userId, companyId);
        });
        it('should throw NotFoundException when user not found', async () => {
            const userId = '999';
            const companyId = '1';
            service.findOne.mockRejectedValue(new common_1.NotFoundException('User not found'));
            await expect(service.findOne(userId, companyId)).rejects.toThrow(common_1.NotFoundException);
        });
    });
    describe('create', () => {
        it('should create a new user', async () => {
            const companyId = '1';
            const createUserDto = {
                email: 'new@example.com',
                password: 'password123',
                first_name: 'New',
                last_name: 'User',
            };
            const createdUser = { ...mockUser, ...createUserDto, id: BigInt(2) };
            service.create.mockResolvedValue(createdUser);
            const result = await service.create(companyId, createUserDto);
            expect(result).toEqual(createdUser);
            expect(service.create).toHaveBeenCalledWith(companyId, createUserDto);
        });
    });
    describe('update', () => {
        it('should update a user', async () => {
            const userId = '1';
            const companyId = '1';
            const updateUserDto = {
                first_name: 'Updated',
                last_name: 'Name',
            };
            const updatedUser = { ...mockUser, ...updateUserDto };
            service.update.mockResolvedValue(updatedUser);
            const result = await service.update(userId, companyId, updateUserDto);
            expect(result).toEqual(updatedUser);
            expect(service.update).toHaveBeenCalledWith(userId, companyId, updateUserDto);
        });
    });
    describe('deactivate', () => {
        it('should deactivate a user', async () => {
            const userId = '1';
            const companyId = '1';
            const deactivatedUser = { ...mockUser, is_active: false };
            service.deactivate.mockResolvedValue(deactivatedUser);
            const result = await service.deactivate(userId, companyId);
            expect(result).toEqual(deactivatedUser);
            expect(service.deactivate).toHaveBeenCalledWith(userId, companyId);
        });
    });
});
//# sourceMappingURL=users.service.spec.js.map