import { Logger, Module } from '@nestjs/common';
import { EmailSender } from './email-sender';
import { ConsoleEmailSender } from './console-email-sender';
import { DisabledEmailSender } from './disabled-email-sender';

@Module({
  providers: [
    {
      provide: EmailSender,
      useFactory: (): EmailSender => {
        if (process.env.NODE_ENV === 'production') {
          Logger.warn(
            'Nenhum provedor de e-mail configurado: envios desativados em produção.',
            'EmailModule',
          );
          return new DisabledEmailSender();
        }
        return new ConsoleEmailSender();
      },
    },
  ],
  exports: [EmailSender],
})
export class EmailModule {}
