export class FixedMealNeedsOneSlotError extends Error {
  constructor() {
    super('A fixed meal needs exactly one weekday and one mealtime');
    this.name = 'FixedMealNeedsOneSlotError';
  }
}
