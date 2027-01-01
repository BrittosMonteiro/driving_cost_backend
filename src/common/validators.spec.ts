import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { DrivingSessionDto } from '../driving-sessions/driving-sessions.dto';
import { isCalendarDate } from './validators';

describe('isCalendarDate', () => {
  it.each(['2026-1-5', '2026-01-05', '2024-2-29'])('aceita %s', (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each(['2023-2-29', '2026-13-1', 'abc', '', undefined, ['2026-1-5']])(
    'recusa %s',
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );
});

describe('DrivingSessionDto', () => {
  const valid = {
    initialOdometer: 100,
    finalOdometer: 150,
    startedAt: '2026-12-10T12:00:40.000Z',
    finishedAt: '2026-12-10T13:00:00.000Z',
    total: 5000,
  };
  const errorsOf = (changes: object) =>
    validateSync(
      plainToInstance(DrivingSessionDto, { ...valid, ...changes }),
    ).map((error) => error.property);

  it('aceita término no mesmo minuto do início', () => {
    expect(errorsOf({ finishedAt: '2026-12-10T12:00:00.000Z' })).toEqual([]);
  });

  it('recusa término antes do início', () => {
    expect(errorsOf({ finishedAt: '2026-12-10T11:59:00.000Z' })).toEqual([
      'finishedAt',
    ]);
  });

  it('recusa odômetro final menor que o inicial', () => {
    expect(errorsOf({ finalOdometer: 99 })).toEqual(['finalOdometer']);
  });
});
