import { Injectable, Logger } from '@nestjs/common';
import { EmailMessage, EmailSender } from './email-sender';

// Só para desenvolvimento: em vez de enviar, imprime o e-mail no terminal do Nest.
@Injectable()
export class ConsoleEmailSender implements EmailSender {
  private readonly logger = new Logger('EmailSender');

  async send({ to, subject, text }: EmailMessage) {
    this.logger.log(
      `\n──── E-MAIL (simulado) ────\nPara:    ${to}\nAssunto: ${subject}\n\n${text}\n───────────────────────────`,
    );
  }
}
