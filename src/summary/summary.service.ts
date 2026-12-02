import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';
import { getPeriodStart, groupSummary } from '../utils/period';
import { centsToReais } from '../utils/currency';
import {
  calcEarnings,
  calcEarningsPerKilometer,
  calcExpenses,
  calcKilometers,
} from './summary.calculations';

@Injectable()
export class SummaryService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, period: SessionPeriod) {
    const userPreferences = await this.prisma.driver.findUnique({
      where: { id: userId },
      select: { preferredWeekdayStart: true },
    });

    const WEEKDAY_START = userPreferences?.preferredWeekdayStart || 0;

    const periodStart = getPeriodStart(period); // calculado uma vez só

    const [sessions, expenses] = await this.prisma.$transaction([
      this.prisma.drivingSession.findMany({
        where: { driverId: userId, startedAt: { gte: periodStart } },
        orderBy: { startedAt: 'desc' },
        omit: { driverId: true, updatedAt: true },
      }),
      this.prisma.expense.findMany({
        where: { driverId: userId, createdAt: { gte: periodStart } },
        orderBy: { createdAt: 'desc' },
        omit: { driverId: true, updatedAt: true },
      }),
    ]);

    console.log(sessions, expenses);

    const totalKilometers = Number(calcKilometers(sessions).toFixed(2));
    const totalEarnings = Number(calcEarnings(sessions).toFixed(2));
    const totalExpenses = Number(calcExpenses(expenses).toFixed(2));

    return {
      data: {
        sessionsTotal: sessions.length,
        totalKilometers,
        totalEarnings: centsToReais(totalEarnings),
        totalEarningsPerKilometer: centsToReais(
          calcEarningsPerKilometer(totalEarnings, totalKilometers),
        ),
        totalExpenses: centsToReais(totalExpenses),
        totalProfit: centsToReais(totalEarnings - totalExpenses),
        chartData: groupSummary(period, expenses, sessions),
      },
    };
  }
}
