import { PACKAGE_NAME } from '../constants.ts';

interface PluginNavigation {
  openBundle(packageName: string): unknown;
}

interface ElementWithScrollIntoView {
  scrollIntoView(options: ScrollIntoViewOptions): void;
}

interface ElementWithScrollTo {
  scrollTo(options: ScrollToOptions): void;
}

interface SettingsDocument {
  querySelector(selector: string): ElementWithScrollIntoView | null;
}

export interface OpenPluginSettingsOptions {
  document?: unknown;
  timeoutMs?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isElementWithScrollIntoView(value: unknown): value is ElementWithScrollIntoView {
  return isRecord(value) && typeof value.scrollIntoView === 'function';
}

function isElementWithScrollTo(value: unknown): value is ElementWithScrollTo {
  return isRecord(value) && typeof value.scrollTo === 'function';
}

function isSettingsDocument(value: unknown): value is SettingsDocument {
  return isRecord(value) && typeof value.querySelector === 'function';
}

function isPluginNavigation(value: unknown): value is PluginNavigation {
  return isRecord(value) && typeof value.openBundle === 'function';
}

function scrollToPluginSettings(documentRef: SettingsDocument | null | undefined, timeoutMs: number): void {
  if (documentRef === null || documentRef === undefined) return;
  const started = Date.now();
  const step = (): void => {
    const element = documentRef.querySelector('[data-plugin-settings]');
    if (element !== null) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (Date.now() - started < timeoutMs) setTimeout(step, 150);
  };
  setTimeout(step, 200);
}

/**
 * Abre a pagina deste plugin no painel de Plugins do DSH. O servico e lido
 * no clique, porque so existe enquanto a interface tem acesso ao gerenciador.
 */
export function openPluginSettings(
  ctx: unknown,
  packageName: string,
  options: OpenPluginSettingsOptions = {},
): boolean {
  try {
    if (!isRecord(ctx) || typeof ctx.get !== 'function') return false;
    const get = ctx.get;
    const navigationValue = get.call(ctx, 'pluginNavigation');
    if (!isPluginNavigation(navigationValue)) return false;
    const result = navigationValue.openBundle(packageName);
    if (result === false) return false;
    const optionsDoc = options.document !== undefined
      ? options.document
      : (typeof document === 'undefined' ? undefined : document);
    const documentRef = isSettingsDocument(optionsDoc) ? optionsDoc : null;
    const timeoutMs = typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs)
      ? options.timeoutMs
      : 3000;
    scrollToPluginSettings(documentRef, timeoutMs);
    return true;
  } catch {
    return false;
  }
}

/** Rola o painel ate o topo do cartao da pergunta; sem cartao, sobe o painel. */
export function rolarParaTopoDoCartao(cartao: unknown, raiz: unknown): boolean {
  if (isElementWithScrollIntoView(cartao)) {
    cartao.scrollIntoView({ block: 'start', behavior: 'smooth' });
    return true;
  }
  if (isElementWithScrollTo(raiz)) {
    raiz.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }
  return false;
}

export function abrirConfiguracoesDoPlugin(ctx: unknown): boolean {
  return openPluginSettings(ctx, PACKAGE_NAME);
}
