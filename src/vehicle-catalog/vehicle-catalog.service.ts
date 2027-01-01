import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { POWERTRAINS } from '../vehicles/vehicles.dto';
import {
  CatalogBrandParams,
  CatalogModelParams,
  CatalogTypeParams,
} from './vehicle-catalog.dto';

type FipeItem = { code: string; name: string };
type CacheEntry = { items: FipeItem[]; expiresAt: number };

const FIPE_URL = 'https://fipe.parallelum.com.br/api/v2';
const TIMEOUT_MS = 8_000;
// A tabela muda uma vez por mês, e a cota gratuita da API é diária.
const TTL_MS = 24 * 60 * 60_000;
const RETRY_MS = 10 * 60_000;
const MAX_ENTRIES = 2_000;

/** A FIPE usa este "ano" para veículos zero km. */
const BRAND_NEW = '32000';

const BRAND_NAMES: Record<string, string> = {
  'GM - Chevrolet': 'Chevrolet',
  'VW - VolksWagen': 'Volkswagen',
};

const POWERTRAIN_BY_FUEL: Record<string, (typeof POWERTRAINS)[number]> = {
  Flex: 'FLEX',
  Gasolina: 'GASOLINE',
  Álcool: 'ETHANOL',
  Diesel: 'DIESEL',
  Híbrido: 'HYBRID',
  Elétrico: 'ELECTRIC',
};

const byName = (a: FipeItem, b: FipeItem) =>
  a.name.localeCompare(b.name, 'pt-BR', { numeric: true });

@Injectable()
export class VehicleCatalogService {
  private readonly logger = new Logger(VehicleCatalogService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly pending = new Map<string, Promise<FipeItem[]>>();

  async getBrands({ type }: CatalogTypeParams) {
    const brands = await this.load(`${type}/brands`);

    return {
      data: brands
        .map(({ code, name }) => ({ code, name: BRAND_NAMES[name] ?? name }))
        .sort(byName),
    };
  }

  async getModels({ type, brand }: CatalogBrandParams) {
    const models = await this.load(`${type}/brands/${brand}/models`);
    return { data: [...models].sort(byName) };
  }

  /** Cada opção traz o ano e a motorização; `null` quando desconhecidos. */
  async getYears({ type, brand, model }: CatalogModelParams) {
    const items = await this.load(
      `${type}/brands/${brand}/models/${model}/years`,
    );
    const years = items.map(({ code, name }) => {
      const [year, ...fuel] = name.split(' ');
      const isBrandNew = year === BRAND_NEW;

      return {
        code,
        name: [isBrandNew ? 'zero km' : year, ...fuel].join(' '),
        year: isBrandNew ? null : Number(year) || null,
        powertrain: POWERTRAIN_BY_FUEL[fuel.join(' ')] ?? null,
      };
    });
    // "Zero km" repete o modelo do ano; só interessa quando é a única opção.
    const dated = years.filter(({ year }) => year !== null);

    return {
      data: (dated.length > 0 ? dated : years).sort(
        (a, b) => (b.year ?? 0) - (a.year ?? 0),
      ),
    };
  }

  private async load(path: string): Promise<FipeItem[]> {
    const cached = this.cache.get(path);
    if (cached && cached.expiresAt > Date.now()) return cached.items;

    // Pedidos simultâneos da mesma lista viram uma consulta só.
    let request = this.pending.get(path);
    if (!request) {
      request = this.refresh(path, cached).finally(() =>
        this.pending.delete(path),
      );
      this.pending.set(path, request);
    }
    return request;
  }

  private async refresh(path: string, stale?: CacheEntry): Promise<FipeItem[]> {
    try {
      const items = await this.fetchItems(path);
      this.store(path, { items, expiresAt: Date.now() + TTL_MS });
      return items;
    } catch (error) {
      this.logger.warn(`FIPE indisponível em ${path}: ${String(error)}`);
      if (!stale) {
        throw new ServiceUnavailableException(
          'A lista de veículos está indisponível no momento',
        );
      }
      this.store(path, { ...stale, expiresAt: Date.now() + RETRY_MS });
      return stale.items;
    }
  }

  private async fetchItems(path: string): Promise<FipeItem[]> {
    const token = process.env.FIPE_TOKEN;
    const response = await fetch(`${FIPE_URL}/${path}`, {
      headers: token ? { 'X-Subscription-Token': token } : {},
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error('resposta inesperada');

    return (body as FipeItem[]).map(({ code, name }) => ({
      code: String(code),
      name: String(name).trim(),
    }));
  }

  private store(path: string, entry: CacheEntry) {
    this.cache.delete(path);
    this.cache.set(path, entry);
    if (this.cache.size > MAX_ENTRIES) {
      const [oldest] = this.cache.keys();
      this.cache.delete(oldest);
    }
  }
}
