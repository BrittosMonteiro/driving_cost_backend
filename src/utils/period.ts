import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';
import { DrivingSessionTypeResponse } from '../driving-sessions/driving-sessions.types';
import { ExpenseTypeResponse } from '../expenses/expenses.types';

const MONTH = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

type Result = {
  label: string;
  expense: number;
  earnings: number;
  profit?: number;
};

export function getPeriodStart(
  period: SessionPeriod,
  selectedDate: string,
  weekStart: number = 0,
) {
  const [y, m, d] = selectedDate.split('-').map(Number);
  const now = new Date(y, m - 1, d);

  switch (period) {
    case SessionPeriod.ALL:
      return { gte: new Date(0) };

    case SessionPeriod.DAY: {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      return {
        gte: today,
        lt: tomorrow,
      };
    }

    case SessionPeriod.WEEK: {
      const diff = (now.getDay() - weekStart + 7) % 7;
      const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - diff,
      );
      const end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 7,
      );

      return { gte: start, lt: end };
    }

    case SessionPeriod.MONTH:
      return {
        gte: new Date(now.getFullYear(), now.getMonth(), 1),
        lt: new Date(now.getFullYear(), now.getMonth() + 1, 1),
      };

    case SessionPeriod.YEAR:
      return {
        gte: new Date(now.getFullYear(), 0, 1),
        lt: new Date(now.getFullYear() + 1, 0, 1),
      };

    default:
      return { gte: new Date(0) };
  }
}

export function groupSummary(
  period: SessionPeriod,
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  weekStart: number = 0,
  selectedDate: string,
) {
  switch (period) {
    case SessionPeriod.ALL:
      return groupSummaryByAllTime(expenses, earnings);
    case SessionPeriod.DAY:
      return groupSummaryByDay(expenses, earnings, selectedDate);
    case SessionPeriod.WEEK:
      return groupSummaryByWeek(expenses, earnings, weekStart);
    case SessionPeriod.MONTH:
      return groupSummaryByMonth(expenses, earnings, selectedDate);
    case SessionPeriod.YEAR:
      return groupSummaryByYear(expenses, earnings, selectedDate);
    default:
      return groupSummaryByAllTime(expenses, earnings);
  }
}

/** Soma meses sem transbordar: 31/jan + 1 mês -> 28/fev (ou 29). */
export function addMonths(date: Date, months: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth() + months;
  const lastDay = new Date(year, month + 1, 0).getDate();

  return new Date(year, month, Math.min(date.getDate(), lastDay));
}

function groupSummaryByYear(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  selectedDate: string,
) {
  const result: Result[] = [];

  const year = Number(selectedDate.split('-')[0]);

  const totalEarnings = earnings
    .filter((e) => new Date(e.startedAt).getFullYear() === year)
    .reduce((acc, item) => acc + Number((item.total / 100).toFixed(2)), 0);
  const totalExpenses = expenses
    .filter((e) => new Date(e.createdAt).getFullYear() === year)
    .reduce((acc, item) => acc + Number((item.amount / 100).toFixed(2)), 0);
  const totalProfit = Number((totalEarnings - totalExpenses).toFixed(2));

  result.push({
    label: `${year}`,
    earnings: totalEarnings,
    expense: totalExpenses,
    profit: totalProfit,
  });

  return result;
}

function groupSummaryByMonth(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  selectedDate: string,
) {
  const [year, month] = selectedDate.split('-').map(Number);
  const last_day = new Date(year, month, 0).getDate();

  const result: Result[] = Array.from({ length: last_day }, (_, index) => ({
    label: (index + 1).toString(),
    earnings: 0,
    expense: 0,
    profit: 0,
  }));

  for (const item of expenses) {
    const key = new Date(item.createdAt).getDate();
    const existing = result.find((p) => p.label === key.toString());

    if (existing) {
      existing.expense += Number(Number(item.amount / 100).toFixed(2));
    }
  }

  for (const item of earnings) {
    const key = new Date(item.startedAt).getDate();
    const existing = result.find((p) => p.label === key.toString());

    if (existing) {
      existing.earnings += Number(Number(item.total / 100).toFixed(2));
    }
  }

  for (const item in result) {
    result[item] = {
      ...result[item],
      profit: Number((result[item].earnings - result[item].expense).toFixed(2)),
    };
  }

  return result;
}

function groupSummaryByWeek(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  weekStart: number, // 0 = domingo ... 6 = sábado
) {
  const labels = [
    ...WEEKDAYS.slice(weekStart),
    ...WEEKDAYS.slice(0, weekStart),
  ];

  const indexOf = (date: string | Date) =>
    (new Date(date).getDay() - weekStart + 7) % 7;

  const days = labels.map((label) => ({
    label,
    earningsCents: 0,
    expenseCents: 0,
  }));

  for (const item of expenses) {
    days[indexOf(item.createdAt)].expenseCents += item.amount;
  }

  for (const item of earnings) {
    days[indexOf(item.startedAt)].earningsCents += item.total;
  }

  return days.map(({ label, earningsCents, expenseCents }) => ({
    label,
    earnings: earningsCents / 100,
    expense: expenseCents / 100,
    profit: (earningsCents - expenseCents) / 100,
  }));
}

function groupSummaryByDay(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  selectedDate: string,
) {
  const result: Result[] = [];

  const [y, m, d] = selectedDate.split('-').map(Number);

  const totalEarnings = earnings
    .filter((e) => new Date(e.startedAt).getDate() === d)
    .reduce((acc, item) => acc + Number((item.total / 100).toFixed(2)), 0);

  const totalExpenses = expenses
    .filter((e) => new Date(e.createdAt).getDate() === d)
    .reduce((acc, item) => acc + Number((item.amount / 100).toFixed(2)), 0);

  const totalProfit = Number((totalEarnings - totalExpenses).toFixed(2));

  result.push({
    label: `hoje`,
    earnings: totalEarnings,
    expense: totalExpenses,
    profit: totalProfit,
  });

  return result;
}

function groupSummaryByAllTime(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
) {
  const result: Result[] = [];

  const totalEarnings = earnings.reduce(
    (acc, item) => acc + item.total / 100,
    0,
  );
  const totalExpenses = expenses.reduce(
    (acc, item) => acc + item.amount / 100,
    0,
  );
  const totalProfit = totalEarnings - totalExpenses;

  result.push({
    label: ``,
    earnings: Number(totalEarnings.toFixed(2)),
    expense: Number(totalExpenses.toFixed(2)),
    profit: Number(totalProfit.toFixed(2)),
  });

  return result;
}
