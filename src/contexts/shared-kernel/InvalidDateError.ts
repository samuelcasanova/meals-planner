export class InvalidDateError extends Error {
  constructor(value: string) {
    super(`"${value}" is not a date (YYYY-MM-DD)`);
    this.name = 'InvalidDateError';
  }
}
