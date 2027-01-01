import { Injectable, Logger } from '@nestjs/common';
import { EmailMessage, EmailSender } from './email-sender';

// Só para desenvolvimento: em vez de enviar, imprime o e-mail no terminal do Nest.
@Injectable()
export class ConsoleEmailSender implements EmailSender {
  readonly available = true;
  private readonly logger = new Logger('EmailSender');

  send({ to, subject, text }: EmailMessage): Promise<void> {
    this.logger.log(
      `\n──── E-MAIL (simulado) ────\nPara:    ${to}\nAssunto: ${subject}\n\n${text}\n───────────────────────────`,
    );
    return Promise.resolve();
  }
}
