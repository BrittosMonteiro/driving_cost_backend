import { Logger } from '@nestjs/common';
import { BrevoEmailSender } from './brevo-email-sender';
import { ConsoleEmailSender } from './console-email-sender';
import { DisabledEmailSender } from './disabled-email-sender';
import { EmailSender } from './email-sender';

export function createEmailSender(
  env: NodeJS.ProcessEnv = process.env,
): EmailSender {
  const { BREVO_API_KEY: apiKey, EMAIL_FROM: from } = env;

  if (apiKey && from) return new BrevoEmailSender(apiKey, from);

  // Configuração pela metade é engano: melhor falhar no deploy do que em silêncio.
  if (apiKey || from) {
    throw new Error('Defina BREVO_API_KEY e EMAIL_FROM juntas');
  }

  if (env.NODE_ENV === 'production') {
    Logger.warn(
      'Nenhum provedor de e-mail configurado: envios desativados em produção.',
      'EmailModule',
    );
    return new DisabledEmailSender();
  }

  return new ConsoleEmailSender();
}
