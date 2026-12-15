export class MenuAlreadyConfirmedError extends Error {
  constructor(week: string) {
    super(`The menu of the week of ${week} is already confirmed`);
    this.name = 'MenuAlreadyConfirmedError';
  }
}
