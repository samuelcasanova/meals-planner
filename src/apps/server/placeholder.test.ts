import { expect, it } from 'vitest';

it('runs without a DOM', () => {
  expect('document' in globalThis).toBe(false);
});
