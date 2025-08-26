import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';

// Core modules
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AppController } from './app.controller';
// import { TeamsModule } from './teams/teams.module';
// import { OkrModule } from './okr/okr.module';
// import { SkillsModule } from './skills/skills.module';
// import { FeedbackModule } from './feedback/feedback.module';
// import { SurveyModule } from './survey/survey.module';
// import { ReportsModule } from './reports/reports.module';
// import { AccessModule } from './access/access.module';
// import { IntegrationModule } from './integration/integration.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [
          {
            name: 'short',
            ttl: 1000, // 1 second
            limit: 10, // 10 requests per second
          },
          {
            name: 'medium',
            ttl: 60000, // 1 minute
            limit: 100, // 100 requests per minute
          },
          {
            name: 'long',
            ttl: 3600000, // 1 hour
            limit: 1000, // 1000 requests per hour
          },
        ],
      }),
    }),

    // Core modules
    PrismaModule,
    AuthModule,
    UsersModule,
    // TeamsModule,
    // OkrModule,
    // SkillsModule,
    // FeedbackModule,
    // SurveyModule,
    // ReportsModule,
    // AccessModule,
    // IntegrationModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
