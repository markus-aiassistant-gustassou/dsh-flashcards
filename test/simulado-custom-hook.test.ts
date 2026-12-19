import { test } from 'node:test';
import assert from 'node:assert';
import { prepararSimuladoCustom, SIMULADO_A, SIMULADO_B } from './helpers/simulado-hook.ts';

test('a resposta errada é registrada uma vez e o aviso só aparece quando entra', async () => {
  const ctx = await prepararSimuladoCustom(SIMULADO_A);
  try {
    let estado = await ctx.harness.settle();
    assert.equal(estado.simulado?.id, 'sim-a');
    ctx.harness.act((valor) => valor.alternar());
    estado = await ctx.harness.settle();
    assert.equal(estado.aberto, true);

    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.deepEqual(ctx.chamadas, [{ id: 'sim-a', indice: 0 }]);
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.render();
    assert.equal(ctx.chamadas.length, 1, 'nova renderização não pode reenviar');
    ctx.harness.act((valor) => valor.fechar());
    ctx.harness.act((valor) => valor.alternar());
    estado = await ctx.harness.settle();
    assert.equal(estado.aberto, true);
    assert.equal(ctx.chamadas.length, 1, 'fechar e abrir não pode reenviar');
  } finally {
    ctx.restaurar();
  }
});

test('acerto, tentar de novo e trocar de simulado seguem a resposta confirmada', async () => {
  const ctx = await prepararSimuladoCustom(SIMULADO_A);
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();

    ctx.harness.act((valor) => valor.selecionar(2));
    ctx.harness.act((valor) => valor.confirmar());
    let estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 0, 'acerto não pode registrar');
    assert.equal(estado.avisoRevisao, false);

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 1);
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.act((valor) => valor.refazer());
    estado = await ctx.harness.settle();
    assert.equal(estado.avisoRevisao, false);
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 2, 'tentar de novo deve processar o novo erro');
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.mudarRetorno(false);
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 3);
    assert.equal(estado.avisoRevisao, false, 'inclusão ignorada não pode avisar');

    ctx.mudarSimulado(SIMULADO_B);
    ctx.harness.act((valor) => valor.recarregar());
    estado = await ctx.harness.settle();
    assert.equal(estado.simulado?.id, 'sim-b');
    assert.equal(ctx.chamadas.length, 3, 'trocar de simulado não reprocessa o antigo');
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.deepEqual(ctx.chamadas[3], { id: 'sim-b', indice: 0 });
    assert.equal(ctx.chamadas.length, 4);
  } finally {
    ctx.restaurar();
  }
});

