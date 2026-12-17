/** Acessos verificados usados pelos testes para satisfazer a tipagem estrita. */
import assert from 'node:assert';

export function valorDe<V>(mapa: Record<string, V>, chave: string): V {
  const valor = mapa[chave];
  assert.ok(valor !== undefined, 'chave ausente: ' + chave);
  return valor;
}

export function itemDe<T>(lista: readonly T[], indice: number): T {
  const valor = lista[indice];
  assert.ok(valor !== undefined, 'indice ausente: ' + indice);
  return valor;
}
