export class MoveToSameSlotError extends Error {
  constructor(slot: string) {
    super(`Slot ${slot} cannot be moved to itself`);
    this.name = 'MoveToSameSlotError';
  }
}
