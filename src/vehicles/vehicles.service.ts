import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VehicleDto } from './vehicles.dto';

const privateFields = { driverId: true, primaryAt: true } as const;

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: VehicleDto) {
    const vehicle = await this.prisma.vehicle.create({
      data: { ...dto, driverId: userId },
      omit: privateFields,
    });

    return { data: vehicle, message: 'Vehicle created successfully' };
  }

  /**
   * O principal vem primeiro: o marcado por último ou, sem nenhum marcado, o
   * mais antigo. Assim sempre há um só, mesmo depois de uma exclusão.
   */
  async getList(userId: string) {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { driverId: userId },
      orderBy: [
        { primaryAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'asc' },
      ],
      omit: privateFields,
    });

    return {
      data: vehicles.map((vehicle, index) => ({
        ...vehicle,
        isPrimary: index === 0,
      })),
    };
  }

  async update(userId: string, vehicleId: string, dto: VehicleDto) {
    const vehicle = await this.prisma.vehicle.update({
      where: { id: vehicleId, driverId: userId },
      data: dto,
      omit: privateFields,
    });

    return { data: vehicle, message: 'Vehicle updated successfully' };
  }

  async setPrimary(userId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.update({
      where: { id: vehicleId, driverId: userId },
      data: { primaryAt: new Date() },
      omit: privateFields,
    });

    return { data: vehicle, message: 'Primary vehicle updated successfully' };
  }

  async delete(userId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.delete({
      where: { id: vehicleId, driverId: userId },
      omit: privateFields,
    });

    return { data: vehicle, message: 'Vehicle deleted successfully' };
  }
}
