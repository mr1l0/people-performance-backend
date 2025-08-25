import { PrismaService } from '../../prisma/prisma.service';
import * as argon2 from 'argon2';

export class TestDataSeed {
  private prisma: PrismaService;
  private createdData: {
    companies: bigint[];
    users: bigint[];
    teams: bigint[];
    sessions: string[];
    roles: bigint[];
  } = {
    companies: [],
    users: [],
    teams: [],
    sessions: [],
    roles: [],
  };

  constructor(prisma: PrismaService) {
    this.prisma = prisma;
  }

  async seedTestData() {
    console.log('🌱 Seeding test data...');

    try {
      // Create test companies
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

      // Create test users for company 1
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

      // Create test users for company 2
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

      // Create test teams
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

      // Create team memberships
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

      // Create access roles if they don't exist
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

      // Create user roles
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

      // Store role IDs for cleanup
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
    } catch (error) {
      console.error('❌ Error seeding test data:', error);
      throw error;
    }
  }

  async cleanupTestData() {
    console.log('🧹 Cleaning up test data...');

    try {
      // Delete in reverse order of creation to respect foreign key constraints
      
      // Delete sessions
      if (this.createdData.sessions.length > 0) {
        await this.prisma.session.deleteMany({
          where: {
            id: { in: this.createdData.sessions },
          },
        });
      }

      // Delete user roles
      if (this.createdData.users.length > 0) {
        await this.prisma.userRole.deleteMany({
          where: {
            user_id: { in: this.createdData.users },
          },
        });
      }

      // Delete team members
      if (this.createdData.teams.length > 0) {
        await this.prisma.teamMember.deleteMany({
          where: {
            team_id: { in: this.createdData.teams },
          },
        });
      }

      // Delete teams
      if (this.createdData.teams.length > 0) {
        await this.prisma.team.deleteMany({
          where: {
            id: { in: this.createdData.teams },
          },
        });
      }

      // Delete users
      if (this.createdData.users.length > 0) {
        await this.prisma.appUser.deleteMany({
          where: {
            id: { in: this.createdData.users },
          },
        });
      }

      // Delete companies
      if (this.createdData.companies.length > 0) {
        await this.prisma.company.deleteMany({
          where: {
            id: { in: this.createdData.companies },
          },
        });
      }

      console.log('✅ Test data cleaned up successfully!');
    } catch (error) {
      console.error('❌ Error cleaning up test data:', error);
      throw error;
    }
  }

  getCreatedData() {
    return this.createdData;
  }
}