export class WeekdayRequiredError extends Error {
  constructor() {
    super('A meal needs at least one weekday');
    this.name = 'WeekdayRequiredError';
  }
}
