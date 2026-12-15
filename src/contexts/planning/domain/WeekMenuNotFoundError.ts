export class WeekMenuNotFoundError extends Error {
  constructor(week: string) {
    super(`The week of ${week} has no menu`);
    this.name = 'WeekMenuNotFoundError';
  }
}
