import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { forbiddenImports } from './architecture.ts';

const domainFile = 'src/contexts/catalog/domain/Meal.ts';

describe('forbiddenImports', () => {
  it.each(["import { x } from './MealName.ts';", "import type { MealId } from '../../shared-kernel/MealId.ts';"])(
    'lets the domain use %s',
    (source) => {
      expect(forbiddenImports(domainFile, source)).toEqual([]);
    },
  );

  it.each([
    ['import Fastify from "fastify";', 'fastify'],
    ["import { Database } from 'node:sqlite';", 'node:sqlite'],
    ["import {\n  x,\n} from '../infrastructure/x.ts';", '../infrastructure/x.ts'],
    ["export * from '../application/AddMeal.ts';", '../application/AddMeal.ts'],
    ["import '../../planning/domain/Week.ts';", '../../planning/domain/Week.ts'],
    ["const z = await import('zod');", 'zod'],
  ])('rejects %s in the domain', (source, specifier) => {
    expect(forbiddenImports(domainFile, source)).toEqual([specifier]);
  });

  it('keeps the shared kernel independent of every context', () => {
    const source = "import { Meal } from '../catalog/domain/Meal.ts';";

    expect(forbiddenImports('src/contexts/shared-kernel/MealId.ts', source)).toHaveLength(1);
  });

  it("lets a context use another context's application API only", () => {
    const file = 'src/contexts/planning/infrastructure/CatalogMeals.ts';

    expect(forbiddenImports(file, "import '../../catalog/application/ListMeals.ts';")).toEqual([]);
    expect(forbiddenImports(file, "import '../../catalog/domain/Meal.ts';")).toHaveLength(1);
    expect(forbiddenImports(file, "import '../../catalog/infrastructure/x.ts';")).toHaveLength(1);
  });
});

describe('the source tree', () => {
  it('respects the context and layer boundaries', () => {
    const violations = globSync('src/contexts/**/*.{ts,tsx}')
      .filter((file) => !file.includes('.test.'))
      .flatMap((file) =>
        forbiddenImports(file, readFileSync(file, 'utf8')).map((specifier) => `${file}: ${specifier}`),
      );

    expect(violations).toEqual([]);
  });
});
