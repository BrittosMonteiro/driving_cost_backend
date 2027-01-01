import 'reflect-metadata';
import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';
import { splitCents } from './currency';
import { addMonths, groupSummary } from './period';

type Expenses = Parameters<typeof groupSummary>[1];
type Earnings = Parameters<typeof groupSummary>[2];

const expenseOn = (date: Date, amount: number) =>
  [{ createdAt: date, amount }] as unknown as Expenses;
const earningOn = (date: Date, total: number) =>
  [{ startedAt: date, total }] as unknown as Earnings;

describe('groupSummary', () => {
  it('usa o ano selecionado, não o atual', () => {
    const date = new Date(2020, 5, 10, 12);

    expect(
      groupSummary(
        SessionPeriod.YEAR,
        expenseOn(date, 1000),
        earningOn(date, 5000),
        0,
        '2020-6-10',
      ),
    ).toEqual([{ label: '2020', earnings: 50, expense: 10, profit: 40 }]);
  });

  it.each([
    ['2023-2-1', 28],
    ['2024-2-1', 29],
    ['2024-1-1', 31],
  ])('usa os dias do mês selecionado (%s)', (selectedDate, days) => {
    const [year, month] = selectedDate.split('-').map(Number);
    const lastDay = new Date(year, month - 1, days, 12);

    const result = groupSummary(
      SessionPeriod.MONTH,
      [],
      earningOn(lastDay, 5000),
      0,
      selectedDate,
    );

    expect(result).toHaveLength(days);
    expect(result[days - 1].earnings).toBe(50);
  });
});

describe('parcelas', () => {
  it('divide em centavos inteiros sem perder valor', () => {
    expect(splitCents(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitCents(1250, 1)).toEqual([1250]);
  });

  it('não pula meses curtos', () => {
    const start = new Date(2023, 0, 31);

    expect(addMonths(start, 1)).toEqual(new Date(2023, 1, 28));
    expect(addMonths(start, 2)).toEqual(new Date(2023, 2, 31));
    expect(addMonths(start, 12)).toEqual(new Date(2024, 0, 31));
  });

  it('mantém a hora em todas as parcelas', () => {
    const start = new Date(2023, 0, 31, 17, 45, 30);

    expect(addMonths(start, 0)).toEqual(start);
    expect(addMonths(start, 1)).toEqual(new Date(2023, 1, 28, 17, 45, 30));
  });
});
