import { MealNameRequiredError } from './MealNameRequiredError.ts';
import { nameKey, tidyName } from './names.ts';

export class MealName {
  readonly value: string;
  readonly key: string;

  private constructor(value: string) {
    this.value = value;
    this.key = nameKey(value);
  }

  static from(raw: string): MealName {
    const tidied = tidyName(raw);
    if (tidied === '') throw new MealNameRequiredError();
    return new MealName(tidied);
  }
}
