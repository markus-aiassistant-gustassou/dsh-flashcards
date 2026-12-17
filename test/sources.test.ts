import { test } from 'node:test';
import assert from 'node:assert';
import {
  DEFAULT_ALLOWED_DOMAINS,
  MAX_ALLOWED_DOMAINS,
  describeAllowed,
  isAllowedHost,
  isAllowedUrl,
  normalizeDomain,
  parseAllowedDomains,
} from '../src/shared/sources.ts';

const LISTA = ['exemplo.com.br', 'brasilescola.uol.com.br'];

test('aceita o domínio exato e qualquer subdomínio dele', () => {
  assert.equal(isAllowedUrl('https://exemplo.com.br/vestibular', LISTA), true);
  assert.equal(isAllowedUrl('https://www.exemplo.com.br', LISTA), true);
  assert.equal(isAllowedUrl('https://matematica.exemplo.com.br/aula', LISTA), true);
  assert.equal(isAllowedUrl('https://brasilescola.uol.com.br/quimica', LISTA), true);
  assert.equal(isAllowedUrl('http://exemplo.com.br', LISTA), true);
});

test('não deixa passar o domínio do truque colado no fim', () => {
  // O erro clássico é usar includes: este host termina com "exemplo.com.br".
  assert.equal(isAllowedUrl('https://exemplo.com.br.sitefalso.com', LISTA), false);
  assert.equal(isAllowedUrl('https://sitefalso.com/exemplo.com.br', LISTA), false);
  assert.equal(isAllowedUrl('https://naoexemplo.com.br', LISTA), false);
  assert.equal(isAllowedUrl('https://exemplo.com.br.evil.com', LISTA), false);
});

test('aceita só http e https, e recusa URL malformada', () => {
  assert.equal(isAllowedUrl('ftp://exemplo.com.br', LISTA), false);
  assert.equal(isAllowedUrl('javascript:alert(1)', LISTA), false);
  assert.equal(isAllowedUrl('file:///etc/passwd', LISTA), false);
  assert.equal(isAllowedUrl('exemplo.com.br', LISTA), false);
  assert.equal(isAllowedUrl('', LISTA), false);
  assert.equal(isAllowedUrl(null, LISTA), false);
});

test('compara sem caixa e sem o ponto final do DNS', () => {
  assert.equal(isAllowedUrl('https://EXEMPLO.COM.BR.', ['exemplo.com.br']), true);
  assert.equal(isAllowedHost('EXEMPLO.COM.BR.', ['exemplo.com.br']), true);
  assert.equal(isAllowedHost('exemplo.com.br.evil.com', ['exemplo.com.br']), false);
});

test('normaliza domínio digitado e URL colada', () => {
  assert.deepEqual(normalizeDomain('exemplo.com.br'), { ok: true, domain: 'exemplo.com.br' });
  assert.deepEqual(normalizeDomain('  https://www.Exemplo.com.br/vestibular?ano=2027  '), { ok: true, domain: 'www.exemplo.com.br' });
  assert.deepEqual(normalizeDomain('http://exemplo.com.br'), { ok: true, domain: 'exemplo.com.br' });
  assert.deepEqual(normalizeDomain('exemplo.com.br/pagina'), { ok: true, domain: 'exemplo.com.br' });
  // Acento vira punycode, e o mesmo host na URL colada encontra o dominio.
  const acento = normalizeDomain('ação.com');
  assert.equal(acento.ok, true);
  assert.ok(acento.ok);
  assert.match(acento.domain, /^xn--.+\.com$/);
  assert.equal(isAllowedUrl('https://ação.com/aula', [acento.domain]), true);
});

test('recusa o que não é domínio público', () => {
  assert.equal(normalizeDomain('').ok, false);
  assert.equal(normalizeDomain('   ').ok, false);
  assert.equal(normalizeDomain('exemplo br').ok, false);
  assert.equal(normalizeDomain('*').ok, false);
  assert.equal(normalizeDomain('*.exemplo.com.br').ok, false);
  assert.equal(normalizeDomain('br').ok, false);
  assert.equal(normalizeDomain('com.br').ok, false);
  assert.equal(normalizeDomain('exemplo').ok, false);
  assert.equal(normalizeDomain('exemplo.com.br:8080').ok, false);
  assert.equal(normalizeDomain('usuario:senha@exemplo.com.br').ok, false);
  assert.equal(normalizeDomain('http://exemplo..br').ok, false);
  assert.equal(normalizeDomain('exemplo_br.com').ok, false);
});

test('a mensagem da recusa diz o motivo', () => {
  const sufixo = normalizeDomain('br');
  assert.equal(sufixo.ok, false);
  assert.ok(!sufixo.ok);
  assert.match(sufixo.motivo, /sufixo genérico/);
  const ponto = normalizeDomain('exemplo');
  assert.equal(ponto.ok, false);
  assert.ok(!ponto.ok);
  assert.match(ponto.motivo, /domínio completo/);
  const porta = normalizeDomain('exemplo.com.br:8080');
  assert.equal(porta.ok, false);
  assert.ok(!porta.ok);
  assert.match(porta.motivo, /porta/);
});

test('a lista normaliza, remove repetidos e respeita a ordem', () => {
  const parsed = parseAllowedDomains(['exemplo.com.br', 'https://exemplo.com.br/x', 'EXEMPLO.COM.BR', 'foo.com', 42]);
  assert.equal(parsed.ok, false);
  assert.ok(!parsed.ok);
  assert.match(parsed.motivo, /não serve/);

  const boa = parseAllowedDomains(['exemplo.com.br', 'https://exemplo.com.br/x', 'EXEMPLO.COM.BR', 'foo.com']);
  assert.equal(boa.ok, true);
  assert.ok(boa.ok);
  assert.deepEqual(boa.domains, ['exemplo.com.br', 'foo.com']);

  assert.equal(parseAllowedDomains('exemplo.com.br').ok, false);
  assert.equal(parseAllowedDomains(['br']).ok, false);
  assert.deepEqual(parseAllowedDomains([]), { ok: true, domains: [] });
});

test('a lista recusa mais que o teto', () => {
  const demais = Array.from({ length: MAX_ALLOWED_DOMAINS }, (_, i) => 'site' + i + '.com');
  assert.equal(parseAllowedDomains(demais).ok, true);
  const passou = [...demais, 'extra.com'];
  const parsed = parseAllowedDomains(passou);
  assert.equal(parsed.ok, false);
  assert.ok(!parsed.ok);
  assert.match(parsed.motivo, new RegExp('passa de ' + MAX_ALLOWED_DOMAINS));
});

test('a lista padrão começa vazia', () => {
  assert.deepEqual([...DEFAULT_ALLOWED_DOMAINS], []);
  assert.deepEqual(parseAllowedDomains(DEFAULT_ALLOWED_DOMAINS), { ok: true, domains: [] });
});

test('describeAllowed cabe numa frase e conta o resto', () => {
  assert.equal(describeAllowed([]), '');
  assert.equal(describeAllowed(['exemplo.com.br']), 'exemplo.com.br');
  assert.equal(describeAllowed(['a.com', 'b.com'], 1), 'a.com, e mais 1 domínios');
  const muitos = Array.from({ length: 20 }, (_, i) => 'site' + i + '.com');
  const texto = describeAllowed(muitos, 5);
  assert.match(texto, /e mais 15 domínios/);
  assert.equal(texto.split(', ').length, 6);
});
