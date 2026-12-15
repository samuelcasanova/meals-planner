import { globSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { repeatedScenarios, scenariosWithoutTest } from './scenarios.ts';

const spec = (...names: string[]) =>
  names.map((name) => `#### Scenario: ${name}\n- **WHEN** it runs\n- **THEN** it works\n`).join('\n');

describe('scenariosWithoutTest', () => {
  it.each([
    ['a test title', "it('Empty name', () => {});"],
    ['the label of an it.each row', "it.each([['Empty name', '  ']])('%s', () => {});"],
  ])('accepts a scenario named in %s', (_, source) => {
    expect(scenariosWithoutTest([spec('Empty name')], [source])).toEqual([]);
  });

  it('accepts a name with an apostrophe', () => {
    const source = `it("Rename to another meal's name", () => {});`;

    expect(scenariosWithoutTest([spec("Rename to another meal's name")], [source])).toEqual([]);
  });

  it('looks in every test file', () => {
    expect(scenariosWithoutTest([spec('Empty name')], ['', "it('Empty name', () => {});"])).toEqual([]);
  });

  it('reports scenarios of every spec that no test names exactly', () => {
    const tests = ["it('Empty name is rejected', () => {});", "it('empty catalog', () => {});"];

    expect(scenariosWithoutTest([spec('Empty name'), spec('Empty catalog')], tests)).toEqual([
      'Empty name',
      'Empty catalog',
    ]);
  });
});

describe('repeatedScenarios', () => {
  it('reports each name used more than once, across specs, once', () => {
    const specs = [spec('Spaces tidied', 'Empty name'), spec('Spaces tidied', 'Spaces tidied')];

    expect(repeatedScenarios(specs)).toEqual(['Spaces tidied']);
  });
});

const contextsWithSpecs = readdirSync('docs/specs', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe.each(contextsWithSpecs)('the %s scenarios', (context) => {
  const read = (pattern: string) => globSync(pattern).map((file) => readFileSync(file, 'utf8'));
  const specs = read(`docs/specs/${context}/**/spec.md`);

  it('are found', () => {
    expect(specs).not.toEqual([]);
  });

  it('have different names', () => {
    expect(repeatedScenarios(specs)).toEqual([]);
  });

  it('each have a test with their exact name', () => {
    expect(scenariosWithoutTest(specs, read(`src/contexts/${context}/{domain,application}/**/*.test.ts`))).toEqual([]);
  });
});
