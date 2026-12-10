export class MealId {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static from(value: string): MealId {
    return new MealId(value);
  }

  static generate(): MealId {
    return new MealId(crypto.randomUUID());
  }
}
