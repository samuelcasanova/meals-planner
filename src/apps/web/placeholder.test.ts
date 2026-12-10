import { expect, it } from 'vitest';

it('runs with a DOM', () => {
  expect('document' in globalThis).toBe(true);
});
