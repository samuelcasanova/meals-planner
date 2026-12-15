export class SlotNotInWeekError extends Error {
  constructor(slot: string, week: string) {
    super(`Slot ${slot} is not in the week of ${week}`);
    this.name = 'SlotNotInWeekError';
  }
}
