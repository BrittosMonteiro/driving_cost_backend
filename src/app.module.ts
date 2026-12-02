import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AccountModule } from './account/account.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { DrivingSessionsModule } from './driving-sessions/driving-sessions.module';
import { ExpensesController } from './expenses/expenses.controller';
import { ExpensesService } from './expenses/expenses.service';
import { ExpensesModule } from './expenses/expenses.module';
import { SummaryController } from './summary/summary.controller';
import { SummaryService } from './summary/summary.service';
import { SummaryModule } from './summary/summary.module';
import { RecoverPasswordModule } from './recover-password/recover-password.module';
import { EmailModule } from './email/email.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AccountModule,
    AuthModule,
    DrivingSessionsModule,
    ExpensesModule,
    SummaryModule,
    RecoverPasswordModule,
    EmailModule,
  ],
  controllers: [AppController, ExpensesController, SummaryController],
  providers: [AppService, ExpensesService, SummaryService],
})
export class AppModule {}
