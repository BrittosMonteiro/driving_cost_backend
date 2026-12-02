import { DrivingSessionTypeResponse } from '../driving-sessions/driving-sessions.types';
import { ExpenseTypeResponse } from '../expenses/expenses.types';

export const calcKilometers = (
  sessions: DrivingSessionTypeResponse[],
): number =>
  sessions.reduce(
    (total, session) =>
      total + (session.finalOdometer - session.initialOdometer),
    0,
  );

export const calcExpenses = (expenses: ExpenseTypeResponse[]): number =>
  expenses.reduce((total, expense) => total + expense.amount, 0);

export const calcEarnings = (sessions: DrivingSessionTypeResponse[]): number =>
  sessions.reduce((total, session) => total + session.total, 0);

export const calcEarningsPerKilometer = (
  earnings: number,
  kilometers: number,
): number => (kilometers > 0 ? Math.round(earnings / kilometers) : 0);
