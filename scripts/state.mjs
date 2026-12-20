#!/usr/bin/env node

// src/host/store.ts
import { promises as fs3 } from "node:fs";

// src/shared/state-types.ts
var CAUSE_NAMES = Object.freeze(["conceito", "conta", "leitura", "chute"]);
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asObject(value) {
  return isRecord(value) ? value : null;
}
function asUnknownArray(value) {
  return Array.isArray(value) ? value : [];
}
function toCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function isCausa(value) {
  return value === "conceito" || value === "conta" || value === "leitura" || value === "chute";
}
function asCausas(value) {
  const source = isRecord(value) ? value : {};
  return {
    conceito: toCount(source.conceito),
    conta: toCount(source.conta),
    leitura: toCount(source.leitura),
    chute: toCount(source.chute)
  };
}
function asCardImage(value) {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.mediaType !== "string") return null;
  return {
    id: value.id,
    mediaType: value.mediaType,
    width: typeof value.width === "number" ? value.width : 0,
    height: typeof value.height === "number" ? value.height : 0,
    alt: typeof value.alt === "string" ? value.alt : ""
  };
}
function isCardLike(value) {
  return isRecord(value) && typeof value.id === "string";
}
function asCardList(value) {
  const out = [];
  for (const item of asUnknownArray(value)) {
    if (isCardLike(item)) out.push(item);
  }
  return out;
}
function asThemeMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    out[key] = {
      label: typeof raw.label === "string" ? raw.label : "",
      level: typeof raw.level === "number" ? raw.level : 0,
      hits: toCount(raw.hits),
      misses: toCount(raw.misses),
      at: typeof raw.at === "string" ? raw.at : "",
      causas: asCausas(raw.causas)
    };
  }
  return out;
}
function asDailyMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    const ids = [];
    for (const item of asUnknownArray(raw)) {
      if (typeof item === "string") ids.push(item);
    }
    out[key] = ids;
  }
  return out;
}
function asDeletedList(value) {
  const out = [];
  for (const item of asUnknownArray(value)) {
    if (!isRecord(item) || typeof item.id !== "string") continue;
    out.push({ id: item.id, at: typeof item.at === "string" ? item.at : "" });
  }
  return out;
}
function asThemeDeletedList(value) {
  const out = [];
  for (const item of asUnknownArray(value)) {
    if (!isRecord(item) || typeof item.key !== "string") continue;
    out.push({ key: item.key, at: typeof item.at === "string" ? item.at : "" });
  }
  return out;
}
function asTagOverrides(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.tag !== "string") continue;
    out[key] = { tag: raw.tag, at: typeof raw.at === "string" ? raw.at : "" };
  }
  return out;
}
function asEditMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    if (typeof raw.pergunta !== "string" || typeof raw.resposta !== "string") continue;
    out[key] = {
      pergunta: raw.pergunta,
      resposta: raw.resposta,
      dica: typeof raw.dica === "string" ? raw.dica : "",
      dica2: typeof raw.dica2 === "string" ? raw.dica2 : "",
      imagem: asCardImage(raw.imagem),
      at: typeof raw.at === "string" ? raw.at : ""
    };
  }
  return out;
}
function asHiddenMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    out[key] = {
      at: typeof raw.at === "string" ? raw.at : "",
      oculto: raw.oculto === true
    };
  }
  return out;
}
function asExplicacoesMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.texto !== "string") continue;
    out[key] = { texto: raw.texto, at: typeof raw.at === "string" ? raw.at : "" };
  }
  return out;
}
function asSemanasMap(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    const temas = {};
    const origem = isRecord(raw.temas) ? raw.temas : {};
    for (const [tema, contagem] of Object.entries(origem)) {
      if (!isRecord(contagem)) continue;
      temas[tema] = { h: toCount(contagem.h), m: toCount(contagem.m) };
    }
    out[key] = { at: typeof raw.at === "string" ? raw.at : "", temas };
  }
  return out;
}

// src/host/store.ts
import path4 from "node:path";

// src/host/paths.ts
import os from "node:os";
import path from "node:path";
var APP_DIR = "dsh-flashcards";
var LEGACY_APP_DIR = "revisor-de-erros";
var FILE_NAME = "state.json";
var BACKUP_NAME = "state.bak.json";
function homeDir() {
  return process.env.DSH_HOME || path.join(os.homedir(), ".dsh");
}
function dataDir() {
  const override = process.env.DSH_FLASHCARDS_DIR || process.env.REVISOR_DE_ERROS_DIR;
  if (typeof override === "string" && override.trim() !== "") return override;
  return path.join(homeDir(), "storages", APP_DIR);
}
function legacyDataDir() {
  return path.join(homeDir(), "storages", LEGACY_APP_DIR);
}
function legacyStateFile() {
  return path.join(legacyDataDir(), FILE_NAME);
}

// src/host/backup.ts
import { promises as fs2 } from "node:fs";
import path3 from "node:path";

// config.json
var config_default = {
  review: {
    intervals: [3, 6, 12, 24, 45],
    leechAt: 3
  },
  daily: {
    defaultLimit: 8,
    maxLimit: 50,
    options: [4, 6, 8, 10, 12, 15, 20],
    extraStep: 5
  },
  history: {
    dailyDays: 90,
    dailyMaxIds: 200,
    weeksMax: 12,
    explanationMax: 600,
    constanciaDays: 30,
    constanciaOptions: [30, 60]
  },
  themes: {
    maxLevel: 5,
    maxLabelLength: 80,
    keyLength: 80,
    legacyKeyLength: 64,
    maxBatch: 20
  },
  simulado: {
    maxQuestions: 60,
    maxTitle: 120,
    maxQuestion: 2e3,
    minAlternatives: 2,
    maxAlternatives: 5,
    maxAlternative: 500,
    maxExplanation: 2e3
  },
  edits: {
    question: 2e3,
    answer: 4e3,
    hint: 400,
    hint2: 400
  },
  images: {
    media: ["image/png", "image/jpeg", "image/webp"],
    maxBytes: 3145728
  },
  http: {
    maxBodyBytes: 524288
  },
  boardOcr: {
    timeoutSeconds: 30,
    maxTextLength: 2e3
  },
  sessao: {
    maxBytes: 2097152,
    maxTracos: 2e3,
    maxPontosPorTraco: 1e3,
    maxPontosTotal: 3e4
  },
  backups: {
    dailyKeep: 7,
    preMigrationKeep: 3
  },
  sources: {
    maxAllowedDomains: 60,
    maxDomainLength: 253,
    maxBlockedHosts: 60,
    maxBlockedUrl: 200
  },
  workspace: {
    maxRootLength: 1024,
    maxRoots: 8
  }
};

// src/shared/config.ts
function fail(path9, message) {
  throw new Error("config.json: " + path9 + " " + message);
}
function objectAt(parent, key, path9) {
  const value = parent[key];
  if (!isRecord(value)) fail(path9, "precisa ser um objeto");
  return value;
}
function positiveInteger(parent, key, path9, min = 1) {
  const value = parent[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    fail(path9, "precisa ser um numero inteiro maior ou igual a " + min);
  }
  return value;
}
function positiveList(parent, key, path9) {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path9, "precisa ser uma lista nao vazia");
  return value.map((item, index) => {
    if (typeof item !== "number" || !Number.isInteger(item) || item < 1) {
      fail(path9 + "[" + index + "]", "precisa ser um inteiro positivo");
    }
    return item;
  });
}
function nonEmptyTextList(parent, key, path9) {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path9, "precisa ser uma lista nao vazia");
  return value.map((item, index) => {
    if (typeof item !== "string" || item.trim() === "") {
      fail(path9 + "[" + index + "]", "precisa ser um texto nao vazio");
    }
    return item;
  });
}
function requireOption(list, value, path9) {
  if (!list.includes(value)) fail(path9, "precisa aparecer nas opcoes permitidas");
}
function parseConfig(value) {
  if (!isRecord(value)) fail("raiz", "precisa ser um objeto");
  const reviewRaw = objectAt(value, "review", "review");
  const dailyRaw = objectAt(value, "daily", "daily");
  const historyRaw = objectAt(value, "history", "history");
  const themesRaw = objectAt(value, "themes", "themes");
  const simuladoRaw = objectAt(value, "simulado", "simulado");
  const editsRaw = objectAt(value, "edits", "edits");
  const imagesRaw = objectAt(value, "images", "images");
  const httpRaw = objectAt(value, "http", "http");
  const boardOcrRaw = objectAt(value, "boardOcr", "boardOcr");
  const sessaoRaw = objectAt(value, "sessao", "sessao");
  const backupsRaw = objectAt(value, "backups", "backups");
  const sourcesRaw = objectAt(value, "sources", "sources");
  const workspaceRaw = objectAt(value, "workspace", "workspace");
  const intervals = positiveList(reviewRaw, "intervals", "review.intervals");
  if (intervals.some((item, index) => index > 0 && item <= intervals[index - 1])) {
    fail("review.intervals", "precisa estar em ordem crescente e sem repeticao");
  }
  const dailyOptions = positiveList(dailyRaw, "options", "daily.options");
  const dailyLimit = positiveInteger(dailyRaw, "defaultLimit", "daily.defaultLimit");
  const dailyMax = positiveInteger(dailyRaw, "maxLimit", "daily.maxLimit");
  requireOption(dailyOptions, dailyLimit, "daily.defaultLimit");
  if (dailyMax < dailyLimit) fail("daily.maxLimit", "nao pode ser menor que o limite padrao");
  const constanciaDays = positiveInteger(historyRaw, "constanciaDays", "history.constanciaDays");
  const constanciaOptions = positiveList(historyRaw, "constanciaOptions", "history.constanciaOptions");
  requireOption(constanciaOptions, constanciaDays, "history.constanciaDays");
  const themes = {
    maxLevel: positiveInteger(themesRaw, "maxLevel", "themes.maxLevel"),
    maxLabelLength: positiveInteger(themesRaw, "maxLabelLength", "themes.maxLabelLength"),
    keyLength: positiveInteger(themesRaw, "keyLength", "themes.keyLength"),
    legacyKeyLength: positiveInteger(themesRaw, "legacyKeyLength", "themes.legacyKeyLength"),
    maxBatch: positiveInteger(themesRaw, "maxBatch", "themes.maxBatch")
  };
  if (themes.legacyKeyLength > themes.keyLength) {
    fail("themes.legacyKeyLength", "nao pode superar o tamanho da chave atual");
  }
  const minAlternatives = positiveInteger(simuladoRaw, "minAlternatives", "simulado.minAlternatives", 2);
  const maxAlternatives = positiveInteger(simuladoRaw, "maxAlternatives", "simulado.maxAlternatives", 2);
  if (maxAlternatives < minAlternatives) {
    fail("simulado.maxAlternatives", "nao pode ser menor que simulado.minAlternatives");
  }
  return Object.freeze({
    review: Object.freeze({
      intervals: Object.freeze(intervals),
      leechAt: positiveInteger(reviewRaw, "leechAt", "review.leechAt")
    }),
    daily: Object.freeze({
      defaultLimit: dailyLimit,
      maxLimit: dailyMax,
      options: Object.freeze(dailyOptions),
      extraStep: positiveInteger(dailyRaw, "extraStep", "daily.extraStep")
    }),
    history: Object.freeze({
      dailyDays: positiveInteger(historyRaw, "dailyDays", "history.dailyDays"),
      dailyMaxIds: positiveInteger(historyRaw, "dailyMaxIds", "history.dailyMaxIds"),
      weeksMax: positiveInteger(historyRaw, "weeksMax", "history.weeksMax"),
      explanationMax: positiveInteger(historyRaw, "explanationMax", "history.explanationMax"),
      constanciaDays,
      constanciaOptions: Object.freeze(constanciaOptions)
    }),
    themes: Object.freeze(themes),
    simulado: Object.freeze({
      maxQuestions: positiveInteger(simuladoRaw, "maxQuestions", "simulado.maxQuestions"),
      maxTitle: positiveInteger(simuladoRaw, "maxTitle", "simulado.maxTitle"),
      maxQuestion: positiveInteger(simuladoRaw, "maxQuestion", "simulado.maxQuestion"),
      minAlternatives,
      maxAlternatives,
      maxAlternative: positiveInteger(simuladoRaw, "maxAlternative", "simulado.maxAlternative"),
      maxExplanation: positiveInteger(simuladoRaw, "maxExplanation", "simulado.maxExplanation")
    }),
    edits: Object.freeze({
      question: positiveInteger(editsRaw, "question", "edits.question"),
      answer: positiveInteger(editsRaw, "answer", "edits.answer"),
      hint: positiveInteger(editsRaw, "hint", "edits.hint"),
      hint2: positiveInteger(editsRaw, "hint2", "edits.hint2")
    }),
    images: Object.freeze({
      media: Object.freeze(nonEmptyTextList(imagesRaw, "media", "images.media")),
      maxBytes: positiveInteger(imagesRaw, "maxBytes", "images.maxBytes")
    }),
    http: Object.freeze({
      maxBodyBytes: positiveInteger(httpRaw, "maxBodyBytes", "http.maxBodyBytes")
    }),
    boardOcr: Object.freeze({
      timeoutSeconds: positiveInteger(boardOcrRaw, "timeoutSeconds", "boardOcr.timeoutSeconds"),
      maxTextLength: positiveInteger(boardOcrRaw, "maxTextLength", "boardOcr.maxTextLength")
    }),
    sessao: Object.freeze({
      maxBytes: positiveInteger(sessaoRaw, "maxBytes", "sessao.maxBytes"),
      maxTracos: positiveInteger(sessaoRaw, "maxTracos", "sessao.maxTracos"),
      maxPontosPorTraco: positiveInteger(sessaoRaw, "maxPontosPorTraco", "sessao.maxPontosPorTraco"),
      maxPontosTotal: positiveInteger(sessaoRaw, "maxPontosTotal", "sessao.maxPontosTotal")
    }),
    backups: Object.freeze({
      dailyKeep: positiveInteger(backupsRaw, "dailyKeep", "backups.dailyKeep"),
      preMigrationKeep: positiveInteger(backupsRaw, "preMigrationKeep", "backups.preMigrationKeep")
    }),
    sources: Object.freeze({
      maxAllowedDomains: positiveInteger(sourcesRaw, "maxAllowedDomains", "sources.maxAllowedDomains"),
      maxDomainLength: positiveInteger(sourcesRaw, "maxDomainLength", "sources.maxDomainLength"),
      maxBlockedHosts: positiveInteger(sourcesRaw, "maxBlockedHosts", "sources.maxBlockedHosts"),
      maxBlockedUrl: positiveInteger(sourcesRaw, "maxBlockedUrl", "sources.maxBlockedUrl")
    }),
    workspace: Object.freeze({
      maxRootLength: positiveInteger(workspaceRaw, "maxRootLength", "workspace.maxRootLength"),
      maxRoots: positiveInteger(workspaceRaw, "maxRoots", "workspace.maxRoots")
    })
  });
}
var config = parseConfig(config_default);

