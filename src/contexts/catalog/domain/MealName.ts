import { MealNameRequiredError } from './MealNameRequiredError.ts';

export class MealName {
  readonly value: string;
  readonly key: string;

  private constructor(value: string) {
    this.value = value;
    this.key = value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }

  static from(raw: string): MealName {
    const tidied = raw.replace(/\s+/g, ' ').trim();
    if (tidied === '') throw new MealNameRequiredError();
    return new MealName(tidied);
  }
}
