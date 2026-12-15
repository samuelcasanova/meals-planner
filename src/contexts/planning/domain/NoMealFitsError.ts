export class NoMealFitsError extends Error {
  constructor(slot: string) {
    super(`No meal fits slot ${slot}`);
    this.name = 'NoMealFitsError';
  }
}
