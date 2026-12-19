/**
 * Metade de host do dsh-flashcards.
 *
 * O painel vive no navegador; esta metade guarda o progresso no disco, serve a
 * rota do painel e, quando o modo esta ligado, oferece ao agente as ferramentas
 * que registram uma dificuldade nova e as questões resolvidas fora do painel. As
 * ferramentas so aparecem nas conversas que rodam dentro das pastas
 * configuradas, hoje a pasta de estudos escolhida no painel.
 */
import path from 'node:path';
import type { PluginContext, RequestGuard } from './dsh-types.ts';
import { createStore } from './store.ts';
import { createHandler, PREFIX } from './route.ts';
import { dataDir, legacyStateFile } from './paths.ts';
import { createSettings } from './settings.ts';
import { normalizeRoots } from './workspace.ts';
import { normalizeThemes } from '../shared/themes.ts';
import { DEFAULT_TIME_ZONE, isValidTimeZone } from '../shared/logic.ts';
import { asObject } from '../shared/state-types.ts';
import { mountAgentLifecycle } from './agent-lifecycle.ts';
import { katexVendorDir } from './plugin-root.ts';
import { createSimuladoCustomStore } from './simulado-custom-store.ts';
import { createSessaoStore } from './sessao-store.ts';

/** Nome do plugin registrado no DSH. */
export const name = 'dsh-flashcards';
/** Servicos do DSH que o plugin pede antes de montar. */
export const inject = ['webServer', 'connection', 'systemPrompt', 'tools', 'agents'];

function configValue(config: unknown, key: string): unknown {
  const record = asObject(config);
  return record ? record[key] : undefined;
}

/**
 * Fuso horario efetivo: config do patch, depois ambiente, depois o padrao.
 *
 * @param config configuracao externa recebida pelo apply
 * @returns fuso IANA valido
 */
function pickTimeZone(config: unknown): string {
  const rawConfig = configValue(config, 'timeZone');
  const fromConfig = typeof rawConfig === 'string' ? rawConfig : '';
  const fromEnv = process.env.DSH_FLASHCARDS_TZ || '';
  if (isValidTimeZone(fromConfig)) return fromConfig;
  if (isValidTimeZone(fromEnv)) return fromEnv;
  return DEFAULT_TIME_ZONE;
}

/**
 * Grava o fuso no arquivo quando ele difere do que esta em memoria. O fuso ja
 * vale nesta execucao; esta gravacao so o leva para o proximo inicio, entao
 * uma falha aqui nao pode derrubar o apply.
 *
 * @param settings preferencias do plugin
 * @param timeZone fuso escolhido para esta execucao
 */
function persistInitialTimeZone(
  settings: ReturnType<typeof createSettings>,
  timeZone: string,
): void {
  void settings.setTimeZone(timeZone).catch(() => {});
}

/**
 * Ponto de entrada do plugin no host do DSH. Monta a loja, as preferencias, a
 * rota do painel e as ferramentas do agente, e registra tudo no contexto.
 *
 * @param ctx contexto do plugin no DSH
 * @param config configuracao opcional do patch, validada na leitura
 */
export function apply(ctx: PluginContext, config: unknown = {}): void {
  const dir = dataDir();
  const imagesDir = path.join(dir, 'images');
  const vendorDir = katexVendorDir();
  const settings = createSettings(dir);
  const simuladoStore = createSimuladoCustomStore(dir);
  const sessaoStore = createSessaoStore(dir);

  // A semente entra antes de qualquer persistencia assincrona do apply, para
  // a gravacao do fuso nao apagar a pasta na memoria.
  const rawRoots = configValue(config, 'workspaceRoots');
  const configRoots = normalizeRoots(Array.isArray(rawRoots) ? rawRoots : rawRoots ? [rawRoots] : []);
  // A pasta do patch e so a semente da primeira execucao. Depois disso quem
  // manda e a escolha guardada em settings.json.
  settings.seedWorkspaceRoots(configRoots);
  if (settings.workspaceRoots.length === 0) {
    console.warn('[dsh-flashcards] workspaceRoots vazio: a ferramenta nao sera oferecida em nenhuma conversa');
  }

  const timeZone = pickTimeZone(config);
  // A loja recebe o fuso antes de existir porque o backup diario usa o dia
  // local de estudo, nao o fuso do processo.
  const stateStore = createStore(dir, { legacyFile: legacyStateFile(), timeZone });
  if (settings.timeZone !== timeZone) {
    persistInitialTimeZone(settings, timeZone);
  }

  // A lista de temas do prompt e um retrato em memoria: o texto do prompt e
  // sincrono e o disco e assincrono. Atualiza ao prender a conversa e depois de
  // cada gravacao, incluindo a que vem do painel.
  let themeLines = '';
  async function refreshThemeCache(): Promise<void> {
    try {
      const state = await stateStore.read();
      const themes = normalizeThemes(state ? state.themes : null);
      const rows = Object.values(themes)
        .sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? 1 : -1))
        .slice(0, 20)
        .map((rec) => '- ' + rec.label + ' (nivel ' + rec.level + ' de 5)');
      themeLines = rows.length === 0
        ? ''
        : '\n\nTemas ja registrados. Reaproveite o nome exato quando servir:\n' + rows.join('\n');
    } catch (error) {
      // Sem retrato dos temas o prompt continua valendo; a leitura e so dica.
      themeLines = '';
    }
  }

  // A rota usa a mesma checagem de Host, Origin e cookie assinado que o resto
  // da interface. Sem o servico de conexao, cai na checagem de origem local.
  const connection = ctx.connection;
  const requestRejection = connection && typeof connection.requestRejection === 'function'
    ? connection.requestRejection.bind(connection)
    : null;
  const guard: RequestGuard | null = requestRejection
    ? (req) => requestRejection({ headers: req.headers })
    : null;

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    handler: createHandler({
      store: stateStore,
      settings,
      guard,
      onStateSaved: () => refreshThemeCache(),
      imagesDir,
      vendorDir,
      dataDir: dir,
      simuladoStore,
      sessaoStore,
    }),
  }));

  mountAgentLifecycle({
    ctx,
    store: stateStore,
    settings,
    dir,
    refreshThemeCache,
    themeLines: () => themeLines,
    simuladoStore,
  });
}
