import { IsIn, Matches } from 'class-validator';

export const CATALOG_TYPES = ['cars', 'motorcycles'] as const;

const CODE = /^\d{1,6}$/;

export class CatalogTypeParams {
  @IsIn(CATALOG_TYPES)
  type!: (typeof CATALOG_TYPES)[number];
}

export class CatalogBrandParams extends CatalogTypeParams {
  @Matches(CODE)
  brand!: string;
}

export class CatalogModelParams extends CatalogBrandParams {
  @Matches(CODE)
  model!: string;
}
