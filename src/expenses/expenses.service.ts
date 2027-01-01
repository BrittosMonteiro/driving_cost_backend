import { Injectable, NotFoundException } from '@nestjs/common';
import { ExpensesDto, ListQueryDto, UpdateExpenseDto } from './expenses.dto';
import { PrismaService } from '../prisma/prisma.service';
import { splitCents } from '../utils/currency';
import { addMonths, getPeriodStart } from '../utils/period';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async createExpenseService(driverId: string, dto: ExpensesDto) {
    const { installments, ...data } = dto;
    const date = new Date(data.createdAt);

    const amounts = splitCents(data.amount, installments);

    const installmentsList = amounts.map((amount, i) => ({
      ...data,
      description: data.description ?? '',
      driverId,
      amount,
      installments,
      currentInstallment: i + 1,
      createdAt: addMonths(date, i),
    }));

    const expense = await this.prisma.expense.createManyAndReturn({
      data: installmentsList,
    });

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

    if (!expense) throw new NotFoundException('Despesa não encontrada');

    return { data: expense };
  }

  async updateExpenseService(
    userId: string,
    expenseId: string,
    dto: UpdateExpenseDto,
  ) {
    const { category, amount, description, createdAt } = dto;

    const expense = await this.prisma.expense.update({
      where: { id: expenseId, AND: { driverId: userId } },
      data: {
        category,
        amount,
        description: description ?? undefined, // ausente: mantém a atual
        createdAt: new Date(createdAt),
      },
      omit: { driverId: true },
    });

    return { data: expense, message: 'Expense updated successfully' };
  }

  async deleteExpenseService(userId: string, expenseId: string) {
    const expense = await this.prisma.expense.delete({
      where: { id: expenseId, AND: { driverId: userId } },
    });

    return { data: expense, message: 'Expense deleted successfully' };
  }
}