// src/host/fs-util.ts
import { promises as fs } from "node:fs";
import path2 from "node:path";
var temporaryCounter = 0;
function hasErrorCode(error, code) {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
async function closeQuietly(handle) {
  await handle.close().catch(() => {
  });
}
async function removeIfPresent(file) {
  await fs.rm(file, { force: true }).catch(() => {
  });
}
async function readJsonFile(file) {
  let text;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (error) {
    if (hasErrorCode(error, "ENOENT")) return { kind: "missing" };
    throw error;
  }
  try {
    const value = JSON.parse(text);
    if (!isRecord(value)) return { kind: "corrupt" };
    return { kind: "ok", value };
  } catch {
    return { kind: "corrupt" };
  }
}
async function writeAtomic(file, data, options = {}) {
  const mode = typeof options.mode === "number" ? options.mode : 384;
  const dir2 = path2.dirname(file);
  await fs.mkdir(dir2, { recursive: true, mode: 448 });
  const temporary = file + "." + process.pid + "." + temporaryCounter++ + ".tmp";
  let handle;
  try {
    handle = await fs.open(temporary, "w", mode);
    if (typeof data === "string") await handle.writeFile(data, "utf8");
    else await handle.writeFile(data);
    await handle.sync();
  } catch (error) {
    if (handle !== void 0) await closeQuietly(handle);
    await removeIfPresent(temporary);
    throw error;
  }
  if (handle !== void 0) await closeQuietly(handle);
  try {
    await fs.rename(temporary, file);
  } catch (error) {
    await removeIfPresent(temporary);
    throw error;
  }
  await syncDirectory(dir2);
}
async function syncDirectory(dir2) {
  let handle;
  try {
    handle = await fs.open(dir2, "r");
    await handle.sync();
  } catch {
  } finally {
    if (handle !== void 0) await closeQuietly(handle);
  }
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function withLock(lockFile, task, options = {}) {
  const waitMs = options.waitMs ?? 2e3;
  const staleMs = options.staleMs ?? 1e4;
  await fs.mkdir(path2.dirname(lockFile), { recursive: true, mode: 448 });
  const started = Date.now();
  let acquired = false;
  while (!acquired) {
    try {
      const handle = await fs.open(lockFile, "wx", 384);
      await handle.writeFile(String(process.pid), "utf8");
      await handle.close();
      acquired = true;
    } catch (error) {
      if (!hasErrorCode(error, "EEXIST")) throw error;
      if (await isStale(lockFile, staleMs)) {
        await removeIfPresent(lockFile);
        continue;
      }
      if (Date.now() - started > waitMs) {
        throw new Error("outra gravacao esta em andamento");
      }
      await sleep(15 + Math.floor(Math.random() * 25));
    }
  }
  try {
    return await task();
  } finally {
    await removeIfPresent(lockFile);
  }
}
async function isStale(lockFile, staleMs) {
  try {
    const stat = await fs.stat(lockFile);
    return Date.now() - stat.mtimeMs > staleMs;
  } catch {
    return false;
  }
}

// src/host/backup.ts
var BACKUPS_DIR = "backups";
var DAILY_KEEP = config.backups.dailyKeep;
var PRE_MIGRATION_KEEP = config.backups.preMigrationKeep;
var DAILY_PREFIX = "diario-";
var PRE_MIGRATION_PREFIX = "pre-migracao-";
var SAFETY_PREFIX = "pre-restauracao-";
var DIA = /^\d{4}-\d{2}-\d{2}$/;
function folder(dir2) {
  return path3.join(dir2, BACKUPS_DIR);
}
function nomeDiario(date) {
  return DAILY_PREFIX + date + ".json";
}
function carimbo(at) {
  const texto2 = typeof at === "string" && at.trim() !== "" ? at.trim() : (/* @__PURE__ */ new Date()).toISOString();
  return texto2.replace(/[:.]/g, "-");
}
function keepOr(value, fallback) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : fallback;
}
async function removeOldBackup(file) {
  await fs2.rm(file, { force: true }).catch(() => {
  });
}
async function existe(file) {
  try {
    await fs2.access(file);
    return true;
  } catch {
    return false;
  }
}
async function prune(dir2, prefix, keep) {
  const pasta = folder(dir2);
  const nomes = (await fs2.readdir(pasta).catch(() => [])).filter((name) => name.startsWith(prefix) && name.endsWith(".json")).sort();
  while (nomes.length > keep) {
    const oldest = nomes.shift();
    if (oldest === void 0) break;
    await removeOldBackup(path3.join(pasta, oldest));
  }
}
async function saveDaily(dir2, text, date, options = {}) {
  if (typeof date !== "string" || !DIA.test(date)) return null;
  const file = path3.join(folder(dir2), nomeDiario(date));
  if (await existe(file)) return null;
  await writeAtomic(file, text, { mode: 384 });
  await prune(dir2, DAILY_PREFIX, keepOr(options.keep, DAILY_KEEP));
  return file;
}
async function savePreMigration(dir2, text, at, options = {}) {
  const file = path3.join(folder(dir2), PRE_MIGRATION_PREFIX + carimbo(at) + ".json");
  await writeAtomic(file, text, { mode: 384 });
  await prune(dir2, PRE_MIGRATION_PREFIX, keepOr(options.keep, PRE_MIGRATION_KEEP));
  return file;
}
function validBackupName(name) {
  if (typeof name !== "string" || name === "" || name.length > 120) return false;
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return false;
  if (!name.endsWith(".json")) return false;
  return name.startsWith(DAILY_PREFIX) || name.startsWith(PRE_MIGRATION_PREFIX) || name.startsWith(SAFETY_PREFIX);
}
async function readBackup(dir2, name) {
  if (!validBackupName(name)) throw new Error("nome de backup invalido");
  const file = path3.join(folder(dir2), name);
  const text = await fs2.readFile(file, "utf8");
  return { file, name, text };
}
async function saveSafetyCopy(dir2, text, at, options = {}) {
  const file = path3.join(folder(dir2), SAFETY_PREFIX + carimbo(at) + ".json");
  await writeAtomic(file, text, { mode: 384 });
  await prune(dir2, SAFETY_PREFIX, keepOr(options.keep, PRE_MIGRATION_KEEP));
  return file;
}
async function listBackups(dir2) {
  const pasta = folder(dir2);
  const nomes = (await fs2.readdir(pasta).catch(() => [])).sort().reverse();
  return {
    dir: pasta,
    daily: nomes.filter((name) => name.startsWith(DAILY_PREFIX) && name.endsWith(".json")),
    preMigration: nomes.filter((name) => name.startsWith(PRE_MIGRATION_PREFIX) && name.endsWith(".json")),
    safety: nomes.filter((name) => name.startsWith(SAFETY_PREFIX) && name.endsWith(".json"))
  };
}

// src/shared/causas.ts
var CAUSAS = ["conceito", "conta", "leitura", "chute"];
function toCount2(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function emptyCausas() {
  return { conceito: 0, conta: 0, leitura: 0, chute: 0 };
}
function toCausas(value) {
  const out = emptyCausas();
  if (!isRecord(value)) return out;
  for (const key of CAUSAS) out[key] = toCount2(value[key]);
  return out;
}
function normalizeCause(value) {
  if (typeof value !== "string") return "";
  const clean = value.trim().toLowerCase();
  return CAUSAS.find((causa) => causa === clean) ?? "";
}
function causeTotal(causas) {
  const value = toCausas(causas);
  let total = 0;
  for (const key of CAUSAS) total += value[key];
  return total;
}

// src/shared/base-cards.ts
var BASE_CARDS = [
  { id: "q3", numero: "Q3", materia: "Matem\xE1tica", tema: "Combinat\xF3ria", tag: "An\xE1lise combinat\xF3ria - princ\xEDpio multiplicativo" },
  { id: "q27", numero: "Q27", materia: "Hist\xF3ria", tema: "Atenas", tag: "Hist\xF3ria antiga - democracia ateniense" },
  { id: "q28", numero: "Q28", materia: "Hist\xF3ria", tema: "Renascimento", tag: "Renascimento - humanismo" },
  { id: "q30", numero: "Q30", materia: "Hist\xF3ria", tema: "Sistema de parceria", tag: "Brasil imperial - imigra\xE7\xE3o e caf\xE9" },
  { id: "q35", numero: "Q35", materia: "Geografia", tema: "Conven\xE7\xE3o do Clima", tag: "Quest\xF5es ambientais - confer\xEAncias do clima" },
  { id: "q38", numero: "Q38", materia: "Geografia", tema: "Sensoriamento remoto", tag: "Cartografia - sensoriamento remoto" },
  { id: "q40", numero: "Q40", materia: "Qu\xEDmica", tema: "Fun\xE7\xE3o oxigenada", tag: "Qu\xEDmica org\xE2nica - fun\xE7\xF5es oxigenadas" },
  { id: "q43", numero: "Q43", materia: "Qu\xEDmica", tema: "Balanceamento", tag: "Qu\xEDmica geral - balanceamento de equa\xE7\xF5es" },
  { id: "q49", numero: "Q49", materia: "Biologia", tema: "V\xEDrus", tag: "Citologia - v\xEDrus e seres acelulares" },
  { id: "q52", numero: "Q52", materia: "F\xEDsica", tema: "Energia potencial", tag: "F\xEDsica mec\xE2nica - energia potencial" },
  { id: "q55", numero: "Q55", materia: "F\xEDsica", tema: "Espelho plano", tag: "\xD3ptica geom\xE9trica - espelho plano" }
];

// src/shared/overrides.ts
var DANGEROUS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
var IMAGE_ID = /^[a-f0-9]{64}$/;
var LIMITES = Object.freeze({
  pergunta: config.edits.question,
  resposta: config.edits.answer,
  dica: config.edits.hint,
  dica2: config.edits.hint2
});
function asObject2(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value;
}
function texto(value, max) {
  if (typeof value !== "string") return "";
  const clean = value.replace(/\r\n?/g, "\n").split("\n").map((line) => line.replace(/\s+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return clean.length > max ? clean.slice(0, max) : clean;
}
function carimbo2(value) {
  return typeof value === "string" ? value : "";
}
function normalizeImage(raw) {
  const value = asObject2(raw);
  if (!value) return null;
  const id = typeof value.id === "string" ? value.id.trim() : "";
  if (!IMAGE_ID.test(id)) return null;
  const mediaType = typeof value.mediaType === "string" && config.images.media.includes(value.mediaType) ? value.mediaType : "";
  if (mediaType === "") return null;
  const width = Number(value.width);
  const height = Number(value.height);
  return {
    id,
    mediaType,
    width: Number.isFinite(width) && width > 0 ? Math.floor(width) : 0,
    height: Number.isFinite(height) && height > 0 ? Math.floor(height) : 0,
    alt: typeof value.alt === "string" ? value.alt.trim().slice(0, 200) : ""
  };
}
function normalizeEdit(raw) {
  const value = asObject2(raw);
  if (!value) return null;
  const pergunta = texto(value.pergunta, LIMITES.pergunta);
  const resposta = texto(value.resposta, LIMITES.resposta);
  if (pergunta === "" || resposta === "") return null;
  return {
    pergunta,
    resposta,
    dica: texto(value.dica, LIMITES.dica),
    dica2: texto(value.dica2, LIMITES.dica2),
    imagem: normalizeImage(value.imagem),
    at: carimbo2(value.at)
  };
}
function normalizeEdits(raw) {
  const out = {};
  const source = asObject2(raw);
  if (!source) return out;
  for (const id of Object.keys(source)) {
    if (id === "" || DANGEROUS.has(id)) continue;
    const edit = normalizeEdit(source[id]);
    if (edit) out[id] = edit;
  }
  return out;
}
function applyEdits(cards, edits) {
  const list = Array.isArray(cards) ? cards : [];
  const map = normalizeEdits(edits);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card !== "object") return card;
    const record = card;
    if (typeof record.id !== "string") return card;
    const edit = map[record.id];
    if (!edit) return card;
    return {
      ...record,
      pergunta: edit.pergunta,
      resposta: edit.resposta,
      dica: edit.dica,
      dica2: edit.dica2,
      imagem: edit.imagem,
      editadoEm: edit.at
    };
  });
}
function normalizeHidden(raw) {
  const out = {};
  const source = asObject2(raw);
  if (!source) return out;
  for (const id of Object.keys(source)) {
    if (id === "" || DANGEROUS.has(id)) continue;
    const value = asObject2(source[id]);
    if (!value) continue;
    out[id] = {
      at: carimbo2(value.at),
      oculto: value.oculto === true
    };
  }
  return out;
}
function isHidden(hidden, cardId) {
  const map = hidden && typeof hidden === "object" ? hidden : {};
  const entry = map[cardId];
  return !!entry && typeof entry === "object" && entry.oculto === true;
}
function hiddenCount(hidden) {
  const map = normalizeHidden(hidden);
  return Object.values(map).filter((entry) => entry.oculto).length;
}

// src/shared/temas/normalizacao.ts
var THEME_MAX = config.themes.maxLevel;
var THEME_MAX_LEN = config.themes.maxLabelLength;
var THEME_KEY_MAX = config.themes.keyLength;
var LEGACY_THEME_KEY_MAX = config.themes.legacyKeyLength;
var FALLBACK_LABEL = "Geral - sem tema";
var FALLBACK_KEY = "geral-sem-tema";
var DANGEROUS2 = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
var DASHES = /\s*[\u2013\u2014\u2212]\s*/g;
function asObject3(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value;
}
function oneLine(value) {
  return String(value).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}
function themeKey(value) {
  if (typeof value !== "string") return "";
  const ascii = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return ascii.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, THEME_KEY_MAX).replace(/-+$/, "");
}
function legacyKeyOf(key) {
  return String(key).slice(0, LEGACY_THEME_KEY_MAX).replace(/-+$/, "");
}
function cleanTag(value) {
  if (typeof value !== "string") throw new Error("informe a tag do tema");
  const text = oneLine(value).replace(DASHES, " - ").replace(/\s+/g, " ").trim();
  if (text === "") throw new Error("informe a tag do tema");
  if (text.length > THEME_MAX_LEN) throw new Error("a tag do tema passa de " + THEME_MAX_LEN + " caracteres");
  return text;
}
function normalizeTag(value) {
  if (typeof value !== "string") return "";
  const text = oneLine(value).replace(DASHES, " - ").replace(/\s+/g, " ").trim();
  if (text.length <= THEME_MAX_LEN) return text;
  const cut = text.slice(0, THEME_MAX_LEN);
  const space = cut.lastIndexOf(" ");
  return (space > 40 ? cut.slice(0, space) : cut).trim();
}
function defaultTag(materia, tema) {
  const a = normalizeTag(materia);
  const b = normalizeTag(tema);
  if (a && b) return normalizeTag(a + " - " + b);
  return a || b || FALLBACK_LABEL;
}
function toLevel(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(THEME_MAX, Math.max(0, Math.floor(n)));
}
function toCount3(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function normalizeThemeRecord(raw) {
  const value = asObject3(raw);
  if (!value) return { label: FALLBACK_LABEL, level: 0, hits: 0, misses: 0, at: "", causas: emptyCausas() };
  return {
    label: normalizeTag(value.label) || FALLBACK_LABEL,
    level: toLevel(value.level),
    hits: toCount3(value.hits),
    misses: toCount3(value.misses),
    at: typeof value.at === "string" ? value.at : "",
    causas: toCausas(value.causas)
  };
}
function compareThemeRecords(a, b) {
  const atLeft = typeof a.at === "string" ? a.at : "";
  const atRight = typeof b.at === "string" ? b.at : "";
  if (atLeft !== atRight) return atLeft < atRight ? -1 : 1;
  for (const key of ["level", "hits", "misses"]) {
    const left = Number(a[key]) || 0;
    const right = Number(b[key]) || 0;
    if (left !== right) return left < right ? -1 : 1;
  }
  const causeLeft = causeTotal(a.causas);
  const causeRight = causeTotal(b.causas);
  if (causeLeft !== causeRight) return causeLeft < causeRight ? -1 : 1;
  const leftCauses = toCausas(a.causas);
  const rightCauses = toCausas(b.causas);
  for (const key of CAUSAS) {
    if (leftCauses[key] !== rightCauses[key]) return leftCauses[key] < rightCauses[key] ? -1 : 1;
  }
  const labelLeft = typeof a.label === "string" ? a.label : "";
  const labelRight = typeof b.label === "string" ? b.label : "";
  if (labelLeft === labelRight) return 0;
  return labelLeft < labelRight ? -1 : 1;
}
function normalizeThemes(raw) {
  const out = {};
  const source = asObject3(raw);
  if (!source) return out;
  for (const rawKey of Object.keys(source)) {
    if (DANGEROUS2.has(rawKey)) continue;
    const value = asObject3(source[rawKey]);
    const explicit = value ? normalizeTag(value.label) : "";
    const record = normalizeThemeRecord(value);
    const key = themeKey(explicit) || themeKey(rawKey) || FALLBACK_KEY;
    if (DANGEROUS2.has(key) || key === "") continue;
    const label = explicit || (record.label !== FALLBACK_LABEL ? record.label : "") || oneLine(rawKey.replace(/-/g, " ")) || FALLBACK_LABEL;
    const normalized = { ...record, label };
    const previous = out[key];
    out[key] = previous ? compareThemeRecords(previous, normalized) >= 0 ? previous : normalized : normalized;
  }
  return out;
}
function applyThemeResult(themes, input = {}) {
  const base = normalizeThemes(themes);
  const label = normalizeTag(input.tag) || FALLBACK_LABEL;
  const key = themeKey(label) || FALLBACK_KEY;
  const acertos = toCount3(input.acertos);
  const erros = toCount3(input.erros);
  const causa = normalizeCause(input.causa);
  const stamp = typeof input.at === "string" ? input.at : "";
  const previous = base[key];
  if (acertos + erros === 0 && causa === "") {
    if (previous) return base;
    return { ...base, [key]: { label, level: 0, hits: 0, misses: 0, at: stamp, causas: emptyCausas() } };
  }
  const rec = previous || { label, level: 0, hits: 0, misses: 0, at: "", causas: emptyCausas() };
  const causas = { ...rec.causas };
  if (causa !== "") causas[causa] += 1;
  return {
    ...base,
    [key]: {
      label,
      level: toLevel(rec.level + acertos - erros),
      hits: rec.hits + acertos,
      misses: rec.misses + erros,
      at: stamp > rec.at ? stamp : rec.at,
      causas
    }
  };
}
function seedThemes(cards, progress) {
  const list = Array.isArray(cards) ? cards : [];
  const saved = asObject3(progress) ?? {};
  const out = {};
  for (const card of list) {
    if (!card || typeof card !== "object") continue;
    const record = card;
    const label = normalizeTag(record.tag) || defaultTag(record.materia, record.tema);
    const key = themeKey(label) || FALLBACK_KEY;
    if (DANGEROUS2.has(key) || key === "") continue;
    const cardId = typeof record.id === "string" ? record.id : String(record.id);
    const rec = asObject3(saved[cardId]) ?? {};
    const hits = toCount3(rec.hits);
    const misses = toCount3(rec.misses);
    const causas = toCausas(rec.causas);
    const at = typeof rec.at === "string" ? rec.at : "";
    const previous = out[key];
    if (!previous) {
      out[key] = { label, level: toLevel(hits - misses), hits, misses, at, causas };
      continue;
    }
    const totalHits = previous.hits + hits;
    const totalMisses = previous.misses + misses;
    const totalCausas2 = { ...previous.causas };
    for (const cause of CAUSAS) totalCausas2[cause] += causas[cause];
    out[key] = {
      label: previous.label,
      level: toLevel(totalHits - totalMisses),
      hits: totalHits,
      misses: totalMisses,
      at: at > previous.at ? at : previous.at,
      causas: totalCausas2
    };
  }
  return out;
}

// src/shared/temas/operacoes.ts
function withTagOverrides(cards, tags) {
  const list = Array.isArray(cards) ? cards : [];
  const map = normalizeTagOverrides(tags);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card !== "object") return card;
    const record = card;
    if (typeof record.id !== "string") return card;
    const override = map[record.id];
    if (!override || override.tag === record.tag) return card;
    return { ...record, tag: override.tag };
  });
}
function normalizeTagOverrides(raw) {
  const out = {};
  const source = asObject3(raw);
  if (!source) return out;
  for (const cardId of Object.keys(source)) {
    if (DANGEROUS2.has(cardId) || cardId === "") continue;
    const value = asObject3(source[cardId]);
    if (!value) continue;
    const tag = normalizeTag(value.tag);
    if (tag === "") continue;
    out[cardId] = { tag, at: typeof value.at === "string" ? value.at : "" };
  }
  return out;
}
function normalizeThemeDeleted(raw) {
  const map = /* @__PURE__ */ new Map();
  const list = Array.isArray(raw) ? raw : [];
  for (const item of list) {
    const value = asObject3(item);
    if (!value || typeof value.key !== "string") continue;
    const key = value.key;
    if (key === "" || DANGEROUS2.has(key)) continue;
    const at = typeof value.at === "string" ? value.at : "";
    const previous = map.get(key);
    if (previous === void 0 || at > previous) map.set(key, at);
  }
  return Array.from(map.entries()).map(([key, at]) => ({ key, at })).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}
