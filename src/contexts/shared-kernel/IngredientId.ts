export class IngredientId {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static from(value: string): IngredientId {
    return new IngredientId(value);
  }

  static generate(): IngredientId {
    return new IngredientId(crypto.randomUUID());
  }
}
