import { Module } from '@nestjs/common';
import { EmailSender } from './email-sender';
import { ConsoleEmailSender } from './console-email-sender';

@Module({
  providers: [
    {
      provide: EmailSender,
      useFactory: (): EmailSender => {
        // Trava de segurança: nunca imprimir códigos de recuperação em produção.
        if (process.env.NODE_ENV === 'production') {
          throw new Error(
            'Configure um EmailSender real (Resend, Brevo, SES...) antes de ir para produção.',
          );
        }
        return new ConsoleEmailSender();
      },
      // Quando tiver provedor: crie ResendEmailSender implements EmailSender
      // e troque o retorno acima por ele (ex.: new ResendEmailSender(apiKey)).
    },
  ],
  exports: [EmailSender],
})
export class EmailModule {}
