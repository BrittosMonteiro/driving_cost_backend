import { EmailMessage, EmailSender } from './email-sender';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10_000;

// Usa a API HTTP: o plano gratuito do Render bloqueia as portas de SMTP.
export class BrevoEmailSender implements EmailSender {
  readonly available = true;

  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send({ to, subject, text }: EmailMessage): Promise<void> {
    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Driving Cost', email: this.from },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      // O corpo traz o motivo (chave inválida, remetente não confirmado...).
      const reason = (await response.text()).slice(0, 300);
      throw new Error(`Brevo respondeu ${response.status}: ${reason}`);
    }
  }
}
