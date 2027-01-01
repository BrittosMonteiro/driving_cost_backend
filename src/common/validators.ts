import { registerDecorator, ValidationArguments } from 'class-validator';

/** Maior valor de uma coluna INTEGER do Postgres. */
export const MAX_INT = 2_147_483_647;

/** Data AAAA-M-D existente no calendário; o zero à esquerda é opcional. */
export function isCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string') return false;

  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return false;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function IsCalendarDate() {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isCalendarDate',
      target: target.constructor,
      propertyName,
      options: { message: `${propertyName} deve ser uma data AAAA-MM-DD` },
      validator: { validate: isCalendarDate },
    });
}

/** O campo não pode ser menor que `other`, depois de aplicar `toNumber`. */
export function IsNotBefore(
  other: string,
  message: string,
  toNumber: (value: unknown) => number = Number,
) {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isNotBefore',
      target: target.constructor,
      propertyName,
      options: { message },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const reference = (args.object as Record<string, unknown>)[other];
          return toNumber(value) >= toNumber(reference);
        },
      },
    });
}
