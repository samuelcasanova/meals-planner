export class InvalidWeekError extends Error {
  constructor(value: string) {
    super(`"${value}" is not the Monday of a week (YYYY-MM-DD)`);
    this.name = 'InvalidWeekError';
  }
}
