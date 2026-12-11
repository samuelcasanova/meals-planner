import type { MealErrorCode } from '../../contracts/meals.ts';

export class MealRejectedError extends Error {
  readonly code: MealErrorCode | undefined;

  constructor(code?: MealErrorCode) {
    super(`The meal was rejected: ${code ?? 'unknown reason'}`);
    this.name = 'MealRejectedError';
    this.code = code;
  }
}
