import { PrismaService } from '../../prisma/prisma.service';
export declare class TestDataSeed {
    private prisma;
    private createdData;
    constructor(prisma: PrismaService);
    seedTestData(): Promise<{
        companies: {
            company1: string;
            company2: string;
        };
        users: {
            admin1: string;
            manager1: string;
            employee1: string;
            employee2: string;
            admin2: string;
            employee3: string;
        };
        teams: {
            team1: string;
            team2: string;
            team3: string;
        };
        credentials: {
            password: string;
        };
    }>;
    cleanupTestData(): Promise<void>;
    getCreatedData(): {
        companies: bigint[];
        users: bigint[];
        teams: bigint[];
        sessions: string[];
        roles: bigint[];
    };
}
