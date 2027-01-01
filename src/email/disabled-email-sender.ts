import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { EmailSender } from './email-sender';

@Injectable()
export class DisabledEmailSender implements EmailSender {
  readonly available = false;

  send(): Promise<void> {
    return Promise.reject(
      new ServiceUnavailableException(
        'Envio de e-mail indisponível no momento',
      ),
    );
  }
}
