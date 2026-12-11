export class InvalidPlacementError extends Error {
  constructor(reason: string) {
    super(`Invalid placement: ${reason}`);
    this.name = 'InvalidPlacementError';
  }
}
