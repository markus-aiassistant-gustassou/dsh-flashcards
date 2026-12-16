/** Helpers para carregar client.js nos testes com React e primitivos falsos. */

export function fakePrimitives() {
  const target = {
    IconSettingsOutlineRegular: () => null,
    IconSettingsOutlineMedium: () => null,
  };
  return new Proxy(target, {
    get(atual, prop) {
      if (prop in atual) return atual[prop];
      const fake = function FakePrimitive() { return null; };
      fake.displayName = String(prop);
      atual[prop] = fake;
      return fake;
    },
  });
}

export function fakeRequire(React, primitives = fakePrimitives()) {
  return (specifier) => {
    if (specifier === 'react') return React;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return primitives;
    throw new Error('modulo inesperado em client.js: ' + specifier);
  };
}
