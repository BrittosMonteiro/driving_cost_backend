import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ExpensesDto, ListQueryDto } from './expenses.dto';
import { ExpensesService } from './expenses.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@CurrentUser() user: { id: string }, @Body() dto: ExpensesDto) {
    return await this.expensesService.createExpenseService(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getExpensesList(
    @CurrentUser() user: { id: string },
    @Query() { selectedDate, limit, page, period }: ListQueryDto,
  ) {
    return await this.expensesService.getExpensesListService(user.id, {
      selectedDate,
      limit,
      page,
      period,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('byId/:id')
  async getExpenseById(
    @CurrentUser() user: { id: string },
    @Param('id') expenseId: string,
  ) {
    return await this.expensesService.getExpenseByIdService(user.id, expenseId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async deleteExpense(
    @CurrentUser() user: { id: string },
    @Param('id') expenseId: string,
  ) {
    return await this.expensesService.deleteExpenseService(user.id, expenseId);
  }
}
