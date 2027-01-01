export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

// Classe abstrata: serve de contrato e de "token" para a injeção de dependência.
// O resto do sistema só conhece EmailSender, nunca o provedor.
export abstract class EmailSender {
  /** false quando não há provedor configurado. */
  abstract readonly available: boolean;
  abstract send(message: EmailMessage): Promise<void>;
}
