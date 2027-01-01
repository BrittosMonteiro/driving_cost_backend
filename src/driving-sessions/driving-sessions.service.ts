import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DrivingSessionDto,
  ListSessionsQueryDto,
} from './driving-sessions.dto';
import { PrismaService } from '../prisma/prisma.service';
import { getPeriodStart } from '../utils/period';

@Injectable()
export class DrivingSessionsService {
  constructor(private readonly prisma: PrismaService) {}
  async create(userId: string, dto: DrivingSessionDto) {
    const session = await this.prisma.drivingSession.create({
      data: { driverId: userId, ...dto },
    });

    return { data: session, message: 'Session created successfully' };
  }

  async getSessionsList(userId: string, query: ListSessionsQueryDto) {
    const { page, limit, period, selectedDate } = query;

    const userPreferences = await this.prisma.driver.findUnique({
      where: { id: userId },
      select: { preferredWeekdayStart: true },
    });

    const WEEKDAY_START = userPreferences?.preferredWeekdayStart || 0;

    const where = {
      driverId: userId,
      ...(period && {
        startedAt: getPeriodStart(period, selectedDate, WEEKDAY_START),
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.drivingSession.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.drivingSession.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSessionById(userId: string, sessionId: string) {
    const session = await this.prisma.drivingSession.findUnique({
      where: { id: sessionId, AND: { driverId: userId } },
      omit: { driverId: true },
    });

    if (!session) throw new NotFoundException('Sessão não encontrada');

    return { data: session };
  }

  async updateSession(
    userId: string,
    sessionId: string,
    dto: DrivingSessionDto,
  ) {
    const { initialOdometer, finalOdometer, startedAt, finishedAt, total } =
      dto;

    const session = await this.prisma.drivingSession.update({
      where: { id: sessionId, AND: { driverId: userId } },
      data: { initialOdometer, finalOdometer, startedAt, finishedAt, total },
      omit: { driverId: true },
    });

    return { data: session, message: 'Session updated successfully' };
  }

  async deleteSession(userId: string, sessionId: string) {
    const session = await this.prisma.drivingSession.delete({
      where: { id: sessionId, AND: { driverId: userId } },
    });

    return { data: session, message: 'Session deleted successfully' };
  }
}
