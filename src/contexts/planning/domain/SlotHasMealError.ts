export class SlotHasMealError extends Error {
  constructor(slot: string) {
    super(`Slot ${slot} already holds a meal`);
    this.name = 'SlotHasMealError';
  }
}
