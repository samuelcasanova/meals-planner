export class SlotHasNoMealError extends Error {
  constructor(slot: string) {
    super(`Slot ${slot} has no meal`);
    this.name = 'SlotHasNoMealError';
  }
}
