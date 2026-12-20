#!/usr/bin/env node
/**
 * Leitura e escrita do progresso sem abrir o painel.
 *
 * Uso:
 *   node scripts/state.mjs path
 *   node scripts/state.mjs show
 *   node scripts/state.mjs summary
 *   node scripts/state.mjs temas
 *   node scripts/state.mjs add --materia Matemática --tema Porcentagem \
 *     [--tag "Matemática - Porcentagem"] --pergunta "..." --resposta "..." \
 *     [--dica "..."] [--dica2 "..."] [--causa conceito|conta|leitura|chute] [--variacao <id>]
 *   node scripts/state.mjs resultado --tag "Química orgânica - funções oxigenadas" \
 *     [--acertos 2] [--erros 1]
 *   node scripts/state.mjs nivel --tag "Óptica geométrica - espelho plano" --nivel 4
 *   node scripts/state.mjs respread [--dry-run]
 *   node scripts/state.mjs imagens
 *   node scripts/state.mjs mode
 *   node scripts/state.mjs mode on|off
 */
import { createStore } from '../host/store.ts';
import { createSettings } from '../host/settings.ts';
import { dataDir, legacyStateFile } from '../host/paths.ts';
import { parseInvocation, createArgReader } from './parse.ts';
import { runCommand } from './commands.ts';

const dir = dataDir();
const settings = createSettings(dir);
const store = createStore(dir, { legacyFile: legacyStateFile(), timeZone: settings.timeZone });
const { command, rest } = parseInvocation(process.argv);
const args = createArgReader(rest);

runCommand({ command, rest, args, store, settings, dir }).catch((error) => {
  console.error('falhou:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
