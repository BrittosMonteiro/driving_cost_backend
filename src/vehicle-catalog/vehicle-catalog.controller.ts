import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CatalogBrandParams,
  CatalogModelParams,
  CatalogTypeParams,
} from './vehicle-catalog.dto';
import { VehicleCatalogService } from './vehicle-catalog.service';

/** Marcas, modelos e anos da Tabela FIPE, para preencher o cadastro. */
@UseGuards(JwtAuthGuard)
@Controller('vehicle-catalog/:type/brands')
export class VehicleCatalogController {
  constructor(private readonly catalogService: VehicleCatalogService) {}

  @Get()
  async getBrands(@Param() params: CatalogTypeParams) {
    return await this.catalogService.getBrands(params);
  }

  @Get(':brand/models')
  async getModels(@Param() params: CatalogBrandParams) {
    return await this.catalogService.getModels(params);
  }

  @Get(':brand/models/:model/years')
  async getYears(@Param() params: CatalogModelParams) {
    return await this.catalogService.getYears(params);
  }
}
