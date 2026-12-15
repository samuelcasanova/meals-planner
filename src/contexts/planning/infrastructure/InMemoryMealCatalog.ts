import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';

const keyOf = (name: string): string => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export class InMemoryMealCatalog implements MealCatalog {
  private readonly entries: readonly CatalogEntry[];

  constructor(entries: readonly CatalogEntry[] = []) {
    this.entries = entries;
  }

  async all(): Promise<CatalogEntry[]> {
    return [...this.entries];
  }

  async search(text: string): Promise<CatalogEntry[]> {
    const wanted = keyOf(text.trim());
    return this.entries
      .filter(({ name }) => keyOf(name).includes(wanted))
      .sort((one, other) => keyOf(one.name).localeCompare(keyOf(other.name), 'es'));
  }
}
