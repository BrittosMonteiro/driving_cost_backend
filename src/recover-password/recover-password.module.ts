import { Module } from '@nestjs/common';
import { RecoverPasswordService } from './recover-password.service';
import { RecoverPasswordController } from './recover-password.controller';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [EmailModule],
  providers: [RecoverPasswordService],
  controllers: [RecoverPasswordController],
})
export class RecoverPasswordModule {}
