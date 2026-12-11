import { IngredientNameRequiredError } from './IngredientNameRequiredError.ts';
import { nameKey, tidyName } from './names.ts';

export class IngredientName {
  readonly value: string;
  readonly key: string;

  private constructor(value: string) {
    this.value = value;
    this.key = nameKey(value);
  }

  static from(raw: string): IngredientName {
    const tidied = tidyName(raw);
    if (tidied === '') throw new IngredientNameRequiredError();
    return new IngredientName(tidied);
  }
}
