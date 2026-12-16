export class FixedSlotTakenError extends Error {
  constructor(mealName: string) {
    super(`"${mealName}" is already fixed to that slot`);
    this.name = 'FixedSlotTakenError';
  }
}