function applyThemeTombstones(themes, deleted) {
  const gone = new Map(
    normalizeThemeDeleted(deleted).map((item) => [item.key, item.at])
  );
  const out = {};
  for (const [key, record] of Object.entries(normalizeThemes(themes))) {
    if (DANGEROUS2.has(key)) continue;
    const ats = [gone.get(key), gone.get(legacyKeyOf(key))].filter((value) => value !== void 0);
    const removedAt = ats.length > 0 ? ats.reduce((a, b) => a > b ? a : b) : void 0;
    if (removedAt !== void 0 && !(record.at > removedAt)) continue;
    out[key] = record;
  }
  return out;
}
function renameTheme(themes, themeDeleted, tags, cards, key, label, at) {
  const clean = cleanTag(label);
  const stamp = typeof at === "string" ? at : "";
  const normalized = normalizeThemes(themes);
  const source = normalized[key];
  if (!source) throw new Error("tema nao encontrado");
  const newKey = themeKey(clean) || FALLBACK_KEY;
  if (newKey !== key && normalized[newKey]) throw new Error("ja existe um tema com esse nome");
  const nextThemes = { ...normalized };
  delete nextThemes[key];
  nextThemes[newKey] = {
    ...source,
    label: clean,
    at: stamp > source.at ? stamp : source.at
  };
  const nextTags = { ...normalizeTagOverrides(tags) };
  let count = 0;
  const cardList = Array.isArray(cards) ? cards : [];
  for (const card of cardList) {
    if (!card || typeof card !== "object") continue;
    const record = card;
    if (typeof record.id !== "string") continue;
    const cardId = record.id;
    const override = nextTags[cardId];
    const atual = override ? override.tag : record.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== key) continue;
    nextTags[cardId] = { tag: clean, at: stamp };
    count += 1;
  }
  const deletedList = Array.isArray(themeDeleted) ? themeDeleted : [];
  const nextDeleted = newKey === key ? normalizeThemeDeleted(themeDeleted) : normalizeThemeDeleted([...deletedList, { key, at: stamp }]);
  return {
    themes: applyThemeTombstones(nextThemes, nextDeleted),
    themeDeleted: nextDeleted,
    tags: nextTags,
    count
  };
}
function mergeThemeInto(themes, themeDeleted, tags, cards, fromKey, intoKey, at) {
  const normalized = normalizeThemes(themes);
  if (typeof fromKey !== "string" || typeof intoKey !== "string" || fromKey === "" || intoKey === "") {
    throw new Error("escolha os dois temas");
  }
  if (fromKey === intoKey) throw new Error("escolha um tema diferente para mesclar");
  const from = normalized[fromKey];
  const into = normalized[intoKey];
  if (!from || !into) throw new Error("tema nao encontrado");
  const stamp = typeof at === "string" ? at : "";
  const respostasOrigem = from.hits + from.misses;
  const respostasDestino = into.hits + into.misses;
  const respostas = respostasOrigem + respostasDestino;
  const nivel = respostas === 0 ? Math.max(from.level, into.level) : Math.round((from.level * respostasOrigem + into.level * respostasDestino) / respostas);
  const causas = toCausas(into.causas);
  const causasOrigem = toCausas(from.causas);
  for (const key of CAUSAS) causas[key] += causasOrigem[key];
  const nextThemes = { ...normalized };
  nextThemes[intoKey] = {
    label: into.label,
    level: toLevel(nivel),
    hits: from.hits + into.hits,
    misses: from.misses + into.misses,
    at: stamp > into.at ? stamp : into.at,
    causas
  };
  delete nextThemes[fromKey];
  const nextTags = { ...normalizeTagOverrides(tags) };
  let count = 0;
  const cardList = Array.isArray(cards) ? cards : [];
  for (const card of cardList) {
    if (!card || typeof card !== "object") continue;
    const record = card;
    if (typeof record.id !== "string") continue;
    const cardId = record.id;
    const override = nextTags[cardId];
    const atual = override ? override.tag : record.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== fromKey) continue;
    nextTags[cardId] = { tag: into.label, at: stamp };
    count += 1;
  }
  const deletedList = Array.isArray(themeDeleted) ? themeDeleted : [];
  const nextDeleted = normalizeThemeDeleted([...deletedList, { key: fromKey, at: stamp }]);
  return {
    themes: applyThemeTombstones(nextThemes, nextDeleted),
    themeDeleted: nextDeleted,
    tags: nextTags,
    count
  };
}

