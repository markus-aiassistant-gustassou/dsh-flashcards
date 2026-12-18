import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar, montarTudo } from './helpers/render-panel.ts';
import { acharHtml, acharProps, texto } from './helpers/render-tree.ts';

const TEMA_ANALISE = 'analise-combinatoria-principio-multiplicativo';
const ID_IMAGEM = 'a'.repeat(64);

function estadoComMatematica() {
  return {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'Quanto é $x^2$?',
        resposta: 'É $4$.',
        dica: 'Pense em $x \\cdot x$.',
        dica2: '',
        at: 't1',
      },
    },
  };
}

test('com KaTeX, a fórmula vira HTML renderizado', () => {
  const katexFalso = {
    renderToString: (expr: string, opts?: { displayMode?: boolean }) => '<span class="katex-fake">' + expr + (opts && opts.displayMode ? '!' : '') + '</span>',
  };
  const { arvore } = montarTudo(estadoComMatematica(), {
    base: { revealed: true },
    display: { katex: katexFalso },
  });
  const htmls = acharHtml(arvore);
  assert.ok(htmls.some((html) => html.includes('x^2')), 'a fórmula da pergunta deveria ser renderizada');
  assert.ok(htmls.some((html) => html.includes('4')), 'a resposta também deveria renderizar');
});

test('sem KaTeX, a fórmula continua legível no texto cru', () => {
  const textoRender = texto(montar(estadoComMatematica()));
  assert.match(textoRender, /\$x\^2\$/);
});

test('a imagem do cartão é passada para o componente', () => {
  const id = ID_IMAGEM;
  const estado = {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'p', resposta: 'r', dica: '', dica2: '',
        imagem: { id, mediaType: 'image/png', width: 10, height: 10, alt: 'estrutura' },
        at: 't1',
      },
    },
  };
  const { arvore } = montarTudo(estado);
  const imagens = acharProps(arvore, 'src')
    .filter((src): src is string => typeof src === 'string' && src.includes(id));
  assert.equal(imagens.length, 1);
  const alts = acharProps(arvore, 'alt').filter((alt) => alt === 'estrutura');
  assert.equal(alts.length, 1);
});

test('o formulário de criação mostra o campo de imagem', () => {
  const vazio = texto(montar(estadoVazio, { base: { showForm: true } }));
  assert.match(vazio, /Imagem \(opcional\)/);
  assert.match(vazio, /Escolher imagem/);
  const comImagem = {
    materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '',
    alternativas: ['', ''], correta: 0,
    imagem: { id: ID_IMAGEM, mediaType: 'image/png', width: 1, height: 1, alt: '' },
  };
  const preenchido = texto(montar(estadoVazio, { base: { showForm: true, draft: comImagem } }));
  assert.match(preenchido, /Remover imagem/);
  const srcs = acharProps(montar(estadoVazio, { base: { showForm: true, draft: comImagem } }), 'src')
    .filter((src): src is string => typeof src === 'string');
  assert.equal(srcs.some((src) => src.includes(ID_IMAGEM)), true);
});

test('o formulário de edição também mostra o campo de imagem', () => {
  const textoRender = texto(montar(estadoVazio, {
    ui: {
      detalheTema: TEMA_ANALISE,
      editandoCartao: 'q3',
      editDraft: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: null },
    },
  }));
  assert.match(textoRender, /Imagem \(opcional\)/);
});
