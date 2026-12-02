import { Module } from '@nestjs/common';
import { DrivingSessionsController } from './driving-sessions.controller';
import { DrivingSessionsService } from './driving-sessions.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [DrivingSessionsController],
  providers: [DrivingSessionsService],
})
export class DrivingSessionsModule {}