// src/shared/logic-agenda.ts
var INTERVALS = [...config.review.intervals];
var DEFAULT_TIME_ZONE = "America/Sao_Paulo";
var CAUSA_LABELS = Object.freeze({
  conceito: "lacuna teorica",
  conta: "conta ou distracao",
  leitura: "leitura do enunciado",
  chute: "chute"
});
var LEECH_AT = config.review.leechAt;
var DAILY_LIMIT_DEFAULT = config.daily.defaultLimit;
var DAILY_LIMIT_MAX = config.daily.maxLimit;
var MAX_STAGE = INTERVALS.length - 1;
var ERRO_DIAS = Object.freeze({ conceito: 1, conta: 2, leitura: 2, chute: 1 });
function isValidTimeZone(zone) {
  if (typeof zone !== "string" || zone.trim() === "") return false;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    return true;
  } catch (error) {
    return false;
  }
}
function isDateLike(value) {
  if (typeof value !== "object" || value === null) return false;
  if (!("getTime" in value) || typeof value.getTime !== "function") return false;
  return Number.isFinite(Number(value.getTime()));
}
function todayISO(timeZone = DEFAULT_TIME_ZONE, now = /* @__PURE__ */ new Date()) {
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const instant = isDateLike(now) ? now : /* @__PURE__ */ new Date();
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(instant);
  } catch (error) {
    const m = String(instant.getMonth() + 1).padStart(2, "0");
    const day = String(instant.getDate()).padStart(2, "0");
    return instant.getFullYear() + "-" + m + "-" + day;
  }
}
function addDays(iso, days) {
  const parts = String(iso).split("-").map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return dt.getFullYear() + "-" + mm + "-" + dd;
}
function dayNumber(iso) {
  const parts = String(iso).split("-").map(Number);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]) / 864e5;
}
function toStage(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_STAGE, Math.max(0, Math.floor(n)));
}
function toISODate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
function normalizeRecord(rec) {
  const empty = {
    stage: 0,
    hits: 0,
    misses: 0,
    nextDue: null,
    at: "",
    streak: 0,
    causas: asCausas(emptyCausas()),
    ultimaCausa: "",
    answeredOn: null
  };
  if (!isRecord(rec)) return empty;
  const hits = toCount(rec.hits);
  const misses = toCount(rec.misses);
  const hasStreak = Object.prototype.hasOwnProperty.call(rec, "streak") && Number.isFinite(Number(rec.streak));
  const canonical = normalizeCause(rec.ultimaCausa);
  const ultimaCausa = isCausa(canonical) ? canonical : "";
  return {
    stage: toStage(rec.stage),
    hits,
    misses,
    nextDue: toISODate(rec.nextDue),
    at: typeof rec.at === "string" ? rec.at : "",
    streak: hasStreak ? toCount(rec.streak) : hits === 0 ? misses : 0,
    causas: asCausas(toCausas(rec.causas)),
    ultimaCausa,
    answeredOn: toISODate(rec.answeredOn)
  };
}
function isDue(rec, today) {
  const r = normalizeRecord(rec);
  return !r.nextDue || r.nextDue <= today;
}
function allCards(state, options = {}) {
  const source = asObject(state);
  const custom = asCardList(source && Array.isArray(source.cards) ? source.cards : []);
  const customIds = new Set(custom.map((c) => c.id));
  let list = [...BASE_CARDS.filter((c) => !customIds.has(c.id)), ...custom];
  if (options.includeHidden !== true) {
    list = list.filter((card) => !isHidden(source?.ocultos, card.id));
  }
  const withTags = asCardList(withTagOverrides(list, source?.tags));
  return asCardList(applyEdits(withTags, source?.edits));
}
function dueIds(state, today) {
  const progress = asObject(asObject(state)?.progress) ?? {};
  return allCards(state).filter((c) => isDue(progress[c.id], today));
}
function upcoming(state, today) {
  const progress = asObject(asObject(state)?.progress) ?? {};
  const out = [];
  allCards(state).forEach((card, index) => {
    const rec = normalizeRecord(progress[card.id]);
    if (rec.nextDue && rec.nextDue > today) out.push({ card, nextDue: rec.nextDue, index });
  });
  out.sort((a, b) => {
    if (a.nextDue < b.nextDue) return -1;
    if (a.nextDue > b.nextDue) return 1;
    return a.index - b.index;
  });
  return out;
}
function totals(state) {
  const progress = asObject(asObject(state)?.progress) ?? {};
  let hits = 0;
  let misses = 0;
  for (const card of allCards(state)) {
    const rec = normalizeRecord(progress[card.id]);
    hits += rec.hits;
    misses += rec.misses;
  }
  return { hits, misses };
}
function hashSeed(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33 ^ text.charCodeAt(i)) >>> 0;
  }
  return hash;
}
function fuzzDays(seed, base) {
  const spread = base >= 30 ? 4 : base >= 12 ? 2 : 1;
  return hashSeed(seed) % (spread + 1);
}
function intervalFor(stage, cardId, today) {
  const s = toStage(stage);
  const base = INTERVALS[s];
  return base + fuzzDays(cardId + "|" + s + "|" + today, base);
}

// src/shared/daily.ts
var DAILY_HISTORY_DAYS = config.history.dailyDays;
var DAILY_MAX_IDS = config.history.dailyMaxIds;
var DIA2 = /^\d{4}-\d{2}-\d{2}$/;
var PROIBIDAS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function asObject4(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value;
}
function toISODay(value) {
  return typeof value === "string" && DIA2.test(value) ? value : null;
}
function normalizeDaily(raw) {
  const out = {};
  const source = asObject4(raw);
  if (!source) return out;
  const keys = Object.keys(source).filter((key) => DIA2.test(key)).sort();
  for (const key of keys.slice(-DAILY_HISTORY_DAYS)) {
    const value = source[key];
    if (!Array.isArray(value)) continue;
    const items = value;
    const ids = /* @__PURE__ */ new Set();
    for (const id of items) {
      if (typeof id !== "string" || id === "" || PROIBIDAS.has(id)) continue;
      ids.add(id);
    }
    if (ids.size === 0) continue;
    out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
  }
  return out;
}
function mergeDaily(local, remote) {
  const a = normalizeDaily(local);
  const b = normalizeDaily(remote);
  const out = {};
  const keys = Array.from(/* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])).sort().slice(-DAILY_HISTORY_DAYS);
  for (const key of keys) {
    const ids = new Set((a[key] ?? []).concat(b[key] ?? []));
    if (ids.size === 0) continue;
    out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
  }
  return out;
}
function dailyFromProgress(progress) {
  const source = asObject4(progress) ?? {};
  const out = {};
  for (const id of Object.keys(source)) {
    if (PROIBIDAS.has(id)) continue;
    const rec = asObject4(source[id]);
    const dia = rec ? toISODay(rec.answeredOn) : null;
    if (!dia) continue;
    const ids = out[dia] ?? [];
    ids.push(id);
    out[dia] = ids;
  }
  return normalizeDaily(out);
}

// src/shared/logic-dashboard.ts
function reviewsToday(progress, today) {
  const source = asObject(progress) ?? {};
  let count = 0;
  for (const id of Object.keys(source)) {
    if (normalizeRecord(source[id]).answeredOn === today) count += 1;
  }
  return count;
}
function toLimit(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
  return n;
}
var CONSTANCIA_DIAS = config.history.constanciaDays;
var CONSTANCIA_OPCOES = Object.freeze([...config.history.constanciaOptions]);
function themeLevel(themes, card) {
  const label = typeof card.tag === "string" && card.tag ? card.tag : defaultTag(card.materia, card.tema);
  const rec = themes[themeKey(label)];
  return rec ? Number(rec.level) || 0 : 0;
}
function queueForToday(progress, cards, themes, today, limit) {
  const saved = asObject(progress) ?? {};
  const map = asThemeMap(normalizeThemes(themes));
  const due = [];
  asCardList(cards).forEach((card, index) => {
    const rec = normalizeRecord(saved[card.id]);
    if (rec.nextDue && rec.nextDue > today) return;
    const late = rec.nextDue ? dayNumber(today) - dayNumber(rec.nextDue) : 0;
    const variacao = card.variacaoDe && rec.answeredOn === null ? 1 : 0;
    due.push({ card, index, late, variacao, streak: rec.streak, level: themeLevel(map, card) });
  });
  due.sort((a, b) => {
    if (a.late !== b.late) return b.late - a.late;
    if (a.variacao !== b.variacao) return b.variacao - a.variacao;
    if (a.streak !== b.streak) return b.streak - a.streak;
    if (a.level !== b.level) return a.level - b.level;
    return a.index - b.index;
  });
  const allowed = Math.max(0, toLimit(limit) - reviewsToday(saved, today));
  return due.slice(0, allowed).map((item) => item.card);
}
function themeRanking(themes, cards, progress, today) {
  const saved = asObject(progress) ?? {};
  const counts = /* @__PURE__ */ new Map();
  const list = Array.isArray(cards) ? cards : [];
  for (const card of list) {
    if (!isRecord(card)) continue;
    const tag = typeof card.tag === "string" ? normalizeTag(card.tag) : "";
    const label = tag || defaultTag(card.materia, card.tema);
    const key = themeKey(label);
    if (!key) continue;
    const cardId = typeof card.id === "string" ? card.id : "";
    const extra = counts.get(key) ?? { label, cards: 0, due: 0, materias: /* @__PURE__ */ new Set() };
    extra.cards += 1;
    if (isDue(saved[cardId], today)) extra.due += 1;
    if (typeof card.materia === "string" && card.materia !== "") extra.materias.add(card.materia);
    counts.set(key, extra);
  }
  const rows = [];
  const seen = /* @__PURE__ */ new Set();
  const normalized = asThemeMap(normalizeThemes(themes));
  for (const [key, rec] of Object.entries(normalized)) {
    const extra = counts.get(key) ?? { cards: 0, due: 0, materias: /* @__PURE__ */ new Set() };
    rows.push({
      key,
      label: rec.label,
      level: rec.level,
      hits: rec.hits,
      misses: rec.misses,
      causas: rec.causas,
      cards: extra.cards,
      due: extra.due,
      materias: [...extra.materias].sort()
    });
    seen.add(key);
  }
  for (const [key, extra] of counts) {
    if (seen.has(key)) continue;
    rows.push({
      key,
      label: extra.label,
      level: 0,
      hits: 0,
      misses: 0,
      causas: asCausas(emptyCausas()),
      cards: extra.cards,
      due: extra.due,
      materias: [...extra.materias].sort()
    });
  }
  rows.sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    if (a.misses !== b.misses) return b.misses - a.misses;
    if (a.due !== b.due) return b.due - a.due;
    if (a.label === b.label) return 0;
    return a.label < b.label ? -1 : 1;
  });
  return rows;
}
function totalCausas(themes) {
  const out = asCausas(emptyCausas());
  for (const rec of Object.values(asThemeMap(normalizeThemes(themes)))) {
    for (const key of CAUSE_NAMES) out[key] += rec.causas[key];
  }
  return out;
}
function summarize(state, today, options = {}) {
  const source = asObject(state) ?? {};
  const cards = allCards(state);
  const due = dueIds(state, today);
  const progress = asObject(source.progress) ?? {};
  const limit = toLimit(options.limit);
  const queue = queueForToday(progress, cards, source.themes, today, limit);
  const { hits, misses } = totals(state);
  return {
    today,
    limit,
    reviewsToday: reviewsToday(progress, today),
    savedAt: typeof source.savedAt === "string" ? source.savedAt : null,
    total: cards.length,
    dueCount: due.length,
    backlog: Math.max(0, due.length - queue.length),
    dueToday: due.map((card) => ({ id: card.id, numero: card.numero, materia: card.materia, tema: card.tema })),
    queueToday: queue.map((card) => card.id),
    upcoming: upcoming(state, today).slice(0, 12).map((item) => ({ id: item.card.id, numero: item.card.numero, materia: item.card.materia, tema: item.card.tema, nextDue: item.nextDue })),
    hits,
    misses,
    causas: totalCausas(source.themes),
    arquivados: hiddenCount(source.ocultos),
    porMateria: diagnosticoCompleto(state, today),
    variacoesPendentes: cards.filter((card) => card.variacaoDe && normalizeRecord(progress[card.id]).answeredOn === null).map((card) => {
      const parent = cards.find((candidate) => candidate.id === card.variacaoDe);
      return {
        id: card.id,
        numero: card.numero,
        variacaoDe: card.variacaoDe,
        paiNumero: parent ? parent.numero : "",
        tag: card.tag || defaultTag(card.materia, card.tema)
      };
    }),
    leeches: cards.map((card) => ({ card, rec: normalizeRecord(progress[card.id]) })).filter((item) => item.rec.streak >= LEECH_AT).map((item) => ({
      id: item.card.id,
      numero: item.card.numero,
      materia: item.card.materia,
      tema: item.card.tema,
      tag: item.card.tag || defaultTag(item.card.materia, item.card.tema),
      streak: item.rec.streak,
      ultimaCausa: item.rec.ultimaCausa,
      causas: item.rec.causas
    })),
    themes: themeRanking(source.themes, cards, progress, today),
    customCards: asCardList(source.cards).map((card) => ({
      id: card.id,
      numero: card.numero,
      materia: card.materia,
      tema: card.tema
    }))
  };
}
function diagnosticoCompleto(state, today) {
  const source = asObject(state);
  const cards = allCards(state);
  const progress = asObject(source?.progress) ?? {};
  const themes = asThemeMap(normalizeThemes(source?.themes));
  const materiaPorTag = /* @__PURE__ */ new Map();
  const rows = /* @__PURE__ */ new Map();
  for (const card of cards) {
    const materia = typeof card.materia === "string" && card.materia !== "" ? card.materia : "Geral";
    const tag = card.tag || defaultTag(card.materia, card.tema);
    const key = themeKey(tag);
    if (key && !materiaPorTag.has(key)) materiaPorTag.set(key, materia);
    const row = rows.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.cartoes += 1;
    if (isDue(progress[card.id], today)) row.pendentes += 1;
    rows.set(materia, row);
  }
  for (const [key, rec] of Object.entries(themes)) {
    const prefixo = typeof rec.label === "string" ? (rec.label.split(" - ")[0] ?? "").trim() : "";
    const materia = materiaPorTag.get(key) || prefixo || "Geral";
    const row = rows.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.acertos += rec.hits;
    row.erros += rec.misses;
    rows.set(materia, row);
  }
  const lista = [...rows.values()].map((row) => ({
    ...row,
    taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null
  }));
  lista.sort((a, b) => {
    const ta = a.taxa === null ? 2 : a.taxa;
    const tb = b.taxa === null ? 2 : b.taxa;
    if (ta !== tb) return ta - tb;
    if (a.erros !== b.erros) return b.erros - a.erros;
    return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
  });
  return lista;
}

// src/shared/logic-respread.ts
function localDayOf(iso, zone, fallback) {
  if (typeof iso !== "string" || iso === "") return fallback;
  const instant = new Date(iso);
  if (!Number.isFinite(instant.getTime())) return fallback;
  return todayISO(zone, instant);
}
function answerDay(iso) {
  return toISODate(iso);
}
function respread(state, options = {}) {
  const zone = isValidTimeZone(options.zone) ? options.zone : DEFAULT_TIME_ZONE;
  const today = toISODate(options.today) || todayISO(zone);
  const source = asObject(state) ?? {};
  const progress = asObject(source.progress) ?? {};
  const out = {};
  const changes = [];
  for (const id of Object.keys(progress)) {
    const rec = normalizeRecord(progress[id]);
    const answered = rec.answeredOn !== null || rec.nextDue !== null || rec.stage > 0 || rec.hits > 0 || rec.misses > 0 || rec.at !== "";
    if (rec.answeredOn !== null || !answered) {
      out[id] = rec;
      continue;
    }
    const anchor = localDayOf(rec.at, zone, today);
    const computed = rec.stage === 0 ? addDays(anchor, 1) : addDays(anchor, intervalFor(rec.stage - 1, id, anchor));
    const nextDue = rec.nextDue && rec.nextDue > computed ? rec.nextDue : computed;
    const next = {
      stage: rec.stage,
      hits: rec.hits,
      misses: rec.misses,
      nextDue,
      at: rec.at,
      streak: rec.streak,
      causas: rec.causas,
      ultimaCausa: rec.ultimaCausa,
      answeredOn: answerDay(anchor)
    };
    out[id] = next;
    if (next.nextDue !== rec.nextDue) changes.push({ id, before: rec.nextDue, after: next.nextDue });
  }
  return {
    state: { ...source, progress: out },
    changes
  };
}

