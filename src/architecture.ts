import { posix } from 'node:path';

const importSpecifier = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g;
const contextPath = /^src\/contexts\/([^/]+)(?:\/([^/]+))?/;

export function forbiddenImports(file: string, source: string): string[] {
  const [, context, layer] = contextPath.exec(file) ?? [];
  const isCore = layer === 'domain' || context === 'shared-kernel';

  return [...source.matchAll(importSpecifier)]
    .map(([, specifier]) => specifier!)
    .filter((specifier) => {
      if (!specifier.startsWith('.')) return isCore;

      const target = posix.join(posix.dirname(file), specifier);
      const [, targetContext, targetLayer] = contextPath.exec(target) ?? [];

      if (targetContext === 'shared-kernel') return false;
      if (isCore) return targetContext !== context || targetLayer !== 'domain';
      return targetContext !== undefined && targetContext !== context && targetLayer !== 'application';
    });
}
