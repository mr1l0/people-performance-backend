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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestDataSeed = void 0;
const argon2 = __importStar(require("argon2"));
class TestDataSeed {
    prisma;
    createdData = {
        companies: [],
        users: [],
        teams: [],
        sessions: [],
        roles: [],
    };
    constructor(prisma) {
        this.prisma = prisma;
    }
    async seedTestData() {
        console.log('🌱 Seeding test data...');
        try {
            const company1 = await this.prisma.company.create({
                data: {
                    name: 'Test Company 1',
                    domain: 'testcompany1.com',
                    timezone: 'America/Sao_Paulo',
                    locale: 'pt-BR',
                    min_response_threshold: 5,
                    is_active: true,
                },
            });
            this.createdData.companies.push(company1.id);
            const company2 = await this.prisma.company.create({
                data: {
                    name: 'Test Company 2',
                    domain: 'testcompany2.com',
                    timezone: 'America/Sao_Paulo',
                    locale: 'pt-BR',
                    min_response_threshold: 3,
                    is_active: true,
                },
            });
            this.createdData.companies.push(company2.id);
            const hashedPassword = await argon2.hash('TestPassword123!');
            const admin1 = await this.prisma.appUser.create({
                data: {
                    email: 'admin@testcompany1.com',
                    password_hash: hashedPassword,
                    first_name: 'Admin',
                    last_name: 'User',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(admin1.id);
            const manager1 = await this.prisma.appUser.create({
                data: {
                    email: 'manager@testcompany1.com',
                    password_hash: hashedPassword,
                    first_name: 'Manager',
                    last_name: 'Silva',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(manager1.id);
            const employee1 = await this.prisma.appUser.create({
                data: {
                    email: 'employee1@testcompany1.com',
                    password_hash: hashedPassword,
                    first_name: 'João',
                    last_name: 'Santos',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(employee1.id);
            const employee2 = await this.prisma.appUser.create({
                data: {
                    email: 'employee2@testcompany1.com',
                    password_hash: hashedPassword,
                    first_name: 'Maria',
                    last_name: 'Oliveira',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(employee2.id);
            const admin2 = await this.prisma.appUser.create({
                data: {
                    email: 'admin@testcompany2.com',
                    password_hash: hashedPassword,
                    first_name: 'Admin',
                    last_name: 'Two',
                    company_id: company2.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(admin2.id);
            const employee3 = await this.prisma.appUser.create({
                data: {
                    email: 'employee@testcompany2.com',
                    password_hash: hashedPassword,
                    first_name: 'Carlos',
                    last_name: 'Pereira',
                    company_id: company2.id,
                    is_active: true,
                },
            });
            this.createdData.users.push(employee3.id);
            const team1 = await this.prisma.team.create({
                data: {
                    name: 'Desenvolvimento',
                    description: 'Equipe de desenvolvimento de software',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.teams.push(team1.id);
            const team2 = await this.prisma.team.create({
                data: {
                    name: 'Marketing',
                    description: 'Equipe de marketing e vendas',
                    company_id: company1.id,
                    is_active: true,
                },
            });
            this.createdData.teams.push(team2.id);
            const team3 = await this.prisma.team.create({
                data: {
                    name: 'Produto',
                    description: 'Equipe de produto',
                    company_id: company2.id,
                    is_active: true,
                },
            });
            this.createdData.teams.push(team3.id);
            await this.prisma.teamMember.createMany({
                data: [
                    {
                        company_id: company1.id,
                        team_id: team1.id,
                        user_id: manager1.id,
                        role: 'lead',
                        joined_at: new Date(),
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        team_id: team1.id,
                        user_id: employee1.id,
                        role: 'member',
                        joined_at: new Date(),
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        team_id: team1.id,
                        user_id: employee2.id,
                        role: 'member',
                        joined_at: new Date(),
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        team_id: team2.id,
                        user_id: employee2.id,
                        role: 'member',
                        joined_at: new Date(),
                        is_active: true,
                    },
                    {
                        company_id: company2.id,
                        team_id: team3.id,
                        user_id: employee3.id,
                        role: 'member',
                        joined_at: new Date(),
                        is_active: true,
                    },
                ],
            });
            const adminRole = await this.prisma.accessRole.upsert({
                where: { name: 'admin' },
                update: {},
                create: {
                    name: 'admin',
                    description: 'Administrator role',
                    is_system: true,
                },
            });
            const managerRole = await this.prisma.accessRole.upsert({
                where: { name: 'manager' },
                update: {},
                create: {
                    name: 'manager',
                    description: 'Manager role',
                    is_system: true,
                },
            });
            const employeeRole = await this.prisma.accessRole.upsert({
                where: { name: 'employee' },
                update: {},
                create: {
                    name: 'employee',
                    description: 'Employee role',
                    is_system: true,
                },
            });
            await this.prisma.userRole.createMany({
                data: [
                    {
                        company_id: company1.id,
                        user_id: admin1.id,
                        role_id: adminRole.id,
                        scope_type: 'company',
                        scope_id: company1.id,
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        user_id: manager1.id,
                        role_id: managerRole.id,
                        scope_type: 'company',
                        scope_id: company1.id,
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        user_id: employee1.id,
                        role_id: employeeRole.id,
                        scope_type: 'team',
                        scope_id: team1.id,
                        is_active: true,
                    },
                    {
                        company_id: company1.id,
                        user_id: employee2.id,
                        role_id: employeeRole.id,
                        scope_type: 'team',
                        scope_id: team1.id,
                        is_active: true,
                    },
                    {
                        company_id: company2.id,
                        user_id: admin2.id,
                        role_id: adminRole.id,
                        scope_type: 'company',
                        scope_id: company2.id,
                        is_active: true,
                    },
                    {
                        company_id: company2.id,
                        user_id: employee3.id,
                        role_id: employeeRole.id,
                        scope_type: 'team',
                        scope_id: team3.id,
                        is_active: true,
                    },
                ],
            });
            this.createdData.roles = [adminRole.id, managerRole.id, employeeRole.id];
            console.log('✅ Test data seeded successfully!');
            console.log(`Created ${this.createdData.companies.length} companies`);
            console.log(`Created ${this.createdData.users.length} users`);
            console.log(`Created ${this.createdData.teams.length} teams`);
            return {
                companies: {
                    company1: company1.id.toString(),
                    company2: company2.id.toString(),
                },
                users: {
                    admin1: admin1.id.toString(),
                    manager1: manager1.id.toString(),
                    employee1: employee1.id.toString(),
                    employee2: employee2.id.toString(),
                    admin2: admin2.id.toString(),
                    employee3: employee3.id.toString(),
                },
                teams: {
                    team1: team1.id.toString(),
                    team2: team2.id.toString(),
                    team3: team3.id.toString(),
                },
                credentials: {
                    password: 'TestPassword123!',
                },
            };
        }
        catch (error) {
            console.error('❌ Error seeding test data:', error);
            throw error;
        }
    }
    async cleanupTestData() {
        console.log('🧹 Cleaning up test data...');
        try {
            if (this.createdData.sessions.length > 0) {
                await this.prisma.session.deleteMany({
                    where: {
                        id: { in: this.createdData.sessions },
                    },
                });
            }
            if (this.createdData.users.length > 0) {
                await this.prisma.userRole.deleteMany({
                    where: {
                        user_id: { in: this.createdData.users },
                    },
                });
            }
            if (this.createdData.teams.length > 0) {
                await this.prisma.teamMember.deleteMany({
                    where: {
                        team_id: { in: this.createdData.teams },
                    },
                });
            }
            if (this.createdData.teams.length > 0) {
                await this.prisma.team.deleteMany({
                    where: {
                        id: { in: this.createdData.teams },
                    },
                });
            }
            if (this.createdData.users.length > 0) {
                await this.prisma.appUser.deleteMany({
                    where: {
                        id: { in: this.createdData.users },
                    },
                });
            }
            if (this.createdData.companies.length > 0) {
                await this.prisma.company.deleteMany({
                    where: {
                        id: { in: this.createdData.companies },
                    },
                });
            }
            console.log('✅ Test data cleaned up successfully!');
        }
        catch (error) {
            console.error('❌ Error cleaning up test data:', error);
            throw error;
        }
    }
    getCreatedData() {
        return this.createdData;
    }
}
exports.TestDataSeed = TestDataSeed;
//# sourceMappingURL=test-data.seed.js.map