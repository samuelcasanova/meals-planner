export class WeekNotNextError extends Error {
  constructor(week: string) {
    super(`Only the next week can be generated, not the week of ${week}`);
    this.name = 'WeekNotNextError';
  }
}
