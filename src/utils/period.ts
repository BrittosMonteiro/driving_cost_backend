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
  weekStart: number = 0,
): Date {
  const now = new Date();
  switch (period) {
    case SessionPeriod.ALL:
      return new Date(0);
    case SessionPeriod.DAY:
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case SessionPeriod.WEEK:
      const diff = (now.getDay() - weekStart + 7) % 7;
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    case SessionPeriod.MONTH:
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case SessionPeriod.YEAR:
      return new Date(now.getFullYear(), 0, 1);
  }
}

export function groupSummary(
  period: SessionPeriod,
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
  weekStart: number = 0,
) {
  switch (period) {
    case SessionPeriod.ALL:
      return groupSummaryByAllTime(expenses, earnings);
    case SessionPeriod.DAY:
      return groupSummaryByDay(expenses, earnings);
    case SessionPeriod.WEEK:
      return groupSummaryByWeek(expenses, earnings, weekStart);
    case SessionPeriod.MONTH:
      return groupSummaryByMonth(expenses, earnings);
    case SessionPeriod.YEAR:
      return groupSummaryByYear(expenses, earnings);
    default:
      return groupSummaryByAllTime(expenses, earnings);
  }
}

function groupSummaryByYear(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
) {
  const result: Result[] = [];

  const currentYear = new Date().getFullYear();

  const totalEarnings = earnings
    .filter((e) => new Date(e.startedAt).getFullYear() === currentYear)
    .reduce((acc, item) => acc + Number((item.total / 100).toFixed(2)), 0);
  const totalExpenses = expenses
    .filter((e) => new Date(e.createdAt).getFullYear() === currentYear)
    .reduce((acc, item) => acc + Number((item.amount / 100).toFixed(2)), 0);
  const totalProfit = Number((totalEarnings - totalExpenses).toFixed(2));

  result.push({
    label: `${currentYear}`,
    earnings: totalEarnings,
    expense: totalExpenses,
    profit: totalProfit,
  });

  return result;
}

function groupSummaryByMonth(
  expenses: ExpenseTypeResponse[],
  earnings: DrivingSessionTypeResponse[],
) {
  const result: Result[] = [];

  for (let month of MONTH) {
    result.push({ label: month, earnings: 0, expense: 0, profit: 0 });
  }

  for (const item of expenses) {
    const key = MONTH[new Date(item.createdAt).getMonth()];
    const existing = result.find((p) => p.label === key);

    if (existing) {
      existing.expense += Number(Number(item.amount / 100).toFixed(2));
    }
  }

  for (const item of earnings) {
    const key = MONTH[new Date(item.startedAt).getMonth()];
    const existing = result.find((p) => p.label === key);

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
) {
  const result: Result[] = [];

  const today = new Date().getDate();
  const totalEarnings = earnings
    .filter((e) => new Date(e.startedAt).getDate() === today)
    .reduce((acc, item) => acc + Number((item.total / 100).toFixed(2)), 0);

  const totalExpenses = expenses
    .filter((e) => new Date(e.createdAt).getDate() === today)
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