// src/shared/logic-simulado.ts
var AREAS = Object.freeze({
  Exatas: Object.freeze(["Matem\xE1tica", "F\xEDsica", "Qu\xEDmica"]),
  Humanas: Object.freeze(["Hist\xF3ria", "Geografia", "Filosofia", "Sociologia"]),
  Linguagens: Object.freeze(["Portugu\xEAs", "Ingl\xEAs", "Literatura", "Reda\xE7\xE3o"]),
  Biol\u00F3gicas: Object.freeze(["Biologia"])
});

// src/shared/anotacoes.ts
var EXPLICACAO_MAX = config.history.explanationMax;
var SEMANAS_MAX = config.history.weeksMax;
var CONTADOR_MAX = 1e6;
var SEMANA = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
var PROIBIDAS2 = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function asObject5(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value;
}
function contador(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(CONTADOR_MAX, Math.floor(n));
}
function limparTexto(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, EXPLICACAO_MAX).trim();
}
function normalizeExplicacao(value) {
  const source = asObject5(value);
  if (!source) return null;
  const texto2 = limparTexto(source.texto);
  if (texto2 === "") return null;
  return { texto: texto2, at: typeof source.at === "string" ? source.at : "" };
}
function normalizeExplicacoes(raw) {
  const out = {};
  const source = asObject5(raw);
  if (!source) return out;
  for (const key of Object.keys(source)) {
    if (PROIBIDAS2.has(key) || key === "") continue;
    const value = normalizeExplicacao(source[key]);
    if (value) out[key] = value;
  }
  return out;
}
function normalizeSemanas(raw) {
  const source = asObject5(raw);
  if (!source) return {};
  const chaves = Object.keys(source).filter((key) => SEMANA.test(key)).sort().slice(-SEMANAS_MAX);
  const out = {};
  for (const chave of chaves) {
    const value = asObject5(source[chave]);
    if (!value) continue;
    const temas = {};
    const origens = asObject5(value.temas);
    if (origens) {
      for (const tema of Object.keys(origens)) {
        if (PROIBIDAS2.has(tema) || tema === "") continue;
        const conta = asObject5(origens[tema]);
        if (!conta) continue;
        const h = contador(conta.h);
        const m = contador(conta.m);
        if (h === 0 && m === 0) continue;
        temas[tema] = { h, m };
      }
    }
    out[chave] = { at: typeof value.at === "string" ? value.at : "", temas };
  }
  return out;
}

// src/shared/card-alternativas.ts
function textoDaAlternativa(valor) {
  if (typeof valor !== "string") return null;
  const limpo = valor.replace(/\r\n?/g, "\n").split("\n").map((linha) => linha.replace(/\s+$/, "")).join("\n").trim();
  if (limpo === "" || limpo.length > config.simulado.maxAlternative) return null;
  return limpo;
}
function normalizarAlternativas(alternativas, correta) {
  if (!Array.isArray(alternativas)) return null;
  if (alternativas.length < config.simulado.minAlternatives) return null;
  if (alternativas.length > config.simulado.maxAlternatives) return null;
  if (typeof correta !== "number" || !Number.isInteger(correta)) return null;
  if (correta < 0 || correta >= alternativas.length) return null;
  const limpas = [];
  for (const alternativa of alternativas) {
    const limpa = textoDaAlternativa(alternativa);
    if (limpa === null) return null;
    limpas.push(limpa);
  }
  return { alternativas: limpas, correta };
}
function separarAlternativasLegadas(pergunta, resposta) {
  if (typeof pergunta !== "string" || typeof resposta !== "string") return null;
  const inicio = pergunta.lastIndexOf("\n\nA) ");
  if (inicio < 0) return null;
  const enunciado = pergunta.slice(0, inicio).trim();
  if (enunciado === "") return null;
  const linhas = pergunta.slice(inicio + 2).split("\n");
  const alternativas = [];
  let atual = "";
  let proxima = 0;
  for (const linha of linhas) {
    const esperada = String.fromCharCode(65 + proxima);
    if (linha.startsWith(esperada + ") ")) {
      if (proxima > 0) alternativas.push(atual);
      atual = linha.slice(3);
      proxima += 1;
    } else if (proxima > 0) {
      atual += "\n" + linha;
    } else {
      return null;
    }
  }
  if (proxima > 0) alternativas.push(atual);
  const gabarito = /^Resposta correta:\s*([A-E])\)\s*/.exec(resposta.trimStart());
  if (!gabarito) return null;
  const letra = gabarito[1] ?? "";
  const correta = letra.charCodeAt(0) - 65;
  const validadas = normalizarAlternativas(alternativas, correta);
  if (!validadas) return null;
  return { pergunta: enunciado, ...validadas };
}
function normalizarCamposDeAlternativas(item, pergunta, resposta, id) {
  const estruturadas = normalizarAlternativas(item.alternativas, item.correta);
  if (estruturadas) return { pergunta, ...estruturadas };
  const referencia = typeof item.referencia === "string" ? item.referencia : "";
  if (id.startsWith("sim-") && referencia.startsWith("Simulado:")) {
    const legado = separarAlternativasLegadas(pergunta, resposta);
    if (legado) return legado;
  }
  return { pergunta };
}

// src/shared/merge-normalize.ts
var STATE_VERSION = 4;
function emptyState() {
  return {
    version: STATE_VERSION,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: {},
    themeDeleted: [],
    edits: {},
    ocultos: {},
    daily: {},
    explicacoes: {},
    semanas: {},
    last: null
  };
}
function normalizeProgress(raw) {
  const out = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const key of Object.keys(source)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const value = asObject(source[key]);
    if (!value) continue;
    out[key] = normalizeRecord(value);
  }
  return out;
}
function normalizeCards(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const card of raw) {
    const value = asObject(card);
    if (!value) continue;
    if (typeof value.id !== "string" || value.id === "") continue;
    const id = value.id;
    const pergunta = typeof value.pergunta === "string" ? value.pergunta.trim() : "";
    if (pergunta === "") continue;
    const resposta = typeof value.resposta === "string" ? value.resposta.trim() : "";
    if (resposta === "") continue;
    const materia = typeof value.materia === "string" && value.materia.trim() ? value.materia.trim() : "Geral";
    const tema = typeof value.tema === "string" && value.tema.trim() ? value.tema.trim() : "Sem tema";
    const campos = normalizarCamposDeAlternativas(value, pergunta, resposta, id);
    out.push({
      id,
      numero: typeof value.numero === "string" && value.numero ? value.numero : "Extra",
      materia,
      tema,
      tag: normalizeTag(value.tag) || defaultTag(materia, tema),
      pergunta: campos.pergunta,
      resposta,
      dica: typeof value.dica === "string" ? value.dica.trim() : "",
      dica2: typeof value.dica2 === "string" ? value.dica2.trim() : "",
      ...campos.alternativas && campos.correta !== void 0 ? { alternativas: campos.alternativas, correta: campos.correta } : {},
      tipo: typeof value.tipo === "string" && value.tipo ? value.tipo : "outro",
      referencia: typeof value.referencia === "string" ? value.referencia : "",
      origem: value.origem === "chat" ? "chat" : "manual",
      at: typeof value.at === "string" ? value.at : "",
      causaOriginal: normalizeCause(value.causaOriginal),
      variacaoDe: typeof value.variacaoDe === "string" ? value.variacaoDe : "",
      imagem: asCardImage(normalizeImage(value.imagem))
    });
  }
  return out;
}
function normalizeDeleted(raw) {
  if (!Array.isArray(raw)) return [];
  const map = /* @__PURE__ */ new Map();
  for (const item of raw) {
    const value = asObject(item);
    if (!value || typeof value.id !== "string" || value.id === "") continue;
    const id = value.id;
    const at = typeof value.at === "string" ? value.at : "";
    const previous = map.get(id);
    if (previous === void 0 || at > previous) map.set(id, at);
  }
  return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
}
function normalizeState(raw) {
  const value = asObject(raw);
  if (!value) return emptyState();
  const version = Number(value.version);
  const isVersion2 = Number.isFinite(version) && version >= 2;
  const progress = normalizeProgress(isVersion2 ? value.progress : value);
  const cards = isVersion2 ? normalizeCards(value.cards) : [];
  const tags = asTagOverrides(isVersion2 ? normalizeTagOverrides(value.tags) : {});
  const themeDeleted = asThemeDeletedList(isVersion2 ? normalizeThemeDeleted(value.themeDeleted) : []);
  const temMapa = Object.prototype.hasOwnProperty.call(value, "themes");
  const temasGravados = asThemeMap(temMapa ? normalizeThemes(value.themes) : {});
  const deveSemear = !temMapa || Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0;
  const base = deveSemear ? asThemeMap(seedThemes(withTagOverrides(allCards({ cards }), tags), progress)) : temasGravados;
  const daily = asDailyMap(mergeDaily(asDailyMap(normalizeDaily(value.daily)), asDailyMap(dailyFromProgress(progress))));
  return {
    version: STATE_VERSION,
    progress,
    cards,
    deleted: asDeletedList(isVersion2 ? normalizeDeleted(value.deleted) : []),
    themes: asThemeMap(applyThemeTombstones(base, themeDeleted)),
    tags,
    themeDeleted,
    edits: asEditMap(isVersion2 ? normalizeEdits(value.edits) : {}),
    ocultos: asHiddenMap(isVersion2 ? normalizeHidden(value.ocultos) : {}),
    daily,
    explicacoes: asExplicacoesMap(isVersion2 ? normalizeExplicacoes(value.explicacoes) : {}),
    semanas: asSemanasMap(isVersion2 ? normalizeSemanas(value.semanas) : {}),
    last: null
  };
}

// src/host/store.ts
var APP_ID = "dsh-flashcards";
function asStoredState(value) {
  return isRecord(value) ? value : {};
}
async function ignoreFileCleanup(operation) {
  await operation.catch(() => {
  });
}
function createStore(dir2, options = {}) {
  const file = path4.join(dir2, FILE_NAME);
  const backup = path4.join(dir2, BACKUP_NAME);
  const lock = file + ".lock";
  const legacyFile = typeof options.legacyFile === "string" && options.legacyFile !== "" ? options.legacyFile : null;
  const timeZone = typeof options.timeZone === "string" && options.timeZone !== "" ? options.timeZone : DEFAULT_TIME_ZONE;
  const now = typeof options.now === "function" ? options.now : () => /* @__PURE__ */ new Date();
  let tail = Promise.resolve();
  function serial(task) {
    const run = tail.then(task, task);
    tail = run.then(() => void 0, () => void 0);
    return run;
  }
  async function readLegacy() {
    if (!legacyFile) return { kind: "missing" };
    return readJsonFile(legacyFile);
  }
  async function quarantine() {
    const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
    const target = path4.join(dir2, "state.corrupt-" + stamp + ".json");
    await ignoreFileCleanup(fs3.rename(file, target));
    const names = (await fs3.readdir(dir2).catch(() => [])).filter((name) => name.startsWith("state.corrupt-")).sort();
    while (names.length > 3) {
      const oldest = names.shift();
      if (oldest === void 0) break;
      await ignoreFileCleanup(fs3.rm(path4.join(dir2, oldest), { force: true }));
    }
  }
  function precisaMigrar(state) {
    const version = Number(state && state.version);
    return !Number.isFinite(version) || version < STATE_VERSION;
  }
  function avisar(mensagem, error) {
    const detalhe = error instanceof Error ? " (" + error.message + ")" : "";
    console.warn("[dsh-flashcards] " + mensagem + detalhe);
  }
  async function loadEffective() {
    const main = await readJsonFile(file);
    if (main.kind === "ok") return { state: main.value, needsWrite: precisaMigrar(main.value) };
    if (main.kind === "corrupt") {
      await quarantine();
      const saved = await readJsonFile(backup);
      if (saved.kind === "ok") return { state: saved.value, needsWrite: true };
      return { state: null, needsWrite: false };
    }
    const legacy = await readLegacy();
    if (legacy.kind === "ok") return { state: legacy.value, needsWrite: true };
    return { state: null, needsWrite: false };
  }
  async function writeNow(state) {
    assertState(state);
    const normalized = asStoredState(normalizeState(state));
    const payload = {
      ...normalized,
      app: APP_ID,
      savedAt: now().toISOString()
    };
    const text = JSON.stringify(payload, null, 2) + "\n";
    await fs3.mkdir(dir2, { recursive: true, mode: 448 });
    const main = await readJsonFile(file);
    if (main.kind === "ok") {
      await fs3.copyFile(file, backup);
      if (precisaMigrar(main.value)) {
        try {
          const antigo = await fs3.readFile(file, "utf8");
          await savePreMigration(dir2, antigo, now().toISOString());
        } catch (error) {
          avisar("nao consegui guardar o backup de pre-migracao", error);
        }
      }
    } else if (main.kind === "corrupt") {
      await quarantine();
    }
    await writeAtomic(file, text, { mode: 384 });
    try {
      await saveDaily(dir2, text, todayISO(timeZone, now()));
    } catch (error) {
      avisar("nao consegui guardar o backup diario", error);
    }
    return payload;
  }
  return {
    dir: dir2,
    file,
    backup,
    legacyFile,
    /** @returns estado atual ou null quando ainda nao existe */
    async read() {
      const main = await readJsonFile(file);
      if (main.kind === "ok" && !precisaMigrar(main.value)) return main.value;
      if (main.kind === "missing") {
        const legacy = await readLegacy();
        if (legacy.kind !== "ok") return null;
      }
      return serial(() => withLock(lock, async () => {
        const loaded = await loadEffective();
        if (!loaded.state) return null;
        if (loaded.needsWrite) {
          try {
            return await writeNow(loaded.state);
          } catch (error) {
            avisar("nao consegui migrar o estado agora", error);
            return asStoredState(normalizeState(loaded.state));
          }
        }
        return loaded.state;
      }));
    },
    /**
     * @param state estado a gravar
     * @returns o que foi gravado.
     */
    write(state) {
      return serial(() => withLock(lock, async () => writeNow(state)));
    },
    /**
     * Le o estado atual, deixa a funcao mudar e grava, tudo na mesma fila e
     * sob a mesma trava. Serve para acrescentar cartao ou fundir o que o
     * painel mandou sem apagar o que outro processo acabou de gravar.
     *
     * @param change funcao que altera o estado lido
     */
    mutate(change) {
      return serial(() => withLock(lock, async () => {
        const loaded = await loadEffective();
        const base = asStoredState(normalizeState(loaded.state ?? emptyState()));
        const next = await change(base);
        return writeNow(next);
      }));
    }
  };
}
function assertState(state) {
  if (!isRecord(state)) {
    throw new Error("o estado precisa ser um objeto");
  }
  if (state.progress !== void 0 && (state.progress === null || typeof state.progress !== "object" || Array.isArray(state.progress))) {
    throw new Error("progress precisa ser um objeto");
  }
  if (state.cards !== void 0 && !Array.isArray(state.cards)) {
    throw new Error("cards precisa ser uma lista");
  }
  if (state.deleted !== void 0 && !Array.isArray(state.deleted)) {
    throw new Error("deleted precisa ser uma lista");
  }
  if (state.last !== void 0 && state.last !== null && typeof state.last !== "object") {
    throw new Error("last precisa ser um objeto ou nulo");
  }
}

