import 'reflect-metadata';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { VehicleCatalogService } from './vehicle-catalog.service';

const HOUR = 60 * 60_000;
const params = { type: 'cars', brand: '21', model: '7' } as const;

describe('VehicleCatalogService', () => {
  let service: VehicleCatalogService;
  let fetchMock: jest.SpyInstance;
  const reply = (body: unknown, status = 200) =>
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(new Response(JSON.stringify(body), { status })),
    );

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    fetchMock = jest.spyOn(globalThis, 'fetch');
    service = new VehicleCatalogService();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('ajusta e ordena os nomes das marcas', async () => {
    reply([
      { code: '59', name: 'VW - VolksWagen' },
      { code: '21', name: ' Fiat ' },
      { code: '23', name: 'GM - Chevrolet' },
    ]);

    expect((await service.getBrands(params)).data).toEqual([
      { code: '23', name: 'Chevrolet' },
      { code: '21', name: 'Fiat' },
      { code: '59', name: 'Volkswagen' },
    ]);
  });

  it('separa ano e motorização e omite o zero km repetido', async () => {
    reply([
      { code: '32000-5', name: '32000 Flex' },
      { code: '2019-2', name: '2019 Álcool' },
      { code: '2020-9', name: '2020 Vapor' },
    ]);

    expect((await service.getYears(params)).data).toEqual([
      { code: '2020-9', name: '2020 Vapor', year: 2020, powertrain: null },
      {
        code: '2019-2',
        name: '2019 Álcool',
        year: 2019,
        powertrain: 'ETHANOL',
      },
    ]);
  });

  it('mantém o zero km quando é a única opção', async () => {
    reply([{ code: '32000-4', name: '32000 Elétrico' }]);

    expect((await service.getYears(params)).data).toEqual([
      {
        code: '32000-4',
        name: 'zero km Elétrico',
        year: null,
        powertrain: 'ELECTRIC',
      },
    ]);
  });

  it('consulta a FIPE uma vez por dia, mesmo em paralelo', async () => {
    reply([{ code: '1', name: 'Argo' }]);
    await Promise.all([service.getModels(params), service.getModels(params)]);
    await service.getModels(params);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(25 * HOUR);
    reply([{ code: '2', name: 'Mobi' }]);
    expect((await service.getModels(params)).data[0].name).toBe('Mobi');
  });

  it('usa a última lista se a FIPE cair e falha se não houver nenhuma', async () => {
    reply({}, 500);
    await expect(service.getModels(params)).rejects.toThrow(
      ServiceUnavailableException,
    );

    reply([{ code: '1', name: 'Argo' }]);
    await service.getModels(params);
    jest.advanceTimersByTime(25 * HOUR);
    fetchMock.mockRejectedValueOnce(new Error('sem rede'));
    expect((await service.getModels(params)).data[0].name).toBe('Argo');
    await service.getModels(params);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
