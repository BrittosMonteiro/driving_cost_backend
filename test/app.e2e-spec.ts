import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { EmailMessage, EmailSender } from '../src/email/email-sender';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'senha-original';

describe('API (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const sent: EmailMessage[] = [];
  const emailSender = {
    available: true,
    send: (message: EmailMessage) => {
      sent.push(message);
      return Promise.resolve();
    },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailSender)
      .useValue(emailSender)
      .compile();

    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(() => {
    emailSender.available = true;
    sent.length = 0;
  });

  afterAll(async () => {
    await prisma.driver.deleteMany({
      where: { email: { endsWith: '@e2e.test' } },
    });
    await app.close();
  });

  // Cada chamada usa um IP próprio, para um teste não gastar o limite de outro.
  let lastIp = 0;
  const newIp = () => `10.0.${lastIp >> 8}.${lastIp++ & 255}`;

  const post = (path: string, body: object, ip = newIp()) =>
    request(app.getHttpServer())
      .post(path)
      .set('CF-Connecting-IP', ip)
      .send(body);

  const cookieOf = (response: request.Response) =>
    response.headers['set-cookie'][0].split(';')[0];

  const get = (path: string, cookie: string) =>
    request(app.getHttpServer()).get(path).set('Cookie', cookie);

  async function createAccount() {
    const email = `${randomUUID()}@e2e.test`;
    const response = await post('/account', {
      name: 'Ana',
      surname: 'Silva',
      email,
      password: PASSWORD,
    }).expect(201);
    return { email, cookie: cookieOf(response) };
  }

  const requestCode = async (email: string) => {
    await post('/recover-password/request', { email }).expect(201);
    return /\d{6}/.exec(sent[sent.length - 1].text)![0];
  };
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');
  const confirm = (email: string, code: string) =>
    post('/recover-password/set-new-password', {
      email,
      code,
      newPassword: 'senha-nova-123',
    });

  describe('sessão', () => {
    it('trocar a senha derruba os outros dispositivos e mantém o atual', async () => {
      const { email, cookie } = await createAccount();
      const other = cookieOf(
        await post('/auth', { email, password: PASSWORD }).expect(201),
      );

      const changed = await request(app.getHttpServer())
        .patch('/account/password')
        .set('Cookie', cookie)
        .send({ currentPassword: PASSWORD, newPassword: 'senha-nova-123' })
        .expect(200);
      expect(changed.body).not.toHaveProperty('password');
      expect(changed.body).not.toHaveProperty('tokenVersion');

      await get('/account/me', other).expect(401);
      await get('/account/me', cookieOf(changed)).expect(200);
    });

    it('aceita tokens antigos, sem versão, até a senha mudar', async () => {
      const { email } = await createAccount();
      const driver = await prisma.driver.findUniqueOrThrow({
        where: { email },
      });
      const token = await app
        .get(JwtService, { strict: false })
        .signAsync({ sub: driver.id, email });
      const cookie = `access_token=${token}`;

      await get('/account/me', cookie).expect(200);
      await prisma.driver.update({
        where: { email },
        data: { tokenVersion: 1 },
      });
      await get('/account/me', cookie).expect(401);
    });

    it('limita tentativas de login por conta', async () => {
      const ip = newIp();
      const body = { email: 'ninguem@e2e.test', password: 'errada' };
      for (let i = 0; i < 10; i++) await post('/auth', body, ip).expect(401);

      await post('/auth', body, ip).expect(429);
      await post('/auth', { ...body, email: 'outro@e2e.test' }, ip).expect(401);
    });
  });

  it('limita um IP que tenta muitas contas e ignora X-Forwarded-For', async () => {
    const ip = newIp();
    const login = (i: number) =>
      post(
        '/auth',
        { email: `conta${i}@e2e.test`, password: 'errada' },
        ip,
      ).set('X-Forwarded-For', newIp());
    for (let i = 0; i < 60; i++) await login(i).expect(401);

    await login(60).expect(429);
  });

  describe('recuperação de senha', () => {
    it('redefine a senha, derruba as sessões e consome o código', async () => {
      const { email, cookie } = await createAccount();
      const code = await requestCode(email);

      await confirm(email, code).expect(201);
      await get('/account/me', cookie).expect(401);
      await post('/auth', { email, password: 'senha-nova-123' }).expect(201);
      await confirm(email, code).expect(400);
    });

    it('responde igual para conta inexistente', async () => {
      const { email } = await createAccount();
      const known = await post('/recover-password/request', { email });
      const unknown = await post('/recover-password/request', {
        email: 'ninguem@e2e.test',
      });

      expect(unknown.status).toBe(known.status);
      expect(unknown.body).toEqual(known.body);
      expect(sent).toHaveLength(1);
    });

    it('não grava código quando o envio está indisponível', async () => {
      const { email } = await createAccount();
      emailSender.available = false;

      await post('/recover-password/request', { email }).expect(503);
      await post('/recover-password/request', {
        email: 'ninguem@e2e.test',
      }).expect(503);
      expect(
        await prisma.passwordReset.count({ where: { driver: { email } } }),
      ).toBe(0);
    });

    it('conta tentativas simultâneas e bloqueia o código após 5', async () => {
      const { email } = await createAccount();
      const code = await requestCode(email);

      await Promise.all(
        Array.from({ length: 12 }, () =>
          confirm(email, wrong(code)).expect(400),
        ),
      );

      const reset = await prisma.passwordReset.findFirstOrThrow({
        where: { driver: { email } },
      });
      expect(reset.attempts).toBe(5);
      await confirm(email, code).expect(400);
    });

    it('grava no máximo 10 códigos por dia, mesmo em paralelo', async () => {
      const { email } = await createAccount();
      await Promise.all(
        Array.from({ length: 14 }, () =>
          post('/recover-password/request', { email }).expect(201),
        ),
      );

      expect(
        await prisma.passwordReset.count({ where: { driver: { email } } }),
      ).toBe(10);
      expect(sent).toHaveLength(10);
    });
  });

  describe('despesas, corridas e resumo', () => {
    const expense = {
      category: 'FUEL',
      amount: 10000,
      createdAt: '2026-01-31T15:00:00.000Z',
      installments: 3,
    };
    const ride = {
      initialOdometer: 100,
      finalOdometer: 150,
      startedAt: '2026-01-31T15:00:00.000Z',
      finishedAt: '2026-01-31T16:00:00.000Z',
      total: 5000,
    };

    it('parcela sem descrição e soma no resumo do mês certo', async () => {
      const { cookie } = await createAccount();
      const created = await post('/expenses', expense)
        .set('Cookie', cookie)
        .expect(201);
      const { data } = created.body as {
        data: { amount: number; description: string; createdAt: string }[];
      };
      expect(data.map((item) => item.amount)).toEqual([3334, 3333, 3333]);
      expect(data[0].description).toBe('');
      expect(data.map((item) => item.createdAt)).toEqual([
        '2026-01-31T15:00:00.000Z',
        '2026-02-28T15:00:00.000Z',
        '2026-03-31T15:00:00.000Z',
      ]);

      await post('/driving-sessions', ride).set('Cookie', cookie).expect(201);
      const summary = await get(
        '/summary?period=month&date=2026-1-5',
        cookie,
      ).expect(200);
      expect(summary.body).toMatchObject({
        data: { totalEarnings: 50, totalExpenses: 33.34, totalKilometers: 50 },
      });
    });

    describe('edição de despesa', () => {
      const changes = {
        category: 'MAINTENANCE',
        amount: 5000,
        description: 'troca de óleo',
        createdAt: '2026-02-10T17:30:00.000Z',
      };
      const patch = (id: string, cookie: string, body: object) =>
        request(app.getHttpServer())
          .patch(`/expenses/${id}`)
          .set('Cookie', cookie)
          .send(body);

      async function createExpense() {
        const { cookie } = await createAccount();
        const created = await post('/expenses', expense)
          .set('Cookie', cookie)
          .expect(201);
        const { data } = created.body as { data: { id: string }[] };
        return { cookie, ids: data.map(({ id }) => id) };
      }
      const amountsOf = async (ids: string[]) => {
        const rows = await prisma.expense.findMany({
          where: { id: { in: ids } },
          orderBy: { currentInstallment: 'asc' },
        });
        return rows.map(({ amount }) => amount);
      };

      it('altera só a parcela escolhida e reflete no resumo', async () => {
        const { cookie, ids } = await createExpense();
        const updated = await patch(ids[1], cookie, {
          ...changes,
          installments: 9,
          currentInstallment: 9,
          driverId: randomUUID(),
        }).expect(200);

        expect(updated.body).toMatchObject({
          data: { ...changes, installments: 3, currentInstallment: 2 },
        });
        expect(await amountsOf(ids)).toEqual([3334, 5000, 3333]);

        const summary = await get(
          '/summary?period=month&date=2026-2-5',
          cookie,
        ).expect(200);
        expect(summary.body).toMatchObject({ data: { totalExpenses: 50 } });
      });

      it('mantém a descrição ausente e apaga a vazia', async () => {
        const { cookie, ids } = await createExpense();
        const { description, ...rest } = changes;
        await patch(ids[0], cookie, changes).expect(200);

        const kept = await patch(ids[0], cookie, rest).expect(200);
        expect(kept.body).toMatchObject({ data: { description } });
        const cleared = await patch(ids[0], cookie, {
          ...rest,
          description: '',
        }).expect(200);
        expect(cleared.body).toMatchObject({ data: { description: '' } });
      });

      it('recusa dados inválidos, outra conta e falta de login', async () => {
        const { cookie, ids } = await createExpense();
        const other = await createAccount();

        await patch(ids[0], cookie, { ...changes, amount: 0 }).expect(400);
        await patch(ids[0], cookie, {
          ...changes,
          createdAt: '2026-02-10T17:30',
        }).expect(400);
        await patch(ids[0], other.cookie, changes).expect(404);
        await patch(randomUUID(), cookie, changes).expect(404);
        await patch(ids[0], '', changes).expect(401);
        expect(await amountsOf(ids)).toEqual([3334, 3333, 3333]);
      });
    });

    describe('edição de sessão', () => {
      const changes = {
        initialOdometer: 200,
        finalOdometer: 300,
        startedAt: '2026-02-10T17:30:00.000Z',
        finishedAt: '2026-02-10T20:45:00.000Z',
        total: 25000,
      };
      const patch = (id: string, cookie: string, body: object) =>
        request(app.getHttpServer())
          .patch(`/driving-sessions/${id}`)
          .set('Cookie', cookie)
          .send(body);

      async function createRide() {
        const { cookie } = await createAccount();
        const created = await post('/driving-sessions', ride)
          .set('Cookie', cookie)
          .expect(201);
        const { data } = created.body as { data: { id: string } };
        return { cookie, id: data.id };
      }

      it('altera a sessão e reflete no resumo', async () => {
        const { cookie, id } = await createRide();
        const updated = await patch(id, cookie, {
          ...changes,
          driverId: randomUUID(),
        }).expect(200);
        expect(updated.body).toMatchObject({ data: { id, ...changes } });

        const summary = (month: number) =>
          get(`/summary?period=month&date=2026-${month}-5`, cookie).expect(200);
        expect((await summary(1)).body).toMatchObject({
          data: { sessionsTotal: 0 },
        });
        expect((await summary(2)).body).toMatchObject({
          data: { totalEarnings: 250, totalKilometers: 100 },
        });
      });

      it('recusa dados inválidos, outra conta e falta de login', async () => {
        const { cookie, id } = await createRide();
        const other = await createAccount();

        for (const invalid of [
          { finalOdometer: 199 },
          { finishedAt: '2026-02-10T17:00:00.000Z' },
          { startedAt: '2026-02-10T17:30' },
          { total: -1 },
          { total: undefined },
        ]) {
          await patch(id, cookie, { ...changes, ...invalid }).expect(400);
        }
        await patch(id, other.cookie, changes).expect(404);
        await patch(randomUUID(), cookie, changes).expect(404);
        await patch(id, '', changes).expect(401);

        const kept = await get(`/driving-sessions/byId/${id}`, cookie);
        expect(kept.body).toMatchObject({ data: ride });
      });
    });

    it.each([
      ['/expenses', { ...expense, installments: 0 }],
      ['/expenses', { ...expense, installments: 25 }],
      ['/expenses', { ...expense, amount: 10.5 }],
      ['/driving-sessions', { ...ride, finalOdometer: 99 }],
      ['/driving-sessions', { ...ride, finishedAt: '2026-01-31T14:00:00Z' }],
    ])('POST %s recusa dados inválidos (%#)', async (path, body) => {
      const { cookie } = await createAccount();
      await post(path, body).set('Cookie', cookie).expect(400);
    });

    it.each([
      '/summary',
      '/summary?period=month&date=abc',
      '/summary?period=decada&date=2026-1-5',
      '/expenses?period=week&selectedDate=2026-2-30',
      '/driving-sessions?period=week',
    ])('GET %s responde 400', async (path) => {
      const { cookie } = await createAccount();
      await get(path, cookie).expect(400);
    });

    it('recusa início de semana fora de 0 a 6', async () => {
      const { email, cookie } = await createAccount();
      await request(app.getHttpServer())
        .patch('/account/data')
        .set('Cookie', cookie)
        .send({
          name: 'Ana',
          surname: 'Silva',
          email,
          preferredWeekdayStart: 7,
        })
        .expect(400);
    });

    it.each(['expenses', 'driving-sessions'])(
      '/%s responde 404 para registro inexistente ou de outra conta',
      async (path) => {
        const owner = await createAccount();
        const other = await createAccount();
        const created = await post(
          `/${path}`,
          path === 'expenses' ? expense : ride,
        ).set('Cookie', owner.cookie);
        const { data } = created.body as {
          data: { id: string } | { id: string }[];
        };
        const { id } = Array.isArray(data) ? data[0] : data;
        const remove = (target: string, cookie: string) =>
          request(app.getHttpServer())
            .delete(`/${path}/${target}`)
            .set('Cookie', cookie);

        await get(`/${path}/byId/${id}`, other.cookie).expect(404);
        await remove(id, other.cookie).expect(404);
        await remove(randomUUID(), owner.cookie).expect(404);
        await remove(id, owner.cookie).expect(200);
      },
    );
  });

  describe('veículos', () => {
    const car = { brand: 'Fiat', model: 'Argo', powertrain: 'FLEX' };
    type Vehicle = { id: string; model: string; isPrimary: boolean };

    const patch = (path: string, cookie: string, body: object = {}) =>
      request(app.getHttpServer())
        .patch(`/vehicles/${path}`)
        .set('Cookie', cookie)
        .send(body);
    const remove = (id: string, cookie: string) =>
      request(app.getHttpServer())
        .delete(`/vehicles/${id}`)
        .set('Cookie', cookie);
    const create = async (cookie: string, body: object = car) => {
      const response = await post('/vehicles', body)
        .set('Cookie', cookie)
        .expect(201);
      return (response.body as { data: Vehicle }).data;
    };
    const list = async (cookie: string) => {
      const response = await get('/vehicles', cookie).expect(200);
      return (response.body as { data: Vehicle[] }).data;
    };
    const summaryOf = async (cookie: string) =>
      (await list(cookie)).map(({ model, isPrimary }) => [model, isPrimary]);

    it('cadastra só com os obrigatórios, edita e apaga opcionais', async () => {
      const { cookie } = await createAccount();
      const { id } = await create(cookie, { ...car, brand: '  Fiat ' });
      expect(await list(cookie)).toEqual([
        expect.objectContaining({
          ...car,
          nickname: null,
          year: null,
          averageConsumption: null,
          isPrimary: true,
        }),
      ]);

      const full = {
        brand: 'BYD',
        model: 'Dolphin',
        powertrain: 'ELECTRIC',
        nickname: 'azul',
        year: 2024,
        averageConsumption: 7.4,
      };
      const updated = await patch(id, cookie, full).expect(200);
      expect(updated.body).toMatchObject({ data: full });
      expect(updated.body).not.toHaveProperty('data.driverId');

      const cleared = await patch(id, cookie, { ...car, year: null });
      expect(cleared.body).toMatchObject({
        data: { ...car, year: null, nickname: 'azul' },
      });
    });

    it('mantém sempre um só principal', async () => {
      const { cookie } = await createAccount();
      await create(cookie);
      const second = await create(cookie, { ...car, model: 'Mobi' });
      const third = await create(cookie, { ...car, model: 'Toro' });
      expect(await summaryOf(cookie)).toEqual([
        ['Argo', true],
        ['Mobi', false],
        ['Toro', false],
      ]);

      await patch(`${second.id}/primary`, cookie).expect(200);
      await patch(`${third.id}/primary`, cookie).expect(200);
      expect(await summaryOf(cookie)).toEqual([
        ['Toro', true],
        ['Mobi', false],
        ['Argo', false],
      ]);

      await remove(third.id, cookie).expect(200);
      expect(await summaryOf(cookie)).toEqual([
        ['Mobi', true],
        ['Argo', false],
      ]);
    });

    it.each([
      { brand: '   ' },
      { model: undefined },
      { powertrain: undefined },
      { powertrain: 'VAPOR' },
      { year: 1800 },
      { averageConsumption: 0 },
      { averageConsumption: 12.55 },
    ])('recusa dados inválidos (%j)', async (invalid) => {
      const { cookie } = await createAccount();
      await post('/vehicles', { ...car, ...invalid })
        .set('Cookie', cookie)
        .expect(400);
    });

    it('isola as contas e exige login', async () => {
      const owner = await createAccount();
      const other = await createAccount();
      const { id } = await create(owner.cookie);

      expect(await list(other.cookie)).toEqual([]);
      await patch(id, other.cookie, car).expect(404);
      await patch(`${id}/primary`, other.cookie).expect(404);
      await remove(id, other.cookie).expect(404);
      await get('/vehicles', '').expect(401);
      await post('/vehicles', car).expect(401);
      expect(await list(owner.cookie)).toHaveLength(1);
    });
  });

  describe('catálogo de veículos', () => {
    afterEach(() => jest.restoreAllMocks());

    it('lista as marcas para quem está logado', async () => {
      const { cookie } = await createAccount();
      const fetchMock = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          new Response(JSON.stringify([{ code: '21', name: 'Fiat' }])),
        );

      const response = await get('/vehicle-catalog/cars/brands', cookie).expect(
        200,
      );
      expect(response.body).toEqual({ data: [{ code: '21', name: 'Fiat' }] });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await get('/vehicle-catalog/cars/brands', '').expect(401);
    });

    it.each([
      ['/vehicle-catalog/boats/brands', 400],
      ['/vehicle-catalog/cars/brands/abc/models', 400],
      ['/vehicle-catalog/cars/brands/1/models/..%2F2/years', 400],
      ['/vehicle-catalog/motorcycles/brands', 503],
    ])('GET %s responde %i', async (path, status) => {
      const { cookie } = await createAccount();
      jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sem rede'));
      await get(path, cookie).expect(status);
    });
  });
});
