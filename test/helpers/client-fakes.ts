/** Helpers para carregar dist/client.js nos testes com React e primitivos falsos. */

export function fakePrimitives(): Record<PropertyKey, unknown> {
  const target: Record<PropertyKey, unknown> = {
    IconSettingsOutlineRegular: () => null,
    IconSettingsOutlineMedium: () => null,
  };
  return new Proxy(target, {
    get(atual, prop) {
      if (prop in atual) return atual[prop];
      const fake = function FakePrimitive() { return null; };
      Object.defineProperty(fake, 'displayName', { value: String(prop) });
      atual[prop] = fake;
      return fake;
    },
  });
}

export function fakeRequire(React: unknown, primitives: unknown = fakePrimitives()): (specifier: string) => unknown {
  return (specifier: string) => {
    if (specifier === 'react') return React;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return primitives;
    throw new Error('modulo inesperado em dist/client.js: ' + specifier);
  };
}
