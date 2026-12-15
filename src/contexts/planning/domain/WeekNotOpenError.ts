export class WeekNotOpenError extends Error {
  constructor(week: string) {
    super(`The week of ${week} is not open`);
    this.name = 'WeekNotOpenError';
  }
}
