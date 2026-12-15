export class InvalidWeekMenuError extends Error {
  constructor(reason: string) {
    super(`Invalid week menu: ${reason}`);
    this.name = 'InvalidWeekMenuError';
  }
}