// src/host/settings.ts
import { readFileSync } from "node:fs";
import path6 from "node:path";

// src/shared/sources.ts
var MAX_ALLOWED_DOMAINS = config.sources.maxAllowedDomains;
var MAX_DOMAIN_LENGTH = config.sources.maxDomainLength;
var DEFAULT_ALLOWED_DOMAINS = Object.freeze([]);
var RESERVED_SUFFIXES = /* @__PURE__ */ new Set([
  "com",
  "br",
  "org",
  "net",
  "edu",
  "gov",
  "io",
  "co",
  "dev",
  "app",
  "info",
  "biz",
  "me",
  "tv",
  "xyz",
  "online",
  "site",
  "com.br",
  "org.br",
  "net.br",
  "gov.br",
  "edu.br",
  "art.br",
  "blog.br",
  "eco.br"
]);
var LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
function textOf(value) {
  return typeof value === "string" ? value.trim() : "";
}
function normalizeHost(host) {
  return textOf(host).toLowerCase().replace(/\.+$/, "");
}
function motivoDoHost(host) {
  if (host === "") return "informe um dom\xEDnio";
  if (host.length > MAX_DOMAIN_LENGTH) return "o dom\xEDnio passa de " + MAX_DOMAIN_LENGTH + " caracteres";
  if (RESERVED_SUFFIXES.has(host)) return "este \xE9 um sufixo gen\xE9rico; use o dom\xEDnio completo (ex.: exemplo.com.br)";
  if (!host.includes(".")) return "use o dom\xEDnio completo, com ponto (ex.: exemplo.com.br)";
  const labels = host.split(".");
  if (labels.some((label) => !LABEL.test(label))) {
    return "o dom\xEDnio tem caractere fora de letra, n\xFAmero e h\xEDfen";
  }
  return "";
}
function normalizeDomain(input) {
  const raw = textOf(input);
  if (raw === "") return { ok: false, motivo: "informe um dom\xEDnio" };
  if (/\s/.test(raw)) return { ok: false, motivo: "o dom\xEDnio n\xE3o pode ter espa\xE7o" };
  if (raw.includes("*")) return { ok: false, motivo: "n\xE3o use asterisco; informe o dom\xEDnio exato" };
  const comEsquema = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || raw.startsWith("//");
  let parsed;
  try {
    parsed = new URL(comEsquema ? raw.startsWith("//") ? "http:" + raw : raw : "http://" + raw);
  } catch {
    return { ok: false, motivo: "dom\xEDnio inv\xE1lido" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, motivo: "use apenas endere\xE7o http ou https" };
  }
  if (parsed.username !== "" || parsed.password !== "") {
    return { ok: false, motivo: "n\xE3o inclua usu\xE1rio ou senha no dom\xEDnio" };
  }
  if (parsed.port !== "") {
    return { ok: false, motivo: "n\xE3o use porta; informe s\xF3 o dom\xEDnio" };
  }
  const host = normalizeHost(parsed.hostname);
  const motivo = motivoDoHost(host);
  if (motivo !== "") return { ok: false, motivo };
  return { ok: true, domain: host };
}
function parseAllowedDomains(value) {
  if (!Array.isArray(value)) {
    return { ok: false, motivo: "a lista de fontes precisa ser uma lista de dom\xEDnios" };
  }
  if (value.length > MAX_ALLOWED_DOMAINS) {
    return { ok: false, motivo: "a lista passa de " + MAX_ALLOWED_DOMAINS + " dom\xEDnios" };
  }
  const items = value;
  const out = [];
  for (const item of items) {
    const parsed = normalizeDomain(item);
    if (!parsed.ok) {
      const entrada = typeof item === "string" ? '"' + item.trim() + '"' : "um item da lista";
      return { ok: false, motivo: entrada + " n\xE3o serve: " + parsed.motivo };
    }
    if (!out.includes(parsed.domain)) out.push(parsed.domain);
  }
  return { ok: true, domains: out };
}
function defaultAllowedDomains() {
  return [...DEFAULT_ALLOWED_DOMAINS];
}

// src/host/workspace.ts
import { statSync } from "node:fs";
import path5 from "node:path";
var MAX_ROOT_LENGTH = config.workspace.maxRootLength;
var MAX_ROOTS = config.workspace.maxRoots;
function normalizeRoots(roots) {
  if (!Array.isArray(roots)) return [];
  const out = [];
  for (const item of roots) {
    if (typeof item !== "string" || item.trim() === "") continue;
    const resolved = path5.resolve(item.trim());
    out.push(resolved.length > path5.parse(resolved).root.length ? resolved.replace(/[\\/]+$/, "") : resolved);
  }
  return [...new Set(out)];
}
function parseWorkspaceRoots(value) {
  const bruto = typeof value === "string" ? [value] : value;
  if (!Array.isArray(bruto)) {
    return { ok: false, motivo: "A pasta de estudos precisa ser um caminho de texto." };
  }
  const caminhos = [];
  for (const item of bruto) {
    if (typeof item !== "string") {
      return { ok: false, motivo: "A pasta de estudos precisa ser um caminho de texto." };
    }
    const texto2 = item.trim();
    if (texto2 === "") continue;
    if (texto2.length > MAX_ROOT_LENGTH) {
      return { ok: false, motivo: "A pasta de estudos precisa ter um caminho de at\xE9 " + MAX_ROOT_LENGTH + " caracteres." };
    }
    if (texto2.includes("\0")) {
      return { ok: false, motivo: "A pasta de estudos tem um caractere inv\xE1lido." };
    }
    if (!path5.isAbsolute(texto2)) {
      return { ok: false, motivo: "A pasta de estudos precisa ser um caminho absoluto." };
    }
    caminhos.push(texto2);
  }
  const roots = normalizeRoots(caminhos);
  if (roots.length > MAX_ROOTS) {
    return { ok: false, motivo: "Escolha no m\xE1ximo " + MAX_ROOTS + " pastas de estudo." };
  }
  return { ok: true, roots };
}
function checkWorkspaceRoots(roots) {
  for (const root of roots) {
    let stat;
    try {
      stat = statSync(root);
    } catch {
      return "A pasta de estudos n\xE3o existe ou n\xE3o pode ser lida: " + root;
    }
    if (!stat.isDirectory()) {
      return "O caminho da pasta de estudos aponta para um arquivo, n\xE3o para uma pasta: " + root;
    }
  }
  return "";
}

// src/host/settings-patch.ts
var SettingsValidationError = class extends Error {
};
function isValidExamDate(value) {
  if (value === "") return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split("-").map(Number);
  const [ano, mes, dia] = parts;
  if (ano === void 0 || mes === void 0 || dia === void 0) return false;
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}
function isValidDailyLimit(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= config.daily.maxLimit;
}
function normalizeSettingsUpdate(patch, options = {}) {
  const clean = {};
  if (patch.submitFromChats !== void 0) {
    if (typeof patch.submitFromChats !== "boolean") {
      throw new SettingsValidationError("submitFromChats precisa ser verdadeiro ou falso");
    }
    clean.submitFromChats = patch.submitFromChats;
  }
  if (patch.timeZone !== void 0) {
    if (typeof patch.timeZone !== "string" || !isValidTimeZone(patch.timeZone)) {
      throw new SettingsValidationError("timeZone invalido");
    }
    clean.timeZone = patch.timeZone;
  }
  if (patch.dailyLimit !== void 0) {
    if (!isValidDailyLimit(patch.dailyLimit)) {
      throw new SettingsValidationError("dailyLimit precisa ser um inteiro de 1 a " + config.daily.maxLimit);
    }
    clean.dailyLimit = Number(patch.dailyLimit);
  }
  if (patch.sourcesEnabled !== void 0) {
    if (typeof patch.sourcesEnabled !== "boolean") {
      throw new SettingsValidationError("sourcesEnabled precisa ser verdadeiro ou falso");
    }
    clean.sourcesEnabled = patch.sourcesEnabled;
  }
  if (patch.allowSourceRequests !== void 0) {
    if (typeof patch.allowSourceRequests !== "boolean") {
      throw new SettingsValidationError("allowSourceRequests precisa ser verdadeiro ou falso");
    }
    clean.allowSourceRequests = patch.allowSourceRequests;
  }
  if (patch.allowedDomains !== void 0) {
    const parsed = parseAllowedDomains(patch.allowedDomains);
    if (!parsed.ok) throw new SettingsValidationError(parsed.motivo);
    clean.allowedDomains = parsed.domains;
  }
  if (patch.workspaceRoots !== void 0) {
    const pastas = parseWorkspaceRoots(patch.workspaceRoots);
    if (!pastas.ok) throw new SettingsValidationError(pastas.motivo);
    if (options.checkExists !== false) {
      const problema = checkWorkspaceRoots(pastas.roots);
      if (problema) throw new SettingsValidationError(problema);
    }
    clean.workspaceRoots = pastas.roots;
  }
  if (patch.examName !== void 0) {
    if (typeof patch.examName !== "string") throw new SettingsValidationError("examName precisa ser texto");
    const nome = patch.examName.trim();
    if (nome.length > 80) throw new SettingsValidationError("examName precisa ter at\xE9 80 caracteres");
    if (/[\r\n]/.test(nome)) throw new SettingsValidationError("examName nao pode ter quebra de linha");
    clean.examName = nome;
  }
  if (patch.examDate !== void 0) {
    if (typeof patch.examDate !== "string") throw new SettingsValidationError("examDate precisa ser texto");
    const dia = patch.examDate.trim();
    if (!isValidExamDate(dia)) {
      throw new SettingsValidationError("examDate precisa ser vazio ou uma data AAAA-MM-DD v\xE1lida");
    }
    clean.examDate = dia;
  }
  return clean;
}

