import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { VehicleDto } from './vehicles.dto';
import { VehiclesService } from './vehicles.service';

@UseGuards(JwtAuthGuard)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  async create(@CurrentUser() user: { id: string }, @Body() dto: VehicleDto) {
    return await this.vehiclesService.create(user.id, dto);
  }

  @Get()
  async getList(@CurrentUser() user: { id: string }) {
    return await this.vehiclesService.getList(user.id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: { id: string },
    @Param('id') vehicleId: string,
    @Body() dto: VehicleDto,
  ) {
    return await this.vehiclesService.update(user.id, vehicleId, dto);
  }

  @Patch(':id/primary')
  async setPrimary(
    @CurrentUser() user: { id: string },
    @Param('id') vehicleId: string,
  ) {
    return await this.vehiclesService.setPrimary(user.id, vehicleId);
  }

  @Delete(':id')
  async delete(
    @CurrentUser() user: { id: string },
    @Param('id') vehicleId: string,
  ) {
    return await this.vehiclesService.delete(user.id, vehicleId);
  }
}
