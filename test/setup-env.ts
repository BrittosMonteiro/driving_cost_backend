// Os testes gravam dados: exigem um banco próprio, nunca o DATABASE_URL do .env.
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('Defina TEST_DATABASE_URL com um banco descartável');
}

process.env.DATABASE_URL = url;
process.env.JWT_SECRET = 'segredo-de-teste';
process.env.CLIENT_IP_HEADER = 'cf-connecting-ip';
process.env.TZ = 'America/Sao_Paulo';