// src/host/settings.ts
var SETTINGS_NAME = "settings.json";
var DEFAULT_SETTINGS = Object.freeze({
  submitFromChats: true,
  timeZone: DEFAULT_TIME_ZONE,
  dailyLimit: config.daily.defaultLimit,
  // A trava de fontes nasce ligada com a lista do documento. Desligar e trocar
  // a lista e decisao do painel, nao do codigo.
  sourcesEnabled: true,
  allowedDomains: defaultAllowedDomains(),
  allowSourceRequests: true,
  // Nome que aparece no topo do painel. Vazio deixa so "vestibular".
  examName: "",
  // Dia da prova, no formato AAAA-MM-DD. Vazio desliga a contagem.
  examDate: "",
  updatedAt: ""
});
function createSettings(dir2) {
  const file = path6.join(dir2, SETTINGS_NAME);
  const lock = file + ".lock";
  let current = { ...DEFAULT_SETTINGS, allowedDomains: [...DEFAULT_SETTINGS.allowedDomains] };
  let tail = Promise.resolve();
  function serial(task) {
    const run = tail.then(task, task);
    tail = run.then(() => void 0, () => void 0);
    return run;
  }
  function applyValue(value) {
    if (!isRecord(value)) return;
    if (typeof value.submitFromChats === "boolean") current.submitFromChats = value.submitFromChats;
    if (typeof value.timeZone === "string" && isValidTimeZone(value.timeZone)) current.timeZone = value.timeZone;
    if (isValidDailyLimit(value.dailyLimit)) current.dailyLimit = Number(value.dailyLimit);
    if (typeof value.sourcesEnabled === "boolean") current.sourcesEnabled = value.sourcesEnabled;
    if (typeof value.allowSourceRequests === "boolean") current.allowSourceRequests = value.allowSourceRequests;
    if (typeof value.examDate === "string" && isValidExamDate(value.examDate)) {
      current.examDate = value.examDate;
    }
    if (typeof value.examName === "string") {
      const nome = value.examName.trim();
      if (nome.length <= 80 && !/[\r\n]/.test(nome)) current.examName = nome;
    }
    if (Object.prototype.hasOwnProperty.call(value, "workspaceRoots")) {
      const pastas = parseWorkspaceRoots(value.workspaceRoots);
      current.workspaceRoots = pastas.ok ? pastas.roots : [];
    }
    const fontes = parseAllowedDomains(value.allowedDomains);
    if (fontes.ok) current.allowedDomains = fontes.domains;
    if (typeof value.updatedAt === "string") current.updatedAt = value.updatedAt;
  }
  function readFromDisk() {
    try {
      const parsed = JSON.parse(readFileSync(file, "utf8"));
      applyValue(parsed);
    } catch {
    }
  }
  readFromDisk();
  async function persist(patch) {
    return serial(() => withLock(lock, async () => {
      const saved = await readJsonFile(file);
      const base = saved.kind === "ok" ? saved.value : { ...current };
      const payload = { ...base, ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
      const fontes = parseAllowedDomains(payload.allowedDomains);
      payload.allowedDomains = fontes.ok ? fontes.domains : current.allowedDomains;
      if (typeof payload.sourcesEnabled !== "boolean") payload.sourcesEnabled = current.sourcesEnabled;
      if (typeof payload.allowSourceRequests !== "boolean") payload.allowSourceRequests = current.allowSourceRequests;
      if (Object.prototype.hasOwnProperty.call(payload, "workspaceRoots")) {
        const pastas = parseWorkspaceRoots(payload.workspaceRoots);
        payload.workspaceRoots = pastas.ok ? pastas.roots : Array.isArray(current.workspaceRoots) ? current.workspaceRoots : [];
      } else if (Array.isArray(current.workspaceRoots)) {
        payload.workspaceRoots = current.workspaceRoots;
      }
      await writeAtomic(file, JSON.stringify(payload, null, 2) + "\n", { mode: 384 });
      applyValue(payload);
      return { ...current, allowedDomains: [...current.allowedDomains] };
    }));
  }
  return {
    dir: dir2,
    file,
    get submitFromChats() {
      return current.submitFromChats;
    },
    get timeZone() {
      return current.timeZone;
    },
    get dailyLimit() {
      return current.dailyLimit;
    },
    get sourcesEnabled() {
      return current.sourcesEnabled;
    },
    get allowedDomains() {
      return [...current.allowedDomains];
    },
    get allowSourceRequests() {
      return current.allowSourceRequests;
    },
    get examName() {
      return current.examName;
    },
    get examDate() {
      return current.examDate;
    },
    get workspaceRoots() {
      return Array.isArray(current.workspaceRoots) ? [...current.workspaceRoots] : [];
    },
    snapshot() {
      return {
        ...current,
        workspaceRoots: this.workspaceRoots,
        allowedDomains: [...current.allowedDomains]
      };
    },
    /**
     * Relê o arquivo sem esperar. Serve para o host perceber uma troca feita
     * pelo comando de linha ou por outro processo, sem precisar religar.
     */
    refreshSync() {
      readFromDisk();
      return { ...current };
    },
    async load() {
      const saved = await readJsonFile(file);
      if (saved.kind === "ok") applyValue(saved.value);
      return this.snapshot();
    },
    /**
     * Valida todos os campos antes de tocar no disco e aplica o lote em uma
     * única trava, leitura e escrita atômica. Se algum campo for invalido,
     * nada muda em memória nem no arquivo.
     */
    async update(patch, options = {}) {
      const clean = normalizeSettingsUpdate(patch, options);
      const mudou = clean.submitFromChats !== void 0 && clean.submitFromChats !== current.submitFromChats || clean.timeZone !== void 0 && clean.timeZone !== current.timeZone || clean.dailyLimit !== void 0 && clean.dailyLimit !== current.dailyLimit || clean.sourcesEnabled !== void 0 && clean.sourcesEnabled !== current.sourcesEnabled || clean.allowSourceRequests !== void 0 && clean.allowSourceRequests !== current.allowSourceRequests || clean.examName !== void 0 && clean.examName !== current.examName || clean.examDate !== void 0 && clean.examDate !== current.examDate || clean.allowedDomains !== void 0 && clean.allowedDomains.join("\n") !== current.allowedDomains.join("\n") || clean.workspaceRoots !== void 0 && JSON.stringify(clean.workspaceRoots) !== JSON.stringify(this.workspaceRoots);
      if (!mudou) return this.snapshot();
      return persist(clean);
    },
    async setSubmitFromChats(enabled) {
      if (typeof enabled !== "boolean") throw new Error("submitFromChats precisa ser verdadeiro ou falso");
      return this.update({ submitFromChats: enabled });
    },
    async setTimeZone(zone) {
      if (typeof zone !== "string" || !isValidTimeZone(zone)) throw new Error("timeZone invalido");
      return this.update({ timeZone: zone });
    },
    /**
     * Semeia a pasta que veio do patch na primeira execucao, sem sobrescrever
     * uma escolha ja gravada. A semente fica em memoria e a primeira gravacao
     * de qualquer ajuste leva a pasta para o disco.
     */
    async setExamName(value) {
      if (typeof value !== "string") throw new Error("examName precisa ser texto");
      const nome = value.trim();
      if (nome.length > 80) throw new Error("examName precisa ter at\xE9 80 caracteres");
      if (/[\r\n]/.test(nome)) throw new Error("examName nao pode ter quebra de linha");
      return this.update({ examName: nome });
    },
    /**
     * Dia da prova. Vazio desliga a contagem e o bloco de ritmo no painel.
     */
    async setExamDate(value) {
      if (typeof value !== "string") throw new Error("examDate precisa ser texto");
      const dia = value.trim();
      if (!isValidExamDate(dia)) throw new Error("examDate precisa ser uma data AAAA-MM-DD v\xE1lida");
      return this.update({ examDate: dia });
    },
    seedWorkspaceRoots(value) {
      if (current.workspaceRoots !== void 0) return this.snapshot();
      const pastas = parseWorkspaceRoots(value);
      current.workspaceRoots = pastas.ok ? pastas.roots : [];
      return this.snapshot();
    },
    /**
     * Troca a pasta de estudos. A tela confere existencia e tipo; a semente do
     * patch passa `checkExists: false` porque o caminho pode ser de outra
     * maquina.
     */
    async setWorkspaceRoots(value, options = {}) {
      const pastas = parseWorkspaceRoots(value);
      if (!pastas.ok) throw new Error(pastas.motivo);
      if (options.checkExists !== false) {
        const problema = checkWorkspaceRoots(pastas.roots);
        if (problema) throw new Error(problema);
      }
      return this.update({ workspaceRoots: pastas.roots }, { checkExists: false });
    },
    /**
     * Quantas revisoes o painel mostra por dia. O teto existe para uma prova
     * inteira cadastrada de uma vez nao virar uma parede de cartoes.
     */
    async setDailyLimit(value) {
      if (!isValidDailyLimit(value)) {
        throw new Error("dailyLimit precisa ser um inteiro de 1 a " + config.daily.maxLimit);
      }
      const limit = Number(value);
      return this.update({ dailyLimit: limit });
    },
    /**
     * Liga ou desliga a trava de fontes. Desligada, o prompt so recomenda as
     * fontes e o guard deixa qualquer leitura passar.
     */
    async setSourcesEnabled(enabled) {
      if (typeof enabled !== "boolean") throw new Error("sourcesEnabled precisa ser verdadeiro ou falso");
      return this.update({ sourcesEnabled: enabled });
    },
    /**
     * Permite que o agente peca a liberacao de um dominio pelo chat. O pedido
     * passa por aprovacao; sem isso, so o painel mexe na lista.
     */
    async setAllowSourceRequests(enabled) {
      if (typeof enabled !== "boolean") throw new Error("allowSourceRequests precisa ser verdadeiro ou falso");
      return this.update({ allowSourceRequests: enabled });
    },
    /**
     * Troca a lista inteira. Uma lista vazia e valida e significa que nada
     * pode ser aberto enquanto a trava estiver ligada.
     */
    async setAllowedDomains(value) {
      const parsed = parseAllowedDomains(value);
      if (!parsed.ok) throw new Error(parsed.motivo);
      return this.update({ allowedDomains: parsed.domains });
    }
  };
}

// src/cli/parse.ts
function parseInvocation(argv) {
  const [, , command2, ...rest2] = argv;
  return { command: command2, rest: rest2 };
}
function createArgReader(rest2) {
  function arg(name) {
    const index = rest2.indexOf("--" + name);
    return index >= 0 ? rest2[index + 1] : void 0;
  }
  function text(name, fallback) {
    const value = arg(name);
    return typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;
  }
  return { arg, text };
}

// src/cli/commands.ts
import { promises as fs5 } from "node:fs";
import path8 from "node:path";

// src/host/card.ts
import { randomUUID } from "node:crypto";
function newCardId() {
  return "c" + randomUUID();
}
function nextNumero(cards, prefix) {
  const pattern = new RegExp("^" + prefix + " (\\d+)$");
  let max = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!isRecord(card) || typeof card.numero !== "string") continue;
    const match = pattern.exec(card.numero);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return prefix + " " + (max + 1);
}
function buildCard(clean, cards, now, options = {}) {
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now : /* @__PURE__ */ new Date();
  const origem = options.origem === "manual" ? "manual" : "chat";
  const alternativas = normalizarAlternativas(clean.alternativas, clean.correta);
  return {
    id: newCardId(),
    numero: nextNumero(cards, options.prefix || "Chat"),
    materia: clean.materia,
    tema: clean.tema,
    tag: clean.tag,
    pergunta: clean.pergunta,
    resposta: clean.resposta,
    dica: typeof clean.dica === "string" ? clean.dica : "",
    dica2: typeof clean.dica2 === "string" ? clean.dica2 : "",
    ...alternativas ? alternativas : {},
    tipo: clean.tipo,
    referencia: clean.referencia,
    causaOriginal: typeof clean.causa === "string" ? clean.causa : "",
    variacaoDe: typeof clean.variacaoDe === "string" ? clean.variacaoDe : "",
    origem,
    at: stamp.toISOString()
  };
}

// src/host/submit.ts
var TIPOS = /* @__PURE__ */ new Set(["questao_errada", "tema_dificil", "duvida", "outro"]);
function singleLine(value, label, max) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("informe " + label);
  }
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length > max) throw new Error(label + " passa de " + max + " caracteres");
  return clean;
}
function multiLine(value, label, max) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("informe " + label);
  }
  const clean = value.replace(/\r\n?/g, "\n").split("\n").map((line) => line.replace(/\s+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length > max) throw new Error(label + " passa de " + max + " caracteres");
  return clean;
}
function normalizeSubmission(input) {
  if (!isRecord(input)) {
    throw new Error("os dados da dificuldade precisam ser um objeto");
  }
  const tipo = typeof input.tipo === "string" && TIPOS.has(input.tipo) ? input.tipo : "outro";
  const referencia = typeof input.referencia === "string" && input.referencia.trim() !== "" ? singleLine(input.referencia, "a referencia", 200) : "";
  const dica = typeof input.dica === "string" && input.dica.trim() !== "" ? singleLine(input.dica, "a dica", config.edits.hint) : "";
  const dica2 = typeof input.dica2 === "string" && input.dica2.trim() !== "" ? singleLine(input.dica2, "a segunda dica", config.edits.hint2) : "";
  const variacaoDe = typeof input.variacaoDe === "string" && input.variacaoDe.trim() !== "" ? singleLine(input.variacaoDe, "a variacao", 200) : "";
  const causaBruta = typeof input.causa === "string" ? input.causa.trim() : "";
  const causa = causaBruta === "" ? "" : normalizeCause(causaBruta);
  if (causaBruta !== "" && causa === "") {
    throw new Error("a causa precisa ser " + CAUSAS.join(", ") + " ou ficar em branco");
  }
  let alternativas;
  let correta;
  if (input.alternativas !== void 0 || input.correta !== void 0) {
    const lidas = normalizarAlternativas(input.alternativas, input.correta);
    if (!lidas) {
      throw new Error("informe de 2 a 5 alternativas n\xE3o vazias e o \xEDndice correto come\xE7ando em zero");
    }
    alternativas = lidas.alternativas;
    correta = lidas.correta;
  }
  const materia = singleLine(input.materia, "a materia", 60);
  const tema = singleLine(input.tema, "o tema", config.themes.maxLabelLength);
  const tag = typeof input.tag === "string" && input.tag.trim() !== "" ? cleanTag(input.tag) : defaultTag(materia, tema);
  return {
    materia,
    tema,
    tag,
    pergunta: multiLine(input.pergunta, "a pergunta", config.edits.question),
    resposta: multiLine(input.resposta, "a resposta", config.edits.answer),
    dica,
    dica2,
    ...alternativas && correta !== void 0 ? { alternativas, correta } : {},
    tipo,
    referencia,
    causa,
    variacaoDe
  };
}
function resolverVariacao(state, entrada) {
  const clean = entrada;
  if (!clean.variacaoDe) return { clean, parentNumero: "" };
  let parent = null;
  for (const candidate of allCards(state)) {
    if (isRecord(candidate) && candidate.id === clean.variacaoDe) {
      parent = candidate;
      break;
    }
  }
  if (!parent) throw new Error("a variacao precisa apontar para um cartao existente");
  if (parent.variacaoDe) throw new Error("nao crie variacao de variacao");
  const materia = typeof parent.materia === "string" ? parent.materia : "";
  const tema = typeof parent.tema === "string" ? parent.tema : "";
  const tag = typeof parent.tag === "string" ? parent.tag : "";
  return {
    clean: {
      ...clean,
      materia,
      tema,
      tag: tag || defaultTag(materia, tema)
    },
    parentNumero: typeof parent.numero === "string" ? parent.numero : ""
  };
}

