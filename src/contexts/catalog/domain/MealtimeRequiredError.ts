export class MealtimeRequiredError extends Error {
  constructor() {
    super('A meal needs at least one mealtime');
    this.name = 'MealtimeRequiredError';
  }
}
