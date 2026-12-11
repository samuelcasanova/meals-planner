import type { IngredientErrorCode } from '../../contracts/ingredients.ts';

export class IngredientRejectedError extends Error {
  readonly code: IngredientErrorCode | undefined;

  constructor(code?: IngredientErrorCode) {
    super(`The ingredient was rejected: ${code ?? 'unknown reason'}`);
    this.name = 'IngredientRejectedError';
    this.code = code;
  }
}