// src/host/results.ts
var MAX_BATCH = config.themes.maxBatch;
function toCauseCounts(value) {
  if (!isRecord(value)) return void 0;
  const { conceito, conta, leitura, chute } = value;
  if (typeof conceito !== "number" || typeof conta !== "number" || typeof leitura !== "number") return void 0;
  return { conceito, conta, leitura, chute: typeof chute === "number" ? chute : 0 };
}
function toThemeRecord(value) {
  if (!isRecord(value)) return null;
  if (typeof value.label !== "string" || typeof value.level !== "number" || typeof value.hits !== "number" || typeof value.misses !== "number" || typeof value.at !== "string") return null;
  const causas = toCauseCounts(value.causas);
  if (causas === void 0) {
    return { label: value.label, level: value.level, hits: value.hits, misses: value.misses, at: value.at };
  }
  return { label: value.label, level: value.level, hits: value.hits, misses: value.misses, at: value.at, causas };
}
function toThemeMap(raw) {
  const normalized = normalizeThemes(raw);
  const out = {};
  if (!isRecord(normalized)) return out;
  for (const [key, value] of Object.entries(normalized)) {
    const theme = toThemeRecord(value);
    if (theme !== null) out[key] = theme;
  }
  return out;
}
function batch(value, label) {
  if (value === void 0 || value === null) return 0;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > MAX_BATCH) {
    throw new Error(label + " precisa ser um numero inteiro de 0 a " + MAX_BATCH);
  }
  return n;
}
function normalizeResult(input) {
  if (!isRecord(input)) {
    throw new Error("os dados do resultado precisam ser um objeto");
  }
  const tag = typeof input.tag === "string" && input.tag.trim() !== "" ? cleanTag(input.tag) : "";
  if (tag === "") throw new Error("informe a tag do tema");
  const acertos = batch(input.acertos, "acertos");
  const erros = batch(input.erros, "erros");
  if (acertos + erros === 0) throw new Error("informe pelo menos um acerto ou um erro");
  return { tag, acertos, erros };
}
async function submitResult({ store: store2, input, now = /* @__PURE__ */ new Date() }) {
  const clean = normalizeResult(input);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
  const holder = { theme: null };
  const saved = await store2.mutate((state) => {
    const themes = applyThemeResult(state.themes, {
      tag: clean.tag,
      acertos: clean.acertos,
      erros: clean.erros,
      at: stamp
    });
    const updated = isRecord(themes) ? themes[themeKey(clean.tag)] : void 0;
    holder.theme = toThemeRecord(updated);
    return { ...state, version: 2, themes };
  });
  if (!holder.theme) throw new Error("nao consegui gravar o resultado do tema");
  return {
    tag: clean.tag,
    theme: holder.theme,
    savedAt: saved.savedAt
  };
}
async function setThemeLevel({ store: store2, tag, nivel, now = /* @__PURE__ */ new Date() }) {
  if (typeof tag !== "string" || tag.trim() === "") throw new Error("informe a tag do tema");
  const label = cleanTag(tag);
  const level = Number(nivel);
  if (!Number.isInteger(level) || level < 0 || level > THEME_MAX) {
    throw new Error("o nivel precisa ser um numero inteiro de 0 a " + THEME_MAX);
  }
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
  const holder = { theme: null };
  await store2.mutate((state) => {
    const themes = toThemeMap(state.themes);
    const key = themeKey(label);
    const previous = themes[key] || { label, level: 0, hits: 0, misses: 0, at: "" };
    const next = { ...previous, label, level, at: stamp > previous.at ? stamp : previous.at };
    holder.theme = next;
    return { ...state, version: 2, themes: { ...themes, [key]: next } };
  });
  if (!holder.theme) throw new Error("nao consegui gravar o nivel do tema");
  return { tag: label, theme: holder.theme };
}
async function renameStoredTheme({ store: store2, tag, novo, now = /* @__PURE__ */ new Date() }) {
  if (typeof tag !== "string" || tag.trim() === "") throw new Error("informe a tag do tema");
  const key = themeKey(cleanTag(tag));
  const label = cleanTag(novo);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
  const holder = { resultado: null };
  await store2.mutate((state) => {
    const cards = allCards(state);
    const renamed = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, stamp);
    if (!isRecord(renamed)) return { ...state };
    const renamedThemes = renamed.themes;
    const renamedTheme = isRecord(renamedThemes) ? renamedThemes[themeKey(label)] : void 0;
    holder.resultado = {
      theme: toThemeRecord(renamedTheme),
      cards: typeof renamed.count === "number" ? renamed.count : 0
    };
    return {
      ...state,
      version: 2,
      themes: renamedThemes,
      themeDeleted: renamed.themeDeleted,
      tags: renamed.tags
    };
  });
  if (!holder.resultado || !holder.resultado.theme) throw new Error("nao consegui renomear o tema");
  return { tag: label, theme: holder.resultado.theme, cards: holder.resultado.cards };
}

// src/host/images.ts
import { promises as fs4 } from "node:fs";
import path7 from "node:path";

// src/host/assets.ts
var MEDIA = Object.freeze({
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
});

// src/host/images.ts
var IMAGE_MEDIA = Object.freeze(["image/png", "image/jpeg", "image/webp"]);
var MAX_IMAGE_BYTES = config.images.maxBytes;
var EXT = Object.freeze({
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp"
});
var ID = /^[a-f0-9]{64}$/;
async function imageInventory(imagesDir, cards) {
  const usados = /* @__PURE__ */ new Map();
  const lista = Array.isArray(cards) ? cards : [];
  for (const card of lista) {
    const imagem = isRecord(card) && isRecord(card.imagem) ? card.imagem : null;
    if (!imagem || typeof imagem.id !== "string" || !ID.test(imagem.id)) continue;
    usados.set(imagem.id, (usados.get(imagem.id) || 0) + 1);
  }
  let nomes = [];
  try {
    nomes = await fs4.readdir(imagesDir);
  } catch {
    nomes = [];
  }
  const arquivos = [];
  for (const nome of nomes) {
    const id = nome.split(".")[0];
    if (id === void 0 || !ID.test(id)) continue;
    let bytes = 0;
    try {
      const stat = await fs4.stat(path7.join(imagesDir, nome));
      bytes = stat.size;
    } catch {
      continue;
    }
    arquivos.push({ id, file: nome, bytes, usados: usados.get(id) || 0 });
  }
  const orfaos = arquivos.filter((item) => item.usados === 0);
  return {
    diretorio: imagesDir,
    arquivos,
    totalBytes: arquivos.reduce((soma, item) => soma + item.bytes, 0),
    orfaos: orfaos.length
  };
}

// src/cli/commands.ts
function reportInvalid(error, fallback) {
  console.error(error instanceof Error ? error.message : fallback);
  process.exitCode = 2;
}
async function commandRestore(ctx) {
  const nome = ctx.args.text("de", "");
  if (nome === "") {
    console.error("informe --de <nome do backup>");
    process.exitCode = 2;
    return;
  }
  try {
    const backup = await readBackup(ctx.dir, nome);
    let data;
    try {
      data = JSON.parse(backup.text);
    } catch (error) {
      throw new Error("o backup nao e um JSON valido", { cause: error });
    }
    if (!isRecord(data) || data.app !== "dsh-flashcards" || typeof data.version !== "number") {
      throw new Error("o arquivo nao parece um backup do dsh-flashcards");
    }
    const atual = await fs5.readFile(ctx.store.file, "utf8").catch(() => null);
    if (atual !== null) await saveSafetyCopy(ctx.dir, atual, (/* @__PURE__ */ new Date()).toISOString());
    const saved = await ctx.store.write(normalizeState(data));
    console.log(JSON.stringify({
      ok: true,
      restaurado: nome,
      version: saved.version,
      savedAt: saved.savedAt
    }, null, 2));
  } catch (error) {
    reportInvalid(error, "nao consegui restaurar");
  }
}
async function commandAdd(ctx) {
  let clean;
  try {
    clean = normalizeSubmission({
      materia: ctx.args.text("materia", "Geral"),
      tema: ctx.args.text("tema", "Sem tema"),
      tag: ctx.args.arg("tag"),
      pergunta: ctx.args.text("pergunta", ""),
      resposta: ctx.args.text("resposta", ""),
      dica: ctx.args.text("dica", ""),
      dica2: ctx.args.text("dica2", ""),
      tipo: ctx.args.arg("tipo"),
      referencia: ctx.args.arg("referencia"),
      causa: ctx.args.arg("causa"),
      variacaoDe: ctx.args.arg("variacao")
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  let card = null;
  let saved;
  try {
    saved = await ctx.store.mutate((state) => {
      const cards = Array.isArray(state.cards) ? state.cards : [];
      const resolvida = resolverVariacao(state, clean);
      const base = resolvida.clean;
      card = buildCard(base, cards, /* @__PURE__ */ new Date(), {
        prefix: base.variacaoDe ? "Variacao" : "Extra",
        origem: "manual"
      });
      const themes = applyThemeResult(state.themes, {
        tag: card.tag,
        acertos: 0,
        erros: 0,
        causa: card.causaOriginal,
        at: card.at
      });
      return { ...state, version: STATE_VERSION, cards: cards.concat(card), themes };
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  console.log(JSON.stringify({ ok: true, card, savedAt: saved.savedAt }, null, 2));
}
async function commandResult(ctx) {
  let clean;
  try {
    clean = normalizeResult({
      tag: ctx.args.text("tag", ""),
      acertos: ctx.args.arg("acertos"),
      erros: ctx.args.arg("erros")
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  const saved = await submitResult({ store: ctx.store, input: clean });
  console.log(JSON.stringify({
    ok: true,
    tema: saved.theme.label,
    nivel: saved.theme.level,
    acertos: saved.theme.hits,
    erros: saved.theme.misses
  }, null, 2));
}
async function commandRename(ctx) {
  let saved;
  try {
    saved = await renameStoredTheme({
      store: ctx.store,
      tag: ctx.args.text("tag", ""),
      novo: ctx.args.text("novo", "")
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  console.log(JSON.stringify({
    ok: true,
    tema: saved.theme.label,
    nivel: saved.theme.level,
    cartoes: saved.cards
  }, null, 2));
}
async function commandMerge(ctx) {
  const de = ctx.args.text("de", "");
  const para = ctx.args.text("para", "");
  const holder = { resultado: null };
  try {
    const stamp = (/* @__PURE__ */ new Date()).toISOString();
    await ctx.store.mutate((state) => {
      const fromKey = themeKey(cleanTag(de));
      const intoKey = themeKey(cleanTag(para));
      const cards = allCards(state, { includeHidden: true });
      const r = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, stamp);
      holder.resultado = { fromKey, intoKey, cartoes: r.count, tema: r.themes[intoKey] || null };
      return { ...state, version: STATE_VERSION, themes: r.themes, themeDeleted: r.themeDeleted, tags: r.tags };
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  if (!holder.resultado) {
    reportInvalid(new Error("nao consegui mesclar os temas"), "dados invalidos");
    return;
  }
  const final = holder.resultado;
  console.log(JSON.stringify({
    ok: true,
    juntou: de,
    em: final.tema ? final.tema.label : para,
    nivel: final.tema ? final.tema.level : null,
    cartoes: final.cartoes
  }, null, 2));
}
async function commandLevel(ctx) {
  let saved;
  try {
    saved = await setThemeLevel({
      store: ctx.store,
      tag: ctx.args.text("tag", ""),
      nivel: ctx.args.arg("nivel")
    });
  } catch (error) {
    reportInvalid(error, "dados invalidos");
    return;
  }
  console.log(JSON.stringify({ ok: true, tema: saved.theme.label, nivel: saved.theme.level }, null, 2));
}
async function commandRespread(ctx) {
  const dry = ctx.rest.includes("--dry-run") || ctx.rest.includes("--dry");
  const today = todayISO(ctx.settings.timeZone);
  if (dry) {
    const state = await ctx.store.read() ?? emptyState();
    const result = respread(state, { zone: ctx.settings.timeZone, today });
    const progress = result.state.progress || {};
    const rows = Object.entries(progress).map(([id, rec]) => ({
      id,
      nextDue: rec.nextDue,
      answeredOn: rec.answeredOn,
      streak: rec.streak
    }));
    console.log(JSON.stringify({ ok: true, dryRun: true, today, changes: result.changes, rows }, null, 2));
    return;
  }
  let changes = [];
  const saved = await ctx.store.mutate((state) => {
    const result = respread(state, { zone: ctx.settings.timeZone, today });
    changes = result.changes;
    return { ...result.state, version: STATE_VERSION };
  });
  console.log(JSON.stringify({ ok: true, dryRun: false, today, changes, savedAt: saved.savedAt }, null, 2));
}
async function runCommand(ctx) {
  const { command: command2, rest: rest2, store: store2, settings: settings2, dir: dir2 } = ctx;
  if (command2 === "path") {
    console.log(store2.file);
    return;
  }
  if (command2 === "show") {
    console.log(JSON.stringify(await store2.read(), null, 2));
    return;
  }
  if (command2 === "summary") {
    const state = await store2.read() ?? emptyState();
    console.log(JSON.stringify(summarize(state, todayISO(settings2.timeZone), { limit: settings2.dailyLimit }), null, 2));
    return;
  }
  if (command2 === "temas") {
    const state = await store2.read() ?? emptyState();
    const temas = themeRanking(state.themes, allCards(state), state.progress, todayISO(settings2.timeZone));
    console.log(JSON.stringify({ ok: true, temas }, null, 2));
    return;
  }
  if (command2 === "imagens") {
    const state = await store2.read() ?? emptyState();
    const inventario = await imageInventory(path8.join(dir2, "images"), allCards(state, { includeHidden: true }));
    console.log(JSON.stringify({ ok: true, ...inventario }, null, 2));
    return;
  }
  if (command2 === "backups") {
    const lista = await listBackups(dir2);
    console.log(JSON.stringify({ ok: true, ...lista }, null, 2));
    return;
  }
  if (command2 === "restaurar") {
    await commandRestore(ctx);
    return;
  }
  if (command2 === "mode") {
    const action = rest2[0];
    if (action === "on" || action === "off") {
      const saved = await settings2.setSubmitFromChats(action === "on");
      console.log(JSON.stringify({ ok: true, ...saved }, null, 2));
      return;
    }
    console.log(JSON.stringify({ ok: true, ...await settings2.load() }, null, 2));
    return;
  }
  if (command2 === "add") {
    await commandAdd(ctx);
    return;
  }
  if (command2 === "resultado") {
    await commandResult(ctx);
    return;
  }
  if (command2 === "renomear") {
    await commandRename(ctx);
    return;
  }
  if (command2 === "mesclar") {
    await commandMerge(ctx);
    return;
  }
  if (command2 === "nivel") {
    await commandLevel(ctx);
    return;
  }
  if (command2 === "respread") {
    await commandRespread(ctx);
    return;
  }
  console.error('comandos: path, show, summary, temas, add, resultado --tag ... [--acertos N] [--erros N], nivel --tag ... --nivel 0..5, renomear --tag ... --novo ..., mesclar --de "..." --para "...", respread [--dry-run], imagens, backups, restaurar --de <nome>, mode on|off');
  process.exitCode = 2;
}

// src/cli/state.ts
var dir = dataDir();
var settings = createSettings(dir);
var store = createStore(dir, { legacyFile: legacyStateFile(), timeZone: settings.timeZone });
var { command, rest } = parseInvocation(process.argv);
var args = createArgReader(rest);
runCommand({ command, rest, args, store, settings, dir }).catch((error) => {
  console.error("falhou:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
