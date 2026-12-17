import { BadRequestException, Injectable } from '@nestjs/common';
import { ExpensesDto, ListQueryDto } from './expenses.dto';
import { PrismaService } from '../prisma/prisma.service';
import { getPeriodStart } from '../utils/period';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async createExpenseService(driverId: string, dto: ExpensesDto) {
    const { installments = 1, ...data } = dto;
    const date = new Date(data.createdAt);

    const installmentsList = Array.from({ length: installments }, (_, i) => ({
      ...data,
      driverId,
      amount: data.amount / installments,
      installments,
      currentInstallment: i + 1,
      createdAt: new Date(
        date.getFullYear(),
        date.getMonth() + i,
        date.getDate(),
      ),
    }));

    const expense = await this.prisma.expense.createManyAndReturn({
      data: installmentsList,
    });

    if (!expense) {
      throw new BadRequestException('Could not create expense');
    }

    return { data: expense, message: 'Expense created successfully' };
  }

  async getExpensesListService(userId: string, query: ListQueryDto) {
    const { page, limit, period, selectedDate } = query;

    const userPreferences = await this.prisma.driver.findUnique({
      where: { id: userId },
      select: { preferredWeekdayStart: true },
    });

    const WEEKDAY_START = userPreferences?.preferredWeekdayStart || 0;

    const where = {
      driverId: userId,
      ...(period && {
        createdAt: getPeriodStart(period, selectedDate, WEEKDAY_START),
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.expense.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        omit: { driverId: true, updatedAt: true },
      }),
      this.prisma.expense.count({ where }),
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

  async getExpenseByIdService(userId: string, expenseId: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id: expenseId, AND: { driverId: userId } },
      omit: { driverId: true },
    });

    return { data: expense };
  }

  async deleteExpenseService(userId: string, expenseId: string) {
    const expense = await this.prisma.expense.delete({
      where: { id: expenseId, AND: { driverId: userId } },
    });

    if (!expense) {
      throw new BadRequestException('Could not delete expense');
    }

    return { data: expense, message: 'Expense deleted successfully' };
  }
}
