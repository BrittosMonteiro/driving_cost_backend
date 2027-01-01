import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AccountModule } from './account/account.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { DrivingSessionsModule } from './driving-sessions/driving-sessions.module';
import { ExpensesModule } from './expenses/expenses.module';
import { SummaryModule } from './summary/summary.module';
import { RecoverPasswordModule } from './recover-password/recover-password.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { VehicleCatalogModule } from './vehicle-catalog/vehicle-catalog.module';
import { EmailModule } from './email/email.module';
import { PrismaExceptionFilter } from './common/prisma-exception.filter';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AccountModule,
    AuthModule,
    DrivingSessionsModule,
    ExpensesModule,
    SummaryModule,
    VehiclesModule,
    VehicleCatalogModule,
    RecoverPasswordModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
