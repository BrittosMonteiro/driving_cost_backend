import { Logger } from '@nestjs/common';
import { BrevoEmailSender } from './brevo-email-sender';
import { ConsoleEmailSender } from './console-email-sender';
import { createEmailSender } from './create-email-sender';
import { DisabledEmailSender } from './disabled-email-sender';

const message = { to: 'ana@e2e.test', subject: 'Assunto', text: 'Código 123' };

afterEach(() => jest.restoreAllMocks());

describe('BrevoEmailSender', () => {
  const sender = new BrevoEmailSender('chave', 'app@e2e.test');
  const mockFetch = (response: Response) =>
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(response);

  it('envia no formato da API do Brevo', async () => {
    const fetchMock = mockFetch(new Response('{}', { status: 201 }));

    await sender.send(message);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(options).toMatchObject({
      method: 'POST',
      headers: { 'api-key': 'chave' },
    });
    expect(JSON.parse(options?.body as string)).toEqual({
      sender: { name: 'Driving Cost', email: 'app@e2e.test' },
      to: [{ email: 'ana@e2e.test' }],
      subject: 'Assunto',
      textContent: 'Código 123',
    });
  });

  it('falha com o motivo quando o Brevo recusa', async () => {
    mockFetch(new Response('{"code":"unauthorized"}', { status: 401 }));

    await expect(sender.send(message)).rejects.toThrow(
      'Brevo respondeu 401: {"code":"unauthorized"}',
    );
  });
});

describe('createEmailSender', () => {
  it('usa o Brevo quando a chave e o remetente existem', () => {
    const env = { BREVO_API_KEY: 'chave', EMAIL_FROM: 'app@e2e.test' };
    expect(createEmailSender(env)).toBeInstanceOf(BrevoEmailSender);
  });

  it.each([{ BREVO_API_KEY: 'chave' }, { EMAIL_FROM: 'app@e2e.test' }])(
    'recusa configuração pela metade (%#)',
    (env) => {
      expect(() => createEmailSender(env)).toThrow('BREVO_API_KEY');
    },
  );

  it('sem configuração, desativa em produção e imprime fora dela', () => {
    jest.spyOn(Logger, 'warn').mockImplementation();
    expect(createEmailSender({ NODE_ENV: 'production' })).toBeInstanceOf(
      DisabledEmailSender,
    );
    expect(createEmailSender({})).toBeInstanceOf(ConsoleEmailSender);
  });
});
