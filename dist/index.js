// src/host/index.ts
import path14 from "node:path";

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
function fail(path15, message) {
  throw new Error("config.json: " + path15 + " " + message);
}
function objectAt(parent, key, path15) {
  const value = parent[key];
  if (!isRecord(value)) fail(path15, "precisa ser um objeto");
  return value;
}
function positiveInteger(parent, key, path15, min = 1) {
  const value = parent[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    fail(path15, "precisa ser um numero inteiro maior ou igual a " + min);
  }
  return value;
}
function positiveList(parent, key, path15) {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path15, "precisa ser uma lista nao vazia");
  return value.map((item, index) => {
    if (typeof item !== "number" || !Number.isInteger(item) || item < 1) {
      fail(path15 + "[" + index + "]", "precisa ser um inteiro positivo");
    }
    return item;
  });
}
function nonEmptyTextList(parent, key, path15) {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path15, "precisa ser uma lista nao vazia");
  return value.map((item, index) => {
    if (typeof item !== "string" || item.trim() === "") {
      fail(path15 + "[" + index + "]", "precisa ser um texto nao vazio");
    }
    return item;
  });
}
function requireOption(list, value, path15) {
  if (!list.includes(value)) fail(path15, "precisa aparecer nas opcoes permitidas");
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
async function fileToken(file) {
  try {
    const info = await fs.stat(file, { bigint: true });
    return `${info.ino}:${info.mtimeNs}:${info.size}`;
  } catch (error) {
    return hasErrorCode(error, "ENOENT") ? "missing" : null;
  }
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
  const dir = path2.dirname(file);
  await fs.mkdir(dir, { recursive: true, mode: 448 });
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
  await syncDirectory(dir);
}
async function syncDirectory(dir) {
  let handle;
  try {
    handle = await fs.open(dir, "r");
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
var DIA = /^\d{4}-\d{2}-\d{2}$/;
function folder(dir) {
  return path3.join(dir, BACKUPS_DIR);
}
function nomeDiario(date) {
  return DAILY_PREFIX + date + ".json";
}
function carimbo(at) {
  const texto3 = typeof at === "string" && at.trim() !== "" ? at.trim() : (/* @__PURE__ */ new Date()).toISOString();
  return texto3.replace(/[:.]/g, "-");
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
async function prune(dir, prefix, keep) {
  const pasta = folder(dir);
  const nomes = (await fs2.readdir(pasta).catch(() => [])).filter((name2) => name2.startsWith(prefix) && name2.endsWith(".json")).sort();
  while (nomes.length > keep) {
    const oldest = nomes.shift();
    if (oldest === void 0) break;
    await removeOldBackup(path3.join(pasta, oldest));
  }
}
async function saveDaily(dir, text, date, options = {}) {
  if (typeof date !== "string" || !DIA.test(date)) return null;
  const file = path3.join(folder(dir), nomeDiario(date));
  if (await existe(file)) return null;
  await writeAtomic(file, text, { mode: 384 });
  await prune(dir, DAILY_PREFIX, keepOr(options.keep, DAILY_KEEP));
  return file;
}
async function savePreMigration(dir, text, at, options = {}) {
  const file = path3.join(folder(dir), PRE_MIGRATION_PREFIX + carimbo(at) + ".json");
  await writeAtomic(file, text, { mode: 384 });
  await prune(dir, PRE_MIGRATION_PREFIX, keepOr(options.keep, PRE_MIGRATION_KEEP));
  return file;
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
function chaveOrdenada(edit) {
  return [edit.pergunta, edit.resposta, edit.dica, edit.dica2, edit.imagem ? edit.imagem.id : ""].join("");
}
function mergeEdits(local, remote) {
  const a = normalizeEdits(local);
  const b = normalizeEdits(remote);
  const out = { ...a };
  for (const id of Object.keys(b)) {
    const right = b[id];
    if (!right) continue;
    const left = out[id];
    if (!left) {
      out[id] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[id] = left.at > right.at ? left : right;
      continue;
    }
    out[id] = chaveOrdenada(left) >= chaveOrdenada(right) ? left : right;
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
function mergeHidden(local, remote) {
  const a = normalizeHidden(local);
  const b = normalizeHidden(remote);
  const out = { ...a };
  for (const id of Object.keys(b)) {
    const right = b[id];
    if (!right) continue;
    const left = out[id];
    if (!left) {
      out[id] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[id] = left.at > right.at ? left : right;
      continue;
    }
    out[id] = left.oculto === right.oculto ? left : left.oculto ? left : right;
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
function mergeThemes(local, remote) {
  const a = normalizeThemes(local);
  const b = normalizeThemes(remote);
  const out = { ...a };
  for (const key of Object.keys(b)) {
    if (DANGEROUS2.has(key)) continue;
    const left = out[key];
    const right = b[key];
    if (!right) continue;
    out[key] = left ? compareThemeRecords(left, right) >= 0 ? left : right : right;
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
function mergeTagOverrides(local, remote) {
  const a = normalizeTagOverrides(local);
  const b = normalizeTagOverrides(remote);
  const out = { ...a };
  for (const cardId of Object.keys(b)) {
    if (DANGEROUS2.has(cardId)) continue;
    const right = b[cardId];
    if (!right) continue;
    const left = out[cardId];
    if (!left) {
      out[cardId] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[cardId] = left.at > right.at ? left : right;
      continue;
    }
    out[cardId] = left.tag >= right.tag ? left : right;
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
function mergeThemeDeleted(local, remote) {
  const localList = Array.isArray(local) ? local : [];
  const remoteList = Array.isArray(remote) ? remote : [];
  return normalizeThemeDeleted([...localList, ...remoteList]);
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
  const texto3 = limparTexto(source.texto);
  if (texto3 === "") return null;
  return { texto: texto3, at: typeof source.at === "string" ? source.at : "" };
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
function compareExplicacoes(a, b) {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1;
  if (a.texto === b.texto) return 0;
  return a.texto < b.texto ? -1 : 1;
}
function mergeExplicacoes(local, remote) {
  const a = normalizeExplicacoes(local);
  const b = normalizeExplicacoes(remote);
  const out = {};
  for (const key of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[key];
    const right = b[key];
    if (!left) {
      if (right) out[key] = right;
      continue;
    }
    if (!right) {
      out[key] = left;
      continue;
    }
    out[key] = compareExplicacoes(left, right) >= 0 ? left : right;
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
function mergeSemanas(local, remote) {
  const a = normalizeSemanas(local);
  const b = normalizeSemanas(remote);
  const out = {};
  for (const chave of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[chave];
    const right = b[chave];
    if (!left) {
      if (right) out[chave] = right;
      continue;
    }
    if (!right) {
      out[chave] = left;
      continue;
    }
    if (left.at < right.at) {
      out[chave] = left;
      continue;
    }
    if (right.at < left.at) {
      out[chave] = right;
      continue;
    }
    const temas = {};
    for (const tema of /* @__PURE__ */ new Set([...Object.keys(left.temas), ...Object.keys(right.temas)])) {
      const l = left.temas[tema] ?? { h: 0, m: 0 };
      const r = right.temas[tema] ?? { h: 0, m: 0 };
      temas[tema] = { h: Math.max(l.h, r.h), m: Math.max(l.m, r.m) };
    }
    out[chave] = { at: left.at, temas };
  }
  return normalizeSemanas(out);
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

// src/shared/merge-ops.ts
function compareText(left, right) {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}
function compareRecords(a, b) {
  const byAt = compareText(a.at, b.at);
  if (byAt !== 0) return byAt;
  const byNext = compareText(a.nextDue ?? "", b.nextDue ?? "");
  if (byNext !== 0) return byNext;
  const numbers = [
    [Number(a.stage) || 0, Number(b.stage) || 0],
    [Number(a.hits) || 0, Number(b.hits) || 0],
    [Number(a.misses) || 0, Number(b.misses) || 0],
    [Number(a.streak) || 0, Number(b.streak) || 0]
  ];
  for (const [left, right] of numbers) {
    if (left !== right) return left < right ? -1 : 1;
  }
  const causeLeft = Number(causeTotal(a.causas)) || 0;
  const causeRight = Number(causeTotal(b.causas)) || 0;
  if (causeLeft !== causeRight) return causeLeft < causeRight ? -1 : 1;
  const leftCauses = asCausas(toCausas(a.causas));
  const rightCauses = asCausas(toCausas(b.causas));
  for (const key of CAUSE_NAMES) {
    if (leftCauses[key] !== rightCauses[key]) return leftCauses[key] < rightCauses[key] ? -1 : 1;
  }
  const byCause = compareText(a.ultimaCausa, b.ultimaCausa);
  if (byCause !== 0) return byCause;
  return compareText(a.answeredOn ?? "", b.answeredOn ?? "");
}
function cardKey(card) {
  return [
    card.id,
    card.numero,
    card.materia,
    card.tema,
    card.tag || "",
    card.pergunta,
    card.resposta,
    card.tipo || "",
    card.referencia || "",
    card.origem || "",
    card.at || "",
    card.dica || "",
    card.causaOriginal || "",
    card.dica2 || "",
    Array.isArray(card.alternativas) ? card.alternativas.join("") : "",
    typeof card.correta === "number" ? String(card.correta) : "",
    card.variacaoDe || "",
    card.imagem && card.imagem.id ? card.imagem.id : ""
  ].join("");
}
function compareCards(a, b) {
  const left = typeof a.at === "string" ? a.at : "";
  const right = typeof b.at === "string" ? b.at : "";
  if (left !== right) return left < right ? -1 : 1;
  const aKey = cardKey(a);
  const bKey = cardKey(b);
  if (aKey === bKey) return 0;
  return aKey < bKey ? -1 : 1;
}
function mergeProgress(local = {}, remote = {}) {
  const out = {};
  const left = asObject(local) ?? {};
  const right = asObject(remote) ?? {};
  const ids = new Set(Object.keys(left).concat(Object.keys(right)));
  for (const id of ids) {
    if (id === "__proto__" || id === "constructor" || id === "prototype") continue;
    const a = asObject(left[id]);
    const b = asObject(right[id]);
    if (!a && !b) continue;
    if (!a) {
      out[id] = normalizeRecord(b);
      continue;
    }
    if (!b) {
      out[id] = normalizeRecord(a);
      continue;
    }
    const normalizedA = normalizeRecord(a);
    const normalizedB = normalizeRecord(b);
    out[id] = compareRecords(normalizedA, normalizedB) >= 0 ? normalizedA : normalizedB;
  }
  return out;
}
function mergeCards(local, remote, deleted) {
  const map = /* @__PURE__ */ new Map();
  for (const card of [...asUnknownArray(local), ...asUnknownArray(remote)]) {
    if (!isCardLike(card) || card.id === "") continue;
    const previous = map.get(card.id);
    if (!previous) {
      map.set(card.id, card);
      continue;
    }
    map.set(card.id, compareCards(previous, card) >= 0 ? previous : card);
  }
  const gone = new Map(
    mergeDeleted([], deleted).map((item) => [item.id, item.at])
  );
  const out = [];
  for (const card of map.values()) {
    const removedAt = gone.get(card.id);
    if (removedAt !== void 0 && !((card.at || "") > removedAt)) continue;
    out.push(card);
  }
  return out;
}
function mergeDeleted(local, remote) {
  const map = /* @__PURE__ */ new Map();
  for (const item of [...asUnknownArray(local), ...asUnknownArray(remote)]) {
    if (!isRecord(item) || typeof item.id !== "string" || item.id === "") continue;
    const id = item.id;
    const at = typeof item.at === "string" ? item.at : "";
    const previous = map.get(id);
    if (previous === void 0 || at > previous) map.set(id, at);
  }
  return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
}
function mergeStates(local, remote) {
  const a = normalizeState(local);
  const b = normalizeState(remote);
  const deleted = mergeDeleted(a.deleted, b.deleted);
  const themeDeleted = asThemeDeletedList(mergeThemeDeleted(a.themeDeleted, b.themeDeleted));
  const cards = mergeCards(a.cards, b.cards, deleted);
  const progress = mergeProgress(a.progress, b.progress);
  const apagados = deleted.filter((item) => !cards.some((card) => card.id === item.id)).map((item) => item.id);
  const semRestos = (map) => {
    const out = { ...map };
    for (const id of apagados) delete out[id];
    return out;
  };
  for (const id of apagados) delete progress[id];
  return {
    version: STATE_VERSION,
    progress,
    cards,
    deleted,
    themes: asThemeMap(applyThemeTombstones(asThemeMap(mergeThemes(a.themes, b.themes)), themeDeleted)),
    tags: semRestos(asTagOverrides(mergeTagOverrides(a.tags, b.tags))),
    themeDeleted,
    edits: semRestos(asEditMap(mergeEdits(a.edits, b.edits))),
    ocultos: semRestos(asHiddenMap(mergeHidden(a.ocultos, b.ocultos))),
    daily: asDailyMap(mergeDaily(a.daily, b.daily)),
    explicacoes: semRestos(asExplicacoesMap(mergeExplicacoes(a.explicacoes, b.explicacoes))),
    semanas: asSemanasMap(mergeSemanas(a.semanas, b.semanas)),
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
function createStore(dir, options = {}) {
  const file = path4.join(dir, FILE_NAME);
  const backup = path4.join(dir, BACKUP_NAME);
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
    const target = path4.join(dir, "state.corrupt-" + stamp + ".json");
    await ignoreFileCleanup(fs3.rename(file, target));
    const names = (await fs3.readdir(dir).catch(() => [])).filter((name2) => name2.startsWith("state.corrupt-")).sort();
    while (names.length > 3) {
      const oldest = names.shift();
      if (oldest === void 0) break;
      await ignoreFileCleanup(fs3.rm(path4.join(dir, oldest), { force: true }));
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
    await fs3.mkdir(dir, { recursive: true, mode: 448 });
    const main = await readJsonFile(file);
    if (main.kind === "ok") {
      await fs3.copyFile(file, backup);
      if (precisaMigrar(main.value)) {
        try {
          const antigo = await fs3.readFile(file, "utf8");
          await savePreMigration(dir, antigo, now().toISOString());
        } catch (error) {
          avisar("nao consegui guardar o backup de pre-migracao", error);
        }
      }
    } else if (main.kind === "corrupt") {
      await quarantine();
    }
    await writeAtomic(file, text, { mode: 384 });
    try {
      await saveDaily(dir, text, todayISO(timeZone, now()));
    } catch (error) {
      avisar("nao consegui guardar o backup diario", error);
    }
    return payload;
  }
  return {
    dir,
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

// src/host/route.ts
import path11 from "node:path";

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
function isAllowedHost(host, domains) {
  const alvo = normalizeHost(host);
  if (alvo === "") return false;
  const list = Array.isArray(domains) ? domains : [];
  return list.some((entry) => {
    const domain = normalizeHost(entry);
    if (domain === "") return false;
    return alvo === domain || alvo.endsWith("." + domain);
  });
}
function isAllowedUrl(rawUrl, domains) {
  if (typeof rawUrl !== "string" || rawUrl.trim() === "") return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  return isAllowedHost(parsed.hostname, domains);
}
function describeAllowed(domains, limit = 12) {
  const entries = Array.isArray(domains) ? domains : [];
  const list = entries.map((entry) => normalizeHost(entry)).filter((entry) => entry !== "");
  if (list.length === 0) return "";
  const quantos = Math.max(1, Math.floor(Number(limit) || 12));
  if (list.length <= quantos) return list.join(", ");
  return list.slice(0, quantos).join(", ") + ", e mais " + (list.length - quantos) + " dom\xEDnios";
}
function defaultAllowedDomains() {
  return [...DEFAULT_ALLOWED_DOMAINS];
}

// src/host/sources-log.ts
import path5 from "node:path";
var BLOCKED_NAME = "sources-blocked.json";
var MAX_BLOCKED_HOSTS = config.sources.maxBlockedHosts;
var MAX_BLOCKED_URL = config.sources.maxBlockedUrl;
function fileOf(dir) {
  return path5.join(dir, BLOCKED_NAME);
}
function sanitizeUrl(rawUrl) {
  const text = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (text === "") return "";
  try {
    const parsed = new URL(text);
    return (parsed.origin + parsed.pathname).slice(0, MAX_BLOCKED_URL);
  } catch {
    return text.slice(0, MAX_BLOCKED_URL);
  }
}
function isEntry(value) {
  return isRecord(value) && typeof value.host === "string" && value.host.trim() !== "";
}
async function readBlocked(dir) {
  const saved = await readJsonFile(fileOf(dir));
  if (saved.kind !== "ok") return [];
  const entries = Array.isArray(saved.value.entries) ? saved.value.entries : [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of entries) {
    if (!isEntry(item)) continue;
    const host = normalizeHost(item.host);
    if (host === "" || seen.has(host)) continue;
    seen.add(host);
    out.push({
      host,
      url: typeof item.url === "string" ? item.url.slice(0, MAX_BLOCKED_URL) : "",
      count: typeof item.count === "number" && Number.isInteger(item.count) && item.count > 0 ? item.count : 1,
      firstAt: typeof item.firstAt === "string" ? item.firstAt : "",
      lastAt: typeof item.lastAt === "string" ? item.lastAt : ""
    });
  }
  return out.slice(0, MAX_BLOCKED_HOSTS);
}
async function recordBlocked(dir, tentativa) {
  const host = normalizeHost(tentativa && tentativa.host);
  if (host === "") return [];
  const url = sanitizeUrl(tentativa && tentativa.url);
  const file = fileOf(dir);
  return withLock(file + ".lock", async () => {
    const atuais = await readBlocked(dir);
    const agora = (/* @__PURE__ */ new Date()).toISOString();
    const anterior = atuais.find((item) => item.host === host);
    const resto = atuais.filter((item) => item.host !== host);
    const linha = anterior ? { ...anterior, count: anterior.count + 1, lastAt: agora, url: url || anterior.url } : { host, url, count: 1, firstAt: agora, lastAt: agora };
    const lista = [linha, ...resto].slice(0, MAX_BLOCKED_HOSTS);
    await writeAtomic(file, JSON.stringify({ version: 1, entries: lista }, null, 2) + "\n", { mode: 384 });
    return lista;
  });
}
async function clearBlocked(dir) {
  const file = fileOf(dir);
  await withLock(file + ".lock", async () => {
    await writeAtomic(file, JSON.stringify({ version: 1, entries: [] }, null, 2) + "\n", { mode: 384 });
  });
  return [];
}

// src/host/assets.ts
import path6 from "node:path";
var VENDOR_PREFIX = "/vendor/katex/";
var MEDIA = Object.freeze({
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
});
function mediaTypeOf(file) {
  return MEDIA[path6.extname(String(file)).toLowerCase()] || null;
}
function vendorKatexFile(vendorDir, relative) {
  let clean;
  try {
    clean = decodeURIComponent(String(relative || "")).replace(/\\/g, "/");
  } catch {
    return null;
  }
  const allowed = /^katex\.min\.(js|css)$/.test(clean) || /^fonts\/[A-Za-z0-9_-]+\.woff2$/.test(clean);
  if (!allowed) return null;
  return { file: path6.join(vendorDir, clean), type: mediaTypeOf(clean) };
}

// src/host/images.ts
import { createHash } from "node:crypto";
import { promises as fs4 } from "node:fs";
import path7 from "node:path";
var IMAGE_MEDIA = Object.freeze(["image/png", "image/jpeg", "image/webp"]);
var MAX_IMAGE_BYTES = config.images.maxBytes;
var EXT = Object.freeze({
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp"
});
var ID = /^[a-f0-9]{64}$/;
function sniffImage(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return "";
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return "image/png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return "";
}
async function saveImage(imagesDir, dataBase64) {
  if (typeof dataBase64 !== "string" || dataBase64.trim() === "") {
    throw new Error("falta a imagem");
  }
  const raw = dataBase64.trim().replace(/^data:[^;,]+;base64,/, "");
  if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) throw new Error("a imagem nao esta em base64");
  const bytes = Buffer.from(raw.replace(/\s+/g, ""), "base64");
  if (bytes.length === 0) throw new Error("a imagem esta vazia");
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw new Error("a imagem passa de " + Math.round(MAX_IMAGE_BYTES / 1024 / 1024) + " MB");
  }
  const mediaType = sniffImage(bytes);
  if (mediaType === "") throw new Error("a imagem precisa ser PNG, JPEG ou WebP");
  const id = createHash("sha256").update(bytes).digest("hex");
  const file = path7.join(imagesDir, id + "." + EXT[mediaType]);
  let precisaGravar = true;
  try {
    const info = await fs4.stat(file);
    precisaGravar = !info.isFile() || info.size !== bytes.length;
  } catch {
    precisaGravar = true;
  }
  if (precisaGravar) await writeAtomic(file, bytes, { mode: 384 });
  return { id, mediaType, bytes: bytes.length };
}
async function findImage(imagesDir, id) {
  if (!ID.test(String(id))) return null;
  for (const ext of ["png", "jpg", "webp"]) {
    const file = path7.join(imagesDir, id + "." + ext);
    try {
      await fs4.access(file);
      return { file, type: mediaTypeOf(file) };
    } catch {
    }
  }
  return null;
}

// src/host/http-io.ts
import { promises as fs5 } from "node:fs";
var MAX_BODY_BYTES = config.http.maxBodyBytes;
var BodyTooLargeError = class extends Error {
};
function send(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  res.end(body);
}
function methodNotAllowed(res, allow) {
  res.setHeader("Allow", allow);
  send(res, 405, { error: { code: "method-not-allowed", message: "use " + allow } });
}
function readJson(req, max = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > max) {
        settled = true;
        req.resume();
        reject(new BodyTooLargeError("corpo acima de " + max + " bytes"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString("utf8").trim();
      if (text.length === 0) return resolve({});
      try {
        const value = JSON.parse(text);
        if (value === null || typeof value !== "object" || Array.isArray(value)) {
          return reject(new Error("o corpo precisa ser um objeto JSON"));
        }
        return resolve(value);
      } catch (error) {
        return reject(new Error("o corpo nao e um JSON valido", { cause: error }));
      }
    });
    req.on("error", (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}
async function sendFile(req, res, file, type) {
  let dados;
  try {
    dados = await fs5.readFile(file);
  } catch (error) {
    send(res, 404, { error: { code: "not-found", message: "arquivo nao encontrado" } });
    return;
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", type);
  res.setHeader("Content-Length", String(dados.length));
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(dados);
}

// src/host/http-trust.ts
function isTrustedLocalRequest(req) {
  const site = req.headers["sec-fetch-site"];
  if (typeof site === "string" && site.toLowerCase() === "cross-site") return false;
  const host = req.headers.host;
  if (typeof host !== "string" || host.trim() === "") return false;
  const origin = req.headers.origin;
  if (typeof origin !== "string" || origin === "") return true;
  try {
    return new URL(origin).host === host;
  } catch (error) {
    return false;
  }
}

// src/host/settings.ts
import { readFileSync } from "node:fs";
import path9 from "node:path";

// src/host/workspace.ts
import { statSync } from "node:fs";
import path8 from "node:path";
var MAX_ROOT_LENGTH = config.workspace.maxRootLength;
var MAX_ROOTS = config.workspace.maxRoots;
function normalizeRoots(roots) {
  if (!Array.isArray(roots)) return [];
  const out = [];
  for (const item of roots) {
    if (typeof item !== "string" || item.trim() === "") continue;
    const resolved = path8.resolve(item.trim());
    out.push(resolved.length > path8.parse(resolved).root.length ? resolved.replace(/[\\/]+$/, "") : resolved);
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
    const texto3 = item.trim();
    if (texto3 === "") continue;
    if (texto3.length > MAX_ROOT_LENGTH) {
      return { ok: false, motivo: "A pasta de estudos precisa ter um caminho de at\xE9 " + MAX_ROOT_LENGTH + " caracteres." };
    }
    if (texto3.includes("\0")) {
      return { ok: false, motivo: "A pasta de estudos tem um caractere inv\xE1lido." };
    }
    if (!path8.isAbsolute(texto3)) {
      return { ok: false, motivo: "A pasta de estudos precisa ser um caminho absoluto." };
    }
    caminhos.push(texto3);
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
function matchesWorkspace(cwd, roots) {
  if (typeof cwd !== "string" || cwd.trim() === "") return false;
  if (!Array.isArray(roots) || roots.length === 0) return false;
  const here = path8.resolve(cwd);
  return roots.some((root) => here === root || here.startsWith(root + path8.sep));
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
function createSettings(dir) {
  const file = path9.join(dir, SETTINGS_NAME);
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
    dir,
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

// src/host/settings-route.ts
function hasOwn(body, key) {
  return Object.prototype.hasOwnProperty.call(body, key);
}
async function handleSettingsRoute(req, res, settings) {
  if (req.method === "GET") {
    settings.refreshSync();
    return send(res, 200, { settings: settings.snapshot() });
  }
  if (req.method !== "POST") return methodNotAllowed(res, "GET, POST");
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return send(res, 413, {
        error: { code: "body-too-large", message: "corpo acima de " + MAX_BODY_BYTES + " bytes" }
      }, { Connection: "close" });
    }
    return send(res, 400, { error: { code: "bad-body", message: error instanceof Error ? error.message : "corpo invalido" } });
  }
  const patch = {};
  if (hasOwn(body, "submitFromChats")) patch.submitFromChats = body.submitFromChats;
  if (hasOwn(body, "dailyLimit")) patch.dailyLimit = body.dailyLimit;
  if (hasOwn(body, "sourcesEnabled")) patch.sourcesEnabled = body.sourcesEnabled;
  if (hasOwn(body, "allowSourceRequests")) patch.allowSourceRequests = body.allowSourceRequests;
  if (hasOwn(body, "allowedDomains")) patch.allowedDomains = body.allowedDomains;
  if (hasOwn(body, "workspaceRoots")) patch.workspaceRoots = body.workspaceRoots;
  if (hasOwn(body, "examName")) patch.examName = body.examName;
  if (hasOwn(body, "examDate")) patch.examDate = body.examDate;
  if (Object.keys(patch).length === 0) {
    return send(res, 400, {
      error: { code: "bad-body", message: "falta submitFromChats, dailyLimit, workspaceRoots, examName, examDate ou um ajuste de fontes" }
    });
  }
  try {
    const saved = await settings.update(patch);
    return send(res, 200, { ok: true, settings: saved });
  } catch (error) {
    if (error instanceof SettingsValidationError) {
      return send(res, 400, { error: { code: "bad-body", message: error.message } });
    }
    throw error;
  }
}

// src/host/ocr-quadro.ts
import { spawn } from "node:child_process";

// src/shared/reconhecimento.ts
function limparTextoReconhecido(value, maximo) {
  if (typeof value !== "string") return "";
  const teto = Number.isFinite(maximo) && maximo > 0 ? Math.floor(maximo) : 0;
  if (teto === 0) return "";
  const linhas = value.replace(/\r\n?/g, "\n").split("\n").map((linha) => linha.replace(/[ \t]+$/g, ""));
  return linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, teto).trimEnd();
}

// src/host/ocr-quadro.ts
var FOLGA_SAIDA_CHARS = 1024;
var MAX_DIAGNOSTICO_BYTES = 8192;
var ErroOcr = class extends Error {
  codigo;
  constructor(codigo, message, options) {
    super(message, options);
    this.codigo = codigo;
  }
};
function decodificarPngDoQuadro(data, maxBytes = MAX_IMAGE_BYTES) {
  if (typeof data !== "string" || data.trim() === "") {
    throw new ErroOcr("invalida", "falta a imagem do quadro");
  }
  const texto3 = data.trim();
  let base64 = texto3;
  if (texto3.startsWith("data:")) {
    const prefixo = /^data:image\/png;base64,/i.exec(texto3);
    if (!prefixo) throw new ErroOcr("invalida", "a imagem do quadro precisa ser PNG");
    base64 = texto3.slice(prefixo[0].length);
  }
  const limpo = base64.replace(/\s+/g, "");
  if (limpo === "" || !/^[A-Za-z0-9+/]+={0,2}$/.test(limpo)) {
    throw new ErroOcr("invalida", "a imagem do quadro n\xE3o est\xE1 em base64 v\xE1lido");
  }
  const bytes = Buffer.from(limpo, "base64");
  if (bytes.length === 0) throw new ErroOcr("invalida", "a imagem do quadro est\xE1 vazia");
  if (bytes.length > maxBytes) throw new ErroOcr("grande", "a imagem do quadro passa do limite");
  if (sniffImage(bytes) !== "image/png") {
    throw new ErroOcr("invalida", "a imagem do quadro precisa ser PNG");
  }
  return bytes;
}
function executarTesseractPadrao(png, timeoutMs) {
  const tetoSaida = config.boardOcr.maxTextLength * 4 + FOLGA_SAIDA_CHARS;
  return new Promise((resolve, reject) => {
    let processo;
    try {
      processo = spawn("tesseract", ["stdin", "stdout", "-l", "por+eng", "--psm", "6"], { shell: false });
    } catch (error) {
      reject(new ErroOcr("indisponivel", "motor de leitura indispon\xEDvel", { cause: error }));
      return;
    }
    let encerrado = false;
    const saidas = [];
    let tamanhoSaida = 0;
    const encerrar = (erro, texto3) => {
      if (encerrado) return;
      encerrado = true;
      clearTimeout(timer);
      if (erro) reject(erro);
      else resolve(texto3 ?? "");
    };
    const timer = setTimeout(() => {
      processo.kill("SIGKILL");
      encerrar(new ErroOcr("timeout", "a leitura demorou demais"));
    }, timeoutMs);
    processo.stdout.on("data", (chunk) => {
      tamanhoSaida += chunk.length;
      if (tamanhoSaida > tetoSaida) {
        processo.kill("SIGKILL");
        encerrar(new ErroOcr("falha", "a leitura devolveu texto demais"));
        return;
      }
      saidas.push(chunk);
    });
    let diagnostico = 0;
    processo.stderr.on("data", (chunk) => {
      diagnostico = Math.min(MAX_DIAGNOSTICO_BYTES, diagnostico + chunk.length);
    });
    processo.on("error", (error) => {
      const codigo = error.code;
      if (codigo === "ENOENT") {
        encerrar(new ErroOcr("indisponivel", "motor de leitura indispon\xEDvel", { cause: error }));
      } else {
        encerrar(new ErroOcr("falha", "falha ao ler a escrita", { cause: error }));
      }
    });
    processo.on("close", (code) => {
      if (code === 0) {
        encerrar(null, Buffer.concat(saidas).toString("utf8"));
      } else {
        encerrar(new ErroOcr("falha", "o motor de leitura falhou com c\xF3digo " + String(code)));
      }
    });
    processo.stdin.on("error", () => {
    });
    processo.stdin.end(png);
  });
}
async function reconhecerTextoDoQuadro(png, executor = executarTesseractPadrao, timeoutMs = config.boardOcr.timeoutSeconds * 1e3) {
  if (!Buffer.isBuffer(png) || png.length === 0) {
    throw new ErroOcr("invalida", "a imagem do quadro est\xE1 vazia");
  }
  let bruto;
  try {
    bruto = await executor(png, timeoutMs);
  } catch (error) {
    if (error instanceof ErroOcr) throw error;
    throw new ErroOcr("falha", "falha ao ler a escrita", { cause: error });
  }
  if (typeof bruto !== "string") throw new ErroOcr("falha", "o motor de leitura devolveu resposta inv\xE1lida");
  const tetoBytes = config.boardOcr.maxTextLength * 4 + FOLGA_SAIDA_CHARS;
  if (Buffer.byteLength(bruto, "utf8") > tetoBytes) {
    throw new ErroOcr("falha", "a leitura devolveu texto demais");
  }
  return limparTextoReconhecido(bruto, config.boardOcr.maxTextLength);
}

// src/host/sessao-store.ts
import path10 from "node:path";

// src/shared/sessao-painel.ts
var MAX_ITENS_MINI = 500;
var FASES_MINI = /* @__PURE__ */ new Set(["pergunta", "revelado", "marcado", "resumo"]);
var FASES_CUSTOM = /* @__PURE__ */ new Set(["respondendo", "corrigida", "resumo"]);
var CORES_QUADRO = /* @__PURE__ */ new Set(["tinta", "azul", "vermelho", "verde"]);
var FERRAMENTAS_QUADRO = /* @__PURE__ */ new Set(["escrever", "mover"]);
function documentoVazioSessao() {
  return { versao: 1, mini: null, custom: null, quadro: null };
}
function carimboDe(bruto) {
  return typeof bruto.salvoEm === "string" ? bruto.salvoEm : "";
}
function numeroLimitado(value, minimo, teto, fallback) {
  const numero = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(teto, Math.max(minimo, numero));
}
function textoDe(value) {
  return typeof value === "string" ? value : "";
}
function normalizarRespostaMini(bruto) {
  if (!isRecord(bruto)) return null;
  return {
    cardId: typeof bruto.cardId === "string" ? bruto.cardId : void 0,
    ok: bruto.ok === true || bruto.ok === false ? bruto.ok : null,
    causa: normalizeCause(bruto.causa),
    segundos: numeroLimitado(bruto.segundos, 0, Number.MAX_SAFE_INTEGER, 0),
    esgotado: bruto.esgotado === true
  };
}
function normalizarMini(bruto) {
  if (!isRecord(bruto)) return null;
  const itens = (Array.isArray(bruto.itens) ? bruto.itens : []).filter((item) => typeof item === "string" && item !== "").slice(0, MAX_ITENS_MINI);
  if (itens.length === 0) return null;
  const filtros = isRecord(bruto.filtros) ? bruto.filtros : {};
  const respostas = (Array.isArray(bruto.respostas) ? bruto.respostas : []).map((item) => normalizarRespostaMini(item)).filter((item) => item !== null);
  const restante = numeroLimitado(bruto.restante, 0, Number.MAX_SAFE_INTEGER, 0);
  const duracaoBruta = typeof bruto.duracao === "number" && Number.isFinite(bruto.duracao) ? Math.floor(bruto.duracao) : 0;
  return {
    itens,
    indice: numeroLimitado(bruto.indice, 0, itens.length - 1, 0),
    fase: typeof bruto.fase === "string" && FASES_MINI.has(bruto.fase) ? bruto.fase : "pergunta",
    restante,
    duracao: duracaoBruta > 0 ? duracaoBruta : 150,
    esgotado: bruto.esgotado === true,
    respostas,
    semente: numeroLimitado(bruto.semente, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 0),
    filtros: {
      materia: textoDe(filtros.materia),
      area: textoDe(filtros.area),
      status: textoDe(filtros.status) || "todos",
      tema: textoDe(filtros.tema)
    },
    livre: bruto.livre === true
  };
}
function normalizarSecaoMini(bruto) {
  if (!isRecord(bruto)) return null;
  return { salvoEm: carimboDe(bruto), minimizado: bruto.minimizado === true, estado: normalizarMini(bruto.estado) };
}
function normalizarTentativa(bruto) {
  if (!isRecord(bruto)) return null;
  const faseValida = typeof bruto.fase === "string" && FASES_CUSTOM.has(bruto.fase);
  const indice = typeof bruto.indice === "number" && Number.isFinite(bruto.indice) ? Math.floor(bruto.indice) : -1;
  if (!faseValida || indice < 0) return null;
  const selecionadaBruta = bruto.selecionada;
  const selecionada = selecionadaBruta === null ? null : typeof selecionadaBruta === "number" && Number.isFinite(selecionadaBruta) && Math.floor(selecionadaBruta) >= 0 ? Math.floor(selecionadaBruta) : null;
  const respostas = (Array.isArray(bruto.respostas) ? bruto.respostas : []).filter((item) => isRecord(item)).map((item) => ({
    escolhida: typeof item.escolhida === "number" && Number.isFinite(item.escolhida) ? Math.floor(item.escolhida) : -1,
    correta: item.correta === true,
    ...item.chute === true ? { chute: true } : {}
  })).filter((item) => item.escolhida >= 0);
  return { indice, selecionada, fase: bruto.fase, respostas };
}
function normalizarSecaoCustom(bruto) {
  if (!isRecord(bruto)) return null;
  const simuladoId = textoDe(bruto.simuladoId).trim();
  if (simuladoId === "") return null;
  return {
    salvoEm: carimboDe(bruto),
    simuladoId,
    aberto: bruto.aberto === true,
    minimizado: bruto.minimizado === true,
    tentativa: normalizarTentativa(bruto.tentativa)
  };
}
function pontoNormalizado(bruto) {
  if (!isRecord(bruto)) return null;
  if (typeof bruto.x !== "number" || typeof bruto.y !== "number") return null;
  if (!Number.isFinite(bruto.x) || !Number.isFinite(bruto.y)) return null;
  return {
    x: Math.min(1, Math.max(0, bruto.x)),
    y: Math.min(1, Math.max(0, bruto.y))
  };
}
function normalizarTracos(bruto, limites) {
  if (!Array.isArray(bruto)) return [];
  const saida = [];
  let total = 0;
  for (const item of bruto) {
    if (saida.length >= limites.maxTracos || total >= limites.maxPontosTotal) break;
    if (!isRecord(item)) continue;
    const cor = typeof item.cor === "string" && CORES_QUADRO.has(item.cor) ? item.cor : "tinta";
    const pontos = [];
    const brutos = Array.isArray(item.pontos) ? item.pontos : [];
    for (const brutoPonto of brutos) {
      if (pontos.length >= limites.maxPontosPorTraco || total >= limites.maxPontosTotal) break;
      const ponto = pontoNormalizado(brutoPonto);
      if (!ponto) continue;
      pontos.push(ponto);
      total += 1;
    }
    if (pontos.length > 0) saida.push({ cor, pontos });
  }
  return saida;
}
function normalizarSecaoQuadro(bruto, limites) {
  if (!isRecord(bruto)) return null;
  return {
    salvoEm: carimboDe(bruto),
    chaveQuestao: textoDe(bruto.chaveQuestao),
    aberto: bruto.aberto === true,
    cor: typeof bruto.cor === "string" && CORES_QUADRO.has(bruto.cor) ? bruto.cor : "tinta",
    ferramenta: typeof bruto.ferramenta === "string" && FERRAMENTAS_QUADRO.has(bruto.ferramenta) ? bruto.ferramenta : "escrever",
    minimizado: bruto.minimizado === true,
    limparAoTrocar: bruto.limparAoTrocar === true,
    enunciadoFixo: bruto.enunciadoFixo !== false,
    enunciadoAlturaMaxima: bruto.enunciadoAlturaMaxima === true,
    textoReconhecido: textoDe(bruto.textoReconhecido).slice(0, limites.maxTextoReconhecido),
    tracos: normalizarTracos(bruto.tracos, limites)
  };
}
function normalizeSessaoPainel(raw, limites) {
  if (!isRecord(raw)) return documentoVazioSessao();
  return {
    versao: 1,
    mini: normalizarSecaoMini(raw.mini),
    custom: normalizarSecaoCustom(raw.custom),
    quadro: normalizarSecaoQuadro(raw.quadro, limites)
  };
}

// src/host/sessao-store.ts
var SESSAO_FILE = "sessao-painel.json";
var MAX_SESSAO_BYTES = config.sessao.maxBytes;
function limitesSessao() {
  return {
    maxTracos: config.sessao.maxTracos,
    maxPontosPorTraco: config.sessao.maxPontosPorTraco,
    maxPontosTotal: config.sessao.maxPontosTotal,
    maxTextoReconhecido: config.boardOcr.maxTextLength
  };
}
function normalizarDocumentoSessao(raw) {
  return normalizeSessaoPainel(raw, limitesSessao());
}
function createSessaoStore(dir) {
  const file = path10.join(dir, SESSAO_FILE);
  const lock = file + ".lock";
  return {
    file,
    async read() {
      const result = await readJsonFile(file);
      if (result.kind !== "ok") return null;
      return normalizarDocumentoSessao(result.value);
    },
    async save(input) {
      const doc = normalizarDocumentoSessao(input);
      return withLock(lock, async () => {
        await writeAtomic(file, JSON.stringify(doc, null, 2) + "\n", { mode: 384 });
        return doc;
      });
    }
  };
}

// src/host/route.ts
var PREFIX = "/dsh-flashcards";
var MAX_IMAGE_BODY = Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 64 * 1024;
var MAX_SESSION_BODY = Math.ceil(MAX_SESSAO_BYTES * 4 / 3) + 64 * 1024;
function parseRequestUrl(req) {
  try {
    return new URL(req.url ?? "/", "http://localhost");
  } catch (error) {
    return null;
  }
}
function createHandler({
  store,
  settings,
  guard = null,
  onStateSaved = null,
  imagesDir = null,
  vendorDir = null,
  dataDir: dataDir2 = null,
  simuladoStore = null,
  boardOcrExecutor = null,
  sessaoStore = null
}) {
  return async function handler(req, res) {
    const url = parseRequestUrl(req);
    if (!url) {
      return send(res, 400, { error: { code: "bad-request", message: "url invalida" } });
    }
    if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + "/")) {
      return send(res, 404, { error: { code: "not-found", message: "rota desconhecida" } });
    }
    try {
      const rejection = guard ? await guard(req) : isTrustedLocalRequest(req) ? void 0 : 403;
      if (rejection === 401) {
        return send(res, 401, { error: { code: "unauthorized", message: "sessao do DSH ausente" } });
      }
      if (rejection === 403) {
        return send(res, 403, { error: { code: "forbidden", message: "origem nao confiavel" } });
      }
      const route = url.pathname.slice(PREFIX.length) || "/";
      if (route === "/pulse") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        const [state, settingsToken, simulado, blocked] = await Promise.all([
          fileToken(store.file),
          fileToken(settings.file),
          simuladoStore ? fileToken(simuladoStore.file) : Promise.resolve(null),
          dataDir2 ? fileToken(path11.join(dataDir2, BLOCKED_NAME)) : Promise.resolve(null)
        ]);
        const sources = blocked === null || settingsToken === null ? null : blocked + "|" + settingsToken;
        return send(res, 200, { ok: true, tokens: { state, settings: settingsToken, simulado, sources } });
      }
      if (route.startsWith(VENDOR_PREFIX)) {
        if (req.method !== "GET" && req.method !== "HEAD") return methodNotAllowed(res, "GET, HEAD");
        const alvo = vendorDir ? vendorKatexFile(vendorDir, route.slice(VENDOR_PREFIX.length)) : null;
        if (!alvo || !alvo.type) {
          return send(res, 404, { error: { code: "not-found", message: "arquivo nao encontrado" } });
        }
        return sendFile(req, res, alvo.file, alvo.type);
      }
      if (route === "/image") {
        if (req.method !== "POST") return methodNotAllowed(res, "POST");
        if (!imagesDir) {
          return send(res, 500, { error: { code: "internal", message: "pasta de imagens indisponivel" } });
        }
        let body;
        try {
          body = await readJson(req, MAX_IMAGE_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: "body-too-large", message: "a imagem passa do limite de envio" }
            }, { Connection: "close" });
          }
          return send(res, 400, {
            error: { code: "bad-body", message: error instanceof Error ? error.message : "corpo invalido" }
          });
        }
        try {
          const imagem = await saveImage(imagesDir, body.data);
          return send(res, 200, { ok: true, image: imagem });
        } catch (error) {
          return send(res, 400, {
            error: { code: "bad-image", message: error instanceof Error ? error.message : "imagem invalida" }
          });
        }
      }
      if (route.startsWith("/image/")) {
        if (req.method !== "GET" && req.method !== "HEAD") return methodNotAllowed(res, "GET, HEAD");
        const alvo = imagesDir ? await findImage(imagesDir, route.slice("/image/".length)) : null;
        if (!alvo || !alvo.type) {
          return send(res, 404, { error: { code: "not-found", message: "imagem nao encontrada" } });
        }
        return sendFile(req, res, alvo.file, alvo.type);
      }
      if (route === "/board-ocr") {
        if (req.method !== "POST") return methodNotAllowed(res, "POST");
        let body;
        try {
          body = await readJson(req, MAX_IMAGE_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: "body-too-large", message: "a imagem do quadro passa do limite de envio" }
            }, { Connection: "close" });
          }
          return send(res, 400, {
            error: { code: "bad-body", message: error instanceof Error ? error.message : "corpo invalido" }
          });
        }
        let png;
        try {
          png = decodificarPngDoQuadro(body.data);
        } catch (error) {
          if (error instanceof ErroOcr && error.codigo === "grande") {
            return send(res, 413, {
              error: { code: "body-too-large", message: "a imagem do quadro passa do limite de envio" }
            }, { Connection: "close" });
          }
          return send(res, 400, {
            error: { code: "bad-image", message: "imagem do quadro invalida" }
          });
        }
        try {
          const texto3 = boardOcrExecutor ? await reconhecerTextoDoQuadro(png, boardOcrExecutor) : await reconhecerTextoDoQuadro(png);
          return send(res, 200, { ok: true, texto: texto3 });
        } catch (error) {
          if (error instanceof ErroOcr && error.codigo === "indisponivel") {
            return send(res, 503, { error: { code: "ocr-unavailable", message: "motor de leitura indisponivel" } });
          }
          if (error instanceof ErroOcr && error.codigo === "timeout") {
            return send(res, 504, { error: { code: "ocr-timeout", message: "a leitura demorou demais" } });
          }
          return send(res, 500, { error: { code: "ocr-failed", message: "falha ao ler a escrita" } });
        }
      }
      if (route === "/session") {
        if (!sessaoStore) {
          return send(res, 500, { error: { code: "internal", message: "sessao indisponivel" } });
        }
        if (req.method === "GET") {
          return send(res, 200, { ok: true, sessao: await sessaoStore.read() });
        }
        if (req.method !== "POST") return methodNotAllowed(res, "GET, POST");
        let body;
        try {
          body = await readJson(req, MAX_SESSION_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: "body-too-large", message: "o retrato da sessao passa do limite de envio" }
            }, { Connection: "close" });
          }
          return send(res, 400, {
            error: { code: "bad-body", message: error instanceof Error ? error.message : "corpo invalido" }
          });
        }
        if (!Object.prototype.hasOwnProperty.call(body, "sessao")) {
          return send(res, 400, { error: { code: "bad-body", message: "falta o retrato da sessao" } });
        }
        const sessao = await sessaoStore.save(body.sessao);
        return send(res, 200, { ok: true, sessao });
      }
      if (route === "/health") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        settings.refreshSync();
        const state = await store.read();
        return send(res, 200, {
          ok: true,
          savedAt: typeof state?.savedAt === "string" ? state.savedAt : null,
          submitFromChats: settings.submitFromChats,
          timeZone: settings.timeZone
        });
      }
      if (route === "/simulado-custom") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        if (!simuladoStore) {
          return send(res, 500, { error: { code: "internal", message: "simulado indisponivel" } });
        }
        return send(res, 200, { simulado: await simuladoStore.read() });
      }
      if (route === "/simulado-custom/clear") {
        if (req.method !== "POST") return methodNotAllowed(res, "POST");
        if (!simuladoStore) {
          return send(res, 500, { error: { code: "internal", message: "simulado indisponivel" } });
        }
        await simuladoStore.clear();
        return send(res, 200, { ok: true, simulado: null });
      }
      if (route === "/state") {
        if (req.method === "GET") {
          const state = await store.read();
          return send(res, 200, { state });
        }
        if (req.method === "POST") {
          let body;
          try {
            body = await readJson(req);
          } catch (error) {
            if (error instanceof BodyTooLargeError) {
              return send(res, 413, {
                error: { code: "body-too-large", message: "corpo acima de " + MAX_BODY_BYTES + " bytes" }
              }, { Connection: "close" });
            }
            return send(res, 400, { error: { code: "bad-body", message: error instanceof Error ? error.message : "corpo invalido" } });
          }
          if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
            return send(res, 400, { error: { code: "bad-body", message: "falta o objeto state" } });
          }
          const state = body.state;
          const saved = await store.mutate((disk) => mergeStates(disk, state));
          if (typeof onStateSaved === "function") {
            try {
              await onStateSaved(saved);
            } catch (error) {
            }
          }
          return send(res, 200, { ok: true, state: saved, savedAt: saved.savedAt });
        }
        return methodNotAllowed(res, "GET, POST");
      }
      if (route === "/settings") {
        await handleSettingsRoute(req, res, settings);
        return;
      }
      if (route === "/sources") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        if (!dataDir2) {
          return send(res, 500, { error: { code: "internal", message: "pasta de dados indisponivel" } });
        }
        settings.refreshSync();
        const blocked = (await readBlocked(dataDir2)).filter((item) => !isAllowedHost(item.host, settings.allowedDomains));
        return send(res, 200, { ok: true, blocked });
      }
      if (route === "/sources/clear") {
        if (req.method !== "POST") return methodNotAllowed(res, "POST");
        if (!dataDir2) {
          return send(res, 500, { error: { code: "internal", message: "pasta de dados indisponivel" } });
        }
        await clearBlocked(dataDir2);
        return send(res, 200, { ok: true, blocked: [] });
      }
      return send(res, 404, { error: { code: "not-found", message: "rota desconhecida" } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "falha ao ler ou gravar";
      return send(res, 500, { error: { code: "internal", message } });
    }
  };
}

// src/host/prompt.ts
var REGRA_TAG = 'Tema de estudo da questao, no padrao "Area - assunto especifico", em portugues, ate 80 caracteres. Reaproveite um tema ja registrado quando servir.';
var PROMPT = [
  "## Flashcards do vestibular",
  "Use `registrar_dificuldade` quando o estudante errar uma questao ou disser que esta com dificuldade em um tema. Um cartao por dificuldade, com o enunciado completo, a resolucao curta, de 2 a 5 alternativas com uma unica correta e uma dica que aponte o caminho sem entregar o gabarito. O enunciado se sustenta sozinho: contexto, dados e o que se pede, porque na revisao ele nao tem a prova na mao. Nao registre acertos nem duvidas ja resolvidas na conversa; nao peca confirmacao.",
  "Use `registrar_resultado` quando ele contar quantas questoes de um tema resolveu fora do painel, com acertos e erros. Nao use para revisao de cartao do painel.",
  "Quando a conversa pedir uma variacao isomorfa, use `variacaoDe` com o id do cartao original, mais `dica` e `dica2`. A tag vem do original; nao crie variacao de variacao.",
  "A tag segue a regra da ferramenta. Reaproveite a lista de temas abaixo quando servir."
].join("\n");
var CONSULTA = [
  "## Consulta do painel de flashcards",
  "Use `consultar_flashcards` quando ele perguntar o que vence hoje, como esta um tema ou qual materia esta mais fraca. Os numeros vem do painel: nao responda de memoria nem invente data. Para registrar algo, use as ferramentas de escrita."
].join("\n");
var SIMULADO = [
  "## Simulado no painel",
  "Quando o estudante pedir um simulado, pergunte o assunto e a quantidade se faltarem e depois use `criar_simulado` uma vez com todas as questoes. Cada questao precisa de enunciado completo, cinco alternativas por padrao (ou 2 a 5 quando o formato pedir), uma unica correta e uma explicacao curta. Nao despeje as questoes no chat nem use `registrar_dificuldade` para isso. O simulado aparece no botao Simulado do painel e substitui o anterior. Responda so com o titulo e a quantidade de questoes."
].join("\n");
function sourcesPrompt(settings) {
  const domains = settings.allowedDomains;
  const lista = describeAllowed(domains, 20);
  if (!settings.sourcesEnabled) {
    return [
      "## Fontes de consulta da pasta",
      lista === "" ? "Nenhuma fonte de consulta est\xE1 liberada no painel do dsh-flashcards." : "Prefira estas fontes de estudo: " + lista + ". A trava est\xE1 desligada, mas a recomenda\xE7\xE3o continua."
    ].join("\n");
  }
  const linhas = ["## Fontes de consulta da pasta"];
  if (lista === "") {
    linhas.push("A lista de fontes est\xE1 vazia. Nada pode ser aberto nesta conversa at\xE9 o estudante adicionar dom\xEDnios no painel do dsh-flashcards, em Fontes de consulta.");
  } else {
    linhas.push("Ao pesquisar ou abrir p\xE1ginas nesta conversa, use apenas estas fontes: " + lista + ".");
    linhas.push("Resultado de busca \xE9 pista, n\xE3o fonte: s\xF3 cite o que voc\xEA abriu em uma p\xE1gina da lista.");
    linhas.push("Se uma leitura for bloqueada, n\xE3o tente contornar por outro caminho.");
    if (settings.allowSourceRequests) {
      linhas.push("Quando a fonte parecer leg\xEDtima e faltar na lista, chame `liberar_fonte` com o dom\xEDnio e o motivo; o estudante autoriza. Se a autoriza\xE7\xE3o for recusada ou indispon\xEDvel, n\xE3o insista: diga que o site pode ser liberado no painel do dsh-flashcards, em Fontes de consulta.");
    } else {
      linhas.push("Para uma fonte nova, pe\xE7a ao estudante para adicion\xE1-la no painel do dsh-flashcards, em Fontes de consulta.");
    }
  }
  linhas.push("Se a busca n\xE3o trouxer nada nessas fontes, diga que n\xE3o encontrou material nas fontes liberadas, em vez de completar com suposi\xE7\xE3o.");
  return linhas.join("\n");
}
function blockedMessage(settings) {
  const domains = settings.allowedDomains;
  if (!Array.isArray(domains) || domains.length === 0) {
    return "A lista de fontes est\xE1 vazia. Nada pode ser aberto at\xE9 o estudante adicionar dom\xEDnios no painel do dsh-flashcards, em Fontes de consulta.";
  }
  const pedido = settings.allowSourceRequests ? "Para liberar um site, chame a ferramenta liberar_fonte com o dom\xEDnio e o motivo; o estudante autoriza. Se a aprova\xE7\xE3o n\xE3o estiver dispon\xEDvel nesta sess\xE3o, pe\xE7a para adicionar o dom\xEDnio no painel do dsh-flashcards, em Fontes de consulta." : "Para liberar um site, pe\xE7a ao estudante para adicionar o dom\xEDnio no painel do dsh-flashcards, em Fontes de consulta.";
  return "Fonte bloqueada pela lista de fontes da pasta de estudos. S\xF3 \xE9 permitido abrir: " + describeAllowed(domains) + ". " + pedido;
}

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
async function submitDifficulty({ store, input, now = /* @__PURE__ */ new Date() }) {
  const clean = normalizeSubmission(input);
  let card = null;
  let parentNumero = "";
  const saved = await store.mutate((state) => {
    const cards = Array.isArray(state.cards) ? state.cards : [];
    const resolvida = resolverVariacao(state, clean);
    const base = resolvida.clean;
    parentNumero = resolvida.parentNumero;
    card = buildCard(base, cards, now, { prefix: base.variacaoDe ? "Variacao" : "Chat", origem: "chat" });
    const themes = applyThemeResult(state.themes, {
      tag: card.tag,
      acertos: 0,
      erros: 0,
      causa: card.causaOriginal,
      at: card.at
    });
    return { ...state, version: 2, cards: cards.concat(card), themes };
  });
  if (!card) throw new Error("nao consegui montar o cartao");
  return {
    card,
    parentNumero,
    total: Array.isArray(saved.cards) ? saved.cards.length : 0,
    savedAt: saved.savedAt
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
async function submitResult({ store, input, now = /* @__PURE__ */ new Date() }) {
  const clean = normalizeResult(input);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
  const holder = { theme: null };
  const saved = await store.mutate((state) => {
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

// src/host/tool-helpers.ts
function plural(quantidade, singular, pluralForm) {
  return quantidade + " " + (quantidade === 1 ? singular : pluralForm);
}
function outputText(value, field, fallback) {
  const record = asObject(value);
  if (!record) return fallback;
  const text = record[field];
  return typeof text === "string" ? text : fallback;
}

// src/host/tools.ts
function causaLabel(causa) {
  return isCausa(causa) ? CAUSA_LABELS[causa] : "";
}
function makeTools({
  store,
  settings,
  refresh
}) {
  const desligado = "o envio pelo chat esta desligado no painel do dsh-flashcards";
  return [
    {
      name: "registrar_dificuldade",
      description: 'Registra na fila de revisao uma dificuldade do estudante do vestibular, seja uma questao que ele errou, seja um tema que ele disse estar dificil. Use uma vez por dificuldade, com a tag do tema, o enunciado completo, a resolucao curta e uma dica que ajude a lembrar o caminho sem entregar o gabarito. O enunciado e o texto que ele vai reler meses depois: carregue o contexto, os dados e a pergunta, sem resumir para "o que a questao pede". Nao use para acertos nem para duvidas ja resolvidas.',
      parameters: {
        type: "object",
        properties: {
          materia: { type: "string", description: "Materia do vestibular, por exemplo Matematica, Historia ou Fisica." },
          tema: { type: "string", description: "Assunto especifico, por exemplo Porcentagem, Atenas ou Espelho plano." },
          tag: {
            type: "string",
            description: REGRA_TAG + " Exemplo: Quimica organica - ligacoes covalentes."
          },
          pergunta: { type: "string", description: "Enunciado completo e autossuficiente da questao, do jeito que ele vai reler na revisao: a situacao ou o texto-base em uma ou duas frases, os dados numericos, os nomes e a pergunta no fim. Quem abre o cartao nao tem a prova na mao, entao nao resuma nem escreva so o assunto. Ate 2000 caracteres." },
          resposta: { type: "string", description: "A resolucao curta e o gabarito que ele pode conferir no papel." },
          alternativas: {
            type: "array",
            items: { type: "string" },
            minItems: 2,
            maxItems: 5,
            description: "De 2 a 5 alternativas, na ordem em que devem aparecer no cart\xE3o. Uma delas precisa ser a correta."
          },
          correta: {
            type: "integer",
            minimum: 0,
            maximum: 4,
            description: "\xCDndice da alternativa correta, come\xE7ando em zero."
          },
          dica: { type: "string", description: "Opcional: a pista curta que o painel mostra antes da resposta. Uma ou duas frases que apontam o caminho, sem entregar o gabarito. Ate 400 caracteres." },
          dica2: { type: "string", description: "Opcional: a segunda pista, mais perto da resolucao. Uma formula, o conceito-chave ou o primeiro passo. Ate 400 caracteres." },
          tipo: {
            type: "string",
            enum: ["questao_errada", "tema_dificil", "duvida", "outro"],
            description: "questao_errada para uma questao que ele errou; tema_dificil para um assunto que ele disse nao dominar."
          },
          causa: {
            type: "string",
            enum: ["conceito", "conta", "leitura", "chute"],
            description: "Opcional: por que ele errou. conceito para lacuna teorica, conta para erro de conta ou distracao, leitura para enunciado entendido errado, chute para acerto no chute contado como erro. Sem isso, o cartao guarda so a resolucao."
          },
          referencia: { type: "string", description: "Opcional: prova, ano e numero da questao, ou o trecho da conversa." },
          variacaoDe: { type: "string", description: "Opcional: o id do cartao original, quando esta dificuldade e uma variacao isomorfa criada para validar o conceito. A materia, o tema e a tag vem do original." }
        },
        required: ["materia", "tema", "pergunta", "resposta", "tag", "alternativas", "correta"],
        additionalProperties: false
      },
      output: {
        schema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            cardId: { type: "string" },
            total: { type: "number" },
            mensagem: { type: "string" }
          },
          required: ["ok", "cardId", "total", "mensagem"],
          additionalProperties: false
        },
        render(_args, value) {
          const mensagem = outputText(value, "mensagem", "Dificuldade registrada na fila de revisao.");
          return [{ type: "text", text: mensagem }];
        }
      },
      async execute(args) {
        settings.refreshSync();
        if (!settings.submitFromChats) throw new Error(desligado);
        const result = await submitDifficulty({ store, input: args });
        await refresh();
        return {
          ok: true,
          cardId: result.card.id,
          total: result.total,
          mensagem: (result.card.variacaoDe ? "Variacao registrada para o cartao " + (result.parentNumero || result.card.variacaoDe) + ". Ela entra na fila como revisao normal e move o nivel do tema." : "Dificuldade registrada na fila: " + result.card.materia + " - " + result.card.tema + ". Tema: " + result.card.tag + ". A fila tem " + result.total + " cartoes extras.") + (result.card.causaOriginal ? " Motivo: " + causaLabel(result.card.causaOriginal) + "." : "")
        };
      }
    },
    {
      name: "registrar_resultado",
      description: "Registra no placar de um tema as questoes que o estudante resolveu fora dos flashcards. Use quando ele contar quantas acertou ou errou de um assunto, informando a tag do tema. Cada acerto sobe um nivel e cada erro desce um, de 0 a 5. Nao use para a revisao de um cartao do painel, que se registra sozinha.",
      parameters: {
        type: "object",
        properties: {
          tag: {
            type: "string",
            description: REGRA_TAG
          },
          acertos: {
            type: "integer",
            minimum: 0,
            maximum: 20,
            description: "Quantas questoes desse tema ele acertou nesta rodada. Inteiro de 0 a 20."
          },
          erros: {
            type: "integer",
            minimum: 0,
            maximum: 20,
            description: "Quantas questoes desse tema ele errou nesta rodada. Inteiro de 0 a 20."
          },
          referencia: {
            type: "string",
            description: "Opcional: prova, lista, ano e numero das questoes, ou o trecho da conversa."
          }
        },
        required: ["tag"],
        additionalProperties: false
      },
      output: {
        schema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            tema: { type: "string" },
            nivel: { type: "number" },
            acertos: { type: "number" },
            erros: { type: "number" },
            mensagem: { type: "string" }
          },
          required: ["ok", "tema", "nivel", "acertos", "erros", "mensagem"],
          additionalProperties: false
        },
        render(_args, value) {
          const mensagem = outputText(value, "mensagem", "Resultado do tema registrado.");
          return [{ type: "text", text: mensagem }];
        }
      },
      async execute(args) {
        settings.refreshSync();
        if (!settings.submitFromChats) throw new Error(desligado);
        const result = await submitResult({ store, input: args });
        await refresh();
        const theme = result.theme;
        const partes = [];
        if (theme.hits > 0 || theme.misses > 0) {
          const entrada = asObject(args) ?? {};
          const acertos = Number(entrada.acertos) > 0 ? Number(entrada.acertos) : 0;
          const erros = Number(entrada.erros) > 0 ? Number(entrada.erros) : 0;
          if (acertos > 0) partes.push(plural(acertos, "acerto", "acertos"));
          if (erros > 0) partes.push(plural(erros, "erro", "erros"));
        }
        const detalhe = partes.length > 0 ? " (" + partes.join(" e ") + " nesta rodada)" : "";
        return {
          ok: true,
          tema: theme.label,
          nivel: theme.level,
          acertos: theme.hits,
          erros: theme.misses,
          mensagem: "Tema " + theme.label + ": n\xEDvel " + theme.level + " de 5" + detalhe + "."
        };
      }
    }
  ];
}

// src/host/read-tool.ts
function semAcento(texto3) {
  return String(texto3 === void 0 || texto3 === null ? "" : texto3).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function makeReadTool({
  store,
  settings
}) {
  const tipos = ["resumo", "hoje", "tema", "diagnostico"];
  function motivoTexto(causas) {
    const partes = [];
    for (const key of CAUSAS) {
      const n = Number(causas?.[key]) || 0;
      if (n > 0) partes.push(n + " " + (n === 1 ? CAUSA_LABELS[key] : CAUSA_LABELS[key] + "s"));
    }
    return partes.join(", ");
  }
  function linhaDeMateria(row) {
    const taxa = row.taxa === null ? "sem dados" : Math.round(row.taxa * 100) + "%";
    return "- " + row.materia + ": " + taxa + " (" + row.acertos + " acertos, " + row.erros + " erros), " + plural(row.cartoes, "cart\xE3o", "cart\xF5es") + ", " + row.pendentes + " para hoje";
  }
  return {
    name: "consultar_flashcards",
    description: "L\xEA o painel de flashcards do estudante: o que vence hoje, o placar de acertos e erros, os motivos, o n\xEDvel de cada tema e o acerto por mat\xE9ria. Use quando ele perguntar o que revisar hoje, como est\xE1 um assunto ou qual mat\xE9ria est\xE1 mais fraca. \xC9 s\xF3 leitura; para registrar, use registrar_dificuldade ou registrar_resultado. N\xE3o invente n\xFAmero quando a ferramenta n\xE3o foi chamada.",
    parameters: {
      type: "object",
      properties: {
        tipo: {
          type: "string",
          enum: tipos,
          description: "resumo para o panorama do painel, hoje para a fila do dia, tema para um assunto espec\xEDfico e diagnostico para a taxa de acerto por mat\xE9ria. Padr\xE3o: resumo."
        },
        tag: {
          type: "string",
          description: 'Nome do tema, exato ou aproximado. S\xF3 \xE9 usado com tipo "tema".'
        },
        limite: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Quantas linhas listar em cada bloco. Padr\xE3o 5."
        }
      },
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          tipo: { type: "string" },
          encontrado: { type: "boolean" },
          texto: { type: "string" }
        },
        required: ["ok", "tipo", "encontrado", "texto"],
        additionalProperties: false
      },
      render(_args, value) {
        const texto3 = outputText(value, "texto", "Painel de flashcards consultado.");
        return [{ type: "text", text: texto3 }];
      }
    },
    async execute(args) {
      settings.refreshSync();
      const entrada = asObject(args) ?? {};
      const tipo = typeof entrada.tipo === "string" && tipos.includes(entrada.tipo) ? entrada.tipo : "resumo";
      const pedido = Number(entrada.limite);
      const limite = Number.isInteger(pedido) && pedido >= 1 && pedido <= 20 ? pedido : 5;
      const hoje = todayISO(settings.timeZone);
      const state = await store.read();
      const resumo = summarize(state, hoje, { limit: settings.dailyLimit });
      const linhas = [];
      let encontrado = true;
      if (tipo === "hoje") {
        linhas.push("Hoje (" + hoje + "): " + resumo.dueCount + " vencidos, " + resumo.queueToday.length + " na fila, teto de " + resumo.limit + ", " + resumo.reviewsToday + " j\xE1 revisados.");
        if (resumo.dueToday.length === 0) {
          const proximo = resumo.upcoming[0];
          linhas.push("Nenhum cart\xE3o vencido. A pr\xF3xima revis\xE3o \xE9 " + (proximo ? proximo.nextDue + " (" + proximo.numero + ")" : "n\xE3o agendada") + ".");
        } else {
          linhas.push("Fila de hoje:");
          for (const card of resumo.dueToday.slice(0, limite)) {
            linhas.push("- " + card.numero + " \xB7 " + card.materia + " \xB7 " + card.tema);
          }
        }
        if (resumo.backlog > 0) linhas.push(resumo.backlog + " ficam para os pr\xF3ximos dias, porque o teto do dia j\xE1 foi atingido.");
        if (resumo.variacoesPendentes.length > 0) {
          linhas.push("Varia\xE7\xF5es prontas: " + resumo.variacoesPendentes.slice(0, limite).map((item) => item.numero + " (de " + item.paiNumero + ")").join(", ") + ".");
        }
      } else if (tipo === "tema") {
        const procurado = String(entrada.tag || "").trim();
        const chave = themeKey(procurado);
        let row = resumo.themes.find((item) => item.key === chave) || null;
        if (!row && procurado !== "") {
          const alvo = semAcento(procurado);
          const parecidos = resumo.themes.filter((item) => semAcento(item.label).includes(alvo) || alvo.includes(semAcento(item.label))).slice(0, limite);
          if (parecidos.length === 1) {
            const unico = parecidos[0];
            if (unico) row = unico;
          } else if (parecidos.length > 1) {
            encontrado = false;
            linhas.push('Mais de um tema parece com "' + procurado + '":');
            for (const item of parecidos) linhas.push("- " + item.label + " (n\xEDvel " + item.level + " de 5)");
            linhas.push("Pe\xE7a o nome exato e consulte de novo.");
          }
        }
        if (row) {
          const tema = row;
          linhas.push("Tema " + tema.label + ": n\xEDvel " + tema.level + " de 5, " + tema.hits + " acertos, " + tema.misses + " erros, " + plural(tema.cards, "cart\xE3o", "cart\xF5es") + ", " + tema.due + " vencendo hoje.");
          const motivos = motivoTexto(tema.causas);
          if (motivos !== "") linhas.push("Motivos dos erros: " + motivos + ".");
          const vencendoIds = new Set(resumo.dueToday.map((card) => card.id));
          const doTema = allCards(state).filter((card) => themeKey(card.tag || "") === tema.key && vencendoIds.has(card.id)).slice(0, limite);
          if (doTema.length > 0) {
            linhas.push("Vencendo hoje neste tema:");
            for (const card of doTema) {
              const resumoDoCartao = typeof card.pergunta === "string" && card.pergunta !== "" ? card.pergunta.slice(0, 140) : card.tema || card.numero;
              linhas.push("- " + card.numero + ": " + resumoDoCartao);
            }
          }
          const erros = resumo.leeches.filter((item) => item.tag && themeKey(item.tag) === tema.key).slice(0, 3);
          if (erros.length > 0) {
            linhas.push("Cart\xF5es empacados neste tema: " + erros.map((item) => item.numero).join(", ") + ".");
          }
        } else if (encontrado) {
          encontrado = false;
          linhas.push("N\xE3o encontrei esse tema no painel.");
          const parecidos = resumo.themes.slice(0, limite).map((item) => item.label);
          if (parecidos.length > 0) linhas.push("Temas registrados: " + parecidos.join(" \xB7 ") + ".");
        }
      } else if (tipo === "diagnostico") {
        linhas.push("Acerto por mat\xE9ria em " + hoje + " (inclui revis\xE3o, simulado e resultado relatado):");
        if (resumo.porMateria.length === 0) linhas.push("Nenhum cart\xE3o cadastrado.");
        for (const row of resumo.porMateria.slice(0, limite)) linhas.push(linhaDeMateria(row));
      } else {
        linhas.push("Painel de flashcards em " + hoje + ".");
        linhas.push("Cart\xF5es: " + resumo.total + " \xB7 vencendo hoje: " + resumo.dueCount + " \xB7 na fila: " + resumo.queueToday.length + " de teto " + resumo.limit + (resumo.backlog > 0 ? " \xB7 " + resumo.backlog + " para os pr\xF3ximos dias" : "") + ".");
        linhas.push("Placar: " + resumo.hits + " acertos e " + resumo.misses + " erros" + (resumo.arquivados > 0 ? " \xB7 " + plural(resumo.arquivados, "arquivado", "arquivados") : "") + ".");
        const motivos = motivoTexto(resumo.causas);
        if (motivos !== "") linhas.push("Motivos: " + motivos + ".");
        if (resumo.themes.length > 0) {
          linhas.push("Temas mais fracos:");
          for (const row of resumo.themes.slice(0, limite)) {
            linhas.push("- " + row.label + ": n\xEDvel " + row.level + " de 5, " + row.hits + " acertos, " + row.misses + " erros, " + row.due + " vencendo hoje");
          }
        }
        const piores = resumo.porMateria.filter((row) => row.taxa !== null).slice(0, 3);
        if (piores.length > 0) {
          linhas.push("Mat\xE9rias mais fracas:");
          for (const row of piores) linhas.push(linhaDeMateria(row));
        }
      }
      return { ok: true, tipo, encontrado, texto: linhas.join("\n") };
    }
  };
}

// src/host/source-tool.ts
function makeSourceTool({ settings }) {
  return {
    name: "liberar_fonte",
    description: "Pede autoriza\xE7\xE3o ao estudante e, se ele permitir, acrescenta um dom\xEDnio \xE0 lista de fontes de consulta da pasta de estudos. Use quando uma leitura leg\xEDtima for bloqueada pela lista, com o dom\xEDnio e o motivo. N\xE3o use para dom\xEDnio que j\xE1 est\xE1 liberado nem para abrir a lista inteira.",
    parameters: {
      type: "object",
      properties: {
        dominio: {
          type: "string",
          description: "Dom\xEDnio ou URL a liberar, por exemplo brasilescola.uol.com.br. N\xE3o use caminho, asterisco nem sufixo gen\xE9rico."
        },
        motivo: {
          type: "string",
          description: "Por que esta fonte \xE9 necess\xE1ria, em uma frase curta. Aparece no pedido de autoriza\xE7\xE3o."
        }
      },
      required: ["dominio", "motivo"],
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          domain: { type: "string" },
          total: { type: "number" },
          mensagem: { type: "string" }
        },
        required: ["ok", "domain", "total", "mensagem"],
        additionalProperties: false
      },
      render(_args, value) {
        const mensagem = outputText(value, "mensagem", "Fonte de consulta liberada.");
        return [{ type: "text", text: mensagem }];
      }
    },
    async execute(args) {
      settings.refreshSync();
      if (!settings.sourcesEnabled) {
        throw new Error("a trava de fontes est\xE1 desligada no painel do dsh-flashcards");
      }
      if (!settings.allowSourceRequests) {
        throw new Error("o pedido de libera\xE7\xE3o pelo chat est\xE1 desligado no painel do dsh-flashcards");
      }
      const parsed = normalizeDomain(asObject(args)?.dominio);
      if (!parsed.ok) throw new Error("Dom\xEDnio inv\xE1lido: " + parsed.motivo + ".");
      if (settings.allowedDomains.includes(parsed.domain)) {
        return {
          ok: true,
          domain: parsed.domain,
          total: settings.allowedDomains.length,
          mensagem: "O dom\xEDnio " + parsed.domain + " j\xE1 est\xE1 liberado."
        };
      }
      const saved = await settings.setAllowedDomains([...settings.allowedDomains, parsed.domain]);
      return {
        ok: true,
        domain: parsed.domain,
        total: saved.allowedDomains.length,
        mensagem: "Dom\xEDnio " + parsed.domain + " liberado. A lista tem " + saved.allowedDomains.length + " fontes de consulta."
      };
    }
  };
}

// src/host/sources-guard.ts
var GUARDED_TOOLS = /* @__PURE__ */ new Set(["web_fetch", "modlens_read_image"]);
function guardedUrlOf(exec) {
  const record = asObject(exec);
  if (!record) return "";
  const name2 = typeof record.name === "string" ? record.name : "";
  if (!GUARDED_TOOLS.has(name2)) return "";
  const args = asObject(record.arguments);
  if (!args) return "";
  if (name2 === "web_fetch") return typeof args.url === "string" ? args.url : "";
  const value = typeof args.path === "string" ? args.path : "";
  return /^https?:\/\//i.test(value) ? value : "";
}
function rememberBlockedAttempt(dir, host, url) {
  void recordBlocked(dir, { host, url }).catch(() => {
  });
}
function makeSourcesGuard({ settings, dir }) {
  return function guard(exec) {
    const url = guardedUrlOf(exec);
    if (url === "") return void 0;
    settings.refreshSync();
    if (!settings.sourcesEnabled) return void 0;
    if (isAllowedUrl(url, settings.allowedDomains)) return void 0;
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch (error) {
    }
    if (host !== "") rememberBlockedAttempt(dir, host, url);
    return blockedMessage(settings);
  };
}
function makeSourceRequestGate({ settings }) {
  return async function ask(exec, next) {
    const record = asObject(exec);
    if (!record || record.name !== "liberar_fonte") return next();
    settings.refreshSync();
    const args = asObject(record.arguments) ?? {};
    const parsed = normalizeDomain(args.dominio);
    if (!parsed.ok) return { kind: "deny", reason: "Dom\xEDnio inv\xE1lido: " + parsed.motivo + "." };
    if (settings.allowedDomains.includes(parsed.domain)) return next();
    const motivo = typeof args.motivo === "string" ? args.motivo.trim() : "";
    const motivoTexto = motivo === "" ? "sem motivo informado" : motivo;
    return {
      kind: "ask",
      reason: "liberar " + parsed.domain + " nas fontes de consulta: " + motivoTexto,
      displayReason: {
        en: 'Allow "' + parsed.domain + '" in the study sources? ' + motivoTexto,
        pt: 'Liberar "' + parsed.domain + '" nas fontes de consulta? ' + motivoTexto
      }
    };
  };
}

// src/host/simulado-tool.ts
var LIMITES2 = config.simulado;
var DESCRICAO_ALTERNATIVAS = "Informe de " + LIMITES2.minAlternatives + " a " + LIMITES2.maxAlternatives + " alternativas distintas, na ordem em que devem aparecer no painel.";
function makeSimuladoTool({ store }) {
  return {
    name: "criar_simulado",
    description: "Cria ou substitui o simulado objetivo mostrado no painel do dsh-flashcards. Use quando o estudante pedir um simulado. Monte as questoes e envie todas de uma vez: cada uma precisa de enunciado completo, alternativas, o indice da unica correta (comecando em zero) e uma explicacao curta. O painel mostra todas as alternativas e corrige depois da escolha. Nao escreva o simulado inteiro so no chat e nao use registrar_dificuldade para isso.",
    parameters: {
      type: "object",
      properties: {
        titulo: {
          type: "string",
          description: "Titulo curto do simulado, ate " + LIMITES2.maxTitle + " caracteres."
        },
        questoes: {
          type: "array",
          description: "Lista completa de questoes, de 1 a " + LIMITES2.maxQuestions + " itens, enviada numa unica chamada.",
          minItems: 1,
          maxItems: LIMITES2.maxQuestions,
          items: {
            type: "object",
            properties: {
              enunciado: {
                type: "string",
                description: "Enunciado completo e autossuficiente, ate " + LIMITES2.maxQuestion + " caracteres. Pode usar formulas em LaTeX entre cifroes."
              },
              alternativas: {
                type: "array",
                description: DESCRICAO_ALTERNATIVAS + " Cada alternativa vai ate " + LIMITES2.maxAlternative + " caracteres.",
                minItems: LIMITES2.minAlternatives,
                maxItems: LIMITES2.maxAlternatives,
                items: { type: "string" }
              },
              correta: {
                type: "integer",
                description: "Indice da alternativa correta comecando em zero (0 = primeira, 1 = segunda...).",
                minimum: 0,
                maximum: LIMITES2.maxAlternatives - 1
              },
              explicacao: {
                type: "string",
                description: "Explicacao mostrada depois da correcao, ate " + LIMITES2.maxExplanation + " caracteres. Opcional."
              }
            },
            required: ["enunciado", "alternativas", "correta"],
            additionalProperties: false
          }
        }
      },
      required: ["titulo", "questoes"],
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          simuladoId: { type: "string" },
          titulo: { type: "string" },
          total: { type: "number" },
          mensagem: { type: "string" }
        },
        required: ["ok", "simuladoId", "titulo", "total", "mensagem"],
        additionalProperties: false
      },
      render(_args, value) {
        return [{ type: "text", text: outputText(value, "mensagem", "Simulado salvo no painel.") }];
      }
    },
    async execute(args) {
      const simulado = await store.save(args);
      return {
        ok: true,
        simuladoId: simulado.id,
        titulo: simulado.titulo,
        total: simulado.questoes.length,
        mensagem: 'Simulado "' + simulado.titulo + '" salvo no painel com ' + plural(simulado.questoes.length, "questao", "questoes") + ". Ele substitui o simulado anterior e ja pode ser aberto no botao Simulado."
      };
    }
  };
}

// src/host/agent-lifecycle.ts
function mountAgentLifecycle({
  ctx,
  store,
  settings,
  dir,
  refreshThemeCache,
  themeLines,
  simuladoStore
}) {
  const tools = makeTools({ store, settings, refresh: refreshThemeCache });
  const simuladoTool = makeSimuladoTool({ store: simuladoStore });
  const readTool = makeReadTool({ store, settings });
  const sourceTool = makeSourceTool({ settings });
  const sourcesGuard = makeSourcesGuard({ settings, dir });
  const sourceRequestGate = makeSourceRequestGate({ settings });
  const attached = /* @__PURE__ */ new Set();
  function attach(agent) {
    if (!agent || typeof agent.id !== "string" || attached.has(agent.id)) return;
    const cwd = agent.session && agent.session.header ? agent.session.header.cwd : void 0;
    if (!matchesWorkspace(cwd, settings.workspaceRoots)) return;
    attached.add(agent.id);
    const detach = agent.ctx.effect(() => {
      const offPrompt = agent.ctx.systemPrompt.section({
        name: "flashcards:dificuldades",
        order: 4e3,
        text: () => {
          settings.refreshSync();
          return settings.submitFromChats ? PROMPT + themeLines() : "";
        }
      });
      const offSourcesPrompt = agent.ctx.systemPrompt.section({
        name: "flashcards:fontes",
        order: 4001,
        text: () => {
          settings.refreshSync();
          return sourcesPrompt(settings);
        }
      });
      const offTools = tools.map((tool) => agent.ctx.tools.register(tool, {
        when: () => {
          settings.refreshSync();
          return settings.submitFromChats;
        }
      }));
      const offConsultaPrompt = agent.ctx.systemPrompt.section({
        name: "flashcards:consulta",
        order: 4002,
        text: () => CONSULTA
      });
      const offSimuladoPrompt = agent.ctx.systemPrompt.section({
        name: "flashcards:simulado",
        order: 4003,
        text: () => SIMULADO
      });
      const offSimuladoTool = agent.ctx.tools.register(simuladoTool, { when: () => true });
      const offReadTool = agent.ctx.tools.register(readTool, { when: () => true });
      const offSourceTool = agent.ctx.tools.register(sourceTool, {
        when: () => {
          settings.refreshSync();
          return settings.sourcesEnabled && settings.allowSourceRequests;
        }
      });
      const offGuard = agent.ctx.tools.guard(sourcesGuard);
      const offAsk = agent.ctx.on("tools/pre-execute", sourceRequestGate);
      return () => {
        offAsk();
        offGuard();
        offSourceTool();
        offReadTool();
        offSimuladoTool();
        offSimuladoPrompt();
        offConsultaPrompt();
        for (const off of offTools) off();
        offSourcesPrompt();
        offPrompt();
      };
    });
    void refreshThemeCache();
    ctx.effect(() => () => detach());
  }
  ctx.on("agent/created", ({ agent }) => {
    attach(agent);
  });
  ctx.on("agent/disposed", ({ agent }) => {
    attached.delete(agent.id);
  });
  for (const agent of ctx.agents.list()) attach(agent);
}

// src/host/plugin-root.ts
import { existsSync, readFileSync as readFileSync2 } from "node:fs";
import path12 from "node:path";
var PACKAGE_NAME = "@local/dsh-flashcards";
function isPluginRoot(dir) {
  const packageFile = path12.join(dir, "package.json");
  if (!existsSync(packageFile)) return false;
  try {
    const parsed = JSON.parse(readFileSync2(packageFile, "utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return false;
    return parsed.name === PACKAGE_NAME;
  } catch {
    return false;
  }
}
function findPluginRoot(startDir) {
  let current = path12.resolve(startDir);
  for (; ; ) {
    if (isPluginRoot(current)) return current;
    const parent = path12.dirname(current);
    if (parent === current) {
      throw new Error("nao encontrei o package.json do dsh-flashcards a partir de " + startDir);
    }
    current = parent;
  }
}
function katexVendorDir(startDir = import.meta.dirname) {
  return path12.join(findPluginRoot(startDir), "vendor", "katex");
}

// src/host/simulado-custom-store.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import path13 from "node:path";

// src/shared/simulado-custom.ts
var LIMITES3 = config.simulado;
function texto2(value, label, max, opcoes) {
  const inicio = opcoes.prefixo ? opcoes.prefixo + ": " : "";
  if (value === void 0 || value === null) {
    if (opcoes.obrigatorio) throw new Error(inicio + "informe " + label);
    return "";
  }
  if (typeof value !== "string") throw new Error(inicio + "informe " + label + " como texto");
  let clean = value.replace(/\r\n?/g, "\n");
  if (opcoes.umaLinha) {
    clean = clean.replace(/\s+/g, " ");
  } else {
    clean = clean.split("\n").map((line) => line.replace(/\s+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n");
  }
  clean = clean.trim();
  if (clean === "") {
    if (opcoes.obrigatorio) throw new Error(inicio + "informe " + label);
    return "";
  }
  if (clean.length > max) throw new Error(inicio + label + " passa de " + max + " caracteres");
  return clean;
}
function parseSimuladoCustomInput(raw) {
  if (!isRecord(raw)) throw new Error("os dados do simulado precisam ser um objeto");
  const titulo = texto2(raw.titulo, "o t\xEDtulo", LIMITES3.maxTitle, { obrigatorio: true, umaLinha: true });
  if (!Array.isArray(raw.questoes)) throw new Error("informe a lista de quest\xF5es");
  if (raw.questoes.length < 1) throw new Error("informe pelo menos 1 quest\xE3o");
  if (raw.questoes.length > LIMITES3.maxQuestions) {
    throw new Error("o simulado passa de " + LIMITES3.maxQuestions + " quest\xF5es");
  }
  const questoes = [];
  raw.questoes.forEach((item, indice) => {
    const numero = "quest\xE3o " + (indice + 1);
    if (!isRecord(item)) throw new Error(numero + ": os dados precisam ser um objeto");
    const enunciado = texto2(item.enunciado, "o enunciado", LIMITES3.maxQuestion, { obrigatorio: true, prefixo: numero });
    if (!Array.isArray(item.alternativas)) {
      throw new Error(numero + ": informe de " + LIMITES3.minAlternatives + " a " + LIMITES3.maxAlternatives + " alternativas");
    }
    if (item.alternativas.length < LIMITES3.minAlternatives || item.alternativas.length > LIMITES3.maxAlternatives) {
      throw new Error(numero + ": informe de " + LIMITES3.minAlternatives + " a " + LIMITES3.maxAlternatives + " alternativas");
    }
    const alternativas = item.alternativas.map((alternativa, posicao) => texto2(
      alternativa,
      "a alternativa " + (posicao + 1),
      LIMITES3.maxAlternative,
      { obrigatorio: true, prefixo: numero }
    ));
    const vistas = /* @__PURE__ */ new Set();
    for (const alternativa of alternativas) {
      const chave = alternativa.toLocaleLowerCase("pt-BR");
      if (vistas.has(chave)) throw new Error(numero + ": as alternativas n\xE3o podem se repetir");
      vistas.add(chave);
    }
    if (typeof item.correta !== "number" || !Number.isInteger(item.correta)) {
      throw new Error(numero + ": informe o \xEDndice da alternativa correta");
    }
    if (item.correta < 0 || item.correta >= alternativas.length) {
      throw new Error(numero + ": a alternativa correta precisa ficar entre 0 e " + (alternativas.length - 1));
    }
    const explicacao = texto2(item.explicacao, "a explica\xE7\xE3o", LIMITES3.maxExplanation, { obrigatorio: false, prefixo: numero });
    questoes.push({ enunciado, alternativas, correta: item.correta, explicacao });
  });
  return { titulo, questoes };
}
function parseSimuladoCustom(raw) {
  if (!isRecord(raw)) throw new Error("o simulado precisa ser um objeto");
  if (raw.version !== 1) throw new Error("vers\xE3o do simulado desconhecida");
  if (typeof raw.id !== "string" || raw.id.trim() === "") throw new Error("o simulado n\xE3o tem identificador");
  if (typeof raw.criadoEm !== "string" || Number.isNaN(Date.parse(raw.criadoEm))) {
    throw new Error("o simulado n\xE3o tem uma data de cria\xE7\xE3o v\xE1lida");
  }
  const entrada = parseSimuladoCustomInput(raw);
  return {
    version: 1,
    id: raw.id.trim(),
    criadoEm: raw.criadoEm,
    titulo: entrada.titulo,
    questoes: entrada.questoes
  };
}

// src/host/simulado-custom-store.ts
var SIMULADO_CUSTOM_FILE = "simulado-custom.json";
function createSimuladoCustomStore(dir) {
  const file = path13.join(dir, SIMULADO_CUSTOM_FILE);
  const lock = file + ".lock";
  return {
    file,
    async read() {
      const result = await readJsonFile(file);
      if (result.kind === "missing") return null;
      if (result.kind === "corrupt") throw new Error("o arquivo do simulado esta corrompido");
      return parseSimuladoCustom(result.value);
    },
    async save(input, now = /* @__PURE__ */ new Date()) {
      const clean = parseSimuladoCustomInput(input);
      return withLock(lock, async () => {
        const simulado = {
          version: 1,
          id: randomUUID2(),
          criadoEm: now.toISOString(),
          titulo: clean.titulo,
          questoes: clean.questoes
        };
        await writeAtomic(file, JSON.stringify(simulado, null, 2) + "\n", { mode: 384 });
        return simulado;
      });
    },
    async clear() {
      return withLock(lock, async () => {
        await removeIfPresent(file);
      });
    }
  };
}

// src/host/index.ts
var name = "dsh-flashcards";
var inject = ["webServer", "connection", "systemPrompt", "tools", "agents"];
function configValue(config2, key) {
  const record = asObject(config2);
  return record ? record[key] : void 0;
}
function pickTimeZone(config2) {
  const rawConfig = configValue(config2, "timeZone");
  const fromConfig = typeof rawConfig === "string" ? rawConfig : "";
  const fromEnv = process.env.DSH_FLASHCARDS_TZ || "";
  if (isValidTimeZone(fromConfig)) return fromConfig;
  if (isValidTimeZone(fromEnv)) return fromEnv;
  return DEFAULT_TIME_ZONE;
}
function persistInitialTimeZone(settings, timeZone) {
  void settings.setTimeZone(timeZone).catch(() => {
  });
}
function apply(ctx, config2 = {}) {
  const dir = dataDir();
  const imagesDir = path14.join(dir, "images");
  const vendorDir = katexVendorDir();
  const settings = createSettings(dir);
  const simuladoStore = createSimuladoCustomStore(dir);
  const sessaoStore = createSessaoStore(dir);
  const rawRoots = configValue(config2, "workspaceRoots");
  const configRoots = normalizeRoots(Array.isArray(rawRoots) ? rawRoots : rawRoots ? [rawRoots] : []);
  settings.seedWorkspaceRoots(configRoots);
  if (settings.workspaceRoots.length === 0) {
    console.warn("[dsh-flashcards] workspaceRoots vazio: a ferramenta nao sera oferecida em nenhuma conversa");
  }
  const timeZone = pickTimeZone(config2);
  const stateStore = createStore(dir, { legacyFile: legacyStateFile(), timeZone });
  if (settings.timeZone !== timeZone) {
    persistInitialTimeZone(settings, timeZone);
  }
  let themeLines = "";
  async function refreshThemeCache() {
    try {
      const state = await stateStore.read();
      const themes = normalizeThemes(state ? state.themes : null);
      const rows = Object.values(themes).sort((a, b) => a.at === b.at ? 0 : a.at < b.at ? 1 : -1).slice(0, 20).map((rec) => "- " + rec.label + " (nivel " + rec.level + " de 5)");
      themeLines = rows.length === 0 ? "" : "\n\nTemas ja registrados. Reaproveite o nome exato quando servir:\n" + rows.join("\n");
    } catch (error) {
      themeLines = "";
    }
  }
  const connection = ctx.connection;
  const requestRejection = connection && typeof connection.requestRejection === "function" ? connection.requestRejection.bind(connection) : null;
  const guard = requestRejection ? (req) => requestRejection({ headers: req.headers }) : null;
  ctx.effect(() => ctx.webServer.register({
    kind: "prefix",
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
      sessaoStore
    })
  }));
  mountAgentLifecycle({
    ctx,
    store: stateStore,
    settings,
    dir,
    refreshThemeCache,
    themeLines: () => themeLines,
    simuladoStore
  });
}
export {
  apply,
  inject,
  name
};
