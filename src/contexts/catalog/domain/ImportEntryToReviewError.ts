export class ImportEntryToReviewError extends Error {
  constructor(names: readonly string[]) {
    super(`These entries are still marked for review: ${names.join(', ')}`);
    this.name = 'ImportEntryToReviewError';
  }
}
