const scenarioHeading = /^#### Scenario: (.+?)\s*$/gm;

function scenarioNames(specs: string[]): string[] {
  return specs.flatMap((spec) => [...spec.matchAll(scenarioHeading)].map(([, name]) => name!));
}

export function repeatedScenarios(specs: string[]): string[] {
  const names = scenarioNames(specs);
  return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))];
}

export function scenariosWithoutTest(specs: string[], tests: string[]): string[] {
  return scenarioNames(specs).filter(
    (name) => !tests.some((test) => test.includes(`'${name}'`) || test.includes(`"${name}"`)),
  );
}
