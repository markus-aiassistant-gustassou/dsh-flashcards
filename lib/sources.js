/**
 * Lista de fontes de consulta da pasta de estudos.
 *
 * O modulo e puro, sem disco e sem rede, para a regra de dominio ser testada
 * sozinha. A trava de verdade mora no guard do agente, em index.js; aqui ficam
 * a comparacao de URL, a normalizacao do que a pessoa digita e a lista padrao.
 */

/** Teto de domínios na lista. Um teto existe para a mensagem de bloqueio e o painel não virarem uma parede. */
export const MAX_ALLOWED_DOMAINS = 60;

/** Limite de um nome de dominio, o mesmo do DNS. */
export const MAX_DOMAIN_LENGTH = 253;

/**
 * Fontes que entram ligadas na primeira execução. A lista começa vazia para o
 * plugin servir a qualquer vestibular; a pessoa adiciona os domínios no painel.
 */
export const DEFAULT_ALLOWED_DOMAINS = Object.freeze([]);

/**
 * Sufixos que não servem como fonte: liberar "br" abriria a internet inteira.
 * A lista cobre os que aparecem colados por engano, não é a lista oficial de
 * sufixos públicos.
 */
const RESERVED_SUFFIXES = new Set([
  'com', 'br', 'org', 'net', 'edu', 'gov', 'io', 'co', 'dev', 'app',
  'info', 'biz', 'me', 'tv', 'xyz', 'online', 'site',
  'com.br', 'org.br', 'net.br', 'gov.br', 'edu.br', 'art.br', 'blog.br', 'eco.br',
]);

/** Uma etiqueta de DNS: letras, digitos e hífen interno, sem começar nem terminar com hífen. */
const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** @param {unknown} value */
function textOf(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Compara hosts já normalizados. Tira o ponto final que o DNS permite e baixa
 * a caixa, porque `exemplo.com.br.` e `EXEMPLO.COM.BR` são o mesmo lugar.
 *
 * @param {unknown} host
 * @returns {string}
 */
export function normalizeHost(host) {
  return textOf(host).toLowerCase().replace(/\.+$/, '');
}

/**
 * Diz se o host tem forma de domínio público, e não de sufixo solto.
 *
 * @param {string} host
 * @returns {string} motivo da recusa, ou vazio quando serve
 */
function motivoDoHost(host) {
  if (host === '') return 'informe um domínio';
  if (host.length > MAX_DOMAIN_LENGTH) return 'o domínio passa de ' + MAX_DOMAIN_LENGTH + ' caracteres';
  if (RESERVED_SUFFIXES.has(host)) return 'este é um sufixo genérico; use o domínio completo (ex.: exemplo.com.br)';
  if (!host.includes('.')) return 'use o domínio completo, com ponto (ex.: exemplo.com.br)';
  const labels = host.split('.');
  if (labels.some((label) => !LABEL.test(label))) {
    return 'o domínio tem caractere fora de letra, número e hífen';
  }
  return '';
}

/**
 * Aceita um domínio digitado ou uma URL colada do navegador e devolve o host
 * em forma comparável.
 *
 * @param {unknown} input
 * @returns {{ ok: true, domain: string } | { ok: false, motivo: string }}
 */
export function normalizeDomain(input) {
  const raw = textOf(input);
  if (raw === '') return { ok: false, motivo: 'informe um domínio' };
  if (/\s/.test(raw)) return { ok: false, motivo: 'o domínio não pode ter espaço' };
  if (raw.includes('*')) return { ok: false, motivo: 'não use asterisco; informe o domínio exato' };

  const comEsquema = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || raw.startsWith('//');
  let parsed;
  try {
    parsed = new URL(comEsquema ? (raw.startsWith('//') ? 'http:' + raw : raw) : 'http://' + raw);
  } catch (error) {
    return { ok: false, motivo: 'domínio inválido' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, motivo: 'use apenas endereço http ou https' };
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return { ok: false, motivo: 'não inclua usuário ou senha no domínio' };
  }
  if (parsed.port !== '') {
    return { ok: false, motivo: 'não use porta; informe só o domínio' };
  }

  const host = normalizeHost(parsed.hostname);
  const motivo = motivoDoHost(host);
  if (motivo !== '') return { ok: false, motivo };
  return { ok: true, domain: host };
}

/**
 * Normaliza a lista inteira, sem repetidos e na ordem em que a pessoa digitou.
 *
 * @param {unknown} value
 * @returns {{ ok: true, domains: string[] } | { ok: false, motivo: string }}
 */
export function parseAllowedDomains(value) {
  if (!Array.isArray(value)) {
    return { ok: false, motivo: 'a lista de fontes precisa ser uma lista de domínios' };
  }
  if (value.length > MAX_ALLOWED_DOMAINS) {
    return { ok: false, motivo: 'a lista passa de ' + MAX_ALLOWED_DOMAINS + ' domínios' };
  }
  const out = [];
  for (const item of value) {
    const parsed = normalizeDomain(item);
    if (!parsed.ok) {
      const entrada = typeof item === 'string' ? '"' + item.trim() + '"' : 'um item da lista';
      return { ok: false, motivo: entrada + ' não serve: ' + parsed.motivo };
    }
    if (!out.includes(parsed.domain)) out.push(parsed.domain);
  }
  return { ok: true, domains: out };
}

/**
 * Diz se um host (sem esquema) cai na lista. Virou funcao propria porque a
 * rota do painel tambem usa, para esconder do log um host que ja foi liberado.
 *
 * @param {unknown} host
 * @param {unknown} domains
 * @returns {boolean}
 */
export function isAllowedHost(host, domains) {
  const alvo = normalizeHost(host);
  if (alvo === '') return false;
  const list = Array.isArray(domains) ? domains : [];
  return list.some((entry) => {
    const domain = normalizeHost(entry);
    if (domain === '') return false;
    return alvo === domain || alvo.endsWith('.' + domain);
  });
}

/**
 * A regra do documento: correspondência exata ou subdomínio, nunca `includes`,
 * que deixaria passar `exemplo.com.br.sitefalso.com`.
 *
 * @param {unknown} rawUrl
 * @param {unknown} domains
 * @returns {boolean}
 */
export function isAllowedUrl(rawUrl, domains) {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch (error) {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  return isAllowedHost(parsed.hostname, domains);
}

/**
 * Texto curto com os domínios, para a mensagem de bloqueio e o prompt. Muitos
 * domínios não cabem numa frase, então o resto vira contagem.
 *
 * @param {unknown} domains
 * @param {number} [limit]
 * @returns {string}
 */
export function describeAllowed(domains, limit = 12) {
  const list = Array.isArray(domains)
    ? domains.map((entry) => normalizeHost(entry)).filter((entry) => entry !== '')
    : [];
  if (list.length === 0) return '';
  const quantos = Math.max(1, Math.floor(Number(limit) || 12));
  if (list.length <= quantos) return list.join(', ');
  return list.slice(0, quantos).join(', ') + ', e mais ' + (list.length - quantos) + ' domínios';
}

/** Copia da lista padrao, para a loja poder trocar sem tocar no congelado. */
export function defaultAllowedDomains() {
  return [...DEFAULT_ALLOWED_DOMAINS];
}
