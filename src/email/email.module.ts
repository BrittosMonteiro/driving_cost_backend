import { Module } from '@nestjs/common';
import { createEmailSender } from './create-email-sender';
import { EmailSender } from './email-sender';

@Module({
  providers: [{ provide: EmailSender, useFactory: () => createEmailSender() }],
  exports: [EmailSender],
})
export class EmailModule {}
