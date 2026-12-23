"use strict";
(() => {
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

  // src/client/runtime.ts
  var currentRuntime = null;
  function initializeRuntime(requireModule) {
    const reactValue = requireModule("react");
    const reactRecord = isRecord(reactValue) ? reactValue : {};
    const primitiveValue = requireModule("@deepseek-ai/dsh-client-ui-primitives/client") ?? {};
    const primitiveRecord = isRecord(primitiveValue) ? primitiveValue : {};
    currentRuntime = {
      React: reactRecord,
      h: reactRecord.createElement,
      primitives: primitiveRecord
    };
    return currentRuntime;
  }
  function getRuntime() {
    if (!currentRuntime) {
      throw new Error("dsh-flashcards: runtime do cliente ainda nao inicializado");
    }
    if (typeof currentRuntime.h !== "function") {
      throw new Error("dsh-flashcards: o modulo react do DSH nao oferece createElement");
    }
    if (!isRecord(currentRuntime.primitives)) {
      throw new Error("dsh-flashcards: os componentes nativos do DSH nao estao disponiveis");
    }
    return currentRuntime;
  }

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
  function fail(path, message) {
    throw new Error("config.json: " + path + " " + message);
  }
  function objectAt(parent, key, path) {
    const value = parent[key];
    if (!isRecord(value)) fail(path, "precisa ser um objeto");
    return value;
  }
  function positiveInteger(parent, key, path, min = 1) {
    const value = parent[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
      fail(path, "precisa ser um numero inteiro maior ou igual a " + min);
    }
    return value;
  }
  function positiveList(parent, key, path) {
    const value = parent[key];
    if (!Array.isArray(value) || value.length === 0) fail(path, "precisa ser uma lista nao vazia");
    return value.map((item, index) => {
      if (typeof item !== "number" || !Number.isInteger(item) || item < 1) {
        fail(path + "[" + index + "]", "precisa ser um inteiro positivo");
      }
      return item;
    });
  }
  function nonEmptyTextList(parent, key, path) {
    const value = parent[key];
    if (!Array.isArray(value) || value.length === 0) fail(path, "precisa ser uma lista nao vazia");
    return value.map((item, index) => {
      if (typeof item !== "string" || item.trim() === "") {
        fail(path + "[" + index + "]", "precisa ser um texto nao vazio");
      }
      return item;
    });
  }
  function requireOption(list, value, path) {
    if (!list.includes(value)) fail(path, "precisa aparecer nas opcoes permitidas");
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

  // src/shared/daily.ts
  var DAILY_HISTORY_DAYS = config.history.dailyDays;
  var DAILY_MAX_IDS = config.history.dailyMaxIds;
  var DIA = /^\d{4}-\d{2}-\d{2}$/;
  var PROIBIDAS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
  function asObject2(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    return value;
  }
  function toISODay(value) {
    return typeof value === "string" && DIA.test(value) ? value : null;
  }
  function normalizeDaily(raw) {
    const out = {};
    const source = asObject2(raw);
    if (!source) return out;
    const keys = Object.keys(source).filter((key) => DIA.test(key)).sort();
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
  function comRevisao(daily, today, cardId) {
    const base = normalizeDaily(daily);
    const dia = toISODay(today);
    if (!dia || typeof cardId !== "string" || cardId === "" || PROIBIDAS.has(cardId)) return base;
    const ids = new Set(base[dia] ?? []);
    ids.add(cardId);
    return normalizeDaily({ ...base, [dia]: Array.from(ids) });
  }
  function dailyFromProgress(progress) {
    const source = asObject2(progress) ?? {};
    const out = {};
    for (const id of Object.keys(source)) {
      if (PROIBIDAS.has(id)) continue;
      const rec = asObject2(source[id]);
      const dia = rec ? toISODay(rec.answeredOn) : null;
      if (!dia) continue;
      const ids = out[dia] ?? [];
      ids.push(id);
      out[dia] = ids;
    }
    return normalizeDaily(out);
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
  function asObject3(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    return value;
  }
  function texto(value, max) {
    if (typeof value !== "string") return "";
    const clean = value.replace(/\r\n?/g, "\n").split("\n").map((line) => line.replace(/\s+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return clean.length > max ? clean.slice(0, max) : clean;
  }
  function carimbo(value) {
    return typeof value === "string" ? value : "";
  }
  function normalizeImage(raw) {
    const value = asObject3(raw);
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
    const value = asObject3(raw);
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
      at: carimbo(value.at)
    };
  }
  function normalizeEdits(raw) {
    const out = {};
    const source = asObject3(raw);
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
    const source = asObject3(raw);
    if (!source) return out;
    for (const id of Object.keys(source)) {
      if (id === "" || DANGEROUS.has(id)) continue;
      const value = asObject3(source[id]);
      if (!value) continue;
      out[id] = {
        at: carimbo(value.at),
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
  function setHidden(hidden, cardId, oculto, at) {
    if (typeof cardId !== "string" || cardId === "") throw new Error("informe o cartao");
    const map = { ...normalizeHidden(hidden) };
    map[cardId] = { at: carimbo(at), oculto: oculto === true };
    return map;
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
  function asObject4(value) {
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
    const value = asObject4(raw);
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
    const source = asObject4(raw);
    if (!source) return out;
    for (const rawKey of Object.keys(source)) {
      if (DANGEROUS2.has(rawKey)) continue;
      const value = asObject4(source[rawKey]);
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
    const saved = asObject4(progress) ?? {};
    const out = {};
    for (const card of list) {
      if (!card || typeof card !== "object") continue;
      const record = card;
      const label = normalizeTag(record.tag) || defaultTag(record.materia, record.tema);
      const key = themeKey(label) || FALLBACK_KEY;
      if (DANGEROUS2.has(key) || key === "") continue;
      const cardId = typeof record.id === "string" ? record.id : String(record.id);
      const rec = asObject4(saved[cardId]) ?? {};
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
    const source = asObject4(raw);
    if (!source) return out;
    for (const cardId of Object.keys(source)) {
      if (DANGEROUS2.has(cardId) || cardId === "") continue;
      const value = asObject4(source[cardId]);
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
      const value = asObject4(item);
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
  function causeStageLoss(stage, cause) {
    const s = toStage(stage);
    if (cause === "conta") return Math.max(0, s - 1);
    if (cause === "leitura") return Math.max(0, s - 2);
    return 0;
  }
  function errorDays(cause) {
    const canonical = normalizeCause(cause);
    return isCausa(canonical) ? ERRO_DIAS[canonical] : 1;
  }
  function nextDueFor(prev, ok, cause, cardId, today) {
    if (ok) return addDays(today, intervalFor(normalizeRecord(prev).stage, cardId, today));
    return addDays(today, errorDays(cause));
  }
  function nextRecord(prev, input) {
    const r = normalizeRecord(prev);
    const today = input.today;
    const stamp = typeof input.at === "string" ? input.at : "";
    const canonical = normalizeCause(input.causa);
    const causa = isCausa(canonical) ? canonical : "";
    const causas = { ...r.causas };
    if (!input.ok) {
      if (causa) causas[causa] += 1;
      return {
        stage: causeStageLoss(r.stage, causa),
        hits: r.hits,
        misses: r.misses + 1,
        nextDue: addDays(today, errorDays(causa)),
        at: stamp,
        streak: r.streak + 1,
        causas,
        ultimaCausa: causa || r.ultimaCausa,
        answeredOn: today
      };
    }
    return {
      stage: Math.min(r.stage + 1, MAX_STAGE),
      hits: r.hits + 1,
      misses: r.misses,
      nextDue: addDays(today, intervalFor(r.stage, input.cardId || "", today)),
      at: stamp,
      streak: 0,
      causas,
      ultimaCausa: r.ultimaCausa,
      answeredOn: today
    };
  }
  function snoozeRecord(prev, today, at) {
    const r = normalizeRecord(prev);
    return {
      stage: r.stage,
      hits: r.hits,
      misses: r.misses,
      nextDue: addDays(today, 1),
      at: typeof at === "string" ? at : "",
      streak: r.streak,
      causas: r.causas,
      ultimaCausa: r.ultimaCausa,
      answeredOn: r.answeredOn
    };
  }
  function adiantarRecord(prev, today, at) {
    const r = normalizeRecord(prev);
    return {
      ...r,
      nextDue: toISODate(today) || r.nextDue,
      at: typeof at === "string" ? at : ""
    };
  }
  function isLeech(rec) {
    return normalizeRecord(rec).streak >= LEECH_AT;
  }
  function dominantCause(rec) {
    const { causas } = normalizeRecord(rec);
    let best = "";
    let bestCount = 0;
    for (const key of CAUSE_NAMES) {
      if (causas[key] > bestCount) {
        best = key;
        bestCount = causas[key];
      }
    }
    return best;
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
  function constancia(daily, today, options = {}) {
    const pedida = Number(options.janela);
    const janela = Number.isInteger(pedida) && pedida >= 1 && pedida <= config.history.dailyDays ? pedida : CONSTANCIA_DIAS;
    const mapa = asDailyMap(normalizeDaily(daily));
    const fim = toISODate(today) || todayISO(DEFAULT_TIME_ZONE);
    const dias = [];
    for (let atras = janela - 1; atras >= 0; atras -= 1) {
      const date = addDays(fim, -atras);
      dias.push({ date, count: (mapa[date] ?? []).length });
    }
    let total = 0;
    for (const dia of dias) total += dia.count;
    const ativaHoje = (mapa[fim] ?? []).length > 0;
    let cursor = ativaHoje ? fim : addDays(fim, -1);
    let sequencia = 0;
    while ((mapa[cursor] ?? []).length > 0 && sequencia < 400) {
      sequencia += 1;
      cursor = addDays(cursor, -1);
    }
    return {
      janela,
      dias,
      total,
      sequencia,
      ativaHoje,
      semHistorico: Object.keys(mapa).length === 0
    };
  }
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
  function diagnosticoPorMateria(cards, progress, today) {
    const saved = asObject(progress) ?? {};
    const map = /* @__PURE__ */ new Map();
    for (const card of asCardList(cards)) {
      const materia = typeof card.materia === "string" && card.materia !== "" ? card.materia : "Geral";
      const rec = normalizeRecord(saved[card.id]);
      const row = map.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
      row.cartoes += 1;
      row.acertos += rec.hits;
      row.erros += rec.misses;
      if (isDue(rec, today)) row.pendentes += 1;
      map.set(materia, row);
    }
    const rows = [...map.values()].map((row) => ({
      ...row,
      taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null
    }));
    rows.sort((a, b) => {
      const ta = a.taxa === null ? 2 : a.taxa;
      const tb = b.taxa === null ? 2 : b.taxa;
      if (ta !== tb) return ta - tb;
      if (a.erros !== b.erros) return b.erros - a.erros;
      return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
    });
    return rows;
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
  function semAcento(texto3) {
    return String(texto3 === void 0 || texto3 === null ? "" : texto3).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  function areaDaMateria(materia) {
    const chave = semAcento(materia);
    if (chave === "") return "";
    for (const area2 of Object.keys(AREAS)) {
      const nomes = AREAS[area2] ?? [];
      if (nomes.some((nome) => semAcento(nome) === chave)) return area2;
    }
    return "Outras";
  }
  function materiasDaArea(area2) {
    return typeof area2 === "string" && Object.prototype.hasOwnProperty.call(AREAS, area2) ? AREAS[area2] ?? [] : [];
  }
  function mulberry32(semente) {
    let a = Number(semente) >>> 0;
    return function sorteio() {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function embaralhar(lista, sorteio) {
    const out = Array.isArray(lista) ? lista.slice() : [];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(sorteio() * (i + 1));
      const temp = out[i];
      out[i] = out[j];
      out[j] = temp;
    }
    return out;
  }
  function toQuantidade(value) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return 10;
    return n;
  }
  function montarSimulado(cards, progress, options = {}) {
    const quantidade = toQuantidade(options.quantidade);
    const semente = Number.isFinite(Number(options.semente)) ? Number(options.semente) : Date.now();
    const sorteio = mulberry32(semente);
    const saved = asObject(progress) ?? {};
    const materiaFiltro = typeof options.materia === "string" ? options.materia : "";
    const areaFiltro = typeof options.area === "string" ? options.area : "";
    const statusBruto = options.status;
    const statusFiltro = statusBruto === "atencao" || statusBruto === "empacotados" ? statusBruto : "todos";
    const temaFiltro = typeof options.tema === "string" ? options.tema : "";
    const temas = asThemeMap(normalizeThemes(options.themes));
    const grupos = /* @__PURE__ */ new Map();
    let disponiveis = 0;
    for (const card of asCardList(cards)) {
      const rec = normalizeRecord(saved[card.id]);
      if (temaFiltro === "") {
        if (rec.misses <= 0) continue;
      } else if (themeKey(card.tag || defaultTag(card.materia, card.tema)) !== temaFiltro) {
        continue;
      }
      const materia = typeof card.materia === "string" && card.materia !== "" ? card.materia : "Geral";
      if (materiaFiltro !== "" && materia !== materiaFiltro) continue;
      if (areaFiltro !== "" && areaDaMateria(materia) !== areaFiltro) continue;
      if (statusFiltro === "empacotados" && !isLeech(rec)) continue;
      if (statusFiltro === "atencao" && themeLevel(temas, card) > 1) continue;
      const existentes = grupos.get(materia);
      if (existentes) existentes.push({ card, rec });
      else grupos.set(materia, [{ card, rec }]);
      disponiveis += 1;
    }
    const ordens = [];
    for (const [materia, lista] of grupos) {
      let acertos = 0;
      let erros = 0;
      for (const item of lista) {
        acertos += item.rec.hits;
        erros += item.rec.misses;
      }
      const taxa = acertos + erros > 0 ? acertos / (acertos + erros) : 1;
      const misturada = embaralhar(lista, sorteio);
      misturada.sort((a, b) => {
        const fa = a.rec.misses * 2 + a.rec.streak;
        const fb = b.rec.misses * 2 + b.rec.streak;
        if (fa !== fb) return fb - fa;
        return 0;
      });
      ordens.push({ materia, lista: misturada, taxa, erros });
    }
    ordens.sort((a, b) => {
      if (a.taxa !== b.taxa) return a.taxa - b.taxa;
      if (a.erros !== b.erros) return b.erros - a.erros;
      return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
    });
    const itens = [];
    let restou = true;
    while (itens.length < quantidade && restou) {
      restou = false;
      for (const ordem of ordens) {
        if (itens.length >= quantidade) break;
        const proximo = ordem.lista.shift();
        if (!proximo) continue;
        itens.push(proximo.card.id);
        restou = true;
      }
    }
    return {
      itens,
      pedido: quantidade,
      disponiveis,
      semente,
      filtros: { materia: materiaFiltro, area: areaFiltro, status: statusFiltro }
    };
  }
  function ticSimulado(simulado) {
    if (!isRecord(simulado)) return null;
    if (simulado.fase !== "pergunta") return null;
    const restante = Math.max(0, (Number(simulado.restante) || 0) - 1);
    if (restante === 0) return { ...simulado, restante: 0, fase: "revelado", esgotado: true };
    return { ...simulado, restante, fase: "pergunta" };
  }
  function segundosUsados(simulado) {
    if (!isRecord(simulado)) return 0;
    const duracao = Math.max(0, Number(simulado.duracao) || 0);
    const restante = Math.max(0, Math.min(duracao, Number(simulado.restante) || 0));
    return Math.max(0, duracao - restante);
  }
  function resumirSimulado(simulado, cards) {
    const sim = asObject(simulado) ?? {};
    const byId = /* @__PURE__ */ new Map();
    for (const card of asCardList(cards)) {
      byId.set(card.id, card);
    }
    const respostas = asUnknownArray(sim.respostas);
    const itens = asUnknownArray(sim.itens);
    const linhas = [];
    for (let i = 0; i < itens.length; i += 1) {
      const rawId = itens[i];
      const cardId = typeof rawId === "string" ? rawId : "";
      const card = byId.get(cardId) ?? null;
      const resposta = asObject(respostas[i]);
      const brutoOk = resposta ? resposta.ok : void 0;
      const ok = brutoOk === true ? true : brutoOk === false ? false : brutoOk === null ? null : void 0;
      const materia = card && typeof card.materia === "string" && card.materia !== "" ? card.materia : "Geral";
      linhas.push({
        cardId,
        numero: card ? card.numero : "",
        materia,
        ok,
        causa: resposta && typeof resposta.causa === "string" ? resposta.causa : "",
        segundos: resposta ? Math.max(0, Number(resposta.segundos) || 0) : 0,
        esgotado: !!(resposta && resposta.esgotado),
        respondida: ok === true || ok === false,
        pulada: ok === null
      });
    }
    const porMateriaMap = /* @__PURE__ */ new Map();
    let acertos = 0;
    let erros = 0;
    let puladas = 0;
    let totalSegundos = 0;
    for (const linha of linhas) {
      const row = porMateriaMap.get(linha.materia) ?? { materia: linha.materia, acertos: 0, erros: 0, puladas: 0, segundos: 0 };
      if (linha.ok === true) {
        acertos += 1;
        row.acertos += 1;
      } else if (linha.ok === false) {
        erros += 1;
        row.erros += 1;
      } else if (linha.pulada) {
        puladas += 1;
        row.puladas += 1;
      }
      if (linha.respondida || linha.pulada) {
        totalSegundos += linha.segundos;
        row.segundos += linha.segundos;
      }
      porMateriaMap.set(linha.materia, row);
    }
    const processados = acertos + erros + puladas;
    return {
      total: itens.length,
      acertos,
      erros,
      puladas,
      naoAlcancadas: Math.max(0, itens.length - processados),
      totalSegundos,
      mediaSegundos: processados > 0 ? Math.round(totalSegundos / processados) : 0,
      porMateria: [...porMateriaMap.values()],
      itens: linhas
    };
  }

  // src/shared/anotacoes.ts
  var EXPLICACAO_MAX = config.history.explanationMax;
  var SEMANAS_MAX = config.history.weeksMax;
  var CONTADOR_MAX = 1e6;
  var DIA2 = /^\d{4}-\d{2}-\d{2}$/;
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
  function comExplicacao(explicacoes, cardId, texto3, at) {
    const base = normalizeExplicacoes(explicacoes);
    const limpo = limparTexto(texto3);
    if (typeof cardId !== "string" || cardId === "" || PROIBIDAS2.has(cardId)) return base;
    if (limpo === "") return base;
    return normalizeExplicacoes({ ...base, [cardId]: { texto: limpo, at: typeof at === "string" ? at : "" } });
  }
  function semanaDe(dateISO) {
    if (typeof dateISO !== "string" || !DIA2.test(dateISO)) return "";
    const [anoRaw, mesRaw, diaRaw] = dateISO.split("-");
    const ano = Number(anoRaw);
    const mes = Number(mesRaw);
    const dia = Number(diaRaw);
    const data = new Date(Date.UTC(ano, mes - 1, dia));
    if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return "";
    const diaDaSemana = data.getUTCDay() || 7;
    data.setUTCDate(data.getUTCDate() + 4 - diaDaSemana);
    const anoISO = data.getUTCFullYear();
    const inicioDoAno = Date.UTC(anoISO, 0, 1);
    const semana = Math.ceil(((data.getTime() - inicioDoAno) / 864e5 + 1) / 7);
    return anoISO + "-W" + String(semana).padStart(2, "0");
  }
  function temaContagens(themes) {
    const map = normalizeThemes(themes);
    const out = {};
    for (const [key, item] of Object.entries(map)) {
      const h = contador(item.hits);
      const m = contador(item.misses);
      if (h === 0 && m === 0) continue;
      out[key] = { h, m };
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
  function comRetratoSemanal(semanas, today, themes, at) {
    const base = normalizeSemanas(semanas);
    const chave = semanaDe(today);
    if (chave === "" || base[chave]) return base;
    return normalizeSemanas({
      ...base,
      [chave]: { at: typeof at === "string" ? at : "", temas: temaContagens(themes) }
    });
  }
  function evolucaoSemanal(semanas, today, themes) {
    const base = normalizeSemanas(semanas);
    const chaveAtual = semanaDe(today);
    const anteriorDoDia = addDays(today, -7);
    const chaveAnterior = semanaDe(anteriorDoDia);
    const atual = base[chaveAtual] ?? null;
    const anterior = base[chaveAnterior] ?? null;
    const contagens = temaContagens(themes);
    const estaSemana = { h: 0, m: 0 };
    if (atual) {
      for (const [tema, agora2] of Object.entries(contagens)) {
        const antes = atual.temas[tema] ?? { h: 0, m: 0 };
        estaSemana.h += Math.max(0, agora2.h - antes.h);
        estaSemana.m += Math.max(0, agora2.m - antes.m);
      }
    }
    const semanaAnterior = { h: 0, m: 0 };
    const porTemaSemanaPassada = {};
    if (atual && anterior) {
      for (const [tema, fim] of Object.entries(atual.temas)) {
        const inicio = anterior.temas[tema] ?? { h: 0, m: 0 };
        const h = Math.max(0, fim.h - inicio.h);
        const m = Math.max(0, fim.m - inicio.m);
        if (h === 0 && m === 0) continue;
        porTemaSemanaPassada[tema] = { h, m };
        semanaAnterior.h += h;
        semanaAnterior.m += m;
      }
    }
    return {
      temAtual: Boolean(atual),
      temAnterior: Boolean(atual && anterior),
      estaSemana,
      semanaAnterior,
      porTemaSemanaPassada
    };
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
  function contentKey(state) {
    const value = normalizeState(state);
    const progressKey = Object.keys(value.progress).sort().map((id) => id + "=" + JSON.stringify(value.progress[id])).join(";");
    const cardsKey = value.cards.slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map((card) => cardKey(card)).join(";");
    const deletedKey = value.deleted.slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map((item) => item.id + "=" + (item.at || "")).join(";");
    const themesKey = Object.keys(value.themes).sort().map((key) => key + "=" + JSON.stringify(value.themes[key])).join(";");
    const tagsKey = Object.keys(value.tags).sort().map((cardId) => cardId + "=" + value.tags[cardId].tag + "@" + value.tags[cardId].at).join(";");
    const themeDeletedKey = value.themeDeleted.map((item) => item.key + "@" + item.at).join(";");
    const editsKey = Object.keys(value.edits).sort().map((id) => id + "=" + JSON.stringify(value.edits[id])).join(";");
    const ocultosKey = Object.keys(value.ocultos).sort().map((id) => id + "=" + JSON.stringify(value.ocultos[id])).join(";");
    const dailyKey = Object.keys(value.daily).sort().map((day) => day + "=" + value.daily[day].join(",")).join(";");
    const explicacoesKey = Object.keys(value.explicacoes).sort().map((id) => id + "=" + JSON.stringify(value.explicacoes[id])).join(";");
    const semanasKey = Object.keys(value.semanas).sort().map((chave) => chave + "=" + JSON.stringify(value.semanas[chave])).join(";");
    return progressKey + "|" + cardsKey + "|" + deletedKey + "|" + themesKey + "|" + tagsKey + "|" + themeDeletedKey + "|" + editsKey + "|" + ocultosKey + "|" + dailyKey + "|" + explicacoesKey + "|" + semanasKey;
  }

  // src/client/constants.ts
  var PANEL_ID = "flashcards";
  var STORE_KEY = "dsh-flashcards:v2";
  var LEGACY_KEYS = ["revisor-de-erros:v2", "revisor-de-erros:v1"];
  var APP_ID = "dsh-flashcards";
  var PACKAGE_NAME = "@local/dsh-flashcards";
  var LEGACY_APP_IDS = ["revisor-de-erros"];
  var HOST_STATE = "/dsh-flashcards/state";
  var HOST_SETTINGS = "/dsh-flashcards/settings";
  var HOST_SOURCES = "/dsh-flashcards/sources";
  var HOST_IMAGE = "/dsh-flashcards/image";
  var HOST_BOARD_OCR = "/dsh-flashcards/board-ocr";
  var HOST_SESSION = "/dsh-flashcards/session";
  var SESSAO_STORAGE_KEY = "dsh-flashcards:sessao:v1";
  var KATEX_CSS = "/dsh-flashcards/vendor/katex/katex.min.css";
  var KATEX_JS = "/dsh-flashcards/vendor/katex/katex.min.js";
  var VERSION = "0.31.0";
  var HOST_SIMULADO = "/dsh-flashcards/simulado-custom";
  var HOST_PULSE = "/dsh-flashcards/pulse";

  // src/client/locales/en.json
  var en_default = {
    panelTitle: "Flashcards",
    openSettings: "Open plugin settings",
    settingsUnavailable: "I couldn't find the Plugins page in this installation. Open Plugins in the sidebar and choose Flashcards.",
    examReview: "Entrance-exam mistake review",
    examInDays: "{days} until the exam",
    examToday: "the exam is today",
    examPassed: "the exam was {days} ago",
    dayOne: "day",
    dayMany: "days",
    savedDisk: "saved to disk",
    savedBrowser: "saved in the browser",
    savedSession: "this session only",
    savedChecking: "checking where to save",
    savedTitleDisk: "Progress is stored in a file on this computer and survives clearing the browser.",
    savedTitleBrowser: "Progress is in the browser. Clearing site data erases it. Use Export progress to keep a copy.",
    savedTitleSession: "The browser refused the local copy and the disk did not answer. Progress from this session is lost when the tab closes. Use Export progress now.",
    versionLabel: "v{version}",
    simRunning: "practice test in progress \xB7 {current} of {total}",
    simFinishedSuffix: " \xB7 completed",
    summaryFinished: "finished for today",
    reviewedOne: "{count} reviewed",
    reviewedMany: "{count} reviewed",
    summaryQueue: "{inQueue} of {pending} due today \xB7 limit {limit}",
    doneOne: "{count} done",
    doneMany: "{count} done",
    summaryCap: "daily limit of {limit} reached \xB7 {pending} for the coming days",
    cardOne: "{count} card",
    cardMany: "{count} cards",
    hitOne: "{count} correct",
    hitMany: "{count} correct",
    missOne: "{count} mistake",
    missMany: "{count} mistakes",
    wordCardOne: "card",
    wordCardMany: "cards",
    wordHitOne: "correct",
    wordHitMany: "correct",
    wordMissOne: "mistake",
    wordMissMany: "mistakes",
    sequenceDaysOne: "{count}-day streak",
    sequenceDaysMany: "{count}-day streak",
    noSequence: "no active streak",
    reviewOne: "{count} review",
    reviewMany: "{count} reviews",
    constanciaAria: "Last {days} days: {reviews}, {sequence}.",
    constanciaTitle: "Consistency \xB7 {reviews} in {days} days",
    constanciaWindowTitle: "Show the last {days} days",
    constanciaNoHistory: "Marks start with the first review in this version.",
    constanciaDayTitle: "{date}: {reviews}",
    evolutionWeek: "This week: +{hits} {hitWord}, +{misses} {missWord}",
    evolutionLastWeek: " \xB7 last week: +{hits} and +{misses}",
    rumoTitleDays: "Toward the exam \xB7 {days} left",
    rumoTitleToday: "Toward the exam \xB7 today",
    rumoTitlePassed: "Toward the exam \xB7 the exam was {days} ago",
    rumoNoPending: "No cards pending. You can use the day for an early review or a practice test.",
    rumoPendingOne: "{count} card pending",
    rumoPendingMany: "{count} cards pending",
    rumoPace: " \xB7 pace of {rate} per day to clear them by then",
    rumoLoadTitle: "Load for the next 7 days",
    rumoLoadAria: "Load for the next seven days: {list}.",
    dayCardsTitle: "{date}: {count} {cardWord}",
    rumoNone: "No reviews scheduled for the next seven days.",
    resultCorrect: "Correct. Comes back on {date}.",
    resultWrongCause: "Missed it: {cause}. Comes back on {date}.",
    resultWrong: "Missed it. Comes back on {date}.",
    noticeWrongNoCause: "Missed it, no reason marked. Comes back on {date}.",
    resultPendingVariation: "A pending variation already exists: {number}.",
    btnReviewVariationNow: "Review the variation now",
    btnGenerateVariation: "Generate a new variation",
    btnOpeningConversation: "Opening conversation...",
    btnUnlockChat: "Unlock in chat",
    btnClose: "Close",
    btnCancel: "Cancel",
    btnRetry: "Try again",
    causeConceptLabel: "Gap",
    causeCountLabel: "Arithmetic",
    causeReadingLabel: "Wording",
    causeConceptTitle: "Knowledge gap: I didn't know the concept",
    causeCountTitle: "Arithmetic or lapse: I knew it but got the math wrong",
    causeReadingTitle: "Wording: I misunderstood what was asked",
    causeConceptShort: "gap",
    causeCountShort: "arithmetic",
    causeReadingShort: "reading",
    causeConceptPlural: "gaps",
    causeCountPlural: "arithmetic errors",
    causeReadingPlural: "reading errors",
    causeGuessLabel: "Guessed",
    causeGuessTitle: "Guess: I got it right without knowing, counts as a miss",
    causeGuessShort: "guess",
    causeGuessPlural: "guesses",
    levelAria: "Level {level} of {max}",
    sealMastered: "mastered",
    sealAttention: "needs attention",
    sealNoCard: "no cards",
    cardArchivedSuffix: " \xB7 archived",
    cardInQueueSuffix: " \xB7 in today's queue",
    btnEdit: "edit",
    btnRestore: "restore",
    btnArchive: "archive",
    btnReviewNow: "review now",
    btnReviewNowCaps: "Review now",
    nextReview: "returns {date}",
    noReview: "no review scheduled",
    streakSuffix: " \xB7 {count} misses in a row",
    formLabelStatement: "Full question",
    formPlaceholderStatement: "Situation, data and what is asked. Whoever opens the card later won't have the exam at hand.",
    formLabelResolution: "The solution to check",
    formPlaceholderResolution: "The path and the answer.",
    formLabelHint: "Hint (optional)",
    formPlaceholderHint: "A short hint, without the answer.",
    formLabelHint2: "Hint 2 (optional)",
    formPlaceholderHint2: "The first step or the formula.",
    formAlternativesTitle: "Options (mark the correct one)",
    formAlternativeLabel: "Option {letter}",
    formAlternativeCorrect: "Mark option {letter} as correct",
    formAlternativeAdd: "Add option",
    formAlternativeRemove: "Remove option {letter}",
    formLabelSubject: "Subject",
    formPlaceholderSubject: "e.g. Mathematics",
    formLabelTopic: "Topic",
    formPlaceholderTopic: "e.g. Percentages",
    formLabelTag: "Topic tag",
    formPlaceholderTag: "e.g. Organic chemistry - covalent bonds",
    formTitleNew: "New difficulty",
    btnSaveDifficulty: "Save difficulty",
    btnSaveEdit: "Save edit",
    imageOptional: "Image (optional)",
    imageRemove: "Remove image",
    imageChoose: "Choose image",
    imageSending: "Uploading...",
    imagePasteHint: "or paste an image into the form",
    imageMissing: "This card's image is missing from disk.",
    imageAltFallback: "Card image",
    ariaNewThemeName: "New topic name",
    btnSaveThemeName: "Save name",
    btnCloseCards: "close cards",
    btnCardsCount: "cards ({count})",
    btnEditThemeName: "rename topic",
    btnMerge: "merge",
    btnTrainTheme: "practice topic",
    mergeInto: "merge into",
    mergeTargetAria: "Destination topic",
    chooseTheme: "choose a topic",
    btnMergeAction: "Merge",
    searchOptions: "Search options",
    noMatches: "No options found",
    clearSearch: "Clear search",
    levelOf: "{level} of {max}",
    dueToday: "{count} due today",
    motivos: "reasons: {list}",
    lastWeekLine: "last week: +{hits} correct, +{misses} mistakes",
    themeEmpty: "This topic has no cards yet.",
    activeOne: "{count} active",
    activeMany: "{count} active",
    archivedOne: "{count} archived",
    archivedMany: "{count} archived",
    btnHideArchived: "Hide archived",
    btnShowArchived: "Show archived ({count})",
    themesSummaryEmpty: "no topics yet",
    themesSummaryNoAttention: "none needs attention",
    themesSummaryAttention: "{count} needing attention",
    worstMateriaSuffix: " \xB7 worst: {materia} {percent}%",
    diagnosisTitle: "Diagnosis by subject",
    diagnosisFilterTitle: "Filter topics for {materia}",
    noData: "no data",
    filterAll: "All",
    filterAttention: "Needs attention",
    filterDueToday: "Due today",
    filterMastered: "Mastered",
    filterEmpacotados: "Stuck",
    filterAllSubjects: "All subjects",
    searchPlaceholder: "Search topic, subject or question",
    searchAria: "Search topic",
    btnClearSearch: "Clear search",
    themesCount: "{shown} of {total} topics",
    activeFiltersSuffix: " \xB7 filters active",
    themesDetails: "Topics ({count}) \xB7 {summary}",
    causesSummary: "Error reasons: {list}. Includes the diagnosis of questions registered from chat.",
    themesEmpty: "Each question's tag appears here after its first review or a result reported to the agent.",
    noFilteredThemes: "No topics match these filters.",
    btnClearFilters: "Clear filters",
    btnShowLessThemes: "Show fewer topics",
    btnShowAllThemes: "Show all topics ({count})",
    dailyCapTitle: "Daily limit reached.",
    dailyCapBodyOne: "You did {done} reviews today and the limit is {limit}. {pending} overdue card stays for the coming days.",
    dailyCapBodyMany: "You did {done} reviews today and the limit is {limit}. {pending} overdue cards stay for the coming days.",
    dailyCapNote: "The overflow is not rescheduled: it stays overdue and enters tomorrow, before new cards.",
    btnReleaseMore: "Release {step} more today",
    noticeMoreReviews: "{step} more reviews released for today.",
    allDoneTitle: "All caught up for today.",
    nextReviewLine: "Next review: {date}, {materia} \xB7 {tema}",
    noReviewScheduled: "No review scheduled.",
    allDoneHint: "You can pull the next review to today or practice with the mini test, without scrolling to the footer.",
    btnAdvanceOne: "Pull 1 review forward",
    btnOpenMiniTest: "Open mini test",
    hintLabel1: "Hint 1",
    hintLabelSingle: "Hint",
    hintLabel2: "Hint 2, closer to the first step",
    hintLabel2Single: "Hint, closer to the first step",
    btnShowHintsPlural: "Show hints",
    btnShowHintsSingle: "Show hint",
    leechWarnTitle: "Stuck card: {count} misses in a row",
    leechWarnBody: "Maybe the question asks too much at once. Split it into smaller questions, or review the base concept before trying again.",
    btnCreateSmallCard: "Create a smaller card",
    lastTimeWrote: "Last time you wrote",
    explanationLabel: "How I solved it (optional, shown on the next review)",
    explanationPlaceholder: "One sentence about the path you took, or where you got stuck.",
    btnCorrect: "Got it right",
    btnAskHelp: "Ask for help",
    btnSnooze: "Snooze to tomorrow",
    wrongFor: "Missed because:",
    btnShowAnswer: "Show answer",
    btnShowGapOne: "Show gap",
    btnShowGapMany: "Show gaps",
    chatBadge: " \xB7 sent from chat",
    originalCauseSuffix: " \xB7 original reason: {cause}",
    variationOf: " \xB7 variation of {number}",
    variationsListPrefix: "variations of this card: ",
    variationPendingSuffix: " (pending)",
    variationAnsweredSuffix: " (answered)",
    writeOnPaper: "Write it on paper: ",
    btnNewDifficulty: "Add difficulty",
    btnCloseForm: "Close form",
    btnMiniTest: "Mini test",
    btnCloseMiniTest: "Close mini test",
    btnUndoLast: "Undo last answer",
    btnOpenBoard: "Open board",
    btnCloseBoard: "Close board",
    boardTitle: "Notes board",
    boardHint: "Write with your finger. Turn Write off to scroll and reach more space.",
    boardCanvasLabel: "Board area for writing with your finger",
    boardCanvasMoveLabel: "Board area to scroll and reach more space",
    boardScrollLabel: "Board scrolling area",
    boardClearOnQuestionChange: "Clear when changing question",
    boardColorGroup: "Brush color",
    boardColorInk: "Ink",
    boardColorBlue: "Blue",
    boardColorRed: "Red",
    boardColorGreen: "Green",
    boardToolWrite: "Write",
    boardMinimize: "Minimize",
    boardFixedPrompt: "Fixed prompt",
    boardPromptLimitHeight: "Limit height",
    boardPromptShowAll: "Show all",
    boardFixedPromptRegion: "Question prompt, height limited",
    btnGuessed: "That was a guess",
    customSimGuessedNotice: "Counted as a miss because it was a guess.",
    customSimAnswerGuessed: "Guess, counted as a miss (right: {right})",
    btnBoardUndo: "Undo",
    btnBoardClear: "Clear board",
    boardUnsupported: "This browser cannot draw on the board.",
    boardOcrTitle: "Recognized text",
    boardOcrPlaceholder: "Converted text appears here. You can fix it before using it.",
    boardOcrConvert: "Convert to text",
    boardOcrWorking: "Converting your writing to text...",
    boardOcrNoText: "No letters were recognized. Write larger block letters and try again.",
    boardOcrUnavailable: "Automatic reading is unavailable on this server. The board keeps working.",
    boardOcrTimeout: "Conversion took too long. Try again with less writing on the board.",
    boardOcrNetwork: "Could not reach the server. Check the connection and try again.",
    boardOcrInvalidImage: "The writing image was refused. Write again and try converting once more.",
    boardOcrFailed: "Could not convert the writing right now. Try again.",
    boardOcrCopy: "Copy text",
    boardOcrCopied: "Text copied.",
    boardOcrCopyFailed: "Automatic copy failed. Select the text and copy it manually.",
    boardOcrUseInExplanation: "Use in explanation",
    boardOcrTruncated: "Text was cut at the explanation limit. Trim the excess in the explanation field.",
    boardOcrNoExplanationField: "Reveal the card explanation field to use the converted text.",
    boardOcrClearText: "Clear text",
    extraCardsTitle: "Extra difficulties ({count})",
    originChat: "from chat",
    originManual: "manual",
    badgeLeech: "stuck",
    btnRemove: "remove",
    simTitle: "Mini test",
    simDescFree: "Timed set built from accumulated errors. In free practice, answers stay only in the summary and don't touch the schedule.",
    simDescNormal: "Timed set built from accumulated errors, mixing subjects. Answers count as reviews.",
    labelArea: "Area",
    pillAll: "All",
    labelSubject: "Subject",
    labelFocus: "Focus",
    focusAllErrors: "All mistakes",
    focusAttention: "Only needs attention",
    focusStuck: "Only stuck",
    treinoLivreLabel: "Free practice (doesn't touch the schedule)",
    labelQuestions: "Questions",
    labelTimePerItem: "Time per item",
    time2min: "2 min",
    time25min: "2.5 min",
    time3min: "3 min",
    btnStart: "Start",
    simProgress: "Mini test \xB7 {current} of {total}",
    btnMinimizeSim: "Minimize",
    btnRestoreSim: "Restore test",
    simFilterAttention: "only needs attention",
    simFilterStuck: "only stuck",
    simFilterFree: "free practice",
    simFinishedTitle: "Test completed",
    simFreeWarning: "Free practice mode: nothing was saved to the schedule or the topic score.",
    simSkippedOne: "{count} skipped",
    simSkippedMany: "{count} skipped",
    simNotReached: "{count} not reached",
    simTotalTime: "{time} total",
    simAverageTime: "average {time} per item",
    simPerSubject: "{materia}: {hits} correct \xB7 {misses} mistakes \xB7 {skipped} skipped",
    simAnswerCorrect: "correct",
    simAnswerWrong: "missed",
    simAnswerWrongCause: "missed ({cause})",
    simAnswerSkipped: "skipped",
    simAnswerNotReached: "not reached",
    simTimeUp: " \xB7 time expired",
    simItemFallback: "item",
    btnNewSim: "New test",
    btnShowSummary: "View summary",
    btnNextQuestion: "Next question",
    btnSkip: "Skip",
    simHowWasIt: "How did it go?",
    simRemovedCard: "This card left the list during the test. Skip to continue.",
    areaExatas: "Exact Sciences",
    areaHumanas: "Humanities",
    areaLinguagens: "Languages",
    areaBiologicas: "Biological Sciences",
    areaOutras: "Other",
    modeOn: "Chat submission on. Adjust in plugin settings.",
    modeOff: "Chat submission off. Adjust in plugin settings.",
    modeChecking: "Checking chat submission on the server...",
    reviewsPerDay: "Reviews per day",
    dailyLimitTitle: "Show at most {count} reviews per day",
    dailyLimitNote: "Anything above the limit stays for the coming days instead of becoming a wall of cards.",
    noticeDailyLimit: "Daily limit set to {count} reviews.",
    errorDailyLimit: "I couldn't save the limit to the server. The value did not change.",
    sourcesTitle: "Reference sources",
    domainOne: "{count} domain",
    domainMany: "{count} domains",
    sourcesLoading: "Reading reference sources from the server...",
    sourcesLockedEmpty: "The lock is on, but the list is empty: the agent opens no pages in this folder until you add a domain.",
    sourcesLocked: "The lock is on: the agent only opens pages from these domains. Everything else is blocked and appears below.",
    sourcesOff: "Off: the agent can open any site. The list below is still saved.",
    sourcesRequestsOn: "The agent can ask to unlock a site in chat, with your authorization.",
    sourcesRequestsOff: "Only the panel unlocks domains: the agent cannot open sites outside the list.",
    sourcesConfigNote: "Turn it on or off and allow requests in plugin settings.",
    sourcesEmpty: "No domains in the list.",
    showDomains: "Show domains",
    removeDomainTitle: "Remove {domain} from sources",
    domainInputPlaceholder: "google.com.br or https://google.com.br",
    domainInputAria: "Domain to add",
    btnAdd: "Add",
    sourcesHint: "Applies to subdomains: google.com.br unlocks www.google.com.br. Don't use a generic suffix such as br or com.",
    blockedTitle: "Blocked attempts ({count})",
    blockedHint: "Domains the agent tried to open and were blocked. Unlock one if the source is good.",
    attemptOne: "{count} attempt",
    attemptMany: "{count} attempts",
    btnUnlock: "Unlock",
    btnRefresh: "Refresh",
    btnClearList: "Clear list",
    noticeSourceEmptyInput: "Type a domain to add.",
    noticeSourceRejected: "Domain rejected.",
    noticeSourceAdded: "Domain added to reference sources.",
    noticeSourceRemoveError: "I couldn't remove the domain.",
    noticeSourceRemoved: "Domain removed from reference sources.",
    noticeSourceUnlockError: "I couldn't unlock the domain.",
    noticeSourceUnlocked: "Domain {host} unlocked.",
    noticeBlockedCleared: "Blocked attempts list cleared.",
    noticeBlockedClearError: "I couldn't clear the attempts list.",
    serverNoResponse: "the server did not respond",
    localModeTitle: "The disk didn't respond: progress is only in this browser.",
    localModeNoSave: "Nothing is being saved to the computer or automatic backup. What you answer here only reaches the other device when the host returns. Export progress if you want a copy now.",
    localModeNoLocal: "Also, the browser refused to keep the local copy. Answers now stay only in this tab's memory and are lost on close. Export progress immediately.",
    noticeChatVariationOpening: "Opening a conversation to generate the variation...",
    noticeChatHelpOpening: "Opening a conversation to explain the question...",
    noticeChatUnlockOpening: "Opening a conversation to unblock the doubt...",
    noticeChatVariationOpened: "Conversation opened. The variation enters the panel when the agent registers it.",
    noticeChatHelpOpened: "Conversation opened to explain the question.",
    noticeChatUnlockOpened: "Conversation opened to unblock the doubt.",
    noticeChatOpenError: "I couldn't open the conversation: {message}.",
    noticeUnknownError: "unknown error",
    noticeSnoozed: "Snoozed to tomorrow.",
    noticeUndone: "Last answer undone.",
    noticeThemeRenamed: "Topic renamed.",
    noticeThemeExists: "A topic with that name already exists.",
    noticeThemeEmpty: "The topic name cannot be empty.",
    noticeThemeRenameError: "I couldn't rename the topic.",
    noticeEditRequired: "Fill in the card's question and solution.",
    noticeEditSaved: "Card edited. Progress and schedule stay the same.",
    noticeImageAttached: "Image attached.",
    noticeImageAttachError: "I couldn't attach the image: {message}.",
    noticeCardArchived: "Card archived. It stays in the topic history.",
    noticeCardRestored: "Card restored to the queue.",
    noticeAnsweredToday: "This question was already answered today on another device.",
    noticeAlreadyInQueue: "This question is already in today's queue.",
    noticeQuestionUnavailable: "This question is no longer available.",
    noticeNoFutureReview: "There is no future review to pull forward that wasn't answered today.",
    noticeCardAlreadyInQueue: "This card is already in today's queue.",
    noticePulled: "Pulled to today: {materia} \xB7 {numero} \xB7 {tag}.",
    noticeExtraSlot: "Extra slot released in the limit.",
    noticeSimNoErrors: "There are no cards with mistakes yet to build the test.",
    noticeSimNoFilter: "No cards with mistakes match this filter.",
    noticeSimStartedFewer: "The set has {count} questions: that's all the accumulated mistakes available.",
    noticeSimStarted: "Test with {count} questions. Good luck.",
    noticeSimClosed: "Test closed.",
    noticeTimeUp: "Time's up. Mark how it went or skip.",
    noticeTooLarge: "Progress exceeded the server's 512 KB limit. The disk did not receive this save. Export progress and remove cards or images to resume saving.",
    noticeNewChatCard: "New difficulty sent from a conversation.",
    noticeThemeProgress: "Topic progress updated from chat.",
    noticeOtherDevice: "Updated from another device.",
    noticeMergeNoTarget: "Choose the destination topic.",
    noticeMergeSame: "Choose a different topic to merge.",
    noticeMergeError: "I couldn't merge the topics.",
    noticeMerged: "Topics merged. Level, correct answers and mistakes were combined.",
    noticeSmallCard: "Write a smaller question on the same topic.",
    noticeAddRequired: "Fill in the question and answer for the new difficulty.",
    noticeAlternativesRequired: "Enter at least two options and mark the correct one.",
    noticeCardAdded: "Difficulty added. It's already in today's queue.",
    noticeCardRemoved: "Difficulty removed.",
    removeCardTitle: "Remove difficulty?",
    removeCardBody: "Remove this difficulty and its progress?",
    btnRemoveConfirm: "Remove",
    mergeModalTitle: "Merge topics?",
    mergeModalBody: 'Merge "{from}" into "{to}"?\n\nThe level becomes the weighted average, correct answers and mistakes are added, and cards move to the destination. The source name disappears.',
    importConfirmTitle: "Replace progress?",
    importConfirmBody: "Replace cards and progress with the ones from the file? Cards created after the backup leave the list.",
    btnImportConfirm: "Import",
    settingsTitle: "Plugin settings",
    settingsSubtitle: "They apply to the whole plugin and are saved immediately.",
    settingsTabsLabel: "Settings categories",
    tabGeneral: "General",
    tabSources: "Submission and sources",
    tabBackup: "Backup",
    settingsLoading: "Reading settings from the server...",
    errorBrowserSettings: "This browser cannot reach the server. Settings can't be read or saved here.",
    errorLoadSettings: "I couldn't read settings from the server. Try again.",
    errorBrowserSave: "This browser cannot reach the server. The setting did not change.",
    errorSaveSettings: "I couldn't save the setting.",
    noticeSubmitOn: "Chat submission on.",
    noticeSubmitOff: "Chat submission off.",
    noticeSourcesOn: "Source lock on.",
    noticeSourcesOff: "Source lock off.",
    noticeRequestsOn: "Unlock requests allowed.",
    noticeRequestsOff: "Unlock requests off.",
    settingSubmitLabel: "Send difficulties and results from chats",
    settingSubmitDescOn: "On. Any conversation in this folder can send a missed question, a difficult topic or the result of questions solved outside the panel.",
    settingSubmitDescOff: "Off. Conversations send nothing; the panel form keeps working.",
    settingSourcesLabel: "Use only the study sources",
    settingSourcesDescOn: "In this folder's conversations, the agent only opens pages from domains in the panel list. Everything else is blocked and appears in the attempt log.",
    settingSourcesDescOff: "Off: the agent can open any site. The panel list is still saved.",
    settingRequestsLabel: "Allow the agent to request a site unlock",
    settingRequestsDescOn: "When a legitimate read is blocked, the agent can request the domain in chat. The request appears for you to authorize before it joins the list.",
    settingRequestsDescOff: "Only the panel unlocks domains. The agent still cannot open sites outside the list.",
    studyFolder: "Study folder",
    studyFolderDesc: 'Conversations opened in this folder receive the submission tools, the source lock and are grouped under it in the sidebar. The "Ask for help", "Generate a new variation" and "Unlock in chat" buttons also open the new conversation in this folder. Open conversations keep their tools; the new folder applies to future ones.',
    studyFolderPlaceholder: "/path/to/study/folder",
    btnChooseFolder: "Choose folder",
    btnSaveFolder: "Save folder",
    studyFolderHelpEmpty: 'Without a folder, no conversation receives the tools and generated conversations go under "No folder". The panel keeps working.',
    studyFolderHelp: "Leave the field empty and save to turn off the tools for future conversations.",
    noticeFolderCleared: "Study folder cleared.",
    noticeFolderSaved: "Study folder saved.",
    noticePickerUnavailable: "This DSH doesn't offer a folder picker. Type the path in the field.",
    noticeFolderPicked: "Folder chosen. Click Save folder to apply.",
    noticePickerError: "I couldn't open the folder picker. Type the path in the field.",
    examDateLabel: "Exam date",
    examDateDesc: "With a date, the panel shows how many days remain and the review pace to clear pending cards by then. Leave it empty to hide the countdown.",
    btnSaveDate: "Save date",
    noticeDateCleared: "Exam date cleared.",
    noticeDateSaved: "Exam date saved.",
    examNameLabel: "Exam name",
    examNameDesc: 'Shown at the top of the panel. Leave empty to use only "vestibular".',
    examNamePlaceholder: "e.g. Fuvest",
    btnSaveName: "Save name",
    noticeNameSaved: "Exam name saved.",
    backupTitle: "Progress backup",
    backupDesc: "Exports cards, progress, topics and consistency as a JSON file. Import replaces cards and progress with the file's.",
    btnExportProgress: "Export progress",
    btnExportCsv: "Export cards (CSV)",
    btnImport: "Import",
    btnPreparing: "Preparing...",
    btnBuilding: "Building...",
    btnImporting: "Importing...",
    errorBrowserBackup: "This browser cannot reach the server. The backup can't be built.",
    noticeBackupDownloaded: "Backup downloaded.",
    noticeBackupError: "I couldn't download the backup now.",
    errorBrowserCsv: "This browser cannot reach the server. The list can't be built.",
    noticeCsvError: "I couldn't download the list now.",
    noticeCsvDownloadedOne: "{count} card downloaded as CSV.",
    noticeCsvDownloadedMany: "{count} cards downloaded as CSV.",
    errorBrowserImport: "This browser cannot reach the server. Progress was not imported.",
    errorImportRead: "I couldn't read the current progress before importing. Nothing changed.",
    noticeImported: "Progress imported. Open the panel to see the cards.",
    noticeImportError: "I couldn't import the file. Progress did not change.",
    backupInvalidJson: "The file is not valid JSON.",
    backupNotBackup: "The file doesn't look like a backup.",
    backupWrongApp: "This file did not come from dsh-flashcards.",
    backupNoProgress: "The file has no valid progress block.",
    backupCardsInvalid: "The card list is invalid.",
    backupDeletedInvalid: "The removed list is invalid.",
    backupCardIncomplete: "One of the cards in the file is incomplete.",
    overriddenLabel: "Overridden",
    resetLabel: "Reset",
    invalidValue: "Invalid value",
    chatServiceMissing: "this panel didn't find the conversations service",
    chatNavigatorMissing: "this panel didn't find the conversations navigator",
    chatSendRefused: "the message send was refused",
    imageChooseType: "Choose a PNG, JPEG or WebP image.",
    imagePrepareUnsupported: "This browser couldn't prepare the image.",
    imagePrepareFailed: "I couldn't prepare the image.",
    imageReadFailed: "I couldn't read the image.",
    imageInvalid: "The file is not a valid image.",
    imageUploadFailed: "image upload failed",
    imageServerMissing: "the server didn't return the image",
    variationsReadyTitle: "Ready variations ({count})",
    variationsReadyHint: "They test the concept with another wording and stayed out of today's limit.",
    fromCard: "from {number}",
    cardRemoved: "removed card",
    futureQuestionsTitle: "Future questions ({count})",
    futureQuestionsHint: `These are not due yet. "Answer now" pulls the question into today's queue, including ones already answered today.`,
    btnAnswerNow: "Answer now",
    answeredTodayBadge: "answered today",
    btnShowAllFuture: "Show all ({count})",
    btnShowLess: "Show fewer",
    rewriteTitle: "Need rewriting ({count})",
    rewriteHint: "These cards missed {count} times in a row or more. Split the question into smaller parts, or review the base concept before trying again.",
    streakErrorOne: "{count} miss in a row",
    streakErrorMany: "{count} misses in a row",
    btnCreateSmall: "create smaller",
    relativeInDays: "in {days}",
    promptVariationIntro: "I want an isomorphic variation of a flashcard, to test whether I mastered the method or just memorized the answer.",
    promptVariationOriginal: "Original card: {numero} \xB7 {tag}",
    promptStatement: "Statement: {texto}",
    promptQuestion: "Question: {texto}",
    promptVariationAnswer: "Solution I checked: {texto}",
    promptVariationInstructions: "Keep the method, the concept and the difficulty level. Change the numbers, names and context (historical, scientific or everyday), without repeating the original statement.",
    promptVariationRegister: 'After writing, register it in the panel with registrar_dificuldade, variacaoDe: "{id}", with pergunta (the full statement of the new question, with context and data), resposta, dica (the path without giving the answer) and dica2 (the first step or the formula). Do not copy the original solution.',
    promptTopicContext: "Topic context: level {level} of 5, {hits} correct and {misses} mistakes.",
    promptUnlockIntro: "I am reviewing in the flashcards panel and missed this card. I want to unblock the concept, not receive the whole answer.",
    promptExpectedAnswer: "Expected solution: {texto}",
    promptReasonMarked: "Reason I marked: {motivo}",
    promptReasonNone: "I didn't mark a reason",
    promptMyAttempt: "What I wrote on my attempt: {texto}",
    promptTopicLine: "Topic: {label} (level {level} of 5, {hits} correct and {misses} mistakes).",
    promptTopicSimple: "Topic: {tag}.",
    promptLastErrors: "My recent mistakes on this topic:",
    promptErrorLine: "- {numero}: {pergunta}{motivo}",
    promptErrorCause: " (reason: {causa})",
    promptUnlockWithWriting: "I already wrote above what I did. Don't ask for that part again: just ask where my reasoning started to go off track. Then explain only the point I missed, with a small example, and end with a question asking me to redo the step on paper. Don't give the whole solution at once.",
    promptUnlockWithoutWriting: "Start by asking me in one sentence what I answered and where I got stuck. Then explain only the point I missed, with a small example, and end with a question asking me to redo the step on paper. Don't give the whole solution at once.",
    promptHelpIntro: "I am struggling with this question in the panel and want you to explain the concept calmly, without giving the answer right away.",
    promptHelpExpected: "Solution I will check: {texto}",
    promptHelpLastAttempt: "What I wrote on my last attempt: {texto}",
    promptHelpInstructions: "Start by asking me in one sentence what I already understand and where I got stuck. Then rebuild the reasoning step by step, explaining where each idea or formula comes from, with a small example or a described figure. End with a question asking me to redo the step on paper. Do not give the whole solution before I try again and do not register anything in the panel.",
    sidebarLabel: "Flashcards",
    btnCustomSim: "Mock exam",
    btnCloseCustomSim: "Close mock exam",
    btnNewCustomSim: "Generate a new mock exam",
    btnRestartSim: "Restart this mock exam",
    customSimEmptyTitle: "No mock exam yet",
    customSimEmptyBody: "Ask for a mock exam in chat. The assistant builds the questions and every option shows up here.",
    btnCreateSimInChat: "Create in chat",
    customSimLoading: "Loading mock exam...",
    customSimProgress: "Question {current} of {total}",
    customSimAlternatives: "Options",
    btnConfirmAnswer: "Confirm answer",
    customSimCorrect: "Correct answer.",
    customSimWrong: "Wrong answer. The correct option is {letter}.",
    customSimToReview: "Wrong question sent to the daily review.",
    customSimExplanation: "Explanation",
    customSimNewConfirmBody: "Discard the current mock exam and create another in chat? Cards from wrong questions are already in the review.",
    btnNewCustomSimConfirm: "Discard and create another",
    btnSeeResult: "See result",
    customSimFinishedTitle: "Mock exam complete",
    customSimScore: "Score: {hits} of {total} ({percent}%).",
    customSimAnswerRight: "Your answer: {letter} (correct).",
    customSimAnswerWrong: "Your answer: {letter}. Correct: {right}.",
    noticeCustomSimNew: "New mock exam in the panel: {title}, {count} questions.",
    noticeCustomSimBlocked: "Finish or close the mini test before opening the mock exam.",
    noticeCustomSimChatOpening: "Opening a conversation to build the mock exam...",
    noticeCustomSimChatOpened: "Conversation opened. The mock exam appears in the panel when the assistant finishes.",
    noticeCustomSimChatError: "I couldn't open the conversation: {message}.",
    noticeCustomSimNoWorkspace: "Set the study folder in the panel to create the mock exam in chat.",
    noticeCustomSimLoadError: "I couldn't read the mock exam right now. I'll try again.",
    noticeCustomSimClearError: "I couldn't discard the mock exam right now. Try again.",
    promptCreateSimulado: "I want to create a mock exam. Before building it, ask me the subject and how many questions. Then use the criar_simulado tool to put every question in the panel, with all options and the answer key."
  };

  // src/client/locales/es.json
  var es_default = {
    panelTitle: "Flashcards",
    openSettings: "Abrir ajustes del plugin",
    settingsUnavailable: "No encontr\xE9 el panel de Plugins en esta instalaci\xF3n. Abre Plugins en la barra lateral y elige Flashcards.",
    examReview: "Repaso de errores del examen de ingreso",
    examInDays: "faltan {days} para la prueba",
    examToday: "la prueba es hoy",
    examPassed: "la prueba pas\xF3 hace {days}",
    dayOne: "d\xEDa",
    dayMany: "d\xEDas",
    savedDisk: "guardado en disco",
    savedBrowser: "guardado en el navegador",
    savedSession: "solo en esta sesi\xF3n",
    savedChecking: "comprobando d\xF3nde guardar",
    savedTitleDisk: "El progreso se guarda en un archivo en la computadora y sobrevive al limpiar el navegador.",
    savedTitleBrowser: "El progreso est\xE1 en el navegador. Si borras los datos del sitio, se pierde. Usa Exportar progreso para guardarlo.",
    savedTitleSession: "El navegador rechaz\xF3 guardar la copia local y el disco no respondi\xF3. El progreso de esta sesi\xF3n se pierde al cerrar la pesta\xF1a. Usa Exportar progreso ahora.",
    versionLabel: "v{version}",
    simRunning: "simulacro en curso \xB7 {current} de {total}",
    simFinishedSuffix: " \xB7 completado",
    summaryFinished: "terminado por hoy",
    reviewedOne: "{count} repasada",
    reviewedMany: "{count} repasadas",
    summaryQueue: "{inQueue} de {pending} pendientes hoy \xB7 l\xEDmite {limit}",
    doneOne: "{count} hecha",
    doneMany: "{count} hechas",
    summaryCap: "l\xEDmite de {limit} alcanzado \xB7 {pending} para los pr\xF3ximos d\xEDas",
    cardOne: "{count} tarjeta",
    cardMany: "{count} tarjetas",
    hitOne: "{count} acierto",
    hitMany: "{count} aciertos",
    missOne: "{count} error",
    missMany: "{count} errores",
    wordCardOne: "tarjeta",
    wordCardMany: "tarjetas",
    wordHitOne: "acierto",
    wordHitMany: "aciertos",
    wordMissOne: "error",
    wordMissMany: "errores",
    sequenceDaysOne: "racha de {count} d\xEDa",
    sequenceDaysMany: "racha de {count} d\xEDas",
    noSequence: "sin racha activa",
    reviewOne: "{count} repaso",
    reviewMany: "{count} repasos",
    constanciaAria: "\xDAltimos {days} d\xEDas: {reviews}, {sequence}.",
    constanciaTitle: "Constancia \xB7 {reviews} en {days} d\xEDas",
    constanciaWindowTitle: "Mostrar los \xFAltimos {days} d\xEDas",
    constanciaNoHistory: "Las marcas empiezan en el primer repaso de esta versi\xF3n.",
    constanciaDayTitle: "{date}: {reviews}",
    evolutionWeek: "Esta semana: +{hits} {hitWord}, +{misses} {missWord}",
    evolutionLastWeek: " \xB7 semana pasada: +{hits} y +{misses}",
    rumoTitleDays: "Rumbo a la prueba \xB7 faltan {days}",
    rumoTitleToday: "Rumbo a la prueba \xB7 hoy",
    rumoTitlePassed: "Rumbo a la prueba \xB7 la prueba pas\xF3 hace {days}",
    rumoNoPending: "Ninguna tarjeta pendiente. Puedes aprovechar el d\xEDa para un repaso adelantado o un simulacro.",
    rumoPendingOne: "{count} tarjeta pendiente",
    rumoPendingMany: "{count} tarjetas pendientes",
    rumoPace: " \xB7 ritmo de {rate} por d\xEDa para vaciarlas hasta entonces",
    rumoLoadTitle: "Carga de los pr\xF3ximos 7 d\xEDas",
    rumoLoadAria: "Carga de los pr\xF3ximos siete d\xEDas: {list}.",
    dayCardsTitle: "{date}: {count} {cardWord}",
    rumoNone: "Ning\xFAn repaso programado para los pr\xF3ximos siete d\xEDas.",
    resultCorrect: "Acert\xE9. Vuelve el {date}.",
    resultWrongCause: "Fall\xE9 por {cause}. Vuelve el {date}.",
    resultWrong: "Fall\xE9. Vuelve el {date}.",
    noticeWrongNoCause: "Fall\xE9, sin motivo marcado. Vuelve el {date}.",
    resultPendingVariation: "Ya existe una variaci\xF3n pendiente: {number}.",
    btnReviewVariationNow: "Repasar la variaci\xF3n ahora",
    btnGenerateVariation: "Generar variaci\xF3n in\xE9dita",
    btnOpeningConversation: "Abriendo conversaci\xF3n...",
    btnUnlockChat: "Desbloquear en el chat",
    btnClose: "Cerrar",
    btnCancel: "Cancelar",
    btnRetry: "Intentar de nuevo",
    causeConceptLabel: "Laguna",
    causeCountLabel: "C\xE1lculo",
    causeReadingLabel: "Enunciado",
    causeConceptTitle: "Laguna te\xF3rica: no sab\xEDa el contenido",
    causeCountTitle: "C\xE1lculo o distracci\xF3n: sab\xEDa, pero fall\xE9 el c\xE1lculo",
    causeReadingTitle: "Enunciado: entend\xED mal lo que ped\xEDa",
    causeConceptShort: "laguna",
    causeCountShort: "c\xE1lculo",
    causeReadingShort: "lectura",
    causeConceptPlural: "lagunas",
    causeCountPlural: "c\xE1lculos",
    causeReadingPlural: "lecturas",
    causeGuessLabel: "Adivin\xE9",
    causeGuessTitle: "Adivinaci\xF3n: acert\xE9 sin saber, cuenta como fallo",
    causeGuessShort: "suposici\xF3n",
    causeGuessPlural: "suposiciones",
    levelAria: "Nivel {level} de {max}",
    sealMastered: "dominado",
    sealAttention: "atenci\xF3n",
    sealNoCard: "sin tarjetas",
    cardArchivedSuffix: " \xB7 archivada",
    cardInQueueSuffix: " \xB7 en la cola de hoy",
    btnEdit: "editar",
    btnRestore: "restaurar",
    btnArchive: "archivar",
    btnReviewNow: "repasar ahora",
    btnReviewNowCaps: "Repasar ahora",
    nextReview: "vuelve {date}",
    noReview: "sin repaso",
    streakSuffix: " \xB7 {count} errores seguidos",
    formLabelStatement: "Enunciado completo",
    formPlaceholderStatement: "Situaci\xF3n, datos y lo que se pide. Quien reabra la tarjeta no tendr\xE1 la prueba a mano.",
    formLabelResolution: "La resoluci\xF3n para comprobar",
    formPlaceholderResolution: "El camino y la respuesta.",
    formLabelHint: "Pista (opcional)",
    formPlaceholderHint: "Una pista corta, sin la respuesta.",
    formLabelHint2: "Pista 2 (opcional)",
    formPlaceholderHint2: "El primer paso o la f\xF3rmula.",
    formAlternativesTitle: "Alternativas (marca la correcta)",
    formAlternativeLabel: "Alternativa {letter}",
    formAlternativeCorrect: "Marcar alternativa {letter} como correcta",
    formAlternativeAdd: "A\xF1adir alternativa",
    formAlternativeRemove: "Quitar alternativa {letter}",
    formLabelSubject: "Materia",
    formPlaceholderSubject: "Ej.: Matem\xE1tica",
    formLabelTopic: "Tema",
    formPlaceholderTopic: "Ej.: Porcentaje",
    formLabelTag: "Etiqueta del tema",
    formPlaceholderTag: "Ej.: Qu\xEDmica org\xE1nica - enlaces covalentes",
    formTitleNew: "Nueva dificultad",
    btnSaveDifficulty: "Guardar dificultad",
    btnSaveEdit: "Guardar edici\xF3n",
    imageOptional: "Imagen (opcional)",
    imageRemove: "Quitar imagen",
    imageChoose: "Elegir imagen",
    imageSending: "Enviando...",
    imagePasteHint: "o pega una imagen en el formulario",
    imageMissing: "La imagen de esta tarjeta no est\xE1 en el disco.",
    imageAltFallback: "Imagen de la tarjeta",
    ariaNewThemeName: "Nuevo nombre del tema",
    btnSaveThemeName: "Guardar nombre",
    btnCloseCards: "cerrar tarjetas",
    btnCardsCount: "tarjetas ({count})",
    btnEditThemeName: "editar nombre",
    btnMerge: "fusionar",
    btnTrainTheme: "entrenar tema",
    mergeInto: "fusionar en",
    mergeTargetAria: "Tema de destino",
    chooseTheme: "elige el tema",
    btnMergeAction: "Fusionar",
    searchOptions: "Buscar opciones",
    noMatches: "Ninguna opci\xF3n encontrada",
    clearSearch: "Limpiar b\xFAsqueda",
    levelOf: "{level} de {max}",
    dueToday: "{count} para hoy",
    motivos: "motivos: {list}",
    lastWeekLine: "semana pasada: +{hits} aciertos, +{misses} errores",
    themeEmpty: "Este tema a\xFAn no tiene tarjetas.",
    activeOne: "{count} activa",
    activeMany: "{count} activas",
    archivedOne: "{count} archivada",
    archivedMany: "{count} archivadas",
    btnHideArchived: "Ocultar archivadas",
    btnShowArchived: "Ver archivadas ({count})",
    themesSummaryEmpty: "ning\xFAn tema a\xFAn",
    themesSummaryNoAttention: "ninguno pide atenci\xF3n",
    themesSummaryAttention: "{count} pidiendo atenci\xF3n",
    worstMateriaSuffix: " \xB7 peor: {materia} {percent}%",
    diagnosisTitle: "Diagn\xF3stico por materia",
    diagnosisFilterTitle: "Filtrar los temas de {materia}",
    noData: "sin datos",
    filterAll: "Todos",
    filterAttention: "Atenci\xF3n",
    filterDueToday: "Vencen hoy",
    filterMastered: "Dominados",
    filterEmpacotados: "Atascados",
    filterAllSubjects: "Todas las materias",
    searchPlaceholder: "Buscar tema, materia o pregunta",
    searchAria: "Buscar tema",
    btnClearSearch: "Limpiar b\xFAsqueda",
    themesCount: "{shown} de {total} temas",
    activeFiltersSuffix: " \xB7 filtros activos",
    themesDetails: "Temas ({count}) \xB7 {summary}",
    causesSummary: "Motivos de error: {list}. Incluye el diagn\xF3stico de las preguntas registradas.",
    themesEmpty: "La etiqueta de cada pregunta aparece aqu\xED tras el primer repaso o un resultado relatado al agente.",
    noFilteredThemes: "Ning\xFAn tema con estos filtros.",
    btnClearFilters: "Limpiar filtros",
    btnShowLessThemes: "Mostrar menos temas",
    btnShowAllThemes: "Ver todos los temas ({count})",
    dailyCapTitle: "L\xEDmite diario alcanzado.",
    dailyCapBodyOne: "Se hicieron {done} repasos hoy y el l\xEDmite es {limit}. {pending} tarjeta vencida queda para los pr\xF3ximos d\xEDas.",
    dailyCapBodyMany: "Se hicieron {done} repasos hoy y el l\xEDmite es {limit}. {pending} tarjetas vencidas quedan para los pr\xF3ximos d\xEDas.",
    dailyCapNote: "El excedente no se reprograma: sigue vencido y entra ma\xF1ana, antes de las tarjetas nuevas.",
    btnReleaseMore: "Liberar {step} m\xE1s hoy",
    noticeMoreReviews: "{step} repasos m\xE1s liberados para hoy.",
    allDoneTitle: "Todo al d\xEDa por hoy.",
    nextReviewLine: "Pr\xF3ximo repaso: {date}, {materia} \xB7 {tema}",
    noReviewScheduled: "Ning\xFAn repaso programado.",
    allDoneHint: "Puedes traer el pr\xF3ximo repaso a hoy o entrenar con el mini simulacro, sin bajar hasta el pie.",
    btnAdvanceOne: "Adelantar 1 repaso",
    btnOpenMiniTest: "Abrir mini simulacro",
    hintLabel1: "Pista 1",
    hintLabelSingle: "Pista",
    hintLabel2: "Pista 2, m\xE1s cerca del primer paso",
    hintLabel2Single: "Pista, m\xE1s cerca del primer paso",
    btnShowHintsPlural: "Ver pistas",
    btnShowHintsSingle: "Ver pista",
    leechWarnTitle: "Tarjeta atascada: {count} errores seguidos",
    leechWarnBody: "Quiz\xE1 la pregunta pida demasiado de una vez. Div\xEDdela en preguntas m\xE1s peque\xF1as o repasa el concepto base antes de intentar de nuevo.",
    btnCreateSmallCard: "Crear una tarjeta m\xE1s peque\xF1a",
    lastTimeWrote: "La \xFAltima vez escribiste",
    explanationLabel: "C\xF3mo lo resolv\xED (opcional, aparece en el pr\xF3ximo repaso)",
    explanationPlaceholder: "Una frase sobre el camino que seguiste o d\xF3nde te atascaste.",
    btnCorrect: "Acert\xE9",
    btnAskHelp: "Pedir ayuda",
    btnSnooze: "Posponer hasta ma\xF1ana",
    wrongFor: "Fall\xE9 por:",
    btnShowAnswer: "Mostrar respuesta",
    btnShowGapOne: "Mostrar laguna",
    btnShowGapMany: "Mostrar lagunas",
    chatBadge: " \xB7 enviada por chat",
    originalCauseSuffix: " \xB7 motivo original: {cause}",
    variationOf: " \xB7 variaci\xF3n de {number}",
    variationsListPrefix: "variaciones de esta tarjeta: ",
    variationPendingSuffix: " (pendiente)",
    variationAnsweredSuffix: " (respondida)",
    writeOnPaper: "Escribe en papel: ",
    btnNewDifficulty: "A\xF1adir dificultad",
    btnCloseForm: "Cerrar formulario",
    btnMiniTest: "Mini simulacro",
    btnCloseMiniTest: "Cerrar simulacro",
    btnUndoLast: "Deshacer \xFAltima respuesta",
    btnOpenBoard: "Abrir pizarr\xF3n",
    btnCloseBoard: "Cerrar pizarr\xF3n",
    boardTitle: "Pizarr\xF3n de notas",
    boardHint: "Escribe con el dedo. Desmarca Escribir para desplazar y alcanzar m\xE1s espacio.",
    boardCanvasLabel: "\xC1rea del pizarr\xF3n para escribir con el dedo",
    boardCanvasMoveLabel: "\xC1rea del pizarr\xF3n para desplazarse y alcanzar m\xE1s espacio",
    boardScrollLabel: "\xC1rea de desplazamiento del pizarr\xF3n",
    boardClearOnQuestionChange: "Limpiar al cambiar de pregunta",
    boardColorGroup: "Color del pincel",
    boardColorInk: "Tinta",
    boardColorBlue: "Azul",
    boardColorRed: "Rojo",
    boardColorGreen: "Verde",
    boardToolWrite: "Escribir",
    boardMinimize: "Minimizar",
    boardFixedPrompt: "Enunciado fijo",
    boardPromptLimitHeight: "Limitar altura",
    boardPromptShowAll: "Mostrar entero",
    boardFixedPromptRegion: "Enunciado de la pregunta, con altura limitada",
    btnGuessed: "Eso fue una suposici\xF3n",
    customSimGuessedNotice: "Contada como fallo porque fue una suposici\xF3n.",
    customSimAnswerGuessed: "Suposici\xF3n, contada como fallo (correcta: {right})",
    btnBoardUndo: "Deshacer",
    btnBoardClear: "Limpiar pizarr\xF3n",
    boardUnsupported: "Este navegador no permite dibujar en el pizarr\xF3n.",
    boardOcrTitle: "Texto reconocido",
    boardOcrPlaceholder: "El texto convertido aparece aqu\xED. Puedes corregirlo antes de usarlo.",
    boardOcrConvert: "Convertir a texto",
    boardOcrWorking: "Convirtiendo tu escritura a texto...",
    boardOcrNoText: "No se reconocieron letras. Escribe letras de imprenta m\xE1s grandes e int\xE9ntalo de nuevo.",
    boardOcrUnavailable: "La lectura autom\xE1tica no est\xE1 disponible en este servidor. El pizarr\xF3n sigue funcionando.",
    boardOcrTimeout: "La conversi\xF3n tard\xF3 demasiado. Int\xE9ntalo de nuevo con menos escritura en el pizarr\xF3n.",
    boardOcrNetwork: "No se pudo contactar el servidor. Revisa la conexi\xF3n e int\xE9ntalo de nuevo.",
    boardOcrInvalidImage: "La imagen de la escritura fue rechazada. Escribe de nuevo e int\xE9ntalo otra vez.",
    boardOcrFailed: "No se pudo convertir la escritura ahora. Int\xE9ntalo de nuevo.",
    boardOcrCopy: "Copiar texto",
    boardOcrCopied: "Texto copiado.",
    boardOcrCopyFailed: "No se pudo copiar autom\xE1ticamente. Selecciona el texto y c\xF3pialo manualmente.",
    boardOcrUseInExplanation: "Usar en la explicaci\xF3n",
    boardOcrTruncated: "El texto se cort\xF3 en el l\xEDmite de la explicaci\xF3n. Borra el exceso en el campo de explicaci\xF3n.",
    boardOcrNoExplanationField: "Revela el campo de explicaci\xF3n de la tarjeta para usar el texto convertido.",
    boardOcrClearText: "Borrar texto",
    extraCardsTitle: "Dificultades extra ({count})",
    originChat: "del chat",
    originManual: "manual",
    badgeLeech: "atascado",
    btnRemove: "quitar",
    simTitle: "Mini simulacro",
    simDescFree: "Bater\xEDa cronometrada con los errores acumulados. En pr\xE1ctica libre, las respuestas solo quedan en el resumen, sin tocar la agenda.",
    simDescNormal: "Bater\xEDa cronometrada con los errores acumulados, mezclando materias. Las respuestas cuentan como repaso.",
    labelArea: "\xC1rea",
    pillAll: "Todas",
    labelSubject: "Materia",
    labelFocus: "Enfoque",
    focusAllErrors: "Todos los errores",
    focusAttention: "Solo atenci\xF3n",
    focusStuck: "Solo atascados",
    treinoLivreLabel: "Pr\xE1ctica libre (no toca la agenda)",
    labelQuestions: "Preguntas",
    labelTimePerItem: "Tiempo por \xEDtem",
    time2min: "2 min",
    time25min: "2,5 min",
    time3min: "3 min",
    btnStart: "Empezar",
    simProgress: "Mini simulacro \xB7 {current} de {total}",
    btnMinimizeSim: "Minimizar",
    btnRestoreSim: "Restaurar simulacro",
    simFilterAttention: "solo atenci\xF3n",
    simFilterStuck: "solo atascados",
    simFilterFree: "pr\xE1ctica libre",
    simFinishedTitle: "Simulacro completado",
    simFreeWarning: "Modo pr\xE1ctica libre: no se guard\xF3 nada en la agenda ni en el marcador del tema.",
    simSkippedOne: "{count} omitida",
    simSkippedMany: "{count} omitidas",
    simNotReached: "{count} no alcanzadas",
    simTotalTime: "{time} en total",
    simAverageTime: "media {time} por \xEDtem",
    simPerSubject: "{materia}: {hits} aciertos \xB7 {misses} errores \xB7 {skipped} omitidas",
    simAnswerCorrect: "acert\xE9",
    simAnswerWrong: "fall\xE9",
    simAnswerWrongCause: "fall\xE9 ({cause})",
    simAnswerSkipped: "omit\xED",
    simAnswerNotReached: "no alcanzada",
    simTimeUp: " \xB7 tiempo agotado",
    simItemFallback: "\xEDtem",
    btnNewSim: "Nuevo simulacro",
    btnShowSummary: "Ver resumen",
    btnNextQuestion: "Siguiente pregunta",
    btnSkip: "Saltar",
    simHowWasIt: "\xBFC\xF3mo te fue?",
    simRemovedCard: "Esta tarjeta sali\xF3 de la lista durante el simulacro. Salta para seguir.",
    areaExatas: "Exactas",
    areaHumanas: "Humanidades",
    areaLinguagens: "Lenguajes",
    areaBiologicas: "Biol\xF3gicas",
    areaOutras: "Otras",
    modeOn: "Env\xEDo por chats activado. Ajusta en Ajustes del plugin.",
    modeOff: "Env\xEDo por chats desactivado. Ajusta en Ajustes del plugin.",
    modeChecking: "Comprobando el env\xEDo por chats en el servidor...",
    reviewsPerDay: "Repasos por d\xEDa",
    dailyLimitTitle: "Mostrar como m\xE1ximo {count} repasos por d\xEDa",
    dailyLimitNote: "Lo que exceda el l\xEDmite queda para los pr\xF3ximos d\xEDas, en vez de volverse una pared de tarjetas.",
    noticeDailyLimit: "L\xEDmite de {count} repasos por d\xEDa.",
    errorDailyLimit: "No pude guardar el l\xEDmite en el servidor. El valor no cambi\xF3.",
    sourcesTitle: "Fuentes de consulta",
    domainOne: "{count} dominio",
    domainMany: "{count} dominios",
    sourcesLoading: "Leyendo las fuentes de consulta del servidor...",
    sourcesLockedEmpty: "El bloqueo est\xE1 activo, pero la lista est\xE1 vac\xEDa: el agente no abre ninguna p\xE1gina en esta carpeta hasta que a\xF1adas un dominio.",
    sourcesLocked: "El bloqueo est\xE1 activo: el agente solo abre p\xE1ginas de estos dominios. El resto se bloquea y aparece abajo.",
    sourcesOff: "Desactivada: el agente puede abrir cualquier sitio. La lista de abajo sigue guardada.",
    sourcesRequestsOn: "El agente puede pedir desbloquear un sitio por el chat, con tu autorizaci\xF3n.",
    sourcesRequestsOff: "Solo el panel libera dominios: el agente no puede abrir sitios fuera de la lista.",
    sourcesConfigNote: "Act\xEDvalo, desact\xEDvalo y permite solicitudes en Ajustes del plugin.",
    sourcesEmpty: "Ning\xFAn dominio en la lista.",
    showDomains: "Mostrar dominios",
    removeDomainTitle: "Quitar {domain} de las fuentes",
    domainInputPlaceholder: "google.com.br o https://google.com.br",
    domainInputAria: "Dominio a a\xF1adir",
    btnAdd: "A\xF1adir",
    sourcesHint: "Vale para subdominios: google.com.br libera www.google.com.br. No uses sufijos gen\xE9ricos como br o com.",
    blockedTitle: "Intentos bloqueados ({count})",
    blockedHint: "Dominios que el agente intent\xF3 abrir y fueron bloqueados. Libera uno si la fuente es buena.",
    attemptOne: "{count} intento",
    attemptMany: "{count} intentos",
    btnUnlock: "Liberar",
    btnRefresh: "Actualizar",
    btnClearList: "Limpiar lista",
    noticeSourceEmptyInput: "Escribe un dominio para a\xF1adir.",
    noticeSourceRejected: "Dominio rechazado.",
    noticeSourceAdded: "Dominio a\xF1adido a las fuentes de consulta.",
    noticeSourceRemoveError: "No pude quitar el dominio.",
    noticeSourceRemoved: "Dominio quitado de las fuentes de consulta.",
    noticeSourceUnlockError: "No pude liberar el dominio.",
    noticeSourceUnlocked: "Dominio {host} liberado.",
    noticeBlockedCleared: "Lista de intentos bloqueados limpiada.",
    noticeBlockedClearError: "No pude limpiar la lista de intentos.",
    serverNoResponse: "el servidor no respondi\xF3",
    localModeTitle: "El disco no respondi\xF3: el progreso est\xE1 solo en este navegador.",
    localModeNoSave: "No se est\xE1 guardando nada en la computadora ni en el respaldo autom\xE1tico. Lo que respondas aqu\xED solo llegar\xE1 al otro dispositivo cuando vuelva el host. Exporta el progreso si quieres una copia ahora.",
    localModeNoLocal: "Adem\xE1s, el navegador rechaz\xF3 guardar la copia local. Lo que respondas ahora queda solo en la memoria de esta pesta\xF1a y se pierde al cerrar. Exporta el progreso de inmediato.",
    noticeChatVariationOpening: "Abriendo una conversaci\xF3n para generar la variaci\xF3n...",
    noticeChatHelpOpening: "Abriendo una conversaci\xF3n para explicar la pregunta...",
    noticeChatUnlockOpening: "Abriendo una conversaci\xF3n para desbloquear la duda...",
    noticeChatVariationOpened: "Conversaci\xF3n abierta. La variaci\xF3n entra en el panel cuando el agente la registre.",
    noticeChatHelpOpened: "Conversaci\xF3n abierta para explicar la pregunta.",
    noticeChatUnlockOpened: "Conversaci\xF3n abierta para desbloquear la duda.",
    noticeChatOpenError: "No pude abrir la conversaci\xF3n: {message}.",
    noticeUnknownError: "error desconocido",
    noticeSnoozed: "Pospuesto hasta ma\xF1ana.",
    noticeUndone: "\xDAltima respuesta deshecha.",
    noticeThemeRenamed: "Tema renombrado.",
    noticeThemeExists: "Ya existe un tema con ese nombre.",
    noticeThemeEmpty: "El nombre del tema no puede quedar vac\xEDo.",
    noticeThemeRenameError: "No pude renombrar el tema.",
    noticeEditRequired: "Completa la pregunta y la resoluci\xF3n de la tarjeta.",
    noticeEditSaved: "Tarjeta editada. El progreso y la agenda siguen iguales.",
    noticeImageAttached: "Imagen adjunta.",
    noticeImageAttachError: "No pude adjuntar la imagen: {message}.",
    noticeCardArchived: "Tarjeta archivada. Sigue en el historial del tema.",
    noticeCardRestored: "Tarjeta restaurada en la cola.",
    noticeAnsweredToday: "Esta pregunta ya se respondi\xF3 hoy en otro dispositivo.",
    noticeAlreadyInQueue: "Esta pregunta ya est\xE1 en la cola de hoy.",
    noticeQuestionUnavailable: "Esta pregunta ya no est\xE1 disponible.",
    noticeNoFutureReview: "No hay repaso futuro que adelantar que no se haya respondido hoy.",
    noticeCardAlreadyInQueue: "Esta tarjeta ya est\xE1 en la cola de hoy.",
    noticePulled: "Tra\xEDdo a hoy: {materia} \xB7 {numero} \xB7 {tag}.",
    noticeExtraSlot: "Cupo extra liberado en el l\xEDmite.",
    noticeSimNoErrors: "A\xFAn no hay tarjetas con error para montar el simulacro.",
    noticeSimNoFilter: "Ninguna tarjeta con error coincide con este filtro.",
    noticeSimStartedFewer: "La bater\xEDa qued\xF3 con {count} preguntas: solo hay eso de errores acumulados.",
    noticeSimStarted: "Simulacro con {count} preguntas. Buena suerte.",
    noticeSimClosed: "Simulacro cerrado.",
    noticeTimeUp: "Tiempo agotado. Marca c\xF3mo te fue o salta.",
    noticeTooLarge: "El progreso super\xF3 el l\xEDmite de 512 KB del servidor. El disco no recibi\xF3 esta grabaci\xF3n. Exporta el progreso y quita tarjetas o im\xE1genes para volver a guardar.",
    noticeNewChatCard: "Nueva dificultad enviada desde una conversaci\xF3n.",
    noticeThemeProgress: "Progreso de tema actualizado por el chat.",
    noticeOtherDevice: "Actualizado desde otro dispositivo.",
    noticeMergeNoTarget: "Elige el tema de destino.",
    noticeMergeSame: "Elige un tema diferente para fusionar.",
    noticeMergeError: "No pude fusionar los temas.",
    noticeMerged: "Temas fusionados. El nivel, los aciertos y los errores se sumaron.",
    noticeSmallCard: "Escribe una pregunta m\xE1s peque\xF1a sobre el mismo tema.",
    noticeAddRequired: "Completa la pregunta y la respuesta de la nueva dificultad.",
    noticeAlternativesRequired: "Indica al menos dos alternativas y marca la correcta.",
    noticeCardAdded: "Dificultad a\xF1adida. Ya est\xE1 en la cola de hoy.",
    noticeCardRemoved: "Dificultad quitada.",
    removeCardTitle: "\xBFQuitar dificultad?",
    removeCardBody: "\xBFQuitar esta dificultad y su progreso?",
    btnRemoveConfirm: "Quitar",
    mergeModalTitle: "\xBFFusionar temas?",
    mergeModalBody: '\xBFUnir "{from}" en "{to}"?\n\nEl nivel pasa a ser la media ponderada, los aciertos y errores se suman, y las tarjetas pasan al destino. El nombre de origen desaparece.',
    importConfirmTitle: "\xBFReemplazar el progreso?",
    importConfirmBody: "\xBFReemplazar las tarjetas y el progreso por los del archivo? Las tarjetas creadas despu\xE9s del respaldo salen de la lista.",
    btnImportConfirm: "Importar",
    settingsTitle: "Ajustes del plugin",
    settingsSubtitle: "Valen para todo el plugin y se guardan al instante.",
    settingsTabsLabel: "Categor\xEDas de ajustes",
    tabGeneral: "General",
    tabSources: "Env\xEDo y fuentes",
    tabBackup: "Respaldo",
    settingsLoading: "Leyendo los ajustes del servidor...",
    errorBrowserSettings: "Este navegador no puede comunicarse con el servidor. Los ajustes no se pueden leer ni guardar aqu\xED.",
    errorLoadSettings: "No pude leer los ajustes del servidor. Int\xE9ntalo de nuevo.",
    errorBrowserSave: "Este navegador no puede comunicarse con el servidor. El ajuste no cambi\xF3.",
    errorSaveSettings: "No pude guardar el ajuste.",
    noticeSubmitOn: "Env\xEDo por chats activado.",
    noticeSubmitOff: "Env\xEDo por chats desactivado.",
    noticeSourcesOn: "Bloqueo de fuentes activado.",
    noticeSourcesOff: "Bloqueo de fuentes desactivado.",
    noticeRequestsOn: "Solicitud de liberaci\xF3n permitida.",
    noticeRequestsOff: "Solicitud de liberaci\xF3n desactivada.",
    settingSubmitLabel: "Enviar dificultades y resultados de los chats",
    settingSubmitDescOn: "Activado. Cualquier conversaci\xF3n en esta carpeta puede enviar una pregunta fallada, un tema dif\xEDcil o el resultado de preguntas resueltas fuera del panel.",
    settingSubmitDescOff: "Desactivado. Las conversaciones no env\xEDan nada; el formulario del panel sigue funcionando.",
    settingSourcesLabel: "Consultar solo las fuentes de estudio",
    settingSourcesDescOn: "En las conversaciones de esta carpeta, el agente solo abre p\xE1ginas de los dominios de la lista del panel. El resto se bloquea y aparece en el registro de intentos.",
    settingSourcesDescOff: "Desactivada: el agente puede abrir cualquier sitio. La lista del panel sigue guardada.",
    settingRequestsLabel: "Permitir que el agente pida la liberaci\xF3n de un sitio",
    settingRequestsDescOn: "Cuando una lectura leg\xEDtima se bloquee, el agente puede pedir el dominio por el chat. La solicitud aparece para que la autorices antes de entrar en la lista.",
    settingRequestsDescOff: "Solo el panel libera dominios. El agente sigue sin poder abrir sitios fuera de la lista.",
    studyFolder: "Carpeta de estudio",
    studyFolderDesc: 'Las conversaciones abiertas en esta carpeta reciben las herramientas de env\xEDo, el bloqueo de fuentes y se agrupan en ella en la barra lateral. Los botones "Pedir ayuda", "Generar variaci\xF3n in\xE9dita" y "Desbloquear en el chat" tambi\xE9n abren la conversaci\xF3n nueva en esta carpeta. Las conversaciones ya abiertas mantienen las herramientas; la carpeta nueva vale para las pr\xF3ximas.',
    studyFolderPlaceholder: "/ruta/de/la/carpeta/de/estudio",
    btnChooseFolder: "Elegir carpeta",
    btnSaveFolder: "Guardar carpeta",
    studyFolderHelpEmpty: 'Sin carpeta, ninguna conversaci\xF3n recibe las herramientas y las conversaciones generadas quedan en "Sin carpeta". El panel sigue funcionando.',
    studyFolderHelp: "Deja el campo vac\xEDo y guarda para desactivar las herramientas en las pr\xF3ximas conversaciones.",
    noticeFolderCleared: "Carpeta de estudio limpiada.",
    noticeFolderSaved: "Carpeta de estudio guardada.",
    noticePickerUnavailable: "Este DSH no ofrece selector de carpetas. Escribe la ruta en el campo.",
    noticeFolderPicked: "Carpeta elegida. Haz clic en Guardar carpeta para aplicarla.",
    noticePickerError: "No pude abrir el selector de carpetas. Escribe la ruta en el campo.",
    examDateLabel: "Fecha de la prueba",
    examDateDesc: "Con la fecha, el panel muestra cu\xE1ntos d\xEDas faltan y el ritmo de repasos para vaciar los pendientes hasta entonces. D\xE9jala vac\xEDa para ocultar la cuenta.",
    btnSaveDate: "Guardar fecha",
    noticeDateCleared: "Fecha de la prueba borrada.",
    noticeDateSaved: "Fecha de la prueba guardada.",
    examNameLabel: "Nombre del examen",
    examNameDesc: 'Aparece en la parte superior del panel. D\xE9jalo vac\xEDo para usar solo "vestibular".',
    examNamePlaceholder: "Ej.: Fuvest",
    btnSaveName: "Guardar nombre",
    noticeNameSaved: "Nombre del examen guardado.",
    backupTitle: "Respaldo del progreso",
    backupDesc: "Exporta tarjetas, progreso, temas y constancia en un archivo JSON. Importar reemplaza las tarjetas y el progreso del archivo.",
    btnExportProgress: "Exportar progreso",
    btnExportCsv: "Exportar tarjetas (CSV)",
    btnImport: "Importar",
    btnPreparing: "Preparando...",
    btnBuilding: "Armando...",
    btnImporting: "Importando...",
    errorBrowserBackup: "Este navegador no puede comunicarse con el servidor. El respaldo no se puede armar.",
    noticeBackupDownloaded: "Respaldo descargado.",
    noticeBackupError: "No pude descargar el respaldo ahora.",
    errorBrowserCsv: "Este navegador no puede comunicarse con el servidor. La lista no se puede armar.",
    noticeCsvError: "No pude descargar la lista ahora.",
    noticeCsvDownloadedOne: "{count} tarjeta descargada en CSV.",
    noticeCsvDownloadedMany: "{count} tarjetas descargadas en CSV.",
    errorBrowserImport: "Este navegador no puede comunicarse con el servidor. El progreso no se import\xF3.",
    errorImportRead: "No pude leer el progreso actual antes de importar. Nada cambi\xF3.",
    noticeImported: "Progreso importado. Abre el panel para ver las tarjetas.",
    noticeImportError: "No pude importar el archivo. El progreso no cambi\xF3.",
    backupInvalidJson: "El archivo no es un JSON v\xE1lido.",
    backupNotBackup: "El archivo no parece un respaldo.",
    backupWrongApp: "Este archivo no proviene de dsh-flashcards.",
    backupNoProgress: "El archivo no tiene un bloque de progreso v\xE1lido.",
    backupCardsInvalid: "La lista de tarjetas es inv\xE1lida.",
    backupDeletedInvalid: "La lista de eliminados es inv\xE1lida.",
    backupCardIncomplete: "Una de las tarjetas del archivo est\xE1 incompleta.",
    overriddenLabel: "Sobrescrito",
    resetLabel: "Restablecer",
    invalidValue: "Valor inv\xE1lido",
    chatServiceMissing: "este panel no encontr\xF3 el servicio de conversaciones",
    chatNavigatorMissing: "este panel no encontr\xF3 el navegador de conversaciones",
    chatSendRefused: "el env\xEDo del mensaje fue rechazado",
    imageChooseType: "Elige una imagen PNG, JPEG o WebP.",
    imagePrepareUnsupported: "Este navegador no pudo preparar la imagen.",
    imagePrepareFailed: "No pude preparar la imagen.",
    imageReadFailed: "No pude leer la imagen.",
    imageInvalid: "El archivo no es una imagen v\xE1lida.",
    imageUploadFailed: "el env\xEDo de la imagen fall\xF3",
    imageServerMissing: "el servidor no devolvi\xF3 la imagen",
    variationsReadyTitle: "Variaciones listas ({count})",
    variationsReadyHint: "Prueban el concepto con otro enunciado y quedaron fuera del l\xEDmite de hoy.",
    fromCard: "de {number}",
    cardRemoved: "tarjeta eliminada",
    futureQuestionsTitle: "Preguntas futuras ({count})",
    futureQuestionsHint: 'Estas a\xFAn no vencieron. "Responder ahora" lleva la pregunta a la cola de hoy, incluso las ya respondidas hoy.',
    btnAnswerNow: "Responder ahora",
    answeredTodayBadge: "respondida hoy",
    btnShowAllFuture: "Ver todas ({count})",
    btnShowLess: "Mostrar menos",
    rewriteTitle: "Necesitan reescritura ({count})",
    rewriteHint: "Estas tarjetas fallaron {count} veces seguidas o m\xE1s. Divide la pregunta en partes m\xE1s peque\xF1as o repasa el concepto base antes de intentar de nuevo.",
    streakErrorOne: "{count} error seguido",
    streakErrorMany: "{count} errores seguidos",
    btnCreateSmall: "crear menor",
    relativeInDays: "en {days}",
    promptVariationIntro: "Quiero una variaci\xF3n isomorfa de una tarjeta del panel, para comprobar si domin\xE9 el m\xE9todo o memoric\xE9 la respuesta.",
    promptVariationOriginal: "Tarjeta original: {numero} \xB7 {tag}",
    promptStatement: "Enunciado: {texto}",
    promptQuestion: "Pregunta: {texto}",
    promptVariationAnswer: "Resoluci\xF3n que comprob\xE9: {texto}",
    promptVariationInstructions: "Mant\xE9n el m\xE9todo, el concepto y el nivel de dificultad. Cambia los n\xFAmeros, los nombres y el contexto (hist\xF3rico, cient\xEDfico o cotidiano), sin repetir el enunciado original.",
    promptVariationRegister: 'Despu\xE9s de escribir, reg\xEDstrala en el panel con registrar_dificuldade, variacaoDe: "{id}", con pergunta (el enunciado completo de la nueva pregunta, con contexto y datos), resposta, dica (el camino sin dar la respuesta) y dica2 (el primer paso o la f\xF3rmula). No copies la resoluci\xF3n del original.',
    promptTopicContext: "Contexto del tema: nivel {level} de 5, {hits} aciertos y {misses} errores.",
    promptUnlockIntro: "Estoy repasando en el panel de flashcards y fall\xE9 esta tarjeta. Quiero desbloquear la duda en el concepto, no recibir la respuesta completa.",
    promptExpectedAnswer: "Resoluci\xF3n esperada: {texto}",
    promptReasonMarked: "Motivo que marqu\xE9: {motivo}",
    promptReasonNone: "no marqu\xE9 el motivo",
    promptMyAttempt: "Lo que escrib\xED en el intento: {texto}",
    promptTopicLine: "Tema: {label} (nivel {level} de 5, {hits} aciertos y {misses} errores).",
    promptTopicSimple: "Tema: {tag}.",
    promptLastErrors: "Mis \xFAltimos errores en este tema:",
    promptErrorLine: "- {numero}: {pergunta}{motivo}",
    promptErrorCause: " (motivo: {causa})",
    promptUnlockWithWriting: "Ya cont\xE9 lo que escrib\xED arriba. No pidas otra vez esa parte: pregunta solo d\xF3nde el razonamiento empez\xF3 a desviarse. Despu\xE9s explica solo el punto que me falt\xF3, con un ejemplo peque\xF1o, y termina con una pregunta para que rehaga el paso en papel. No des la resoluci\xF3n completa de una vez.",
    promptUnlockWithoutWriting: "Empieza pregunt\xE1ndome en una frase qu\xE9 respond\xED y d\xF3nde me at\xE9. Despu\xE9s explica solo el punto que me falt\xF3, con un ejemplo peque\xF1o, y termina con una pregunta para que rehaga el paso en papel. No des la resoluci\xF3n completa de una vez.",
    promptHelpIntro: "Tengo dificultad con esta pregunta del panel y quiero que me expliques el concepto con calma, sin dar la respuesta de inmediato.",
    promptHelpExpected: "Resoluci\xF3n que voy a comprobar: {texto}",
    promptHelpLastAttempt: "Lo que escrib\xED en el \xFAltimo intento: {texto}",
    promptHelpInstructions: "Empieza pregunt\xE1ndome en una frase qu\xE9 ya entend\xED y d\xF3nde me at\xE9. Despu\xE9s reconstruye el razonamiento paso a paso, explicando de d\xF3nde viene cada idea o f\xF3rmula, con un ejemplo peque\xF1o o una figura descrita. Termina con una pregunta para que rehaga el paso en papel. No des la resoluci\xF3n completa antes de que yo lo intente de nuevo y no registres nada en el panel.",
    sidebarLabel: "Flashcards",
    btnCustomSim: "Simulacro",
    btnCloseCustomSim: "Cerrar simulacro",
    btnNewCustomSim: "Generar un simulacro nuevo",
    btnRestartSim: "Reiniciar este simulacro",
    customSimEmptyTitle: "Todav\xEDa no hay simulacro",
    customSimEmptyBody: "Pide un simulacro en el chat. El asistente arma las preguntas y todas las opciones aparecen aqu\xED.",
    btnCreateSimInChat: "Crear en el chat",
    customSimLoading: "Cargando simulacro...",
    customSimProgress: "Pregunta {current} de {total}",
    customSimAlternatives: "Opciones",
    btnConfirmAnswer: "Confirmar respuesta",
    customSimCorrect: "Respuesta correcta.",
    customSimWrong: "Respuesta incorrecta. La correcta es {letter}.",
    customSimToReview: "Pregunta incorrecta enviada a la revisi\xF3n diaria.",
    customSimExplanation: "Explicaci\xF3n",
    customSimNewConfirmBody: "Descartar el simulacro actual y crear otro en el chat? Las tarjetas de las preguntas erradas ya est\xE1n en la revisi\xF3n.",
    btnNewCustomSimConfirm: "Descartar y crear otro",
    btnSeeResult: "Ver resultado",
    customSimFinishedTitle: "Simulacro completado",
    customSimScore: "Aciertos: {hits} de {total} ({percent}%).",
    customSimAnswerRight: "Tu respuesta: {letter} (correcta).",
    customSimAnswerWrong: "Tu respuesta: {letter}. La correcta: {right}.",
    noticeCustomSimNew: "Nuevo simulacro en el panel: {title}, {count} preguntas.",
    noticeCustomSimBlocked: "Termina o cierra el mini simulacro antes de abrir el simulacro.",
    noticeCustomSimChatOpening: "Abriendo una conversaci\xF3n para armar el simulacro...",
    noticeCustomSimChatOpened: "Conversaci\xF3n abierta. El simulacro aparece en el panel cuando el asistente termine.",
    noticeCustomSimChatError: "No pude abrir la conversaci\xF3n: {message}.",
    noticeCustomSimNoWorkspace: "Configura la carpeta de estudio en el panel para crear el simulacro por el chat.",
    noticeCustomSimLoadError: "No pude leer el simulacro ahora. Lo intentar\xE9 de nuevo.",
    noticeCustomSimClearError: "No pude descartar el simulacro ahora. Int\xE9ntalo de nuevo.",
    promptCreateSimulado: "Quiero crear un simulacro. Antes de armarlo, preg\xFAntame el tema y la cantidad de preguntas. Despu\xE9s usa la herramienta criar_simulado para poner todas las preguntas en el panel, con todas las opciones y el solucionario."
  };

  // src/client/locales/pt.json
  var pt_default = {
    panelTitle: "Flashcards",
    openSettings: "Abrir configura\xE7\xF5es do plugin",
    settingsUnavailable: "N\xE3o encontrei o painel de Plugins nesta instala\xE7\xE3o. Abra Plugins na barra lateral e escolha Flashcards.",
    examReview: "Revis\xE3o de erros do vestibular",
    examInDays: "faltam {days} para a prova",
    examToday: "a prova \xE9 hoje",
    examPassed: "a prova passou h\xE1 {days}",
    dayOne: "dia",
    dayMany: "dias",
    savedDisk: "salvo no disco",
    savedBrowser: "salvo no navegador",
    savedSession: "s\xF3 nesta sess\xE3o",
    savedChecking: "verificando onde salvar",
    savedTitleDisk: "O progresso fica em um arquivo no computador e sobrevive a limpar o navegador.",
    savedTitleBrowser: "O progresso est\xE1 no navegador. Se limpar os dados do site, ele se perde. Use Exportar progresso para guardar.",
    savedTitleSession: "O navegador recusou guardar a c\xF3pia local e o disco n\xE3o respondeu. O progresso desta sess\xE3o se perde ao fechar a aba. Use Exportar progresso agora.",
    versionLabel: "v{version}",
    simRunning: "simulado em andamento \xB7 {current} de {total}",
    simFinishedSuffix: " \xB7 conclu\xEDdo",
    summaryFinished: "terminou por hoje",
    reviewedOne: "{count} revisada",
    reviewedMany: "{count} revisadas",
    summaryQueue: "{inQueue} de {pending} pendentes hoje \xB7 teto {limit}",
    doneOne: "{count} feita",
    doneMany: "{count} feitas",
    summaryCap: "teto de {limit} atingido \xB7 {pending} para os pr\xF3ximos dias",
    cardOne: "{count} cart\xE3o",
    cardMany: "{count} cart\xF5es",
    hitOne: "{count} acerto",
    hitMany: "{count} acertos",
    missOne: "{count} erro",
    missMany: "{count} erros",
    wordCardOne: "cart\xE3o",
    wordCardMany: "cart\xF5es",
    wordHitOne: "acerto",
    wordHitMany: "acertos",
    wordMissOne: "erro",
    wordMissMany: "erros",
    sequenceDaysOne: "sequ\xEAncia de {count} dia",
    sequenceDaysMany: "sequ\xEAncia de {count} dias",
    noSequence: "sem sequ\xEAncia ativa",
    reviewOne: "{count} revis\xE3o",
    reviewMany: "{count} revis\xF5es",
    constanciaAria: "\xDAltimos {days} dias: {reviews}, {sequence}.",
    constanciaTitle: "Const\xE2ncia \xB7 {reviews} em {days} dias",
    constanciaWindowTitle: "Mostrar os \xFAltimos {days} dias",
    constanciaNoHistory: "As marcas come\xE7am na primeira revis\xE3o desta vers\xE3o.",
    constanciaDayTitle: "{date}: {reviews}",
    evolutionWeek: "Esta semana: +{hits} {hitWord}, +{misses} {missWord}",
    evolutionLastWeek: " \xB7 semana passada: +{hits} e +{misses}",
    rumoTitleDays: "Rumo \xE0 prova \xB7 faltam {days}",
    rumoTitleToday: "Rumo \xE0 prova \xB7 hoje",
    rumoTitlePassed: "Rumo \xE0 prova \xB7 a prova passou h\xE1 {days}",
    rumoNoPending: "Nenhum cart\xE3o pendente. D\xE1 para usar o dia para uma revis\xE3o adiantada ou um simulado.",
    rumoPendingOne: "{count} cart\xE3o pendente",
    rumoPendingMany: "{count} cart\xF5es pendentes",
    rumoPace: " \xB7 ritmo de {rate} por dia para zerar at\xE9 l\xE1",
    rumoLoadTitle: "Carga dos pr\xF3ximos 7 dias",
    rumoLoadAria: "Carga dos pr\xF3ximos sete dias: {list}.",
    dayCardsTitle: "{date}: {count} {cardWord}",
    rumoNone: "Nenhuma revis\xE3o marcada para os pr\xF3ximos sete dias.",
    resultCorrect: "Acertei. Volta em {date}.",
    resultWrongCause: "Errei por {cause}. Volta em {date}.",
    resultWrong: "Errei. Volta em {date}.",
    noticeWrongNoCause: "Errei, sem motivo marcado. Volta em {date}.",
    resultPendingVariation: "J\xE1 existe uma varia\xE7\xE3o pendente: {number}.",
    btnReviewVariationNow: "Revisar a varia\xE7\xE3o agora",
    btnGenerateVariation: "Gerar varia\xE7\xE3o in\xE9dita",
    btnOpeningConversation: "Abrindo conversa...",
    btnUnlockChat: "Destravar no chat",
    btnClose: "Fechar",
    btnCancel: "Cancelar",
    btnRetry: "Tentar de novo",
    causeConceptLabel: "Lacuna",
    causeCountLabel: "Conta",
    causeReadingLabel: "Enunciado",
    causeConceptTitle: "Lacuna te\xF3rica: n\xE3o sabia o conte\xFAdo",
    causeCountTitle: "Conta ou distra\xE7\xE3o: sabia, mas errei a conta",
    causeReadingTitle: "Enunciado: entendi errado o que pedia",
    causeConceptShort: "lacuna",
    causeCountShort: "conta",
    causeReadingShort: "leitura",
    causeConceptPlural: "lacunas",
    causeCountPlural: "contas",
    causeReadingPlural: "leituras",
    causeGuessLabel: "Chutei",
    causeGuessTitle: "Chute: acertei sem saber, contada como erro",
    causeGuessShort: "chute",
    causeGuessPlural: "chutes",
    levelAria: "N\xEDvel {level} de {max}",
    sealMastered: "dominado",
    sealAttention: "aten\xE7\xE3o",
    sealNoCard: "sem cart\xE3o",
    cardArchivedSuffix: " \xB7 arquivado",
    cardInQueueSuffix: " \xB7 na fila de hoje",
    btnEdit: "editar",
    btnRestore: "restaurar",
    btnArchive: "arquivar",
    btnReviewNow: "revisar agora",
    btnReviewNowCaps: "Revisar agora",
    nextReview: "volta {date}",
    noReview: "sem revis\xE3o",
    streakSuffix: " \xB7 {count} erros seguidos",
    formLabelStatement: "Enunciado completo",
    formPlaceholderStatement: "Situa\xE7\xE3o, dados e o que se pede. Quem reabrir o cart\xE3o n\xE3o ter\xE1 a prova na m\xE3o.",
    formLabelResolution: "A resolu\xE7\xE3o para conferir",
    formPlaceholderResolution: "O caminho e o gabarito.",
    formLabelHint: "Dica (opcional)",
    formPlaceholderHint: "Uma pista curta, sem o gabarito.",
    formLabelHint2: "Pista 2 (opcional)",
    formPlaceholderHint2: "O primeiro passo ou a f\xF3rmula.",
    formAlternativesTitle: "Alternativas (marque a correta)",
    formAlternativeLabel: "Alternativa {letter}",
    formAlternativeCorrect: "Marcar alternativa {letter} como correta",
    formAlternativeAdd: "Adicionar alternativa",
    formAlternativeRemove: "Remover alternativa {letter}",
    formLabelSubject: "Mat\xE9ria",
    formPlaceholderSubject: "Ex.: Matem\xE1tica",
    formLabelTopic: "Tema",
    formPlaceholderTopic: "Ex.: Porcentagem",
    formLabelTag: "Tag do tema",
    formPlaceholderTag: "Ex.: Qu\xEDmica org\xE2nica - liga\xE7\xF5es covalentes",
    formTitleNew: "Nova dificuldade",
    btnSaveDifficulty: "Salvar dificuldade",
    btnSaveEdit: "Salvar edi\xE7\xE3o",
    imageOptional: "Imagem (opcional)",
    imageRemove: "Remover imagem",
    imageChoose: "Escolher imagem",
    imageSending: "Enviando...",
    imagePasteHint: "ou cole uma imagem no formul\xE1rio",
    imageMissing: "A imagem deste cart\xE3o n\xE3o est\xE1 no disco.",
    imageAltFallback: "Imagem do cart\xE3o",
    ariaNewThemeName: "Novo nome do tema",
    btnSaveThemeName: "Salvar nome",
    btnCloseCards: "fechar cart\xF5es",
    btnCardsCount: "cart\xF5es ({count})",
    btnEditThemeName: "editar nome",
    btnMerge: "mesclar",
    btnTrainTheme: "treinar tema",
    mergeInto: "mesclar em",
    mergeTargetAria: "Tema de destino",
    chooseTheme: "escolha o tema",
    btnMergeAction: "Mesclar",
    searchOptions: "Buscar op\xE7\xF5es",
    noMatches: "Nenhuma op\xE7\xE3o encontrada",
    clearSearch: "Limpar busca",
    levelOf: "{level} de {max}",
    dueToday: "{count} para hoje",
    motivos: "motivos: {list}",
    lastWeekLine: "semana passada: +{hits} acertos, +{misses} erros",
    themeEmpty: "Este tema ainda n\xE3o tem cart\xE3o.",
    activeOne: "{count} ativo",
    activeMany: "{count} ativos",
    archivedOne: "{count} arquivado",
    archivedMany: "{count} arquivados",
    btnHideArchived: "Esconder arquivados",
    btnShowArchived: "Ver arquivados ({count})",
    themesSummaryEmpty: "nenhum tema ainda",
    themesSummaryNoAttention: "nenhum pedindo aten\xE7\xE3o",
    themesSummaryAttention: "{count} pedindo aten\xE7\xE3o",
    worstMateriaSuffix: " \xB7 pior: {materia} {percent}%",
    diagnosisTitle: "Diagn\xF3stico por mat\xE9ria",
    diagnosisFilterTitle: "Filtrar os temas de {materia}",
    noData: "sem dados",
    filterAll: "Todos",
    filterAttention: "Aten\xE7\xE3o",
    filterDueToday: "Vencendo hoje",
    filterMastered: "Dominados",
    filterEmpacotados: "Empacados",
    filterAllSubjects: "Todas as mat\xE9rias",
    searchPlaceholder: "Buscar tema, mat\xE9ria ou pergunta",
    searchAria: "Buscar tema",
    btnClearSearch: "Limpar busca",
    themesCount: "{shown} de {total} temas",
    activeFiltersSuffix: " \xB7 filtros ativos",
    themesDetails: "Temas ({count}) \xB7 {summary}",
    causesSummary: "Motivos dos erros: {list}. Inclui o diagn\xF3stico das quest\xF5es cadastradas.",
    themesEmpty: "A tag de cada quest\xE3o aparece aqui depois da primeira revis\xE3o ou de um resultado relatado ao agente.",
    noFilteredThemes: "Nenhum tema com esses filtros.",
    btnClearFilters: "Limpar filtros",
    btnShowLessThemes: "Mostrar menos temas",
    btnShowAllThemes: "Ver todos os temas ({count})",
    dailyCapTitle: "Teto do dia atingido.",
    dailyCapBodyOne: "Foram {done} revis\xF5es hoje e o limite \xE9 {limit}. {pending} cart\xE3o vencido fica para os pr\xF3ximos dias.",
    dailyCapBodyMany: "Foram {done} revis\xF5es hoje e o limite \xE9 {limit}. {pending} cart\xF5es vencidos ficam para os pr\xF3ximos dias.",
    dailyCapNote: "O excedente n\xE3o \xE9 remarcado: ele continua vencido e entra amanh\xE3, antes dos cart\xF5es novos.",
    btnReleaseMore: "Liberar mais {step} hoje",
    noticeMoreReviews: "Mais {step} revis\xF5es liberadas para hoje.",
    allDoneTitle: "Tudo em dia por hoje.",
    nextReviewLine: "Pr\xF3xima revis\xE3o: {date}, {materia} \xB7 {tema}",
    noReviewScheduled: "Nenhuma revis\xE3o agendada.",
    allDoneHint: "D\xE1 para puxar a pr\xF3xima revis\xE3o para hoje ou treinar no mini-simulado, sem descer at\xE9 o rodap\xE9.",
    btnAdvanceOne: "Adiantar 1 revis\xE3o",
    btnOpenMiniTest: "Abrir mini-simulado",
    hintLabel1: "Pista 1",
    hintLabelSingle: "Dica",
    hintLabel2: "Pista 2, mais perto do primeiro passo",
    hintLabel2Single: "Dica, mais perto do primeiro passo",
    btnShowHintsPlural: "Ver dicas",
    btnShowHintsSingle: "Ver dica",
    leechWarnTitle: "Cart\xE3o empacado: {count} erros seguidos",
    leechWarnBody: "Talvez a pergunta esteja pedindo muita coisa de uma vez. Divida em perguntas menores, ou revise o conceito base antes de tentar de novo.",
    btnCreateSmallCard: "Criar um cart\xE3o menor",
    lastTimeWrote: "Na \xFAltima vez voc\xEA escreveu",
    explanationLabel: "Como eu resolvi (opcional, aparece na pr\xF3xima revis\xE3o)",
    explanationPlaceholder: "Uma frase sobre o caminho que voc\xEA usou, ou onde travou.",
    btnCorrect: "Acertei",
    btnAskHelp: "Pedir ajuda",
    btnSnooze: "Adiar para amanh\xE3",
    wrongFor: "Errei por:",
    btnShowAnswer: "Mostrar resposta",
    btnShowGapOne: "Mostrar lacuna",
    btnShowGapMany: "Mostrar lacunas",
    chatBadge: " \xB7 enviada por chat",
    originalCauseSuffix: " \xB7 motivo original: {cause}",
    variationOf: " \xB7 varia\xE7\xE3o de {number}",
    variationsListPrefix: "varia\xE7\xF5es deste cart\xE3o: ",
    variationPendingSuffix: " (pendente)",
    variationAnsweredSuffix: " (respondida)",
    writeOnPaper: "Escreva no papel: ",
    btnNewDifficulty: "Adicionar dificuldade",
    btnCloseForm: "Fechar formul\xE1rio",
    btnMiniTest: "Mini-simulado",
    btnCloseMiniTest: "Fechar simulado",
    btnUndoLast: "Desfazer \xFAltima resposta",
    btnOpenBoard: "Abrir quadro",
    btnCloseBoard: "Fechar quadro",
    boardTitle: "Quadro de anota\xE7\xF5es",
    boardHint: "Escreva com o dedo. Desmarque Escrever para rolar e alcan\xE7ar mais espa\xE7o.",
    boardCanvasLabel: "\xC1rea do quadro para escrever com o dedo",
    boardCanvasMoveLabel: "\xC1rea do quadro para rolar e alcan\xE7ar mais espa\xE7o",
    boardScrollLabel: "\xC1rea de rolagem do quadro",
    boardClearOnQuestionChange: "Limpar ao trocar de quest\xE3o",
    boardColorGroup: "Cor do pincel",
    boardColorInk: "Tinta",
    boardColorBlue: "Azul",
    boardColorRed: "Vermelho",
    boardColorGreen: "Verde",
    boardToolWrite: "Escrever",
    boardMinimize: "Minimizar",
    boardFixedPrompt: "Enunciado fixo",
    boardPromptLimitHeight: "Limitar altura",
    boardPromptShowAll: "Mostrar inteiro",
    boardFixedPromptRegion: "Enunciado da quest\xE3o, com altura limitada",
    btnGuessed: "Isso foi um chute",
    customSimGuessedNotice: "Contada como erro porque foi chute.",
    customSimAnswerGuessed: "Chute, contada como erro (certa: {right})",
    btnBoardUndo: "Desfazer",
    btnBoardClear: "Limpar quadro",
    boardUnsupported: "Este navegador n\xE3o permite desenhar no quadro.",
    boardOcrTitle: "Texto reconhecido",
    boardOcrPlaceholder: "O texto convertido aparece aqui. Voc\xEA pode corrigir antes de usar.",
    boardOcrConvert: "Converter para texto",
    boardOcrWorking: "Convertendo sua escrita em texto...",
    boardOcrNoText: "Nenhuma letra foi reconhecida. Escreva letras de forma maiores e tente de novo.",
    boardOcrUnavailable: "A leitura autom\xE1tica est\xE1 indispon\xEDvel neste servidor. O quadro continua funcionando.",
    boardOcrTimeout: "A convers\xE3o demorou demais. Tente de novo com menos escrita na folha.",
    boardOcrNetwork: "N\xE3o deu para falar com o servidor. Confira a conex\xE3o e tente de novo.",
    boardOcrInvalidImage: "A imagem da escrita foi recusada. Escreva de novo e tente converter outra vez.",
    boardOcrFailed: "N\xE3o foi poss\xEDvel converter a escrita agora. Tente de novo.",
    boardOcrCopy: "Copiar texto",
    boardOcrCopied: "Texto copiado.",
    boardOcrCopyFailed: "N\xE3o consegui copiar automaticamente. Selecione o texto e copie manualmente.",
    boardOcrUseInExplanation: "Usar na explica\xE7\xE3o",
    boardOcrTruncated: "O texto entrou cortado no limite da explica\xE7\xE3o. Apague o excesso no campo de explica\xE7\xE3o.",
    boardOcrNoExplanationField: "Abra a explica\xE7\xE3o do cart\xE3o revelado para usar o texto convertido.",
    boardOcrClearText: "Limpar texto",
    extraCardsTitle: "Dificuldades extras ({count})",
    originChat: "do chat",
    originManual: "manual",
    badgeLeech: "empacado",
    btnRemove: "remover",
    simTitle: "Mini-simulado",
    simDescFree: "Bateria cronometrada com os erros acumulados. No treino livre, as respostas ficam s\xF3 no resumo, sem mexer na agenda.",
    simDescNormal: "Bateria cronometrada com os erros acumulados, misturando mat\xE9rias. As respostas contam como revis\xE3o.",
    labelArea: "\xC1rea",
    pillAll: "Todas",
    labelSubject: "Mat\xE9ria",
    labelFocus: "Foco",
    focusAllErrors: "Todos os erros",
    focusAttention: "S\xF3 aten\xE7\xE3o",
    focusStuck: "S\xF3 empacados",
    treinoLivreLabel: "Treino livre (n\xE3o mexe na agenda)",
    labelQuestions: "Quest\xF5es",
    labelTimePerItem: "Tempo por item",
    time2min: "2 min",
    time25min: "2,5 min",
    time3min: "3 min",
    btnStart: "Come\xE7ar",
    simProgress: "Mini-simulado \xB7 {current} de {total}",
    btnMinimizeSim: "Minimizar",
    btnRestoreSim: "Restaurar simulado",
    simFilterAttention: "s\xF3 aten\xE7\xE3o",
    simFilterStuck: "s\xF3 empacados",
    simFilterFree: "treino livre",
    simFinishedTitle: "Simulado conclu\xEDdo",
    simFreeWarning: "Modo treino livre: nada foi gravado na agenda nem no placar do tema.",
    simSkippedOne: "{count} pulada",
    simSkippedMany: "{count} puladas",
    simNotReached: "{count} n\xE3o alcan\xE7adas",
    simTotalTime: "{time} no total",
    simAverageTime: "m\xE9dia {time} por item",
    simPerSubject: "{materia}: {hits} acertos \xB7 {misses} erros \xB7 {skipped} puladas",
    simAnswerCorrect: "acertei",
    simAnswerWrong: "errei",
    simAnswerWrongCause: "errei ({cause})",
    simAnswerSkipped: "pulei",
    simAnswerNotReached: "n\xE3o alcan\xE7ada",
    simTimeUp: " \xB7 tempo esgotado",
    simItemFallback: "item",
    btnNewSim: "Novo simulado",
    btnShowSummary: "Ver resumo",
    btnNextQuestion: "Pr\xF3xima quest\xE3o",
    btnSkip: "Pular",
    simHowWasIt: "Como foi?",
    simRemovedCard: "Este cart\xE3o saiu da lista durante o simulado. Pule para seguir.",
    areaExatas: "Exatas",
    areaHumanas: "Humanas",
    areaLinguagens: "Linguagens",
    areaBiologicas: "Biol\xF3gicas",
    areaOutras: "Outras",
    modeOn: "Envio pelos chats ligado. Ajuste em Configura\xE7\xF5es do plugin.",
    modeOff: "Envio pelos chats desligado. Ajuste em Configura\xE7\xF5es do plugin.",
    modeChecking: "Verificando o envio pelos chats no servidor...",
    reviewsPerDay: "Revis\xF5es por dia",
    dailyLimitTitle: "Mostrar no m\xE1ximo {count} revis\xF5es por dia",
    dailyLimitNote: "O que passar do teto fica para os pr\xF3ximos dias, em vez de virar uma parede de cart\xF5es.",
    noticeDailyLimit: "Teto de {count} revis\xF5es por dia.",
    errorDailyLimit: "N\xE3o consegui gravar o teto no servidor. O valor n\xE3o mudou.",
    sourcesTitle: "Fontes de consulta",
    domainOne: "{count} dom\xEDnio",
    domainMany: "{count} dom\xEDnios",
    sourcesLoading: "Lendo as fontes de consulta no servidor...",
    sourcesLockedEmpty: "A trava est\xE1 ligada, mas a lista est\xE1 vazia: o agente n\xE3o abre nenhuma p\xE1gina nesta pasta at\xE9 voc\xEA adicionar um dom\xEDnio.",
    sourcesLocked: "A trava est\xE1 ligada: o agente s\xF3 abre p\xE1ginas destes dom\xEDnios. O resto \xE9 bloqueado e aparece abaixo.",
    sourcesOff: "Desligada: o agente pode abrir qualquer site. A lista abaixo continua guardada.",
    sourcesRequestsOn: "O agente pode pedir a libera\xE7\xE3o de um site pelo chat, com sua autoriza\xE7\xE3o.",
    sourcesRequestsOff: "S\xF3 o painel libera dom\xEDnios: o agente n\xE3o pode abrir sites fora da lista.",
    sourcesConfigNote: "Ligue, desligue e permita pedidos em Configura\xE7\xF5es do plugin.",
    sourcesEmpty: "Nenhum dom\xEDnio na lista.",
    showDomains: "Mostrar dom\xEDnios",
    removeDomainTitle: "Remover {domain} das fontes",
    domainInputPlaceholder: "google.com.br ou https://google.com.br",
    domainInputAria: "Dom\xEDnio a adicionar",
    btnAdd: "Adicionar",
    sourcesHint: "Vale para subdom\xEDnios: google.com.br libera www.google.com.br. N\xE3o use sufixo gen\xE9rico como br ou com.",
    blockedTitle: "Tentativas bloqueadas ({count})",
    blockedHint: "Dom\xEDnios que o agente tentou abrir e foram barrados. Libere um se a fonte for boa.",
    attemptOne: "{count} tentativa",
    attemptMany: "{count} tentativas",
    btnUnlock: "Liberar",
    btnRefresh: "Atualizar",
    btnClearList: "Limpar lista",
    noticeSourceEmptyInput: "Digite um dom\xEDnio para adicionar.",
    noticeSourceRejected: "Dom\xEDnio recusado.",
    noticeSourceAdded: "Dom\xEDnio adicionado \xE0s fontes de consulta.",
    noticeSourceRemoveError: "N\xE3o consegui remover o dom\xEDnio.",
    noticeSourceRemoved: "Dom\xEDnio removido das fontes de consulta.",
    noticeSourceUnlockError: "N\xE3o consegui liberar o dom\xEDnio.",
    noticeSourceUnlocked: "Dom\xEDnio {host} liberado.",
    noticeBlockedCleared: "Lista de tentativas bloqueadas limpa.",
    noticeBlockedClearError: "N\xE3o consegui limpar a lista de tentativas.",
    serverNoResponse: "o servidor n\xE3o respondeu",
    localModeTitle: "O disco n\xE3o respondeu: o progresso est\xE1 s\xF3 neste navegador.",
    localModeNoSave: "Nada est\xE1 sendo gravado no computador nem no backup autom\xE1tico. O que for respondido aqui s\xF3 chega ao outro aparelho quando o host voltar. Exporte o progresso se quiser uma c\xF3pia agora.",
    localModeNoLocal: "Al\xE9m disso, o navegador recusou guardar a c\xF3pia local. O que for respondido agora fica s\xF3 na mem\xF3ria desta aba e se perde ao fechar. Exporte o progresso imediatamente.",
    noticeChatVariationOpening: "Abrindo uma conversa para gerar a varia\xE7\xE3o...",
    noticeChatHelpOpening: "Abrindo uma conversa para explicar a quest\xE3o...",
    noticeChatUnlockOpening: "Abrindo uma conversa para destravar a d\xFAvida...",
    noticeChatVariationOpened: "Conversa aberta. A varia\xE7\xE3o entra no painel quando o agente registrar.",
    noticeChatHelpOpened: "Conversa aberta para explicar a quest\xE3o.",
    noticeChatUnlockOpened: "Conversa aberta para destravar a d\xFAvida.",
    noticeChatOpenError: "N\xE3o consegui abrir a conversa: {message}.",
    noticeUnknownError: "erro desconhecido",
    noticeSnoozed: "Adiado para amanh\xE3.",
    noticeUndone: "\xDAltima resposta desfeita.",
    noticeThemeRenamed: "Tema renomeado.",
    noticeThemeExists: "J\xE1 existe um tema com esse nome.",
    noticeThemeEmpty: "O nome do tema n\xE3o pode ficar vazio.",
    noticeThemeRenameError: "N\xE3o consegui renomear o tema.",
    noticeEditRequired: "Preencha a pergunta e a resolu\xE7\xE3o do cart\xE3o.",
    noticeEditSaved: "Cart\xE3o editado. O progresso e a agenda continuam iguais.",
    noticeImageAttached: "Imagem anexada.",
    noticeImageAttachError: "N\xE3o consegui anexar a imagem: {message}.",
    noticeCardArchived: "Cart\xE3o arquivado. Ele continua no hist\xF3rico do tema.",
    noticeCardRestored: "Cart\xE3o restaurado na fila.",
    noticeAnsweredToday: "Essa pergunta j\xE1 foi respondida hoje em outro aparelho.",
    noticeAlreadyInQueue: "Essa pergunta j\xE1 est\xE1 na fila de hoje.",
    noticeQuestionUnavailable: "Essa pergunta n\xE3o est\xE1 mais dispon\xEDvel.",
    noticeNoFutureReview: "N\xE3o h\xE1 revis\xE3o futura para adiantar que n\xE3o tenha sido respondida hoje.",
    noticeCardAlreadyInQueue: "Esse cart\xE3o j\xE1 est\xE1 na fila de hoje.",
    noticePulled: "Puxado para hoje: {materia} \xB7 {numero} \xB7 {tag}.",
    noticeExtraSlot: "Vaga extra liberada no teto.",
    noticeSimNoErrors: "Ainda n\xE3o h\xE1 cart\xF5es com erro para montar o simulado.",
    noticeSimNoFilter: "Nenhum cart\xE3o com erro nesse filtro.",
    noticeSimStartedFewer: "A bateria ficou com {count} quest\xF5es: s\xF3 h\xE1 isso de erros acumulados.",
    noticeSimStarted: "Simulado com {count} quest\xF5es. Boa prova.",
    noticeSimClosed: "Simulado encerrado.",
    noticeTimeUp: "Tempo esgotado. Marque como foi ou pule.",
    noticeTooLarge: "O progresso passou do limite de 512 KB do servidor. O disco n\xE3o recebeu esta grava\xE7\xE3o. Exporte o progresso e remova cart\xF5es ou imagens para voltar a salvar.",
    noticeNewChatCard: "Nova dificuldade enviada por uma conversa.",
    noticeThemeProgress: "Progresso de tema atualizado pelo chat.",
    noticeOtherDevice: "Atualizado a partir de outro aparelho.",
    noticeMergeNoTarget: "Escolha o tema de destino.",
    noticeMergeSame: "Escolha um tema diferente para mesclar.",
    noticeMergeError: "N\xE3o consegui mesclar os temas.",
    noticeMerged: "Temas mesclados. O n\xEDvel, os acertos e os erros foram somados.",
    noticeSmallCard: "Escreva uma pergunta menor sobre o mesmo tema.",
    noticeAddRequired: "Preencha a pergunta e a resposta da dificuldade nova.",
    noticeAlternativesRequired: "Informe pelo menos duas alternativas e marque a correta.",
    noticeCardAdded: "Dificuldade inclu\xEDda. Ela j\xE1 est\xE1 na fila de hoje.",
    noticeCardRemoved: "Dificuldade removida.",
    removeCardTitle: "Remover dificuldade?",
    removeCardBody: "Remover esta dificuldade e o progresso dela?",
    btnRemoveConfirm: "Remover",
    mergeModalTitle: "Mesclar temas?",
    mergeModalBody: 'Juntar "{from}" em "{to}"?\n\nO n\xEDvel vira a m\xE9dia ponderada, os acertos e os erros somam, e os cart\xF5es passam para o destino. O nome de origem desaparece.',
    importConfirmTitle: "Substituir o progresso?",
    importConfirmBody: "Substituir os cart\xF5es e o progresso pelos do arquivo? Cart\xF5es criados depois do backup saem da lista.",
    btnImportConfirm: "Importar",
    settingsTitle: "Configura\xE7\xF5es do plugin",
    settingsSubtitle: "Valem para o plugin inteiro e s\xE3o gravadas na hora.",
    settingsTabsLabel: "Categorias de configura\xE7\xE3o",
    tabGeneral: "Geral",
    tabSources: "Envio e fontes",
    tabBackup: "Backup",
    settingsLoading: "Lendo as configura\xE7\xF5es no servidor...",
    errorBrowserSettings: "Este navegador n\xE3o consegue falar com o servidor. As configura\xE7\xF5es n\xE3o podem ser lidas nem gravadas aqui.",
    errorLoadSettings: "N\xE3o consegui ler as configura\xE7\xF5es no servidor. Tente de novo.",
    errorBrowserSave: "Este navegador n\xE3o consegue falar com o servidor. A configura\xE7\xE3o n\xE3o mudou.",
    errorSaveSettings: "N\xE3o consegui gravar a configura\xE7\xE3o.",
    noticeSubmitOn: "Envio pelos chats ligado.",
    noticeSubmitOff: "Envio pelos chats desligado.",
    noticeSourcesOn: "Trava de fontes ligada.",
    noticeSourcesOff: "Trava de fontes desligada.",
    noticeRequestsOn: "Pedido de libera\xE7\xE3o permitido.",
    noticeRequestsOff: "Pedido de libera\xE7\xE3o desligado.",
    settingSubmitLabel: "Enviar dificuldades e resultados dos chats",
    settingSubmitDescOn: "Ligado. Qualquer conversa nesta pasta pode enviar uma quest\xE3o errada, um tema dif\xEDcil ou o resultado de quest\xF5es resolvidas fora do painel.",
    settingSubmitDescOff: "Desligado. As conversas n\xE3o enviam nada; o formul\xE1rio do painel continua funcionando.",
    settingSourcesLabel: "Consultar s\xF3 as fontes de estudo",
    settingSourcesDescOn: "Nas conversas desta pasta, o agente s\xF3 abre p\xE1ginas dos dom\xEDnios da lista do painel. O resto \xE9 bloqueado e aparece no registro de tentativas.",
    settingSourcesDescOff: "Desligada: o agente pode abrir qualquer site. A lista do painel continua guardada.",
    settingRequestsLabel: "Permitir que o agente pe\xE7a a libera\xE7\xE3o de um site",
    settingRequestsDescOn: "Quando uma leitura leg\xEDtima for bloqueada, o agente pode pedir o dom\xEDnio pelo chat. O pedido aparece para voc\xEA autorizar antes de entrar na lista.",
    settingRequestsDescOff: "S\xF3 o painel libera dom\xEDnios. O agente continua sem conseguir abrir sites fora da lista.",
    studyFolder: "Pasta de estudos",
    studyFolderDesc: 'As conversas abertas dentro desta pasta recebem as ferramentas de envio, a trava de fontes e ficam agrupadas nela na barra lateral. Os bot\xF5es "Pedir ajuda", "Gerar varia\xE7\xE3o in\xE9dita" e "Destravar no chat" tamb\xE9m abrem a conversa nova dentro desta pasta. Conversas j\xE1 abertas mant\xEAm as ferramentas; a pasta nova vale para as pr\xF3ximas.',
    studyFolderPlaceholder: "/caminho/da/pasta/de/estudos",
    btnChooseFolder: "Escolher pasta",
    btnSaveFolder: "Salvar pasta",
    studyFolderHelpEmpty: 'Sem pasta, nenhuma conversa recebe as ferramentas e as conversas geradas ficam em "Sem pasta". O painel continua funcionando.',
    studyFolderHelp: "Deixe o campo vazio e salve para desligar as ferramentas nas pr\xF3ximas conversas.",
    noticeFolderCleared: "Pasta de estudos limpa.",
    noticeFolderSaved: "Pasta de estudos salva.",
    noticePickerUnavailable: "Este DSH n\xE3o oferece o seletor de pastas. Digite o caminho no campo.",
    noticeFolderPicked: "Pasta escolhida. Clique em Salvar pasta para aplicar.",
    noticePickerError: "N\xE3o consegui abrir o seletor de pastas. Digite o caminho no campo.",
    examDateLabel: "Data da prova",
    examDateDesc: "Com a data, o painel mostra quantos dias faltam e o ritmo de revis\xF5es para zerar os pendentes at\xE9 l\xE1. Deixe vazio para esconder a contagem.",
    btnSaveDate: "Salvar data",
    noticeDateCleared: "Data da prova apagada.",
    noticeDateSaved: "Data da prova salva.",
    examNameLabel: "Nome do vestibular",
    examNameDesc: 'Aparece no topo do painel. Deixe vazio para usar s\xF3 "vestibular".',
    examNamePlaceholder: "Ex.: Fuvest",
    btnSaveName: "Salvar nome",
    noticeNameSaved: "Nome do vestibular salvo.",
    backupTitle: "Backup do progresso",
    backupDesc: "Exporta cart\xF5es, progresso, temas e const\xE2ncia em um arquivo JSON. Importar substitui os cart\xF5es e o progresso do arquivo.",
    btnExportProgress: "Exportar progresso",
    btnExportCsv: "Exportar cart\xF5es (CSV)",
    btnImport: "Importar",
    btnPreparing: "Preparando...",
    btnBuilding: "Montando...",
    btnImporting: "Importando...",
    errorBrowserBackup: "Este navegador n\xE3o consegue falar com o servidor. O backup n\xE3o pode ser montado.",
    noticeBackupDownloaded: "Backup baixado.",
    noticeBackupError: "N\xE3o consegui baixar o backup agora.",
    errorBrowserCsv: "Este navegador n\xE3o consegue falar com o servidor. A lista n\xE3o pode ser montada.",
    noticeCsvError: "N\xE3o consegui baixar a lista agora.",
    noticeCsvDownloadedOne: "{count} cart\xE3o baixado em CSV.",
    noticeCsvDownloadedMany: "{count} cart\xF5es baixados em CSV.",
    errorBrowserImport: "Este navegador n\xE3o consegue falar com o servidor. O progresso n\xE3o foi importado.",
    errorImportRead: "N\xE3o consegui ler o progresso atual antes de importar. Nada mudou.",
    noticeImported: "Progresso importado. Abra o painel para ver os cart\xF5es.",
    noticeImportError: "N\xE3o consegui importar o arquivo. O progresso n\xE3o mudou.",
    backupInvalidJson: "O arquivo n\xE3o \xE9 um JSON v\xE1lido.",
    backupNotBackup: "O arquivo n\xE3o parece um backup.",
    backupWrongApp: "Este arquivo n\xE3o veio do dsh-flashcards.",
    backupNoProgress: "O arquivo n\xE3o tem um bloco de progresso v\xE1lido.",
    backupCardsInvalid: "A lista de cart\xF5es est\xE1 inv\xE1lida.",
    backupDeletedInvalid: "A lista de removidos est\xE1 inv\xE1lida.",
    backupCardIncomplete: "Um dos cart\xF5es do arquivo est\xE1 incompleto.",
    overriddenLabel: "Sobrescrito",
    resetLabel: "Redefinir",
    invalidValue: "Valor inv\xE1lido",
    chatServiceMissing: "este painel n\xE3o encontrou o servi\xE7o de conversas",
    chatNavigatorMissing: "este painel n\xE3o encontrou o navegador de conversas",
    chatSendRefused: "o envio da mensagem foi recusado",
    imageChooseType: "Escolha uma imagem PNG, JPEG ou WebP.",
    imagePrepareUnsupported: "Este navegador n\xE3o conseguiu preparar a imagem.",
    imagePrepareFailed: "N\xE3o consegui preparar a imagem.",
    imageReadFailed: "N\xE3o consegui ler a imagem.",
    imageInvalid: "O arquivo n\xE3o \xE9 uma imagem v\xE1lida.",
    imageUploadFailed: "o envio da imagem falhou",
    imageServerMissing: "o servidor n\xE3o devolveu a imagem",
    variationsReadyTitle: "Varia\xE7\xF5es prontas ({count})",
    variationsReadyHint: "Testam o conceito com outro enunciado e ficaram fora do teto de hoje.",
    fromCard: "de {number}",
    cardRemoved: "cart\xE3o removido",
    futureQuestionsTitle: "Perguntas futuras ({count})",
    futureQuestionsHint: 'Estas ainda n\xE3o venceram. "Responder agora" puxa a pergunta para a fila de hoje, inclusive as j\xE1 respondidas hoje.',
    btnAnswerNow: "Responder agora",
    answeredTodayBadge: "respondida hoje",
    btnShowAllFuture: "Ver todas ({count})",
    btnShowLess: "Mostrar menos",
    rewriteTitle: "Precisam de reescrita ({count})",
    rewriteHint: "Estes cart\xF5es erraram {count} vezes seguidas ou mais. Divida a pergunta em partes menores, ou revise o conceito base antes de tentar de novo.",
    streakErrorOne: "{count} erro seguido",
    streakErrorMany: "{count} erros seguidos",
    btnCreateSmall: "criar menor",
    relativeInDays: "em {days}",
    promptVariationIntro: "Quero uma varia\xE7\xE3o isomorfa de um cart\xE3o do painel, para testar se eu dominei o m\xE9todo ou decorei o gabarito.",
    promptVariationOriginal: "Cart\xE3o original: {numero} \xB7 {tag}",
    promptStatement: "Enunciado: {texto}",
    promptQuestion: "Quest\xE3o: {texto}",
    promptVariationAnswer: "Resolu\xE7\xE3o que eu conferi: {texto}",
    promptVariationInstructions: "Mantenha o m\xE9todo, o conceito e o n\xEDvel de dificuldade. Mude os n\xFAmeros, os nomes e o contexto (hist\xF3rico, cient\xEDfico ou do cotidiano), sem repetir o enunciado original.",
    promptVariationRegister: 'Depois de escrever, registre no painel com registrar_dificuldade, variacaoDe: "{id}", com pergunta (o enunciado completo da nova quest\xE3o, com contexto e dados), resposta, dica (o caminho sem entregar a resposta) e dica2 (o primeiro passo ou a f\xF3rmula). N\xE3o copie a resolu\xE7\xE3o do original.',
    promptTopicContext: "Contexto do tema: n\xEDvel {level} de 5, {hits} acertos e {misses} erros.",
    promptUnlockIntro: "Estou revisando no painel de flashcards e errei este cart\xE3o. Quero destravar a d\xFAvida no conceito, n\xE3o receber a resposta inteira.",
    promptExpectedAnswer: "Resolu\xE7\xE3o esperada: {texto}",
    promptReasonMarked: "Motivo que eu marquei: {motivo}",
    promptReasonNone: "n\xE3o marquei o motivo",
    promptMyAttempt: "O que eu escrevi na tentativa: {texto}",
    promptTopicLine: "Tema: {label} (n\xEDvel {level} de 5, {hits} acertos e {misses} erros).",
    promptTopicSimple: "Tema: {tag}.",
    promptLastErrors: "Meus \xFAltimos erros neste tema:",
    promptErrorLine: "- {numero}: {pergunta}{motivo}",
    promptErrorCause: " (motivo: {causa})",
    promptUnlockWithWriting: "J\xE1 contei o que escrevi acima. N\xE3o pe\xE7a de novo essa parte: pergunte s\xF3 onde o racioc\xEDnio come\xE7ou a sair do caminho. Depois explique s\xF3 o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. N\xE3o entregue a resolu\xE7\xE3o completa de uma vez.",
    promptUnlockWithoutWriting: "Comece me perguntando, em uma frase, o que eu respondi e onde travei. Depois explique s\xF3 o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. N\xE3o entregue a resolu\xE7\xE3o completa de uma vez.",
    promptHelpIntro: "Estou com dificuldade nesta quest\xE3o do painel e quero que voc\xEA me explique o conceito com calma, sem entregar a resposta de primeira.",
    promptHelpExpected: "Resolu\xE7\xE3o que eu vou conferir: {texto}",
    promptHelpLastAttempt: "O que eu escrevi na \xFAltima tentativa: {texto}",
    promptHelpInstructions: "Comece me perguntando, em uma frase, o que eu j\xE1 entendi e onde travei. Depois reconstrua o racioc\xEDnio passo a passo, explicando de onde vem cada ideia ou f\xF3rmula, com um exemplo pequeno ou uma figura descrita. Termine com uma pergunta para eu refazer o passo no papel. N\xE3o entregue a resolu\xE7\xE3o completa antes de eu tentar de novo e n\xE3o registre nada no painel.",
    sidebarLabel: "Flashcards",
    btnCustomSim: "Simulado",
    btnCloseCustomSim: "Fechar simulado",
    btnNewCustomSim: "Gerar novo simulado",
    btnRestartSim: "Recome\xE7ar simulado",
    customSimEmptyTitle: "Ainda n\xE3o h\xE1 simulado",
    customSimEmptyBody: "Pe\xE7a um simulado no chat. O assistente monta as quest\xF5es e todas as alternativas aparecem aqui.",
    btnCreateSimInChat: "Criar no chat",
    customSimLoading: "Carregando simulado...",
    customSimProgress: "Quest\xE3o {current} de {total}",
    customSimAlternatives: "Alternativas",
    btnConfirmAnswer: "Confirmar resposta",
    customSimCorrect: "Resposta correta.",
    customSimWrong: "Resposta incorreta. A correta \xE9 {letter}.",
    customSimToReview: "Quest\xE3o errada enviada para a revis\xE3o di\xE1ria.",
    customSimExplanation: "Explica\xE7\xE3o",
    customSimNewConfirmBody: "Descartar o simulado atual e criar outro no chat? Os cart\xF5es de quest\xF5es erradas j\xE1 ficam na revis\xE3o.",
    btnNewCustomSimConfirm: "Descartar e criar outro",
    btnSeeResult: "Ver resultado",
    customSimFinishedTitle: "Simulado conclu\xEDdo",
    customSimScore: "Acertos: {hits} de {total} ({percent}%).",
    customSimAnswerRight: "Sua resposta: {letter} (certa).",
    customSimAnswerWrong: "Sua resposta: {letter}. A correta: {right}.",
    noticeCustomSimNew: "Simulado novo no painel: {title}, {count} quest\xF5es.",
    noticeCustomSimBlocked: "Termine ou feche o mini-simulado antes de abrir o simulado.",
    noticeCustomSimChatOpening: "Abrindo uma conversa para montar o simulado...",
    noticeCustomSimChatOpened: "Conversa aberta. O simulado aparece no painel quando o assistente terminar.",
    noticeCustomSimChatError: "N\xE3o consegui abrir a conversa: {message}.",
    noticeCustomSimNoWorkspace: "Configure a pasta de estudos no painel para criar o simulado pelo chat.",
    noticeCustomSimLoadError: "N\xE3o consegui ler o simulado agora. Vou tentar de novo.",
    noticeCustomSimClearError: "N\xE3o consegui descartar o simulado agora. Tente de novo.",
    promptCreateSimulado: "Quero criar um simulado. Antes de montar, me pergunte o tema e a quantidade de quest\xF5es. Depois use a ferramenta criar_simulado para colocar todas as quest\xF5es no painel, com todas as alternativas e o gabarito."
  };

  // src/client/locales/zh.json
  var zh_default = {
    panelTitle: "\u95EA\u5361",
    openSettings: "\u6253\u5F00\u63D2\u4EF6\u8BBE\u7F6E",
    settingsUnavailable: "\u5728\u6B64\u5B89\u88C5\u4E2D\u627E\u4E0D\u5230\u63D2\u4EF6\u9875\u9762\u3002\u8BF7\u5728\u4FA7\u8FB9\u680F\u6253\u5F00\u201C\u63D2\u4EF6\u201D\u5E76\u9009\u62E9\u201C\u95EA\u5361\u201D\u3002",
    examReview: "\u5165\u5B66\u8003\u8BD5\u9519\u9898\u590D\u4E60",
    examInDays: "\u8DDD\u79BB\u8003\u8BD5\u8FD8\u6709{days}",
    examToday: "\u8003\u8BD5\u5C31\u5728\u4ECA\u5929",
    examPassed: "\u8003\u8BD5\u5DF2\u8FC7\u53BB{days}",
    dayOne: "\u5929",
    dayMany: "\u5929",
    savedDisk: "\u5DF2\u4FDD\u5B58\u5230\u78C1\u76D8",
    savedBrowser: "\u5DF2\u4FDD\u5B58\u5230\u6D4F\u89C8\u5668",
    savedSession: "\u4EC5\u672C\u6B21\u4F1A\u8BDD",
    savedChecking: "\u6B63\u5728\u68C0\u67E5\u4FDD\u5B58\u4F4D\u7F6E",
    savedTitleDisk: "\u8FDB\u5EA6\u4FDD\u5B58\u5728\u7535\u8111\u4E0A\u7684\u6587\u4EF6\u4E2D\uFF0C\u6E05\u9664\u6D4F\u89C8\u5668\u6570\u636E\u540E\u4ECD\u4F1A\u4FDD\u7559\u3002",
    savedTitleBrowser: "\u8FDB\u5EA6\u4FDD\u5B58\u5728\u6D4F\u89C8\u5668\u4E2D\u3002\u6E05\u9664\u7F51\u7AD9\u6570\u636E\u540E\u4F1A\u4E22\u5931\u3002\u8BF7\u4F7F\u7528\u201C\u5BFC\u51FA\u8FDB\u5EA6\u201D\u4FDD\u5B58\u4E00\u4EFD\u3002",
    savedTitleSession: "\u6D4F\u89C8\u5668\u62D2\u7EDD\u4FDD\u5B58\u672C\u5730\u526F\u672C\uFF0C\u78C1\u76D8\u4E5F\u672A\u54CD\u5E94\u3002\u5173\u95ED\u6807\u7B7E\u9875\u540E\u672C\u6B21\u4F1A\u8BDD\u7684\u8FDB\u5EA6\u4F1A\u4E22\u5931\u3002\u8BF7\u7ACB\u5373\u4F7F\u7528\u201C\u5BFC\u51FA\u8FDB\u5EA6\u201D\u3002",
    versionLabel: "v{version}",
    simRunning: "\u6A21\u62DF\u8003\u8BD5\u8FDB\u884C\u4E2D \xB7 \u7B2C{current}\u9898\uFF0C\u5171{total}\u9898",
    simFinishedSuffix: " \xB7 \u5DF2\u5B8C\u6210",
    summaryFinished: "\u4ECA\u5929\u5DF2\u5B8C\u6210",
    reviewedOne: "\u5DF2\u590D\u4E60{count}\u5F20",
    reviewedMany: "\u5DF2\u590D\u4E60{count}\u5F20",
    summaryQueue: "\u4ECA\u65E5\u5F85\u590D\u4E60{inQueue}/{pending} \xB7 \u4E0A\u9650{limit}",
    doneOne: "\u5DF2\u5B8C\u6210{count}\u5F20",
    doneMany: "\u5DF2\u5B8C\u6210{count}\u5F20",
    summaryCap: "\u5DF2\u8FBE\u6BCF\u65E5\u4E0A\u9650{limit} \xB7 {pending}\u5F20\u7559\u5F85\u4EE5\u540E",
    cardOne: "{count}\u5F20\u5361\u7247",
    cardMany: "{count}\u5F20\u5361\u7247",
    hitOne: "{count}\u6B21\u7B54\u5BF9",
    hitMany: "{count}\u6B21\u7B54\u5BF9",
    missOne: "{count}\u6B21\u7B54\u9519",
    missMany: "{count}\u6B21\u7B54\u9519",
    wordCardOne: "\u5F20\u5361\u7247",
    wordCardMany: "\u5F20\u5361\u7247",
    wordHitOne: "\u6B21\u7B54\u5BF9",
    wordHitMany: "\u6B21\u7B54\u5BF9",
    wordMissOne: "\u6B21\u7B54\u9519",
    wordMissMany: "\u6B21\u7B54\u9519",
    sequenceDaysOne: "\u8FDE\u7EED{count}\u5929",
    sequenceDaysMany: "\u8FDE\u7EED{count}\u5929",
    noSequence: "\u6682\u65E0\u8FDE\u7EED\u8BB0\u5F55",
    reviewOne: "{count}\u6B21\u590D\u4E60",
    reviewMany: "{count}\u6B21\u590D\u4E60",
    constanciaAria: "\u6700\u8FD1{days}\u5929\uFF1A{reviews}\uFF0C{sequence}\u3002",
    constanciaTitle: "\u575A\u6301\u8BB0\u5F55 \xB7 \u8FD1{days}\u5929{reviews}",
    constanciaWindowTitle: "\u663E\u793A\u6700\u8FD1{days}\u5929",
    constanciaNoHistory: "\u6807\u8BB0\u4ECE\u672C\u7248\u672C\u7684\u7B2C\u4E00\u6B21\u590D\u4E60\u5F00\u59CB\u3002",
    constanciaDayTitle: "{date}\uFF1A{reviews}",
    evolutionWeek: "\u672C\u5468\uFF1A+{hits} {hitWord}\uFF0C+{misses} {missWord}",
    evolutionLastWeek: " \xB7 \u4E0A\u5468\uFF1A+{hits}\u548C+{misses}",
    rumoTitleDays: "\u51B2\u523A\u8003\u8BD5 \xB7 \u8FD8\u6709{days}",
    rumoTitleToday: "\u51B2\u523A\u8003\u8BD5 \xB7 \u4ECA\u5929",
    rumoTitlePassed: "\u51B2\u523A\u8003\u8BD5 \xB7 \u8003\u8BD5\u5DF2\u8FC7\u53BB{days}",
    rumoNoPending: "\u6CA1\u6709\u5F85\u590D\u4E60\u7684\u5361\u7247\u3002\u53EF\u4EE5\u7528\u4ECA\u5929\u63D0\u524D\u590D\u4E60\u6216\u505A\u4E00\u6B21\u6A21\u62DF\u8003\u8BD5\u3002",
    rumoPendingOne: "\u5F85\u590D\u4E60{count}\u5F20\u5361\u7247",
    rumoPendingMany: "\u5F85\u590D\u4E60{count}\u5F20\u5361\u7247",
    rumoPace: " \xB7 \u6BCF\u5929{rate}\u5F20\u5373\u53EF\u5728\u8003\u524D\u6E05\u7A7A",
    rumoLoadTitle: "\u672A\u67657\u5929\u7684\u590D\u4E60\u91CF",
    rumoLoadAria: "\u672A\u6765\u4E03\u5929\u590D\u4E60\u91CF\uFF1A{list}\u3002",
    dayCardsTitle: "{date}\uFF1A{count}{cardWord}",
    rumoNone: "\u672A\u6765\u4E03\u5929\u6CA1\u6709\u5B89\u6392\u590D\u4E60\u3002",
    resultCorrect: "\u7B54\u5BF9\u4E86\u3002\u4E0B\u6B21\u590D\u4E60\uFF1A{date}\u3002",
    resultWrongCause: "\u7B54\u9519\u539F\u56E0\uFF1A{cause}\u3002\u4E0B\u6B21\u590D\u4E60\uFF1A{date}\u3002",
    resultWrong: "\u7B54\u9519\u4E86\u3002\u4E0B\u6B21\u590D\u4E60\uFF1A{date}\u3002",
    noticeWrongNoCause: "\u7B54\u9519\u4E86\uFF0C\u672A\u6807\u8BB0\u539F\u56E0\u3002\u4E0B\u6B21\u590D\u4E60\uFF1A{date}\u3002",
    resultPendingVariation: "\u5DF2\u6709\u5F85\u5B8C\u6210\u7684\u53D8\u5F0F\uFF1A{number}\u3002",
    btnReviewVariationNow: "\u7ACB\u5373\u590D\u4E60\u53D8\u5F0F",
    btnGenerateVariation: "\u751F\u6210\u65B0\u53D8\u5F0F",
    btnOpeningConversation: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u2026",
    btnUnlockChat: "\u5728\u5BF9\u8BDD\u4E2D\u7B54\u7591",
    btnClose: "\u5173\u95ED",
    btnCancel: "\u53D6\u6D88",
    btnRetry: "\u91CD\u8BD5",
    causeConceptLabel: "\u77E5\u8BC6\u7F3A\u53E3",
    causeCountLabel: "\u8BA1\u7B97\u5931\u8BEF",
    causeReadingLabel: "\u5BA1\u9898\u5931\u8BEF",
    causeConceptTitle: "\u77E5\u8BC6\u7F3A\u53E3\uFF1A\u4E0D\u638C\u63E1\u8BE5\u5185\u5BB9",
    causeCountTitle: "\u8BA1\u7B97\u6216\u5206\u5FC3\uFF1A\u4F1A\u505A\u4F46\u7B97\u9519",
    causeReadingTitle: "\u5BA1\u9898\uFF1A\u7406\u89E3\u9519\u4E86\u9898\u76EE\u8981\u6C42",
    causeConceptShort: "\u77E5\u8BC6\u7F3A\u53E3",
    causeCountShort: "\u8BA1\u7B97",
    causeReadingShort: "\u5BA1\u9898",
    causeConceptPlural: "\u77E5\u8BC6\u7F3A\u53E3",
    causeCountPlural: "\u8BA1\u7B97\u5931\u8BEF",
    causeReadingPlural: "\u5BA1\u9898\u5931\u8BEF",
    causeGuessLabel: "\u8499\u5BF9",
    causeGuessTitle: "\u8499\u7684\uFF1A\u4E0D\u4F1A\u5374\u7B54\u5BF9\uFF0C\u6309\u9519\u8BEF\u8BA1",
    causeGuessShort: "\u8499",
    causeGuessPlural: "\u8499\u7684",
    levelAria: "\u7B49\u7EA7{level}/{max}",
    sealMastered: "\u5DF2\u638C\u63E1",
    sealAttention: "\u9700\u5173\u6CE8",
    sealNoCard: "\u65E0\u5361\u7247",
    cardArchivedSuffix: " \xB7 \u5DF2\u5F52\u6863",
    cardInQueueSuffix: " \xB7 \u5728\u4ECA\u65E5\u961F\u5217",
    btnEdit: "\u7F16\u8F91",
    btnRestore: "\u6062\u590D",
    btnArchive: "\u5F52\u6863",
    btnReviewNow: "\u7ACB\u5373\u590D\u4E60",
    btnReviewNowCaps: "\u7ACB\u5373\u590D\u4E60",
    nextReview: "\u4E0B\u6B21 {date}",
    noReview: "\u672A\u5B89\u6392\u590D\u4E60",
    streakSuffix: " \xB7 \u8FDE\u7EED\u7B54\u9519{count}\u6B21",
    formLabelStatement: "\u5B8C\u6574\u9898\u76EE",
    formPlaceholderStatement: "\u60C5\u5883\u3001\u6570\u636E\u548C\u6240\u6C42\u3002\u4E4B\u540E\u6253\u5F00\u5361\u7247\u7684\u4EBA\u4E0D\u4F1A\u624B\u8FB9\u6709\u8BD5\u5377\u3002",
    formLabelResolution: "\u5F85\u6838\u5BF9\u7684\u89E3\u6790",
    formPlaceholderResolution: "\u601D\u8DEF\u548C\u7B54\u6848\u3002",
    formLabelHint: "\u63D0\u793A\uFF08\u53EF\u9009\uFF09",
    formPlaceholderHint: "\u7B80\u77ED\u7684\u63D0\u793A\uFF0C\u4E0D\u7ED9\u51FA\u7B54\u6848\u3002",
    formLabelHint2: "\u63D0\u793A2\uFF08\u53EF\u9009\uFF09",
    formPlaceholderHint2: "\u7B2C\u4E00\u6B65\u6216\u516C\u5F0F\u3002",
    formAlternativesTitle: "\u9009\u9879\uFF08\u9009\u62E9\u6B63\u786E\u7684\u4E00\u9879\uFF09",
    formAlternativeLabel: "\u9009\u9879 {letter}",
    formAlternativeCorrect: "\u5C06\u9009\u9879 {letter} \u6807\u8BB0\u4E3A\u6B63\u786E",
    formAlternativeAdd: "\u6DFB\u52A0\u9009\u9879",
    formAlternativeRemove: "\u5220\u9664\u9009\u9879 {letter}",
    formLabelSubject: "\u79D1\u76EE",
    formPlaceholderSubject: "\u4F8B\uFF1A\u6570\u5B66",
    formLabelTopic: "\u4E3B\u9898",
    formPlaceholderTopic: "\u4F8B\uFF1A\u767E\u5206\u6BD4",
    formLabelTag: "\u4E3B\u9898\u6807\u7B7E",
    formPlaceholderTag: "\u4F8B\uFF1A\u6709\u673A\u5316\u5B66 - \u5171\u4EF7\u952E",
    formTitleNew: "\u65B0\u589E\u9519\u9898",
    btnSaveDifficulty: "\u4FDD\u5B58\u9519\u9898",
    btnSaveEdit: "\u4FDD\u5B58\u4FEE\u6539",
    imageOptional: "\u56FE\u7247\uFF08\u53EF\u9009\uFF09",
    imageRemove: "\u79FB\u9664\u56FE\u7247",
    imageChoose: "\u9009\u62E9\u56FE\u7247",
    imageSending: "\u6B63\u5728\u4E0A\u4F20\u2026",
    imagePasteHint: "\u6216\u5728\u8868\u5355\u4E2D\u7C98\u8D34\u56FE\u7247",
    imageMissing: "\u78C1\u76D8\u4E0A\u627E\u4E0D\u5230\u8FD9\u5F20\u5361\u7247\u7684\u56FE\u7247\u3002",
    imageAltFallback: "\u5361\u7247\u56FE\u7247",
    ariaNewThemeName: "\u4E3B\u9898\u65B0\u540D\u79F0",
    btnSaveThemeName: "\u4FDD\u5B58\u540D\u79F0",
    btnCloseCards: "\u6536\u8D77\u5361\u7247",
    btnCardsCount: "\u5361\u7247\uFF08{count}\uFF09",
    btnEditThemeName: "\u91CD\u547D\u540D\u4E3B\u9898",
    btnMerge: "\u5408\u5E76",
    btnTrainTheme: "\u7EC3\u4E60\u4E3B\u9898",
    mergeInto: "\u5408\u5E76\u5230",
    mergeTargetAria: "\u76EE\u6807\u4E3B\u9898",
    chooseTheme: "\u9009\u62E9\u4E3B\u9898",
    btnMergeAction: "\u5408\u5E76",
    searchOptions: "\u641C\u7D22\u9009\u9879",
    noMatches: "\u6CA1\u6709\u5339\u914D\u7684\u9009\u9879",
    clearSearch: "\u6E05\u9664\u641C\u7D22",
    levelOf: "{level}/{max}",
    dueToday: "\u4ECA\u65E5\u5230\u671F{count}\u5F20",
    motivos: "\u539F\u56E0\uFF1A{list}",
    lastWeekLine: "\u4E0A\u5468\uFF1A+{hits}\u6B21\u7B54\u5BF9\uFF0C+{misses}\u6B21\u7B54\u9519",
    themeEmpty: "\u8BE5\u4E3B\u9898\u8FD8\u6CA1\u6709\u5361\u7247\u3002",
    activeOne: "{count}\u5F20\u542F\u7528",
    activeMany: "{count}\u5F20\u542F\u7528",
    archivedOne: "{count}\u5F20\u5DF2\u5F52\u6863",
    archivedMany: "{count}\u5F20\u5DF2\u5F52\u6863",
    btnHideArchived: "\u9690\u85CF\u5DF2\u5F52\u6863",
    btnShowArchived: "\u67E5\u770B\u5DF2\u5F52\u6863\uFF08{count}\uFF09",
    themesSummaryEmpty: "\u8FD8\u6CA1\u6709\u4E3B\u9898",
    themesSummaryNoAttention: "\u6CA1\u6709\u9700\u5173\u6CE8\u7684\u4E3B\u9898",
    themesSummaryAttention: "{count}\u4E2A\u4E3B\u9898\u9700\u5173\u6CE8",
    worstMateriaSuffix: " \xB7 \u6700\u5F31\uFF1A{materia} {percent}%",
    diagnosisTitle: "\u6309\u79D1\u76EE\u8BCA\u65AD",
    diagnosisFilterTitle: "\u7B5B\u9009{materia}\u4E3B\u9898",
    noData: "\u6682\u65E0\u6570\u636E",
    filterAll: "\u5168\u90E8",
    filterAttention: "\u9700\u5173\u6CE8",
    filterDueToday: "\u4ECA\u65E5\u5230\u671F",
    filterMastered: "\u5DF2\u638C\u63E1",
    filterEmpacotados: "\u5361\u58F3",
    filterAllSubjects: "\u6240\u6709\u79D1\u76EE",
    searchPlaceholder: "\u641C\u7D22\u4E3B\u9898\u3001\u79D1\u76EE\u6216\u9898\u76EE",
    searchAria: "\u641C\u7D22\u4E3B\u9898",
    btnClearSearch: "\u6E05\u9664\u641C\u7D22",
    themesCount: "{shown}/{total}\u4E2A\u4E3B\u9898",
    activeFiltersSuffix: " \xB7 \u5DF2\u7B5B\u9009",
    themesDetails: "\u4E3B\u9898\uFF08{count}\uFF09\xB7 {summary}",
    causesSummary: "\u9519\u8BEF\u539F\u56E0\uFF1A{list}\u3002\u5305\u542B\u901A\u8FC7\u5BF9\u8BDD\u767B\u8BB0\u7684\u9898\u76EE\u8BCA\u65AD\u3002",
    themesEmpty: "\u6BCF\u9053\u9898\u7684\u6807\u7B7E\u4F1A\u5728\u9996\u6B21\u590D\u4E60\u6216\u5411\u4EE3\u7406\u62A5\u544A\u7ED3\u679C\u540E\u663E\u793A\u5728\u8FD9\u91CC\u3002",
    noFilteredThemes: "\u6CA1\u6709\u7B26\u5408\u8FD9\u4E9B\u7B5B\u9009\u6761\u4EF6\u7684\u4E3B\u9898\u3002",
    btnClearFilters: "\u6E05\u9664\u7B5B\u9009",
    btnShowLessThemes: "\u6536\u8D77\u4E3B\u9898",
    btnShowAllThemes: "\u67E5\u770B\u5168\u90E8\u4E3B\u9898\uFF08{count}\uFF09",
    dailyCapTitle: "\u5DF2\u8FBE\u6BCF\u65E5\u4E0A\u9650\u3002",
    dailyCapBodyOne: "\u4ECA\u5929\u5DF2\u590D\u4E60{done}\u6B21\uFF0C\u4E0A\u9650\u4E3A{limit}\u3002{pending}\u5F20\u903E\u671F\u5361\u7247\u7559\u5230\u4EE5\u540E\u3002",
    dailyCapBodyMany: "\u4ECA\u5929\u5DF2\u590D\u4E60{done}\u6B21\uFF0C\u4E0A\u9650\u4E3A{limit}\u3002{pending}\u5F20\u903E\u671F\u5361\u7247\u7559\u5230\u4EE5\u540E\u3002",
    dailyCapNote: "\u8D85\u51FA\u90E8\u5206\u4E0D\u4F1A\u6539\u671F\uFF1A\u5B83\u4EEC\u4ECD\u7B97\u903E\u671F\uFF0C\u660E\u5929\u4F1A\u6392\u5728\u65B0\u5361\u7247\u4E4B\u524D\u3002",
    btnReleaseMore: "\u4ECA\u5929\u518D\u91CA\u653E{step}\u6B21",
    noticeMoreReviews: "\u4ECA\u5929\u989D\u5916\u91CA\u653E{step}\u6B21\u590D\u4E60\u3002",
    allDoneTitle: "\u4ECA\u5929\u5168\u90E8\u5B8C\u6210\u3002",
    nextReviewLine: "\u4E0B\u6B21\u590D\u4E60\uFF1A{date}\uFF0C{materia} \xB7 {tema}",
    noReviewScheduled: "\u6CA1\u6709\u5B89\u6392\u7684\u590D\u4E60\u3002",
    allDoneHint: "\u53EF\u4EE5\u628A\u4E0B\u6B21\u590D\u4E60\u63D0\u524D\u5230\u4ECA\u5929\uFF0C\u6216\u76F4\u63A5\u505A\u5C0F\u6D4B\u9A8C\uFF0C\u65E0\u9700\u6EDA\u52A8\u5230\u5E95\u90E8\u3002",
    btnAdvanceOne: "\u63D0\u524D1\u6B21\u590D\u4E60",
    btnOpenMiniTest: "\u6253\u5F00\u5C0F\u6D4B\u9A8C",
    hintLabel1: "\u63D0\u793A1",
    hintLabelSingle: "\u63D0\u793A",
    hintLabel2: "\u63D0\u793A2\uFF0C\u66F4\u63A5\u8FD1\u7B2C\u4E00\u6B65",
    hintLabel2Single: "\u63D0\u793A\uFF0C\u66F4\u63A5\u8FD1\u7B2C\u4E00\u6B65",
    btnShowHintsPlural: "\u67E5\u770B\u63D0\u793A",
    btnShowHintsSingle: "\u67E5\u770B\u63D0\u793A",
    leechWarnTitle: "\u5361\u58F3\u5361\u7247\uFF1A\u8FDE\u7EED\u7B54\u9519{count}\u6B21",
    leechWarnBody: "\u53EF\u80FD\u8FD9\u9053\u9898\u4E00\u6B21\u95EE\u5F97\u592A\u591A\u3002\u628A\u5B83\u62C6\u6210\u66F4\u5C0F\u7684\u95EE\u9898\uFF0C\u6216\u5148\u590D\u4E60\u57FA\u7840\u6982\u5FF5\u518D\u8BD5\u3002",
    btnCreateSmallCard: "\u521B\u5EFA\u66F4\u5C0F\u7684\u5361\u7247",
    lastTimeWrote: "\u4E0A\u6B21\u4F60\u5199\u9053",
    explanationLabel: "\u6211\u7684\u89E3\u9898\u8FC7\u7A0B\uFF08\u53EF\u9009\uFF0C\u4E0B\u6B21\u590D\u4E60\u65F6\u663E\u793A\uFF09",
    explanationPlaceholder: "\u7528\u4E00\u53E5\u8BDD\u5199\u4E0B\u4F60\u7684\u601D\u8DEF\uFF0C\u6216\u5361\u4F4F\u7684\u5730\u65B9\u3002",
    btnCorrect: "\u7B54\u5BF9\u4E86",
    btnAskHelp: "\u8BF7\u6C42\u5E2E\u52A9",
    btnSnooze: "\u63A8\u8FDF\u5230\u660E\u5929",
    wrongFor: "\u7B54\u9519\u539F\u56E0\uFF1A",
    btnShowAnswer: "\u663E\u793A\u7B54\u6848",
    btnShowGapOne: "\u663E\u793A\u586B\u7A7A",
    btnShowGapMany: "\u663E\u793A\u586B\u7A7A",
    chatBadge: " \xB7 \u6765\u81EA\u5BF9\u8BDD",
    originalCauseSuffix: " \xB7 \u539F\u59CB\u539F\u56E0\uFF1A{cause}",
    variationOf: " \xB7 {number}\u7684\u53D8\u5F0F",
    variationsListPrefix: "\u8FD9\u5F20\u5361\u7247\u7684\u53D8\u5F0F\uFF1A",
    variationPendingSuffix: "\uFF08\u5F85\u5B8C\u6210\uFF09",
    variationAnsweredSuffix: "\uFF08\u5DF2\u4F5C\u7B54\uFF09",
    writeOnPaper: "\u5728\u7EB8\u4E0A\u5199\u51FA\uFF1A",
    btnNewDifficulty: "\u6DFB\u52A0\u9519\u9898",
    btnCloseForm: "\u5173\u95ED\u8868\u5355",
    btnMiniTest: "\u5C0F\u6D4B\u9A8C",
    btnCloseMiniTest: "\u5173\u95ED\u5C0F\u6D4B\u9A8C",
    btnUndoLast: "\u64A4\u9500\u4E0A\u6B21\u4F5C\u7B54",
    btnOpenBoard: "\u6253\u5F00\u753B\u677F",
    btnCloseBoard: "\u5173\u95ED\u753B\u677F",
    boardTitle: "\u7B14\u8BB0\u753B\u677F",
    boardHint: "\u7528\u624B\u6307\u4E66\u5199\u3002\u53D6\u6D88\u52FE\u9009\u4E66\u5199\u4EE5\u6EDA\u52A8\u5E76\u5230\u8FBE\u66F4\u591A\u7A7A\u95F4\u3002",
    boardCanvasLabel: "\u7528\u624B\u6307\u4E66\u5199\u7684\u753B\u677F\u533A\u57DF",
    boardCanvasMoveLabel: "\u753B\u677F\u533A\u57DF\uFF0C\u53EF\u62D6\u52A8\u4EE5\u6EDA\u52A8\u5230\u66F4\u591A\u7A7A\u95F4",
    boardScrollLabel: "\u753B\u677F\u6EDA\u52A8\u533A\u57DF",
    boardClearOnQuestionChange: "\u5207\u6362\u9898\u76EE\u65F6\u6E05\u9664",
    boardColorGroup: "\u753B\u7B14\u989C\u8272",
    boardColorInk: "\u58A8\u8272",
    boardColorBlue: "\u84DD\u8272",
    boardColorRed: "\u7EA2\u8272",
    boardColorGreen: "\u7EFF\u8272",
    boardToolWrite: "\u4E66\u5199",
    boardMinimize: "\u6700\u5C0F\u5316",
    boardFixedPrompt: "\u56FA\u5B9A\u9898\u5E72",
    boardPromptLimitHeight: "\u9650\u5236\u9AD8\u5EA6",
    boardPromptShowAll: "\u5168\u90E8\u663E\u793A",
    boardFixedPromptRegion: "\u9898\u76EE\u9898\u5E72,\u9AD8\u5EA6\u53D7\u9650",
    btnGuessed: "\u8FD9\u662F\u8499\u7684",
    customSimGuessedNotice: "\u56E0\u731C\u6D4B\u800C\u6309\u9519\u8BEF\u8BA1\u3002",
    customSimAnswerGuessed: "\u8499\u5BF9\uFF0C\u6309\u9519\u8BEF\u8BA1\uFF08\u6B63\u786E\u7B54\u6848\uFF1A{right}\uFF09",
    btnBoardUndo: "\u64A4\u9500",
    btnBoardClear: "\u6E05\u7A7A\u753B\u677F",
    boardUnsupported: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u5728\u753B\u677F\u4E0A\u7ED8\u56FE\u3002",
    boardOcrTitle: "\u8BC6\u522B\u6587\u672C",
    boardOcrPlaceholder: "\u8F6C\u6362\u540E\u7684\u6587\u672C\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002\u4F7F\u7528\u524D\u53EF\u4EE5\u4FEE\u6B63\u3002",
    boardOcrConvert: "\u8F6C\u6362\u4E3A\u6587\u672C",
    boardOcrWorking: "\u6B63\u5728\u5C06\u60A8\u7684\u4E66\u5199\u8F6C\u6362\u4E3A\u6587\u672C...",
    boardOcrNoText: "\u672A\u8BC6\u522B\u5230\u6587\u5B57\u3002\u8BF7\u5199\u5927\u4E00\u70B9\u7684\u5370\u5237\u4F53\u5B57\u6BCD\u518D\u8BD5\u4E00\u6B21\u3002",
    boardOcrUnavailable: "\u6B64\u670D\u52A1\u5668\u4E0A\u81EA\u52A8\u8BC6\u522B\u4E0D\u53EF\u7528\u3002\u753B\u677F\u4ECD\u53EF\u6B63\u5E38\u4F7F\u7528\u3002",
    boardOcrTimeout: "\u8F6C\u6362\u8017\u65F6\u8FC7\u957F\u3002\u8BF7\u51CF\u5C11\u753B\u677F\u4E0A\u7684\u4E66\u5199\u540E\u91CD\u8BD5\u3002",
    boardOcrNetwork: "\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\u3002\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002",
    boardOcrInvalidImage: "\u4E66\u5199\u56FE\u50CF\u88AB\u62D2\u7EDD\u3002\u8BF7\u91CD\u65B0\u4E66\u5199\u540E\u518D\u8BD5\u4E00\u6B21\u8F6C\u6362\u3002",
    boardOcrFailed: "\u6682\u65F6\u65E0\u6CD5\u8F6C\u6362\u4E66\u5199\u3002\u8BF7\u91CD\u8BD5\u3002",
    boardOcrCopy: "\u590D\u5236\u6587\u672C",
    boardOcrCopied: "\u6587\u672C\u5DF2\u590D\u5236\u3002",
    boardOcrCopyFailed: "\u81EA\u52A8\u590D\u5236\u5931\u8D25\u3002\u8BF7\u9009\u4E2D\u6587\u672C\u624B\u52A8\u590D\u5236\u3002",
    boardOcrUseInExplanation: "\u7528\u4E8E\u89E3\u91CA",
    boardOcrTruncated: "\u6587\u672C\u5DF2\u6309\u89E3\u91CA\u5B57\u6570\u4E0A\u9650\u622A\u65AD\u3002\u8BF7\u5728\u89E3\u91CA\u5B57\u6BB5\u4E2D\u5220\u53BB\u591A\u4F59\u90E8\u5206\u3002",
    boardOcrNoExplanationField: "\u8BF7\u5148\u7FFB\u5F00\u5361\u7247\u7684\u89E3\u91CA\u5B57\u6BB5\uFF0C\u518D\u4F7F\u7528\u8F6C\u6362\u6587\u672C\u3002",
    boardOcrClearText: "\u6E05\u9664\u6587\u672C",
    extraCardsTitle: "\u989D\u5916\u9519\u9898\uFF08{count}\uFF09",
    originChat: "\u6765\u81EA\u5BF9\u8BDD",
    originManual: "\u624B\u52A8",
    badgeLeech: "\u5361\u58F3",
    btnRemove: "\u79FB\u9664",
    simTitle: "\u5C0F\u6D4B\u9A8C",
    simDescFree: "\u7528\u7D2F\u8BA1\u9519\u9898\u7EC4\u6210\u7684\u9650\u65F6\u7EC3\u4E60\u3002\u81EA\u7531\u7EC3\u4E60\u6A21\u5F0F\u4E0B\uFF0C\u7B54\u6848\u53EA\u7559\u5728\u603B\u7ED3\u4E2D\uFF0C\u4E0D\u5F71\u54CD\u590D\u4E60\u8BA1\u5212\u3002",
    simDescNormal: "\u7528\u7D2F\u8BA1\u9519\u9898\u7EC4\u6210\u7684\u9650\u65F6\u7EC3\u4E60\uFF0C\u6DF7\u5408\u591A\u4E2A\u79D1\u76EE\u3002\u4F5C\u7B54\u8BA1\u5165\u590D\u4E60\u3002",
    labelArea: "\u9886\u57DF",
    pillAll: "\u5168\u90E8",
    labelSubject: "\u79D1\u76EE",
    labelFocus: "\u91CD\u70B9",
    focusAllErrors: "\u6240\u6709\u9519\u9898",
    focusAttention: "\u4EC5\u9700\u5173\u6CE8",
    focusStuck: "\u4EC5\u5361\u58F3",
    treinoLivreLabel: "\u81EA\u7531\u7EC3\u4E60\uFF08\u4E0D\u5F71\u54CD\u590D\u4E60\u8BA1\u5212\uFF09",
    labelQuestions: "\u9898\u76EE\u6570\u91CF",
    labelTimePerItem: "\u6BCF\u9898\u65F6\u95F4",
    time2min: "2\u5206\u949F",
    time25min: "2.5\u5206\u949F",
    time3min: "3\u5206\u949F",
    btnStart: "\u5F00\u59CB",
    simProgress: "\u5C0F\u6D4B\u9A8C \xB7 \u7B2C{current}/{total}\u9898",
    btnMinimizeSim: "\u6700\u5C0F\u5316",
    btnRestoreSim: "\u6062\u590D\u6D4B\u9A8C",
    simFilterAttention: "\u4EC5\u9700\u5173\u6CE8",
    simFilterStuck: "\u4EC5\u5361\u58F3",
    simFilterFree: "\u81EA\u7531\u7EC3\u4E60",
    simFinishedTitle: "\u6D4B\u9A8C\u5B8C\u6210",
    simFreeWarning: "\u81EA\u7531\u7EC3\u4E60\u6A21\u5F0F\uFF1A\u672A\u5199\u5165\u590D\u4E60\u8BA1\u5212\u548C\u4E3B\u9898\u5F97\u5206\u3002",
    simSkippedOne: "\u8DF3\u8FC7{count}\u9898",
    simSkippedMany: "\u8DF3\u8FC7{count}\u9898",
    simNotReached: "\u672A\u7B54{count}\u9898",
    simTotalTime: "\u603B\u8BA1{time}",
    simAverageTime: "\u5E73\u5747\u6BCF\u9898{time}",
    simPerSubject: "{materia}\uFF1A\u7B54\u5BF9{hits} \xB7 \u7B54\u9519{misses} \xB7 \u8DF3\u8FC7{skipped}",
    simAnswerCorrect: "\u7B54\u5BF9",
    simAnswerWrong: "\u7B54\u9519",
    simAnswerWrongCause: "\u7B54\u9519\uFF08{cause}\uFF09",
    simAnswerSkipped: "\u8DF3\u8FC7",
    simAnswerNotReached: "\u672A\u7B54",
    simTimeUp: " \xB7 \u65F6\u95F4\u5230",
    simItemFallback: "\u9898\u76EE",
    btnNewSim: "\u65B0\u6D4B\u9A8C",
    btnShowSummary: "\u67E5\u770B\u603B\u7ED3",
    btnNextQuestion: "\u4E0B\u4E00\u9898",
    btnSkip: "\u8DF3\u8FC7",
    simHowWasIt: "\u7ED3\u679C\u5982\u4F55\uFF1F",
    simRemovedCard: "\u8FD9\u5F20\u5361\u7247\u5728\u6D4B\u9A8C\u671F\u95F4\u5DF2\u4ECE\u5217\u8868\u79FB\u9664\u3002\u8DF3\u8FC7\u4EE5\u7EE7\u7EED\u3002",
    areaExatas: "\u7406\u79D1",
    areaHumanas: "\u6587\u79D1",
    areaLinguagens: "\u8BED\u8A00",
    areaBiologicas: "\u751F\u7269",
    areaOutras: "\u5176\u4ED6",
    modeOn: "\u5BF9\u8BDD\u63D0\u4EA4\u5DF2\u5F00\u542F\u3002\u53EF\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u8C03\u6574\u3002",
    modeOff: "\u5BF9\u8BDD\u63D0\u4EA4\u5DF2\u5173\u95ED\u3002\u53EF\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u8C03\u6574\u3002",
    modeChecking: "\u6B63\u5728\u68C0\u67E5\u670D\u52A1\u5668\u4E0A\u7684\u5BF9\u8BDD\u63D0\u4EA4\u8BBE\u7F6E\u2026",
    reviewsPerDay: "\u6BCF\u5929\u590D\u4E60\u4E0A\u9650",
    dailyLimitTitle: "\u6BCF\u5929\u6700\u591A\u663E\u793A{count}\u6B21\u590D\u4E60",
    dailyLimitNote: "\u8D85\u51FA\u4E0A\u9650\u7684\u5185\u5BB9\u4F1A\u7559\u5230\u4EE5\u540E\uFF0C\u800C\u4E0D\u4F1A\u53D8\u6210\u4E00\u5835\u5361\u7247\u5899\u3002",
    noticeDailyLimit: "\u6BCF\u65E5\u4E0A\u9650\u8BBE\u4E3A{count}\u6B21\u590D\u4E60\u3002",
    errorDailyLimit: "\u65E0\u6CD5\u5C06\u4E0A\u9650\u4FDD\u5B58\u5230\u670D\u52A1\u5668\uFF0C\u6570\u503C\u672A\u66F4\u6539\u3002",
    sourcesTitle: "\u53C2\u8003\u6765\u6E90",
    domainOne: "{count}\u4E2A\u57DF\u540D",
    domainMany: "{count}\u4E2A\u57DF\u540D",
    sourcesLoading: "\u6B63\u5728\u4ECE\u670D\u52A1\u5668\u8BFB\u53D6\u53C2\u8003\u6765\u6E90\u2026",
    sourcesLockedEmpty: "\u6765\u6E90\u9650\u5236\u5DF2\u5F00\u542F\uFF0C\u4F46\u5217\u8868\u4E3A\u7A7A\uFF1A\u5728\u4F60\u6DFB\u52A0\u57DF\u540D\u4E4B\u524D\uFF0C\u4EE3\u7406\u4E0D\u4F1A\u5728\u6B64\u6587\u4EF6\u5939\u4E2D\u6253\u5F00\u4EFB\u4F55\u9875\u9762\u3002",
    sourcesLocked: "\u6765\u6E90\u9650\u5236\u5DF2\u5F00\u542F\uFF1A\u4EE3\u7406\u53EA\u80FD\u6253\u5F00\u8FD9\u4E9B\u57DF\u540D\u4E0B\u7684\u9875\u9762\u3002\u5176\u4F59\u4F1A\u88AB\u62E6\u622A\u5E76\u663E\u793A\u5728\u4E0B\u65B9\u3002",
    sourcesOff: "\u5DF2\u5173\u95ED\uFF1A\u4EE3\u7406\u53EF\u4EE5\u6253\u5F00\u4EFB\u4F55\u7F51\u7AD9\u3002\u4E0B\u65B9\u5217\u8868\u4ECD\u4F1A\u4FDD\u5B58\u3002",
    sourcesRequestsOn: "\u4EE3\u7406\u53EF\u5728\u5BF9\u8BDD\u4E2D\u8BF7\u6C42\u89E3\u9501\u7F51\u7AD9\uFF0C\u7ECF\u4F60\u6388\u6743\u540E\u653E\u884C\u3002",
    sourcesRequestsOff: "\u53EA\u6709\u9762\u677F\u53EF\u4EE5\u89E3\u9664\u57DF\u540D\u9650\u5236\uFF1A\u4EE3\u7406\u65E0\u6CD5\u6253\u5F00\u5217\u8868\u4E4B\u5916\u7684\u7F51\u7AD9\u3002",
    sourcesConfigNote: "\u53EF\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u5F00\u542F\u3001\u5173\u95ED\u5E76\u5141\u8BB8\u8BF7\u6C42\u3002",
    sourcesEmpty: "\u5217\u8868\u4E2D\u6CA1\u6709\u57DF\u540D\u3002",
    showDomains: "\u663E\u793A\u57DF\u540D",
    removeDomainTitle: "\u4ECE\u6765\u6E90\u4E2D\u79FB\u9664{domain}",
    domainInputPlaceholder: "google.com.br \u6216 https://google.com.br",
    domainInputAria: "\u8981\u6DFB\u52A0\u7684\u57DF\u540D",
    btnAdd: "\u6DFB\u52A0",
    sourcesHint: "\u5BF9\u5B50\u57DF\u540D\u540C\u6837\u751F\u6548\uFF1Agoogle.com.br \u4F1A\u653E\u884C www.google.com.br\u3002\u4E0D\u8981\u4F7F\u7528 br \u6216 com \u8FD9\u7C7B\u901A\u7528\u540E\u7F00\u3002",
    blockedTitle: "\u88AB\u62E6\u622A\u7684\u5C1D\u8BD5\uFF08{count}\uFF09",
    blockedHint: "\u4EE3\u7406\u5C1D\u8BD5\u6253\u5F00\u4F46\u88AB\u62E6\u622A\u7684\u57DF\u540D\u3002\u5982\u679C\u6765\u6E90\u5408\u9002\uFF0C\u53EF\u4EE5\u5C06\u5176\u653E\u884C\u3002",
    attemptOne: "{count}\u6B21\u5C1D\u8BD5",
    attemptMany: "{count}\u6B21\u5C1D\u8BD5",
    btnUnlock: "\u653E\u884C",
    btnRefresh: "\u5237\u65B0",
    btnClearList: "\u6E05\u7A7A\u5217\u8868",
    noticeSourceEmptyInput: "\u8BF7\u8F93\u5165\u8981\u6DFB\u52A0\u7684\u57DF\u540D\u3002",
    noticeSourceRejected: "\u57DF\u540D\u88AB\u62D2\u7EDD\u3002",
    noticeSourceAdded: "\u5DF2\u5C06\u57DF\u540D\u6DFB\u52A0\u5230\u53C2\u8003\u6765\u6E90\u3002",
    noticeSourceRemoveError: "\u65E0\u6CD5\u79FB\u9664\u57DF\u540D\u3002",
    noticeSourceRemoved: "\u5DF2\u4ECE\u53C2\u8003\u6765\u6E90\u79FB\u9664\u57DF\u540D\u3002",
    noticeSourceUnlockError: "\u65E0\u6CD5\u653E\u884C\u8BE5\u57DF\u540D\u3002",
    noticeSourceUnlocked: "\u5DF2\u653E\u884C\u57DF\u540D{host}\u3002",
    noticeBlockedCleared: "\u5DF2\u6E05\u7A7A\u88AB\u62E6\u622A\u7684\u5C1D\u8BD5\u5217\u8868\u3002",
    noticeBlockedClearError: "\u65E0\u6CD5\u6E05\u7A7A\u5C1D\u8BD5\u5217\u8868\u3002",
    serverNoResponse: "\u670D\u52A1\u5668\u672A\u54CD\u5E94",
    localModeTitle: "\u78C1\u76D8\u672A\u54CD\u5E94\uFF1A\u8FDB\u5EA6\u4EC5\u4FDD\u5B58\u5728\u6B64\u6D4F\u89C8\u5668\u4E2D\u3002",
    localModeNoSave: "\u4E0D\u4F1A\u4FDD\u5B58\u5230\u7535\u8111\uFF0C\u4E5F\u4E0D\u4F1A\u81EA\u52A8\u5907\u4EFD\u3002\u8FD9\u91CC\u4F5C\u7B54\u7684\u5185\u5BB9\u8981\u7B49\u4E3B\u673A\u6062\u590D\u540E\u624D\u4F1A\u540C\u6B65\u5230\u5176\u4ED6\u8BBE\u5907\u3002\u5982\u9700\u526F\u672C\uFF0C\u8BF7\u7ACB\u5373\u5BFC\u51FA\u8FDB\u5EA6\u3002",
    localModeNoLocal: "\u6B64\u5916\uFF0C\u6D4F\u89C8\u5668\u62D2\u7EDD\u4FDD\u5B58\u672C\u5730\u526F\u672C\u3002\u73B0\u5728\u4F5C\u7B54\u53EA\u4FDD\u5B58\u5728\u6B64\u6807\u7B7E\u9875\u5185\u5B58\u4E2D\uFF0C\u5173\u95ED\u5373\u4E22\u5931\u3002\u8BF7\u7ACB\u5373\u5BFC\u51FA\u8FDB\u5EA6\u3002",
    noticeChatVariationOpening: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u4EE5\u751F\u6210\u53D8\u5F0F\u2026",
    noticeChatHelpOpening: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u4EE5\u8BB2\u89E3\u9898\u76EE\u2026",
    noticeChatUnlockOpening: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u4EE5\u89E3\u7B54\u7591\u95EE\u2026",
    noticeChatVariationOpened: "\u5BF9\u8BDD\u5DF2\u6253\u5F00\u3002\u4EE3\u7406\u767B\u8BB0\u540E\uFF0C\u53D8\u5F0F\u4F1A\u8FDB\u5165\u9762\u677F\u3002",
    noticeChatHelpOpened: "\u5DF2\u6253\u5F00\u5BF9\u8BDD\u8BB2\u89E3\u9898\u76EE\u3002",
    noticeChatUnlockOpened: "\u5DF2\u6253\u5F00\u5BF9\u8BDD\u89E3\u7B54\u7591\u95EE\u3002",
    noticeChatOpenError: "\u65E0\u6CD5\u6253\u5F00\u5BF9\u8BDD\uFF1A{message}\u3002",
    noticeUnknownError: "\u672A\u77E5\u9519\u8BEF",
    noticeSnoozed: "\u5DF2\u63A8\u8FDF\u5230\u660E\u5929\u3002",
    noticeUndone: "\u5DF2\u64A4\u9500\u4E0A\u6B21\u4F5C\u7B54\u3002",
    noticeThemeRenamed: "\u4E3B\u9898\u5DF2\u91CD\u547D\u540D\u3002",
    noticeThemeExists: "\u5DF2\u5B58\u5728\u540C\u540D\u4E3B\u9898\u3002",
    noticeThemeEmpty: "\u4E3B\u9898\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A\u3002",
    noticeThemeRenameError: "\u65E0\u6CD5\u91CD\u547D\u540D\u4E3B\u9898\u3002",
    noticeEditRequired: "\u8BF7\u586B\u5199\u5361\u7247\u7684\u95EE\u9898\u548C\u89E3\u6790\u3002",
    noticeEditSaved: "\u5361\u7247\u5DF2\u7F16\u8F91\u3002\u8FDB\u5EA6\u548C\u590D\u4E60\u5B89\u6392\u4FDD\u6301\u4E0D\u53D8\u3002",
    noticeImageAttached: "\u56FE\u7247\u5DF2\u6DFB\u52A0\u3002",
    noticeImageAttachError: "\u65E0\u6CD5\u6DFB\u52A0\u56FE\u7247\uFF1A{message}\u3002",
    noticeCardArchived: "\u5361\u7247\u5DF2\u5F52\u6863\uFF0C\u4ECD\u4FDD\u7559\u5728\u4E3B\u9898\u5386\u53F2\u4E2D\u3002",
    noticeCardRestored: "\u5361\u7247\u5DF2\u6062\u590D\u5230\u961F\u5217\u3002",
    noticeAnsweredToday: "\u8FD9\u9053\u9898\u4ECA\u5929\u5DF2\u5728\u53E6\u4E00\u53F0\u8BBE\u5907\u4E0A\u4F5C\u7B54\u3002",
    noticeAlreadyInQueue: "\u8FD9\u9053\u9898\u5DF2\u5728\u4ECA\u65E5\u961F\u5217\u4E2D\u3002",
    noticeQuestionUnavailable: "\u8FD9\u9053\u9898\u5DF2\u4E0D\u53EF\u7528\u3002",
    noticeNoFutureReview: "\u6CA1\u6709\u4ECA\u5929\u672A\u4F5C\u7B54\u7684\u53EF\u63D0\u524D\u590D\u4E60\u9898\u76EE\u3002",
    noticeCardAlreadyInQueue: "\u8FD9\u5F20\u5361\u7247\u5DF2\u5728\u4ECA\u65E5\u961F\u5217\u4E2D\u3002",
    noticePulled: "\u5DF2\u63D0\u524D\u5230\u4ECA\u5929\uFF1A{materia} \xB7 {numero} \xB7 {tag}\u3002",
    noticeExtraSlot: "\u5DF2\u5728\u4E0A\u9650\u4E2D\u989D\u5916\u91CA\u653E\u4E00\u4E2A\u540D\u989D\u3002",
    noticeSimNoErrors: "\u8FD8\u6CA1\u6709\u7B54\u9519\u8FC7\u7684\u5361\u7247\u53EF\u7528\u6765\u751F\u6210\u6D4B\u9A8C\u3002",
    noticeSimNoFilter: "\u8BE5\u7B5B\u9009\u6761\u4EF6\u4E0B\u6CA1\u6709\u7B54\u9519\u8FC7\u7684\u5361\u7247\u3002",
    noticeSimStartedFewer: "\u672C\u6B21\u7EC3\u4E60\u5171{count}\u9898\uFF1A\u7D2F\u8BA1\u9519\u9898\u53EA\u6709\u8FD9\u4E48\u591A\u3002",
    noticeSimStarted: "\u6D4B\u9A8C\u5171{count}\u9898\uFF0C\u795D\u987A\u5229\u3002",
    noticeSimClosed: "\u6D4B\u9A8C\u5DF2\u7ED3\u675F\u3002",
    noticeTimeUp: "\u65F6\u95F4\u5230\u3002\u8BF7\u6807\u8BB0\u7ED3\u679C\u6216\u8DF3\u8FC7\u3002",
    noticeTooLarge: "\u8FDB\u5EA6\u8D85\u8FC7\u670D\u52A1\u5668\u7684 512 KB \u4E0A\u9650\uFF0C\u672C\u6B21\u4FDD\u5B58\u672A\u5199\u5165\u78C1\u76D8\u3002\u8BF7\u5BFC\u51FA\u8FDB\u5EA6\u5E76\u79FB\u9664\u5361\u7247\u6216\u56FE\u7247\u4EE5\u6062\u590D\u4FDD\u5B58\u3002",
    noticeNewChatCard: "\u5BF9\u8BDD\u53D1\u6765\u4E86\u4E00\u9053\u65B0\u9519\u9898\u3002",
    noticeThemeProgress: "\u5BF9\u8BDD\u66F4\u65B0\u4E86\u4E3B\u9898\u8FDB\u5EA6\u3002",
    noticeOtherDevice: "\u5DF2\u4ECE\u53E6\u4E00\u53F0\u8BBE\u5907\u66F4\u65B0\u3002",
    noticeMergeNoTarget: "\u8BF7\u9009\u62E9\u76EE\u6807\u4E3B\u9898\u3002",
    noticeMergeSame: "\u8BF7\u9009\u62E9\u53E6\u4E00\u4E2A\u4E3B\u9898\u8FDB\u884C\u5408\u5E76\u3002",
    noticeMergeError: "\u65E0\u6CD5\u5408\u5E76\u4E3B\u9898\u3002",
    noticeMerged: "\u4E3B\u9898\u5DF2\u5408\u5E76\u3002\u7B49\u7EA7\u3001\u7B54\u5BF9\u548C\u7B54\u9519\u6B21\u6570\u5DF2\u7D2F\u52A0\u3002",
    noticeSmallCard: "\u8BF7\u5C31\u540C\u4E00\u4E3B\u9898\u5199\u4E00\u9053\u66F4\u5C0F\u7684\u9898\u76EE\u3002",
    noticeAddRequired: "\u8BF7\u586B\u5199\u65B0\u9519\u9898\u7684\u95EE\u9898\u548C\u7B54\u6848\u3002",
    noticeAlternativesRequired: "\u8BF7\u81F3\u5C11\u586B\u5199\u4E24\u4E2A\u9009\u9879\u5E76\u9009\u62E9\u6B63\u786E\u7684\u4E00\u9879\u3002",
    noticeCardAdded: "\u9519\u9898\u5DF2\u6DFB\u52A0\uFF0C\u5DF2\u5728\u4ECA\u65E5\u961F\u5217\u4E2D\u3002",
    noticeCardRemoved: "\u9519\u9898\u5DF2\u79FB\u9664\u3002",
    removeCardTitle: "\u79FB\u9664\u9519\u9898\uFF1F",
    removeCardBody: "\u79FB\u9664\u6B64\u9519\u9898\u53CA\u5176\u8FDB\u5EA6\uFF1F",
    btnRemoveConfirm: "\u79FB\u9664",
    mergeModalTitle: "\u5408\u5E76\u4E3B\u9898\uFF1F",
    mergeModalBody: "\u5C06\u201C{from}\u201D\u5408\u5E76\u5230\u201C{to}\u201D\uFF1F\n\n\u7B49\u7EA7\u53D6\u52A0\u6743\u5E73\u5747\uFF0C\u7B54\u5BF9\u548C\u7B54\u9519\u6B21\u6570\u76F8\u52A0\uFF0C\u5361\u7247\u79FB\u5230\u76EE\u6807\u4E3B\u9898\u3002\u539F\u4E3B\u9898\u540D\u79F0\u4F1A\u6D88\u5931\u3002",
    importConfirmTitle: "\u66FF\u6362\u8FDB\u5EA6\uFF1F",
    importConfirmBody: "\u7528\u6587\u4EF6\u4E2D\u7684\u5361\u7247\u548C\u8FDB\u5EA6\u66FF\u6362\u5F53\u524D\u5185\u5BB9\uFF1F\u5907\u4EFD\u4E4B\u540E\u521B\u5EFA\u7684\u5361\u7247\u4F1A\u79FB\u51FA\u5217\u8868\u3002",
    btnImportConfirm: "\u5BFC\u5165",
    settingsTitle: "\u63D2\u4EF6\u8BBE\u7F6E",
    settingsSubtitle: "\u9002\u7528\u4E8E\u6574\u4E2A\u63D2\u4EF6\uFF0C\u4FEE\u6539\u540E\u7ACB\u5373\u4FDD\u5B58\u3002",
    settingsTabsLabel: "\u8BBE\u7F6E\u5206\u7C7B",
    tabGeneral: "\u5E38\u89C4",
    tabSources: "\u63D0\u4EA4\u4E0E\u6765\u6E90",
    tabBackup: "\u5907\u4EFD",
    settingsLoading: "\u6B63\u5728\u4ECE\u670D\u52A1\u5668\u8BFB\u53D6\u8BBE\u7F6E\u2026",
    errorBrowserSettings: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\uFF0C\u65E0\u6CD5\u5728\u6B64\u8BFB\u53D6\u6216\u4FDD\u5B58\u8BBE\u7F6E\u3002",
    errorLoadSettings: "\u65E0\u6CD5\u4ECE\u670D\u52A1\u5668\u8BFB\u53D6\u8BBE\u7F6E\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    errorBrowserSave: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\uFF0C\u8BBE\u7F6E\u672A\u66F4\u6539\u3002",
    errorSaveSettings: "\u65E0\u6CD5\u4FDD\u5B58\u8BBE\u7F6E\u3002",
    noticeSubmitOn: "\u5BF9\u8BDD\u63D0\u4EA4\u5DF2\u5F00\u542F\u3002",
    noticeSubmitOff: "\u5BF9\u8BDD\u63D0\u4EA4\u5DF2\u5173\u95ED\u3002",
    noticeSourcesOn: "\u6765\u6E90\u9650\u5236\u5DF2\u5F00\u542F\u3002",
    noticeSourcesOff: "\u6765\u6E90\u9650\u5236\u5DF2\u5173\u95ED\u3002",
    noticeRequestsOn: "\u5DF2\u5141\u8BB8\u89E3\u9501\u8BF7\u6C42\u3002",
    noticeRequestsOff: "\u5DF2\u5173\u95ED\u89E3\u9501\u8BF7\u6C42\u3002",
    settingSubmitLabel: "\u4ECE\u5BF9\u8BDD\u53D1\u9001\u9519\u9898\u548C\u7ED3\u679C",
    settingSubmitDescOn: "\u5DF2\u5F00\u542F\u3002\u6B64\u6587\u4EF6\u5939\u4E2D\u7684\u4EFB\u4F55\u5BF9\u8BDD\u90FD\u53EF\u4EE5\u53D1\u9001\u7B54\u9519\u7684\u9898\u76EE\u3001\u56F0\u96BE\u4E3B\u9898\u6216\u5728\u9762\u677F\u5916\u505A\u9898\u7684\u7ED3\u679C\u3002",
    settingSubmitDescOff: "\u5DF2\u5173\u95ED\u3002\u5BF9\u8BDD\u4E0D\u4F1A\u53D1\u9001\u4EFB\u4F55\u5185\u5BB9\uFF1B\u9762\u677F\u8868\u5355\u4ECD\u53EF\u6B63\u5E38\u4F7F\u7528\u3002",
    settingSourcesLabel: "\u4EC5\u4ECE\u5B66\u4E60\u6765\u6E90\u67E5\u8BE2",
    settingSourcesDescOn: "\u5728\u6B64\u6587\u4EF6\u5939\u7684\u5BF9\u8BDD\u4E2D\uFF0C\u4EE3\u7406\u53EA\u80FD\u6253\u5F00\u9762\u677F\u5217\u8868\u4E2D\u57DF\u540D\u7684\u9875\u9762\u3002\u5176\u4F59\u4F1A\u88AB\u62E6\u622A\u5E76\u51FA\u73B0\u5728\u5C1D\u8BD5\u8BB0\u5F55\u4E2D\u3002",
    settingSourcesDescOff: "\u5DF2\u5173\u95ED\uFF1A\u4EE3\u7406\u53EF\u4EE5\u6253\u5F00\u4EFB\u4F55\u7F51\u7AD9\u3002\u9762\u677F\u5217\u8868\u4ECD\u4F1A\u4FDD\u5B58\u3002",
    settingRequestsLabel: "\u5141\u8BB8\u4EE3\u7406\u8BF7\u6C42\u89E3\u9501\u7F51\u7AD9",
    settingRequestsDescOn: "\u5F53\u5408\u6CD5\u7684\u8BFB\u53D6\u88AB\u62E6\u622A\u65F6\uFF0C\u4EE3\u7406\u53EF\u4EE5\u5728\u5BF9\u8BDD\u4E2D\u8BF7\u6C42\u8BE5\u57DF\u540D\u3002\u8BF7\u6C42\u4F1A\u663E\u793A\u51FA\u6765\uFF0C\u7531\u4F60\u6388\u6743\u540E\u624D\u4F1A\u52A0\u5165\u5217\u8868\u3002",
    settingRequestsDescOff: "\u53EA\u6709\u9762\u677F\u53EF\u4EE5\u89E3\u9664\u57DF\u540D\u9650\u5236\u3002\u4EE3\u7406\u4ECD\u65E0\u6CD5\u6253\u5F00\u5217\u8868\u4E4B\u5916\u7684\u7F51\u7AD9\u3002",
    studyFolder: "\u5B66\u4E60\u6587\u4EF6\u5939",
    studyFolderDesc: "\u5728\u6B64\u6587\u4EF6\u5939\u4E2D\u6253\u5F00\u7684\u5BF9\u8BDD\u4F1A\u83B7\u5F97\u63D0\u4EA4\u5DE5\u5177\u548C\u6765\u6E90\u9650\u5236\uFF0C\u5E76\u5728\u4FA7\u8FB9\u680F\u4E2D\u5F52\u5165\u8BE5\u6587\u4EF6\u5939\u3002\u201C\u8BF7\u6C42\u5E2E\u52A9\u201D\u3001\u201C\u751F\u6210\u65B0\u53D8\u5F0F\u201D\u548C\u201C\u5728\u5BF9\u8BDD\u4E2D\u7B54\u7591\u201D\u6309\u94AE\u4E5F\u4F1A\u5728\u6B64\u6587\u4EF6\u5939\u4E2D\u6253\u5F00\u65B0\u5BF9\u8BDD\u3002\u5DF2\u6253\u5F00\u7684\u5BF9\u8BDD\u4FDD\u7559\u539F\u6709\u5DE5\u5177\uFF1B\u65B0\u6587\u4EF6\u5939\u9002\u7528\u4E8E\u4E4B\u540E\u6253\u5F00\u7684\u5BF9\u8BDD\u3002",
    studyFolderPlaceholder: "/\u5B66\u4E60\u6587\u4EF6\u5939\u8DEF\u5F84",
    btnChooseFolder: "\u9009\u62E9\u6587\u4EF6\u5939",
    btnSaveFolder: "\u4FDD\u5B58\u6587\u4EF6\u5939",
    studyFolderHelpEmpty: "\u672A\u8BBE\u7F6E\u6587\u4EF6\u5939\u65F6\uFF0C\u4EFB\u4F55\u5BF9\u8BDD\u90FD\u4E0D\u4F1A\u83B7\u5F97\u8FD9\u4E9B\u5DE5\u5177\uFF0C\u751F\u6210\u7684\u5BF9\u8BDD\u4F1A\u5F52\u5165\u201C\u65E0\u6587\u4EF6\u5939\u201D\u3002\u9762\u677F\u4ECD\u53EF\u6B63\u5E38\u4F7F\u7528\u3002",
    studyFolderHelp: "\u5C06\u5B57\u6BB5\u7559\u7A7A\u5E76\u4FDD\u5B58\uFF0C\u53EF\u5173\u95ED\u4E4B\u540E\u5BF9\u8BDD\u4E2D\u7684\u5DE5\u5177\u3002",
    noticeFolderCleared: "\u5DF2\u6E05\u9664\u5B66\u4E60\u6587\u4EF6\u5939\u3002",
    noticeFolderSaved: "\u5B66\u4E60\u6587\u4EF6\u5939\u5DF2\u4FDD\u5B58\u3002",
    noticePickerUnavailable: "\u6B64 DSH \u6CA1\u6709\u6587\u4EF6\u5939\u9009\u62E9\u5668\u3002\u8BF7\u5728\u5B57\u6BB5\u4E2D\u8F93\u5165\u8DEF\u5F84\u3002",
    noticeFolderPicked: "\u5DF2\u9009\u62E9\u6587\u4EF6\u5939\u3002\u70B9\u51FB\u201C\u4FDD\u5B58\u6587\u4EF6\u5939\u201D\u4EE5\u5E94\u7528\u3002",
    noticePickerError: "\u65E0\u6CD5\u6253\u5F00\u6587\u4EF6\u5939\u9009\u62E9\u5668\u3002\u8BF7\u5728\u5B57\u6BB5\u4E2D\u8F93\u5165\u8DEF\u5F84\u3002",
    examDateLabel: "\u8003\u8BD5\u65E5\u671F",
    examDateDesc: "\u8BBE\u7F6E\u65E5\u671F\u540E\uFF0C\u9762\u677F\u4F1A\u663E\u793A\u8DDD\u79BB\u8003\u8BD5\u7684\u5929\u6570\u4EE5\u53CA\u6E05\u7A7A\u5F85\u590D\u4E60\u5361\u7247\u6240\u9700\u7684\u901F\u5EA6\u3002\u7559\u7A7A\u5219\u9690\u85CF\u5012\u8BA1\u65F6\u3002",
    btnSaveDate: "\u4FDD\u5B58\u65E5\u671F",
    noticeDateCleared: "\u8003\u8BD5\u65E5\u671F\u5DF2\u6E05\u9664\u3002",
    noticeDateSaved: "\u8003\u8BD5\u65E5\u671F\u5DF2\u4FDD\u5B58\u3002",
    examNameLabel: "\u8003\u8BD5\u540D\u79F0",
    examNameDesc: "\u663E\u793A\u5728\u9762\u677F\u9876\u90E8\u3002\u7559\u7A7A\u5219\u53EA\u663E\u793A\u201Cvestibular\u201D\u3002",
    examNamePlaceholder: "\u4F8B\uFF1AFuvest",
    btnSaveName: "\u4FDD\u5B58\u540D\u79F0",
    noticeNameSaved: "\u8003\u8BD5\u540D\u79F0\u5DF2\u4FDD\u5B58\u3002",
    backupTitle: "\u8FDB\u5EA6\u5907\u4EFD",
    backupDesc: "\u5C06\u5361\u7247\u3001\u8FDB\u5EA6\u3001\u4E3B\u9898\u548C\u575A\u6301\u8BB0\u5F55\u5BFC\u51FA\u4E3A JSON \u6587\u4EF6\u3002\u5BFC\u5165\u4F1A\u7528\u6587\u4EF6\u4E2D\u7684\u5361\u7247\u548C\u8FDB\u5EA6\u66FF\u6362\u5F53\u524D\u5185\u5BB9\u3002",
    btnExportProgress: "\u5BFC\u51FA\u8FDB\u5EA6",
    btnExportCsv: "\u5BFC\u51FA\u5361\u7247\uFF08CSV\uFF09",
    btnImport: "\u5BFC\u5165",
    btnPreparing: "\u6B63\u5728\u51C6\u5907\u2026",
    btnBuilding: "\u6B63\u5728\u751F\u6210\u2026",
    btnImporting: "\u6B63\u5728\u5BFC\u5165\u2026",
    errorBrowserBackup: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\uFF0C\u65E0\u6CD5\u751F\u6210\u5907\u4EFD\u3002",
    noticeBackupDownloaded: "\u5907\u4EFD\u5DF2\u4E0B\u8F7D\u3002",
    noticeBackupError: "\u73B0\u5728\u65E0\u6CD5\u4E0B\u8F7D\u5907\u4EFD\u3002",
    errorBrowserCsv: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\uFF0C\u65E0\u6CD5\u751F\u6210\u5217\u8868\u3002",
    noticeCsvError: "\u73B0\u5728\u65E0\u6CD5\u4E0B\u8F7D\u5217\u8868\u3002",
    noticeCsvDownloadedOne: "\u5DF2\u4E0B\u8F7D{count}\u5F20\u5361\u7247\u4E3A CSV\u3002",
    noticeCsvDownloadedMany: "\u5DF2\u4E0B\u8F7D{count}\u5F20\u5361\u7247\u4E3A CSV\u3002",
    errorBrowserImport: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u8FDE\u63A5\u670D\u52A1\u5668\uFF0C\u8FDB\u5EA6\u672A\u5BFC\u5165\u3002",
    errorImportRead: "\u5BFC\u5165\u524D\u65E0\u6CD5\u8BFB\u53D6\u5F53\u524D\u8FDB\u5EA6\uFF0C\u5185\u5BB9\u672A\u66F4\u6539\u3002",
    noticeImported: "\u8FDB\u5EA6\u5DF2\u5BFC\u5165\u3002\u6253\u5F00\u9762\u677F\u67E5\u770B\u5361\u7247\u3002",
    noticeImportError: "\u65E0\u6CD5\u5BFC\u5165\u6587\u4EF6\uFF0C\u8FDB\u5EA6\u672A\u66F4\u6539\u3002",
    backupInvalidJson: "\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002",
    backupNotBackup: "\u6587\u4EF6\u770B\u8D77\u6765\u4E0D\u662F\u5907\u4EFD\u3002",
    backupWrongApp: "\u6B64\u6587\u4EF6\u4E0D\u662F\u6765\u81EA dsh-flashcards\u3002",
    backupNoProgress: "\u6587\u4EF6\u7F3A\u5C11\u6709\u6548\u7684\u8FDB\u5EA6\u5757\u3002",
    backupCardsInvalid: "\u5361\u7247\u5217\u8868\u65E0\u6548\u3002",
    backupDeletedInvalid: "\u5DF2\u79FB\u9664\u5217\u8868\u65E0\u6548\u3002",
    backupCardIncomplete: "\u6587\u4EF6\u4E2D\u6709\u4E00\u5F20\u5361\u7247\u4E0D\u5B8C\u6574\u3002",
    overriddenLabel: "\u5DF2\u8986\u76D6",
    resetLabel: "\u91CD\u7F6E",
    invalidValue: "\u65E0\u6548\u503C",
    chatServiceMissing: "\u6B64\u9762\u677F\u672A\u627E\u5230\u5BF9\u8BDD\u670D\u52A1",
    chatNavigatorMissing: "\u6B64\u9762\u677F\u672A\u627E\u5230\u5BF9\u8BDD\u5BFC\u822A\u5668",
    chatSendRefused: "\u6D88\u606F\u53D1\u9001\u88AB\u62D2\u7EDD",
    imageChooseType: "\u8BF7\u9009\u62E9 PNG\u3001JPEG \u6216 WebP \u56FE\u7247\u3002",
    imagePrepareUnsupported: "\u6B64\u6D4F\u89C8\u5668\u65E0\u6CD5\u5904\u7406\u8BE5\u56FE\u7247\u3002",
    imagePrepareFailed: "\u65E0\u6CD5\u5904\u7406\u8BE5\u56FE\u7247\u3002",
    imageReadFailed: "\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247\u3002",
    imageInvalid: "\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u56FE\u7247\u3002",
    imageUploadFailed: "\u56FE\u7247\u4E0A\u4F20\u5931\u8D25",
    imageServerMissing: "\u670D\u52A1\u5668\u672A\u8FD4\u56DE\u56FE\u7247",
    variationsReadyTitle: "\u5F85\u590D\u4E60\u53D8\u5F0F\uFF08{count}\uFF09",
    variationsReadyHint: "\u5B83\u4EEC\u7528\u53E6\u4E00\u4E2A\u9898\u76EE\u60C5\u5883\u68C0\u9A8C\u6982\u5FF5\uFF0C\u4ECA\u5929\u56E0\u4E0A\u9650\u672A\u6392\u5165\u3002",
    fromCard: "\u6765\u81EA {number}",
    cardRemoved: "\u5DF2\u79FB\u9664\u7684\u5361\u7247",
    futureQuestionsTitle: "\u672A\u6765\u9898\u76EE\uFF08{count}\uFF09",
    futureQuestionsHint: "\u8FD9\u4E9B\u9898\u76EE\u5C1A\u672A\u5230\u671F\u3002\u201C\u7ACB\u5373\u4F5C\u7B54\u201D\u4F1A\u628A\u9898\u76EE\u63D0\u524D\u52A0\u5165\u4ECA\u65E5\u961F\u5217\uFF0C\u5305\u62EC\u4ECA\u5929\u5DF2\u4F5C\u7B54\u7684\u9898\u76EE\u3002",
    btnAnswerNow: "\u7ACB\u5373\u4F5C\u7B54",
    answeredTodayBadge: "\u4ECA\u65E5\u5DF2\u4F5C\u7B54",
    btnShowAllFuture: "\u67E5\u770B\u5168\u90E8\uFF08{count}\uFF09",
    btnShowLess: "\u6536\u8D77",
    rewriteTitle: "\u9700\u8981\u6539\u5199\uFF08{count}\uFF09",
    rewriteHint: "\u8FD9\u4E9B\u5361\u7247\u8FDE\u7EED\u7B54\u9519 {count} \u6B21\u6216\u66F4\u591A\u3002\u628A\u9898\u76EE\u62C6\u6210\u66F4\u5C0F\u7684\u90E8\u5206\uFF0C\u6216\u5148\u590D\u4E60\u57FA\u7840\u6982\u5FF5\u518D\u8BD5\u3002",
    streakErrorOne: "\u8FDE\u7EED\u7B54\u9519{count}\u6B21",
    streakErrorMany: "\u8FDE\u7EED\u7B54\u9519{count}\u6B21",
    btnCreateSmall: "\u521B\u5EFA\u66F4\u5C0F",
    relativeInDays: "{days}\u540E",
    promptVariationIntro: "\u6211\u60F3\u8981\u4E00\u5F20\u9762\u677F\u95EA\u5361\u7684\u7B49\u4EF7\u53D8\u5F0F\uFF0C\u7528\u6765\u68C0\u9A8C\u6211\u662F\u638C\u63E1\u4E86\u65B9\u6CD5\u8FD8\u662F\u53EA\u8BB0\u4F4F\u4E86\u7B54\u6848\u3002",
    promptVariationOriginal: "\u539F\u5361\u7247\uFF1A{numero} \xB7 {tag}",
    promptStatement: "\u9898\u76EE\uFF1A{texto}",
    promptQuestion: "\u9898\u76EE\uFF1A{texto}",
    promptVariationAnswer: "\u6211\u6838\u5BF9\u8FC7\u7684\u89E3\u6790\uFF1A{texto}",
    promptVariationInstructions: "\u4FDD\u6301\u65B9\u6CD5\u3001\u6982\u5FF5\u548C\u96BE\u5EA6\u4E0D\u53D8\u3002\u6539\u53D8\u6570\u5B57\u3001\u540D\u79F0\u548C\u60C5\u5883\uFF08\u5386\u53F2\u3001\u79D1\u5B66\u6216\u65E5\u5E38\uFF09\uFF0C\u4E0D\u8981\u91CD\u590D\u539F\u9898\u76EE\u7684\u9648\u8FF0\u3002",
    promptVariationRegister: '\u5199\u5B8C\u540E\uFF0C\u7528 registrar_dificuldade \u767B\u8BB0\u5230\u9762\u677F\uFF0CvariacaoDe: "{id}"\uFF0C\u5305\u542B pergunta\uFF08\u65B0\u9898\u7684\u5B8C\u6574\u9898\u5E72\uFF0C\u542B\u60C5\u5883\u548C\u6570\u636E\uFF09\u3001resposta\u3001dica\uFF08\u4E0D\u7ED9\u51FA\u7B54\u6848\u7684\u63D0\u793A\u601D\u8DEF\uFF09\u548C dica2\uFF08\u7B2C\u4E00\u6B65\u6216\u516C\u5F0F\uFF09\u3002\u4E0D\u8981\u7167\u6284\u539F\u89E3\u6790\u3002',
    promptTopicContext: "\u4E3B\u9898\u80CC\u666F\uFF1A\u7B49\u7EA7 {level}/5\uFF0C\u7B54\u5BF9 {hits} \u6B21\uFF0C\u7B54\u9519 {misses} \u6B21\u3002",
    promptUnlockIntro: "\u6211\u5728\u95EA\u5361\u9762\u677F\u590D\u4E60\u65F6\u7B54\u9519\u4E86\u8FD9\u5F20\u5361\u7247\u3002\u6211\u60F3\u5F04\u61C2\u6982\u5FF5\uFF0C\u800C\u4E0D\u662F\u76F4\u63A5\u5F97\u5230\u5B8C\u6574\u7B54\u6848\u3002",
    promptExpectedAnswer: "\u9884\u671F\u89E3\u6790\uFF1A{texto}",
    promptReasonMarked: "\u6211\u6807\u8BB0\u7684\u539F\u56E0\uFF1A{motivo}",
    promptReasonNone: "\u672A\u6807\u8BB0\u539F\u56E0",
    promptMyAttempt: "\u6211\u8FD9\u6B21\u5C1D\u8BD5\u5199\u7684\u5185\u5BB9\uFF1A{texto}",
    promptTopicLine: "\u4E3B\u9898\uFF1A{label}\uFF08\u7B49\u7EA7 {level}/5\uFF0C\u7B54\u5BF9 {hits} \u6B21\uFF0C\u7B54\u9519 {misses} \u6B21\uFF09\u3002",
    promptTopicSimple: "\u4E3B\u9898\uFF1A{tag}\u3002",
    promptLastErrors: "\u6211\u6700\u8FD1\u5728\u8FD9\u4E2A\u4E3B\u9898\u4E0A\u7684\u9519\u8BEF\uFF1A",
    promptErrorLine: "- {numero}: {pergunta}{motivo}",
    promptErrorCause: "\uFF08\u539F\u56E0\uFF1A{causa}\uFF09",
    promptUnlockWithWriting: "\u6211\u5DF2\u7ECF\u5728\u4E0A\u9762\u5199\u4E86\u6211\u7684\u8FC7\u7A0B\u3002\u4E0D\u8981\u518D\u95EE\u8FD9\u4E00\u90E8\u5206\uFF1A\u53EA\u9700\u95EE\u6211\u601D\u8DEF\u4ECE\u54EA\u91CC\u5F00\u59CB\u504F\u79BB\u3002\u7136\u540E\u53EA\u8BB2\u6211\u9057\u6F0F\u7684\u90A3\u4E2A\u70B9\uFF0C\u4E3E\u4E00\u4E2A\u5C0F\u4F8B\u5B50\uFF0C\u6700\u540E\u7528\u4E00\u4E2A\u95EE\u9898\u8BA9\u6211\u5728\u7EB8\u4E0A\u91CD\u505A\u90A3\u4E00\u6B65\u3002\u4E0D\u8981\u4E00\u6B21\u7ED9\u51FA\u5B8C\u6574\u89E3\u6790\u3002",
    promptUnlockWithoutWriting: "\u5148\u7528\u4E00\u53E5\u8BDD\u95EE\u6211\u7B54\u4E86\u4EC0\u4E48\u3001\u5361\u5728\u54EA\u91CC\u3002\u7136\u540E\u53EA\u8BB2\u6211\u9057\u6F0F\u7684\u90A3\u4E2A\u70B9\uFF0C\u4E3E\u4E00\u4E2A\u5C0F\u4F8B\u5B50\uFF0C\u6700\u540E\u7528\u4E00\u4E2A\u95EE\u9898\u8BA9\u6211\u5728\u7EB8\u4E0A\u91CD\u505A\u90A3\u4E00\u6B65\u3002\u4E0D\u8981\u4E00\u6B21\u7ED9\u51FA\u5B8C\u6574\u89E3\u6790\u3002",
    promptHelpIntro: "\u8FD9\u9053\u9762\u677F\u91CC\u7684\u9898\u76EE\u6211\u4E0D\u592A\u4F1A\uFF0C\u5E0C\u671B\u4F60\u5148\u6162\u6162\u8BB2\u6E05\u695A\u6982\u5FF5\uFF0C\u4E0D\u8981\u4E00\u4E0A\u6765\u5C31\u7ED9\u7B54\u6848\u3002",
    promptHelpExpected: "\u6211\u5C06\u6838\u5BF9\u7684\u89E3\u6790\uFF1A{texto}",
    promptHelpLastAttempt: "\u6211\u4E0A\u6B21\u5C1D\u8BD5\u5199\u7684\u5185\u5BB9\uFF1A{texto}",
    promptHelpInstructions: "\u5148\u7528\u4E00\u53E5\u8BDD\u95EE\u6211\u5DF2\u7ECF\u7406\u89E3\u4E86\u4EC0\u4E48\u3001\u5361\u5728\u54EA\u91CC\u3002\u7136\u540E\u9010\u6B65\u91CD\u5EFA\u63A8\u7406\u8FC7\u7A0B\uFF0C\u89E3\u91CA\u6BCF\u4E2A\u60F3\u6CD5\u6216\u516C\u5F0F\u4ECE\u54EA\u91CC\u6765\uFF0C\u53EF\u4EE5\u4E3E\u4E00\u4E2A\u5C0F\u4F8B\u5B50\u6216\u63CF\u8FF0\u4E00\u5E45\u56FE\u3002\u6700\u540E\u7528\u4E00\u4E2A\u95EE\u9898\u8BA9\u6211\u5728\u7EB8\u4E0A\u91CD\u505A\u90A3\u4E00\u6B65\u3002\u5728\u6211\u518D\u6B21\u5C1D\u8BD5\u4E4B\u524D\u4E0D\u8981\u7ED9\u51FA\u5B8C\u6574\u89E3\u6790\uFF0C\u4E5F\u4E0D\u8981\u5728\u9762\u677F\u91CC\u767B\u8BB0\u4EFB\u4F55\u5185\u5BB9\u3002",
    sidebarLabel: "\u95EA\u5361",
    btnCustomSim: "\u6A21\u62DF\u8003\u8BD5",
    btnCloseCustomSim: "\u5173\u95ED\u6A21\u62DF\u8003\u8BD5",
    btnNewCustomSim: "\u751F\u6210\u65B0\u6A21\u62DF\u8003\u8BD5",
    btnRestartSim: "\u91CD\u65B0\u5F00\u59CB\u672C\u6A21\u62DF\u8003\u8BD5",
    customSimEmptyTitle: "\u8FD8\u6CA1\u6709\u6A21\u62DF\u8003\u8BD5",
    customSimEmptyBody: "\u5728\u804A\u5929\u4E2D\u8BF7\u6C42\u4E00\u4EFD\u6A21\u62DF\u8003\u8BD5\u3002\u52A9\u624B\u4F1A\u751F\u6210\u9898\u76EE\uFF0C\u6240\u6709\u9009\u9879\u90FD\u4F1A\u663E\u793A\u5728\u8FD9\u91CC\u3002",
    btnCreateSimInChat: "\u5728\u804A\u5929\u4E2D\u521B\u5EFA",
    customSimLoading: "\u6B63\u5728\u52A0\u8F7D\u6A21\u62DF\u8003\u8BD5...",
    customSimProgress: "\u7B2C {current} \u9898\uFF0C\u5171 {total} \u9898",
    customSimAlternatives: "\u9009\u9879",
    btnConfirmAnswer: "\u786E\u8BA4\u7B54\u6848",
    customSimCorrect: "\u56DE\u7B54\u6B63\u786E\u3002",
    customSimWrong: "\u56DE\u7B54\u9519\u8BEF\u3002\u6B63\u786E\u7B54\u6848\u662F {letter}\u3002",
    customSimToReview: "\u9519\u9898\u5DF2\u52A0\u5165\u6BCF\u65E5\u590D\u4E60\u3002",
    customSimExplanation: "\u89E3\u6790",
    customSimNewConfirmBody: "\u4E22\u5F03\u5F53\u524D\u6A21\u62DF\u8003\u8BD5\u5E76\u5728\u804A\u5929\u4E2D\u521B\u5EFA\u65B0\u7684\uFF1F\u9519\u9898\u5361\u7247\u5DF2\u7ECF\u52A0\u5165\u6BCF\u65E5\u590D\u4E60\u3002",
    btnNewCustomSimConfirm: "\u4E22\u5F03\u5E76\u521B\u5EFA\u65B0\u7684",
    btnSeeResult: "\u67E5\u770B\u7ED3\u679C",
    customSimFinishedTitle: "\u6A21\u62DF\u8003\u8BD5\u5B8C\u6210",
    customSimScore: "\u5F97\u5206\uFF1A{total} \u9898\u4E2D\u7B54\u5BF9 {hits} \u9898\uFF08{percent}%\uFF09\u3002",
    customSimAnswerRight: "\u4F60\u7684\u7B54\u6848\uFF1A{letter}\uFF08\u6B63\u786E\uFF09\u3002",
    customSimAnswerWrong: "\u4F60\u7684\u7B54\u6848\uFF1A{letter}\u3002\u6B63\u786E\u7B54\u6848\uFF1A{right}\u3002",
    noticeCustomSimNew: "\u9762\u677F\u4E2D\u6709\u65B0\u7684\u6A21\u62DF\u8003\u8BD5\uFF1A{title}\uFF0C{count} \u9053\u9898\u3002",
    noticeCustomSimBlocked: "\u8BF7\u5148\u5B8C\u6210\u6216\u5173\u95ED\u5C0F\u6D4B\u9A8C\uFF0C\u518D\u6253\u5F00\u6A21\u62DF\u8003\u8BD5\u3002",
    noticeCustomSimChatOpening: "\u6B63\u5728\u6253\u5F00\u5BF9\u8BDD\u6765\u751F\u6210\u6A21\u62DF\u8003\u8BD5...",
    noticeCustomSimChatOpened: "\u5BF9\u8BDD\u5DF2\u6253\u5F00\u3002\u52A9\u624B\u5B8C\u6210\u540E\uFF0C\u6A21\u62DF\u8003\u8BD5\u4F1A\u51FA\u73B0\u5728\u9762\u677F\u4E2D\u3002",
    noticeCustomSimChatError: "\u65E0\u6CD5\u6253\u5F00\u5BF9\u8BDD\uFF1A{message}\u3002",
    noticeCustomSimNoWorkspace: "\u8BF7\u5148\u5728\u9762\u677F\u4E2D\u8BBE\u7F6E\u5B66\u4E60\u6587\u4EF6\u5939\uFF0C\u624D\u80FD\u901A\u8FC7\u804A\u5929\u521B\u5EFA\u6A21\u62DF\u8003\u8BD5\u3002",
    noticeCustomSimLoadError: "\u73B0\u5728\u65E0\u6CD5\u8BFB\u53D6\u6A21\u62DF\u8003\u8BD5\uFF0C\u7A0D\u540E\u4F1A\u91CD\u8BD5\u3002",
    noticeCustomSimClearError: "\u6682\u65F6\u65E0\u6CD5\u4E22\u5F03\u6A21\u62DF\u8003\u8BD5\u3002\u8BF7\u91CD\u8BD5\u3002",
    promptCreateSimulado: "\u6211\u60F3\u521B\u5EFA\u4E00\u4EFD\u6A21\u62DF\u8003\u8BD5\u3002\u751F\u6210\u4E4B\u524D\uFF0C\u8BF7\u5148\u95EE\u6211\u4E3B\u9898\u548C\u9898\u76EE\u6570\u91CF\u3002\u7136\u540E\u7528 criar_simulado \u5DE5\u5177\u628A\u6240\u6709\u9898\u76EE\u653E\u8FDB\u9762\u677F\uFF0C\u5305\u542B\u6240\u6709\u9009\u9879\u548C\u7B54\u6848\u3002"
  };

  // src/client/i18n.ts
  var NS = "dshFlashcards";
  var LOCALE_IDS = ["en", "pt", "es", "zh"];
  function dictionaryFrom(value, locale) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("dsh-flashcards: dicionario de " + locale + " invalido");
    }
    const dictionary = {};
    for (const [key, text] of Object.entries(value)) {
      if (typeof text !== "string") {
        throw new Error("dsh-flashcards: chave " + locale + "." + key + " nao contem texto");
      }
      dictionary[key] = text;
    }
    return dictionary;
  }
  var DICTIONARIES = {
    en: dictionaryFrom(en_default, "en"),
    pt: dictionaryFrom(pt_default, "pt"),
    es: dictionaryFrom(es_default, "es"),
    zh: dictionaryFrom(zh_default, "zh")
  };
  function interpolate(template, vars) {
    return String(template === void 0 || template === null ? "" : template).replace(/\{(\w+)\}/g, (match, name) => vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match);
  }
  function makeTranslator(dictionary, fallback) {
    return (key, vars) => {
      const value = dictionary[key] !== void 0 ? dictionary[key] : fallback[key] !== void 0 ? fallback[key] : key;
      return interpolate(value, vars);
    };
  }
  var defaultT = makeTranslator(DICTIONARIES.pt, DICTIONARIES.en);
  var CAUSA_I18N = {
    conceito: {
      label: "causeConceptLabel",
      title: "causeConceptTitle",
      short: "causeConceptShort",
      plural: "causeConceptPlural"
    },
    conta: {
      label: "causeCountLabel",
      title: "causeCountTitle",
      short: "causeCountShort",
      plural: "causeCountPlural"
    },
    leitura: {
      label: "causeReadingLabel",
      title: "causeReadingTitle",
      short: "causeReadingShort",
      plural: "causeReadingPlural"
    },
    chute: {
      label: "causeGuessLabel",
      title: "causeGuessTitle",
      short: "causeGuessShort",
      plural: "causeGuessPlural"
    }
  };
  function causaTexto(t, causa, parte) {
    const entrada = CAUSA_I18N[causa];
    return entrada && entrada[parte] ? t(entrada[parte]) : "";
  }
  var AREA_I18N = {
    Exatas: "areaExatas",
    Humanas: "areaHumanas",
    Linguagens: "areaLinguagens",
    Biol\u00F3gicas: "areaBiologicas",
    Outras: "areaOutras"
  };
  function areaTexto(t, area2) {
    return t(AREA_I18N[area2] || "areaOutras");
  }
  function contar(t, quantidade, chaveUm, chaveMuitos) {
    return t(quantidade === 1 ? chaveUm : chaveMuitos, { count: quantidade });
  }
  function palavra(t, quantidade, chaveUm, chaveMuitos) {
    return t(quantidade === 1 ? chaveUm : chaveMuitos);
  }

  // src/client/searchable.ts
  var searchableFieldStyle = { display: "flex", flexDirection: "column", gap: 4 };
  var searchableLabelStyle = { fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" };
  var searchableTriggerStyle = {
    minWidth: 160,
    width: "100%",
    minHeight: 32,
    padding: "6px 10px",
    textAlign: "left",
    color: "var(--dsw-alias-label-primary)",
    background: "var(--dsw-alias-bg-layer-1)",
    border: "1px solid var(--dsw-alias-border-l4)",
    borderRadius: "var(--dsw-radius-md)",
    cursor: "pointer"
  };
  var multiPanelStyle = {
    position: "absolute",
    top: "calc(100% + 4px)",
    left: 0,
    zIndex: 100,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    width: "min(360px, calc(100vw - 24px))",
    maxHeight: 320,
    overflow: "auto",
    padding: 8,
    background: "var(--dsw-alias-bg-layer-3)",
    border: "1px solid var(--dsw-alias-border-l2)",
    borderRadius: "var(--dsw-radius-md)",
    boxShadow: "var(--dsw-elevation-prominent)"
  };
  var multiOptionsStyle = { display: "flex", flexDirection: "column", gap: 6, padding: "2px 0" };
  var multiEmptyStyle = { margin: 0, padding: "8px 2px", color: "var(--dsw-alias-label-tertiary)", fontSize: 12.5 };
  var multiFooterStyle = { display: "flex", justifyContent: "flex-end", paddingTop: 2 };
  var multiClearStyle = {
    border: 0,
    background: "transparent",
    color: "var(--dsw-alias-state-business-primary)",
    cursor: "pointer",
    fontSize: 12.5
  };
  function normalizeSearchText(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  }
  function filterOptions(options, query) {
    const needle = normalizeSearchText(String(query ?? ""));
    if (needle === "") return [...options];
    return options.filter((option) => normalizeSearchText(String(option.label ?? "")).includes(needle));
  }
  function SearchableSelect({
    label,
    value,
    options,
    onChange,
    placeholder,
    searchLabel,
    emptyMessage,
    clearLabel,
    disabled = false,
    portal = false
  }) {
    const { React, h, primitives } = getRuntime();
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const selected = options.find((option) => option.value === value);
    const visible = filterOptions(options, query);
    const items = visible.map((option) => ({
      id: String(option.value),
      label: option.label,
      disabled: option.disabled === true
    }));
    function close() {
      setOpen(false);
      setQuery("");
    }
    const anchor = h(
      "button",
      {
        type: "button",
        "aria-label": label,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        disabled,
        onClick: () => {
          if (open) close();
          else {
            setQuery("");
            setOpen(true);
          }
        },
        style: searchableTriggerStyle
      },
      selected === void 0 ? placeholder : selected.label
    );
    return h(
      "div",
      { style: searchableFieldStyle, "data-searchable-select": true },
      h("span", { style: searchableLabelStyle }, label),
      h(primitives.Menu, {
        open,
        anchor,
        items,
        selectedId: selected === void 0 ? void 0 : String(selected.value),
        onSelect: (id) => {
          const next = options.find((option) => String(option.value) === id);
          if (next !== void 0) onChange(next.value);
          close();
        },
        onClose: close,
        search: {
          label: searchLabel,
          value: query,
          onChange: setQuery,
          clearLabel,
          emptyMessage
        },
        maxVisibleRows: 10,
        portal,
        align: "start",
        side: "bottom"
      })
    );
  }
  function SearchableMultiSelect({
    label,
    values,
    options,
    onChange,
    summary,
    placeholder,
    searchLabel,
    emptyMessage,
    clearLabel,
    disabled = false
  }) {
    const { React, h, primitives } = getRuntime();
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const rootRef = React.useRef(null);
    const inputRef = React.useRef(null);
    const selectedSet = new Set(values);
    const selectedOptions = options.filter((option) => selectedSet.has(option.value));
    const visible = filterOptions(options, query);
    function close() {
      setOpen(false);
      setQuery("");
    }
    React.useEffect(() => {
      if (!open) return void 0;
      function onPointerDown(event) {
        if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
          close();
        }
      }
      function onKeyDown(event) {
        if (event.key === "Escape") close();
      }
      document.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
      inputRef.current?.focus();
      return () => {
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [open]);
    function toggle(optionValue) {
      const next = selectedSet.has(optionValue) ? values.filter((item) => item !== optionValue) : [...values, optionValue];
      onChange(next);
    }
    const trigger = h(
      "button",
      {
        type: "button",
        "aria-label": label,
        "aria-haspopup": "true",
        "aria-expanded": open,
        disabled,
        onClick: () => {
          if (open) close();
          else setOpen(true);
        },
        style: searchableTriggerStyle
      },
      selectedOptions.length === 0 ? placeholder : summary(selectedOptions)
    );
    const panel = open ? h(
      "div",
      { role: "group", "aria-label": label, style: multiPanelStyle },
      h(primitives.Input, {
        ref: inputRef,
        value: query,
        onChange: (event) => setQuery(event.target.value),
        placeholder: searchLabel,
        "aria-label": searchLabel
      }),
      visible.length === 0 ? h("p", { role: "status", style: multiEmptyStyle }, emptyMessage) : h(
        "div",
        { style: multiOptionsStyle },
        visible.map((option) => h(primitives.Checkbox, {
          key: String(option.value),
          label: option.label,
          checked: selectedSet.has(option.value),
          disabled: option.disabled === true,
          onChange: () => toggle(option.value)
        }))
      ),
      h(
        "div",
        { style: multiFooterStyle },
        h(
          "button",
          {
            type: "button",
            disabled: values.length === 0,
            onClick: () => onChange([]),
            style: multiClearStyle
          },
          clearLabel
        )
      )
    ) : null;
    return h(
      "div",
      { ref: rootRef, style: { position: "relative", display: "flex", flexDirection: "column", gap: 4 }, "data-searchable-multi-select": true },
      h("span", { style: searchableLabelStyle }, label),
      trigger,
      panel
    );
  }

  // src/client/lib/cards.ts
  var RAW_CARDS = [
    { id: "q3", numero: "Q3", materia: "Matem\xE1tica", tema: "Combinat\xF3ria", tag: "An\xE1lise combinat\xF3ria - princ\xEDpio multiplicativo", pergunta: "Heloisa vai criar uma senha de 5 caracteres distintos, usando as 4 vogais do nome dela, {a, e, i, o}, e um algarismo de 0 a 9 no fim. Quantas senhas diferentes ela pode formar?", dica: "S\xE3o duas decis\xF5es independentes: arrumar as quatro vogais nas quatro primeiras posi\xE7\xF5es e escolher o algarismo da \xFAltima. Multiplique uma escolha pela outra.", resposta: "Vogais nas 4 primeiras posi\xE7\xF5es: 4 x 3 x 2 x 1 = 24 arranjos. Algarismo final: 10 op\xE7\xF5es (0 a 9). Total: 24 x 10 = 240. Gabarito A." },
    { id: "q27", numero: "Q27", materia: "Hist\xF3ria", tema: "Atenas", tag: "Hist\xF3ria antiga - democracia ateniense", pergunta: "O que caracterizava o modelo democr\xE1tico de Atenas na Antiguidade, e quem ficava de fora dele?", dica: "Em Atenas quem decidia era a assembleia, com as pessoas presentes na pra\xE7a. Compare isso com eleger algu\xE9m para decidir no seu lugar.", resposta: "A participa\xE7\xE3o direta dos cidad\xE3os na assembleia (Ecl\xE9sia), que decidia sem eleger representantes. Mulheres, estrangeiros e escravizados ficavam de fora. Gabarito D." },
    { id: "q28", numero: "Q28", materia: "Hist\xF3ria", tema: "Renascimento", tag: "Renascimento - humanismo", pergunta: 'No texto de Delumeau, a "injusti\xE7a" dos humanistas foi apresentar o Renascimento como ruptura com qual per\xEDodo?', dica: "A cr\xEDtica do historiador \xE9 ao jeito como os humanistas se apresentaram. Eles liam os cl\xE1ssicos gregos e romanos com admira\xE7\xE3o, ent\xE3o o per\xEDodo que eles desprezavam \xE9 outro.", resposta: "Com a Idade M\xE9dia, tratada como \xE9poca de trevas. O Renascimento se via como retorno \xE0 Antiguidade greco-romana e rejeitava a arte medieval. Gabarito E." },
    { id: "q30", numero: "Q30", materia: "Hist\xF3ria", tema: "Sistema de parceria", tag: "Brasil imperial - imigra\xE7\xE3o e caf\xE9", pergunta: "No contrato de Vergueiro com imigrantes alem\xE3es, eles recebiam metade do rendimento da safra e deviam ressarcir a passagem. Que sistema de trabalho \xE9 esse?", dica: "O contrato divide a venda da safra pela metade e cobra a passagem adiantada. Qual nome de sistema de trabalho nasce dessa divis\xE3o da produ\xE7\xE3o?", resposta: "Sistema de parceria: o trabalhador recebia cotas equivalentes \xE0 metade do rendimento da venda da safra, ap\xF3s os custos. Colonato veio depois, com ro\xE7a pr\xF3pria. Gabarito B." },
    { id: "q35", numero: "Q35", materia: "Geografia", tema: "Conven\xE7\xE3o do Clima", tag: "Quest\xF5es ambientais - confer\xEAncias do clima", pergunta: "Qual tratado, adotado na Eco-92 (Rio, 1992), tem o objetivo de estabilizar a concentra\xE7\xE3o de gases de efeito estufa na atmosfera?", dica: "O nome do tratado est\xE1 no pr\xF3prio enunciado, ligado \xE0 Eco-92. Kyoto e Paris vieram depois, em outras confer\xEAncias do clima.", resposta: "Conven\xE7\xE3o do Clima, ou Conven\xE7\xE3o-Quadro das Na\xE7\xF5es Unidas sobre Mudan\xE7a do Clima. Kyoto (1997) e Paris (2015) vieram depois. Agenda 21 \xE9 plano de a\xE7\xE3o, n\xE3o tratado. Gabarito C." },
    { id: "q38", numero: "Q38", materia: "Geografia", tema: "Sensoriamento remoto", tag: "Cartografia - sensoriamento remoto", pergunta: "Um projeto mede im\xF3veis hist\xF3ricos com escaneamento a laser, fotogrametria, sobrevoos com drone e esta\xE7\xE3o total. Que t\xE9cnica de levantamento \xE9 essa?", dica: "Os quatro m\xE9todos medem o objeto sem tocar nele. O nome da t\xE9cnica vem da\xED. Cartografia tradicional parte de medi\xE7\xF5es j\xE1 feitas para desenhar o mapa.", resposta: "Sensoriamento remoto: medir e registrar o objeto \xE0 dist\xE2ncia, sem tocar nele. Cartografia tradicional parte de medi\xE7\xF5es feitas no local. Gabarito C." },
    { id: "q40", numero: "Q40", materia: "Qu\xEDmica", tema: "Fun\xE7\xE3o oxigenada", tag: "Qu\xEDmica org\xE2nica - fun\xE7\xF5es oxigenadas", pergunta: "A niacina (vitamina B3) tem, ligado ao anel pirid\xEDnico, um grupo com dois oxig\xEAnios, um deles ligado a hidrog\xEAnio. Qual \xE9 a fun\xE7\xE3o oxigenada?", dica: "Procure no desenho o grupo em que o oxig\xEAnio aparece ligado ao carbono do anel. Quantos oxig\xEAnios s\xE3o e qual \xE1tomo acompanha o carbono: isso separa \xE1cido carbox\xEDlico, \xE9ster, \xE9ter, \xE1lcool e amida.", resposta: "\xC1cido carbox\xEDlico: o grupo carboxila tem um carbono ligado por dupla liga\xE7\xE3o a um oxig\xEAnio e por liga\xE7\xE3o simples a uma hidroxila. Amida \xE9 a nicotinamida, parecida. Gabarito B." },
    { id: "q43", numero: "Q43", materia: "Qu\xEDmica", tema: "Balanceamento", tag: "Qu\xEDmica geral - balanceamento de equa\xE7\xF5es", pergunta: "Balanceie KI + Pb(NO3)2 -> PbI2 + KNO3 com os menores coeficientes inteiros. Qual \xE9 a soma dos coeficientes e a fun\xE7\xE3o inorg\xE2nica do s\xF3lido amarelo (PbI2)?", dica: "Balanceie come\xE7ando pelo iodo, que aparece em dois no produto, e deixe o pot\xE1ssio para o fim. A soma inclui os coeficientes 1. Para a fun\xE7\xE3o, olhe o c\xE1tion de metal com \xE2nion sem oxig\xEAnio.", resposta: "2 KI + 1 Pb(NO3)2 -> 1 PbI2 + 2 KNO3. Soma: 2 + 1 + 1 + 2 = 6. PbI2 \xE9 sal. Gabarito D." },
    { id: "q49", numero: "Q49", materia: "Biologia", tema: "V\xEDrus", tag: "Citologia - v\xEDrus e seres acelulares", pergunta: 'Um bacteri\xF3fago tem cabe\xE7a icosa\xE9drica e cauda contr\xE1til, como uma "nave espacial". Que tipo de organismo \xE9 esse?', dica: "A estrutura tem s\xF3 uma c\xE1psula de prote\xEDna guardando material gen\xE9tico. Compare com o que uma c\xE9lula obrigatoriamente tem e pergunte do que esse organismo \xE9 feito.", resposta: "Um v\xEDrus, portanto acelular: n\xE3o tem c\xE9lula, mitoc\xF4ndria nem metabolismo pr\xF3prio. Unicelular seria c\xE9lula, e v\xEDrus n\xE3o tem. Gabarito B." },
    { id: "q52", numero: "Q52", materia: "F\xEDsica", tema: "Energia potencial", tag: "F\xEDsica mec\xE2nica - energia potencial", pergunta: "Um corpo a certa altura tem 100 J de energia potencial gravitacional. Se a altura dobra e o resto n\xE3o muda, qual \xE9 a nova energia?", dica: "Pense na energia como algo que cresce junto com a altura. Nada al\xE9m da altura mudou, ent\xE3o a mudan\xE7a no valor acompanha a mudan\xE7a na altura.", resposta: "A energia potencial \xE9 proporcional \xE0 altura (E = m g h). Dobrando h, a energia dobra: 200 J. Gabarito D." },
    { id: "q55", numero: "Q55", materia: "F\xEDsica", tema: "Espelho plano", tag: "\xD3ptica geom\xE9trica - espelho plano", pergunta: "Um palito est\xE1 a 8 cm de um espelho plano. No experimento 1 ele se afasta 2 cm; no 2, partindo da posi\xE7\xE3o original, se aproxima 1 cm. Qual \xE9 a dist\xE2ncia, em m\xF3dulo, entre as duas imagens?", dica: "Desenhe o espelho como uma linha e a imagem sempre do outro lado, \xE0 mesma dist\xE2ncia do objeto. Resolva o experimento 1 e o 2 separados e s\xF3 no fim compare as duas posi\xE7\xF5es.", resposta: "A imagem fica \xE0 mesma dist\xE2ncia atr\xE1s do espelho. Exp 1: objeto a 10 cm, imagem a 10 cm. Exp 2: objeto a 7 cm, imagem a 7 cm. Diferen\xE7a: 10 - 7 = 3 cm. Gabarito C." }
  ];
  var CARDS = RAW_CARDS.map((card) => ({ ...card, dica2: "" }));
  var DICAS2 = {
    q3: "As vogais n\xE3o se repetem e a ordem importa: 4 x 3 x 2 x 1. O algarismo final tem 10 op\xE7\xF5es.",
    q27: "Cidad\xE3o ateniense era s\xF3 o homem adulto, livre e filho de pais atenienses: uma parte pequena da popula\xE7\xE3o.",
    q28: "Os humanistas traduziam e imitavam gregos e romanos, e se viam como continuidade deles. Pergunte o que eles liam com admira\xE7\xE3o e, por oposi\xE7\xE3o, o que desprezavam.",
    q30: "O contrato n\xE3o paga sal\xE1rio fixo: divide o resultado da safra entre quem trabalha e quem financia. Procure o nome do sistema que descreve essa divis\xE3o.",
    q35: "Kyoto e Paris carregam o nome da cidade onde nasceram. O tratado de 1992 tem um nome gen\xE9rico, ligado ao pr\xF3prio clima.",
    q38: "Os quatro m\xE9todos medem sem tocar no objeto. Descarte o que depende de ir ao campo medir com r\xE9gua ou trena.",
    q40: "Conte os oxig\xEAnios do grupo e veja o que est\xE1 ligado ao carbono: O com H \xE9 hidroxila, O entre dois carbonos \xE9 \xE9ter, O com N \xE9 amida.",
    q43: "Comece pelo iodo: ele entra 1 no KI e sai 2 no PbI2. Ponha 2 no KI e siga pelo pot\xE1ssio, deixando o chumbo para o fim.",
    q49: "C\xE9lula tem membrana, citoplasma e material gen\xE9tico. Olhe a figura e pergunte do que ela \xE9 feita, e n\xE3o quantas c\xE9lulas tem.",
    q52: "A conta \xE9 m vezes g vezes h. Se s\xF3 h dobra e o resto fica igual, o produto acompanha a mudan\xE7a de h.",
    q55: "Desenhe o espelho como uma linha. A imagem fica atr\xE1s, na mesma dist\xE2ncia do objeto. Marque 8 cm atr\xE1s, depois 10 e depois 7."
  };
  var ALTERNATIVAS = {
    q3: {
      alternativas: ["240", "216", "180", "150", "120"],
      correta: 0
    },
    q27: {
      alternativas: [
        "Garantia a escolha de representantes pelo povo",
        "Opunha-se \xE0 explora\xE7\xE3o do trabalho escravo",
        "Restringia-se \xE0 camada militar da popula\xE7\xE3o",
        "Baseava-se na participa\xE7\xE3o direta dos cidad\xE3os",
        "Permitia o acesso de mulheres e estrangeiros"
      ],
      correta: 3
    },
    q28: {
      alternativas: [
        "Produ\xE7\xE3o de elementos culturais nacionalistas nos pa\xEDses europeus",
        "Elabora\xE7\xE3o de um sentimento de ruptura com a Antiguidade",
        "Gera\xE7\xE3o de um progresso material ilimitado na Europa",
        "Incompreens\xE3o da est\xE9tica criada no mundo greco-romano",
        "Rejei\xE7\xE3o das express\xF5es art\xEDsticas elaboradas na Idade M\xE9dia"
      ],
      correta: 4
    },
    q30: {
      alternativas: [
        "Sucesso na substitui\xE7\xE3o da m\xE3o de obra escrava",
        "Sistema de parceria na lavoura cafeeira",
        "Repress\xE3o aos refugiados vindos da Europa",
        "Regime do colonato nas regi\xF5es litor\xE2neas",
        "Interven\xE7\xE3o do Estado nas rela\xE7\xF5es de trabalho"
      ],
      correta: 1
    },
    q35: {
      alternativas: [
        "Protocolo de Kyoto",
        "Agenda 21",
        "Conven\xE7\xE3o do Clima",
        "Acordo de Paris",
        "Acordo de Escaz\xFA"
      ],
      correta: 2
    },
    q38: {
      alternativas: [
        "Cartografia tradicional",
        "Anamorfoses",
        "Sensoriamento remoto",
        "Mapas de isotermas",
        "Proje\xE7\xF5es c\xF4nicas"
      ],
      correta: 2
    },
    q40: {
      alternativas: ["\xC9ster", "\xC1cido carbox\xEDlico", "\xC9ter", "\xC1lcool", "Amida"],
      correta: 1
    },
    q43: {
      alternativas: ["4 e sal", "6 e \xF3xido", "4 e base", "6 e sal", "4 e \xF3xido"],
      correta: 3
    },
    q49: {
      alternativas: [
        "Possui mitoc\xF4ndrias",
        "\xC9 acelular",
        "\xC9 isento de prote\xEDnas",
        "Possui metabolismo pr\xF3prio",
        "\xC9 unicelular"
      ],
      correta: 1
    },
    q52: {
      alternativas: ["25 J", "50 J", "100 J", "200 J", "400 J"],
      correta: 3
    },
    q55: {
      alternativas: ["1 cm", "2 cm", "3 cm", "4 cm", "6 cm"],
      correta: 2
    }
  };
  for (const card of CARDS) {
    card.dica2 = DICAS2[card.id] || "";
    const alternativas = ALTERNATIVAS[card.id];
    if (alternativas) {
      card.alternativas = alternativas.alternativas.slice();
      card.correta = alternativas.correta;
    }
  }
  var BASE_IDS = new Set(CARDS.map((card) => card.id));

  // src/client/lib/format.ts
  function newId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return "c" + crypto.randomUUID();
    }
    return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function nextNumero(cards, prefix) {
    const pattern = new RegExp("^" + prefix + " (\\d+)$");
    let max = 0;
    for (const card of cards || []) {
      if (!card || typeof card.numero !== "string") continue;
      const match = pattern.exec(card.numero);
      if (match && match[1] !== void 0) max = Math.max(max, Number(match[1]));
    }
    return prefix + " " + (max + 1);
  }
  function plural(quantidade, singular, pluralForm) {
    return quantidade + " " + (quantidade === 1 ? singular : pluralForm);
  }
  function diasEntre(deISO, ateISO) {
    const data = (iso) => {
      if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
      const parts = iso.split("-").map(Number);
      const ano = parts[0];
      const mes = parts[1];
      const dia = parts[2];
      if (ano === void 0 || mes === void 0 || dia === void 0) return null;
      const valor = Date.UTC(ano, mes - 1, dia);
      const conferido = new Date(valor);
      if (conferido.getUTCFullYear() !== ano || conferido.getUTCMonth() !== mes - 1 || conferido.getUTCDate() !== dia) return null;
      return valor;
    };
    const a = data(deISO);
    const b = data(ateISO);
    if (a === null || b === null) return null;
    return Math.round((b - a) / 864e5);
  }
  function fmtDate(iso, today) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return String(iso);
    const short = parts[2] + "/" + parts[1];
    const year = String(today || "").slice(0, 4);
    return year && parts[0] !== year ? short + "/" + parts[0] : short;
  }
  function formatarSegundos(total) {
    const segundos = Math.max(0, Math.round(Number(total) || 0));
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    return minutos + ":" + String(resto).padStart(2, "0");
  }
  function normalizaBusca(value) {
    return String(value === void 0 || value === null ? "" : value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function toLimit2(value) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
    return n;
  }
  function listaCausas(causas, t) {
    const value = toCausas(causas);
    const partes = [];
    for (const key of CAUSAS) {
      if (value[key] === 0) continue;
      partes.push(value[key] + " " + causaTexto(t, key, value[key] === 1 ? "short" : "plural"));
    }
    return partes.join(" \xB7 ");
  }

  // src/client/lib/errors.ts
  function errorMessage(error) {
    if (error instanceof Error && error.message) return error.message;
    return isRecord(error) && typeof error.message === "string" ? error.message : "";
  }
  function asRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
  }
  function pushErrorInfo(response, body) {
    const resp = asRecord(response);
    const responseBody = asRecord(body);
    const error = responseBody ? asRecord(responseBody.error) : null;
    const status = resp && typeof resp.status === "number" ? resp.status : 0;
    const codigo = error && typeof error.code === "string" ? error.code : "";
    const mensagem = error && typeof error.message === "string" ? error.message : "";
    return {
      status,
      tooLarge: status === 413 || codigo === "body-too-large",
      message: mensagem || "http " + status
    };
  }

  // src/client/lib/state-ops.ts
  function answerState(base, card, ok, today, at, causa, explicacao) {
    const existente = base.progress[card.id];
    const anterior = existente ? { ...existente } : null;
    const rec = nextRecord(anterior, { ok, causa, cardId: card.id, today, at });
    const tag = card.tag || defaultTag(card.materia, card.tema);
    return {
      ...base,
      progress: { ...base.progress, [card.id]: rec },
      // A marca de constancia e aditiva: desfazer a resposta nao a apaga.
      daily: comRevisao(base.daily, today, card.id),
      explicacoes: comExplicacao(base.explicacoes, card.id, explicacao, at),
      semanas: comRetratoSemanal(base.semanas, today, base.themes, at),
      themes: applyThemeResult(base.themes, {
        tag,
        acertos: ok ? 1 : 0,
        erros: ok ? 0 : 1,
        causa: ok ? "" : normalizeCause(causa),
        at
      }),
      last: {
        cardId: card.id,
        themeKey: themeKey(tag),
        previous: anterior,
        themes: base.themes
      }
    };
  }
  function snoozeState(base, card, today, at) {
    const existente = base.progress[card.id];
    const anterior = existente ? { ...existente } : null;
    return {
      ...base,
      progress: { ...base.progress, [card.id]: snoozeRecord(anterior, today, at) },
      last: {
        cardId: card.id,
        themeKey: themeKey(card.tag || defaultTag(card.materia, card.tema)),
        previous: anterior,
        themes: base.themes
      }
    };
  }
  function registroNeutro(at) {
    return normalizeRecord({ at });
  }
  function undoTheme(snapshot, current, key, at) {
    const base = normalizeThemes(current);
    if (!key) return base;
    const anterior = normalizeThemes(snapshot);
    const antes = anterior[key];
    if (antes) {
      return { ...base, [key]: { ...antes, at } };
    }
    const atual = base[key];
    return {
      ...base,
      [key]: {
        label: atual ? atual.label : FALLBACK_LABEL,
        level: 0,
        hits: 0,
        misses: 0,
        at,
        causas: emptyCausas()
      }
    };
  }
  function renameThemeInState(state, key, label, at) {
    const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
    const renamed = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, at);
    return {
      ...state,
      themes: renamed.themes,
      themeDeleted: renamed.themeDeleted,
      tags: renamed.tags
    };
  }
  function mergeThemesInState(state, fromKey, intoKey, at) {
    const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
    const merged = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, at);
    return {
      ...state,
      themes: merged.themes,
      themeDeleted: merged.themeDeleted,
      tags: merged.tags
    };
  }

  // src/client/lib/state.ts
  function normalizeLast(raw) {
    if (!isRecord(raw) || typeof raw.cardId !== "string") return null;
    return {
      cardId: raw.cardId,
      previous: raw.previous ? normalizeRecord(raw.previous) : null,
      themes: normalizeThemes(raw.themes),
      themeKey: typeof raw.themeKey === "string" ? raw.themeKey : void 0
    };
  }
  function migrateState(raw) {
    const normalized = normalizeState(raw);
    if (!isRecord(raw)) return { ...normalized, last: null };
    const version = Number(raw.version);
    const last = Number.isFinite(version) && version >= 2 ? normalizeLast(raw.last) : null;
    return { ...normalized, last };
  }
  function mergePanelStates(local, remote) {
    const fundido = mergeStates(local, remote);
    return migrateState({ ...fundido, last: local.last });
  }
  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...migrateState(parsed),
          updatedAt: isRecord(parsed) && typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
          last: null
        };
      }
    } catch (e) {
    }
    for (const key of LEGACY_KEYS) {
      try {
        const legacy = window.localStorage.getItem(key);
        if (!legacy) continue;
        const parsed = JSON.parse(legacy);
        return {
          ...migrateState(parsed),
          updatedAt: isRecord(parsed) && typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
          last: null
        };
      } catch (e) {
      }
    }
    return migrateState(void 0);
  }
  function saveState(state, at) {
    try {
      const mirror = { ...isRecord(state) ? state : {}, updatedAt: at || (/* @__PURE__ */ new Date()).toISOString() };
      window.localStorage.setItem(STORE_KEY, JSON.stringify(mirror));
      return true;
    } catch (e) {
      return false;
    }
  }
  function diskPayload(state) {
    return {
      version: STATE_VERSION,
      progress: state.progress || {},
      cards: state.cards || [],
      deleted: state.deleted || [],
      themes: normalizeThemes(state.themes),
      tags: normalizeTagOverrides(state.tags),
      themeDeleted: normalizeThemeDeleted(state.themeDeleted),
      edits: normalizeEdits(state.edits),
      ocultos: normalizeHidden(state.ocultos),
      daily: normalizeDaily(state.daily),
      explicacoes: normalizeExplicacoes(state.explicacoes),
      semanas: normalizeSemanas(state.semanas),
      last: null
    };
  }
  function tombstonesForImport(currentCards, importedCards, at) {
    const known = new Set((importedCards || []).map((card) => card.id));
    return (currentCards || []).filter((card) => !known.has(card.id)).map((card) => ({ id: card.id, at }));
  }
  function themeContentKey(themes) {
    const map = normalizeThemes(themes);
    return Object.keys(map).sort().map((key) => key + "=" + JSON.stringify(map[key])).join(";");
  }

  // src/client/lib/card-utils.ts
  function isRealCard(card) {
    return isRecord(card) && typeof card.pergunta === "string" && card.pergunta.trim() !== "" && typeof card.resposta === "string" && card.resposta.trim() !== "";
  }
  function isFlashcard(value) {
    if (!isRecord(value)) return false;
    for (const key of ["id", "numero", "materia", "tema", "tag", "pergunta", "resposta", "dica", "dica2"]) {
      if (typeof value[key] !== "string") return false;
    }
    return true;
  }
  function asFlashcards(value) {
    return value.filter(isFlashcard);
  }
  function cardDica(card) {
    return isRecord(card) && typeof card.dica === "string" ? card.dica.trim() : "";
  }
  function cardDica2(card) {
    return isRecord(card) && typeof card.dica2 === "string" ? card.dica2.trim() : "";
  }
  function normalizeCustomCards(list, reserved) {
    if (!Array.isArray(list)) return [];
    const out = [];
    const seen = new Set(reserved || []);
    for (const item of list) {
      if (!isRecord(item) || !isRealCard(item)) continue;
      let id = typeof item.id === "string" && item.id ? item.id : newId();
      if (seen.has(id)) id = newId();
      seen.add(id);
      const materia = typeof item.materia === "string" && item.materia.trim() ? item.materia.trim() : "Geral";
      const tema = typeof item.tema === "string" && item.tema.trim() ? item.tema.trim() : "Sem tema";
      const pergunta = typeof item.pergunta === "string" ? item.pergunta : "";
      const resposta = typeof item.resposta === "string" ? item.resposta : "";
      const campos = normalizarCamposDeAlternativas(item, pergunta.trim(), resposta.trim(), id);
      out.push({
        id,
        numero: typeof item.numero === "string" && item.numero ? item.numero : "Extra",
        materia,
        tema,
        tag: normalizeTag(item.tag) || defaultTag(materia, tema),
        pergunta: campos.pergunta,
        resposta: resposta.trim(),
        dica: cardDica(item),
        dica2: cardDica2(item),
        ...campos.alternativas && campos.correta !== void 0 ? { alternativas: campos.alternativas, correta: campos.correta } : {},
        tipo: typeof item.tipo === "string" && item.tipo ? item.tipo : "outro",
        referencia: typeof item.referencia === "string" ? item.referencia : "",
        origem: item.origem === "chat" ? "chat" : "manual",
        at: typeof item.at === "string" ? item.at : "",
        causaOriginal: normalizeCause(item.causaOriginal),
        variacaoDe: typeof item.variacaoDe === "string" ? item.variacaoDe : "",
        imagem: normalizeImage(item.imagem)
      });
    }
    return out;
  }
  function cardPai(cards, card) {
    if (!card || typeof card.variacaoDe !== "string" || card.variacaoDe === "") return null;
    return (cards || []).find((candidate) => candidate && candidate.id === card.variacaoDe) || null;
  }
  function variacoesDoCartao(cards, progress, cardId) {
    const saved = isRecord(progress) ? progress : {};
    return (cards || []).filter((card) => card && card.variacaoDe === cardId).map((card) => ({ card, rec: normalizeRecord(saved[card.id]) }));
  }
  function variacaoPendenteDe(cards, progress, cardId) {
    return variacoesDoCartao(cards, progress, cardId).find((item) => item.rec.answeredOn === null) || null;
  }
  function errosDoTema(cards, progress, tag, limite) {
    const saved = isRecord(progress) ? progress : {};
    const key = themeKey(tag);
    const linhas = [];
    for (const card of Array.isArray(cards) ? cards : []) {
      if (!card || typeof card.id !== "string") continue;
      const label = typeof card.tag === "string" && card.tag ? card.tag : defaultTag(card.materia, card.tema);
      if (themeKey(label) !== key) continue;
      const rec = normalizeRecord(saved[card.id]);
      if (rec.misses === 0) continue;
      linhas.push({ card, rec });
    }
    linhas.sort((a, b) => a.rec.at < b.rec.at ? 1 : a.rec.at > b.rec.at ? -1 : 0);
    return linhas.slice(0, limite);
  }
  function dueCards(progress, cards, today) {
    const map = isRecord(progress) ? progress : {};
    return (cards || []).filter((card) => isDue(map[card.id], today));
  }
  function upcomingList(progress, cards, today) {
    const map = isRecord(progress) ? progress : {};
    const out = [];
    (cards || []).forEach((card, index) => {
      const rec = normalizeRecord(map[card.id]);
      if (rec.nextDue && rec.nextDue > today) out.push({ card, nextDue: rec.nextDue, index });
    });
    out.sort((a, b) => {
      if (a.nextDue < b.nextDue) return -1;
      if (a.nextDue > b.nextDue) return 1;
      return a.index - b.index;
    });
    return out;
  }
  function alvoAdiantavel(futuros, progress, today, cardId, options = {}) {
    const saved = isRecord(progress) ? progress : {};
    const desejado = typeof cardId === "string" ? cardId : "";
    const permitirRespondidaHoje = options && options.permitirRespondidaHoje === true;
    for (const item of Array.isArray(futuros) ? futuros : []) {
      const id = item && typeof item.card.id === "string" ? item.card.id : "";
      if (id === "") continue;
      if (desejado !== "" && id !== desejado) continue;
      const rec = normalizeRecord(saved[id]);
      if (!rec.nextDue || rec.nextDue <= today) continue;
      if (rec.answeredOn === today && !permitirRespondidaHoje) continue;
      return item;
    }
    return null;
  }
  function primeiroAdiantavel(futuros, progress, today) {
    return alvoAdiantavel(futuros, progress, today, "");
  }

  // src/client/lib/simulado-attempt.ts
  function criarTentativa() {
    return { indice: 0, selecionada: null, fase: "respondendo", respostas: [] };
  }
  function selecionarAlternativa(tentativa, indice, totalAlternativas) {
    if (tentativa.fase !== "respondendo") return tentativa;
    if (!Number.isInteger(indice) || indice < 0 || indice >= totalAlternativas) return tentativa;
    if (tentativa.selecionada === indice) return tentativa;
    return { ...tentativa, selecionada: indice };
  }
  function confirmarResposta(tentativa, simulado) {
    if (tentativa.fase !== "respondendo" || tentativa.selecionada === null) return tentativa;
    const questao = simulado.questoes[tentativa.indice];
    if (!questao) return tentativa;
    const escolhida = tentativa.selecionada;
    if (escolhida < 0 || escolhida >= questao.alternativas.length) return tentativa;
    return {
      ...tentativa,
      fase: "corrigida",
      respostas: tentativa.respostas.concat([{ escolhida, correta: escolhida === questao.correta }])
    };
  }
  function marcarRespostaComoChute(tentativa) {
    if (tentativa.fase !== "corrigida") return tentativa;
    const atual = tentativa.respostas[tentativa.indice];
    if (!atual || !atual.correta || atual.chute === true) return tentativa;
    return {
      ...tentativa,
      respostas: tentativa.respostas.map((resposta, indice) => indice === tentativa.indice ? { ...resposta, correta: false, chute: true } : resposta)
    };
  }
  function avancarQuestao(tentativa, totalQuestoes) {
    if (tentativa.fase !== "corrigida") return tentativa;
    if (tentativa.indice + 1 >= totalQuestoes) {
      return { ...tentativa, fase: "resumo" };
    }
    return {
      ...tentativa,
      indice: tentativa.indice + 1,
      selecionada: null,
      fase: "respondendo"
    };
  }
  function resumirTentativa(tentativa) {
    const total = tentativa.respostas.length;
    const acertos = tentativa.respostas.filter((resposta) => resposta.correta).length;
    return {
      acertos,
      total,
      percentual: total === 0 ? 0 : Math.round(acertos / total * 100)
    };
  }
  function tentativaIntacta(tentativa) {
    return tentativa === null || tentativa.indice === 0 && tentativa.selecionada === null && tentativa.fase === "respondendo" && tentativa.respostas.length === 0;
  }
  function tentativaDaSecao(secao, simulado, atual) {
    if (!secao || secao.simuladoId !== simulado.id || !secao.tentativa) return null;
    if (!tentativaIntacta(atual)) return null;
    const salva = secao.tentativa;
    if (salva.indice < 0 || salva.indice >= simulado.questoes.length) return null;
    return {
      indice: salva.indice,
      selecionada: salva.selecionada,
      fase: salva.fase,
      respostas: salva.respostas.map((resposta) => ({ ...resposta }))
    };
  }
  function processarNovasRespostas(simulado, tentativa, processadas, simuladoProcessadoId, registrarQuestaoErrada) {
    let contador2 = processadas;
    let simuladoId = simuladoProcessadoId;
    if (simuladoId !== simulado.id) {
      simuladoId = simulado.id;
      contador2 = 0;
    }
    if (tentativa.respostas.length < contador2) contador2 = 0;
    let avisou = false;
    for (let indice = contador2; indice < tentativa.respostas.length; indice += 1) {
      const resposta = tentativa.respostas[indice];
      if (resposta && !resposta.correta && registrarQuestaoErrada(simulado, indice, resposta.chute === true ? "chute" : void 0)) {
        avisou = true;
      }
    }
    return { processadas: tentativa.respostas.length, simuladoId, avisou };
  }
  function letraAlternativa(indice) {
    if (indice >= 0 && indice < 26) return String.fromCharCode(65 + indice);
    return String(indice + 1);
  }

  // src/client/lib/backup.ts
  function buildBackup(state, cards, today) {
    const progress = {};
    for (const key of Object.keys(state.progress || {})) {
      const rec = normalizeRecord(state.progress[key]);
      if (rec.nextDue || rec.hits || rec.misses || rec.stage || rec.streak || rec.answeredOn || causeTotal(rec.causas)) {
        progress[key] = rec;
      }
    }
    return {
      app: APP_ID,
      version: STATE_VERSION,
      exportedAt: today,
      cardCount: (cards || []).length,
      cards: state.cards || [],
      deleted: state.deleted || [],
      progress,
      themes: normalizeThemes(state.themes),
      tags: normalizeTagOverrides(state.tags),
      themeDeleted: normalizeThemeDeleted(state.themeDeleted),
      edits: normalizeEdits(state.edits),
      ocultos: normalizeHidden(state.ocultos),
      daily: normalizeDaily(state.daily),
      explicacoes: normalizeExplicacoes(state.explicacoes),
      semanas: normalizeSemanas(state.semanas)
    };
  }
  function campoCsv(valor) {
    const texto3 = String(valor === void 0 || valor === null ? "" : valor);
    return /[",\r\n]/.test(texto3) ? '"' + texto3.replace(/"/g, '""') + '"' : texto3;
  }
  function csvDeCartoes(cards, progress, ocultos) {
    const colunas = [
      "numero",
      "materia",
      "tema",
      "tag",
      "pergunta",
      "resposta",
      "dica",
      "dica2",
      "degrau",
      "acertos",
      "erros",
      "proxima_revisao",
      "sequencia_erros",
      "arquivado",
      "alternativas",
      "correta"
    ];
    const linhas = [colunas.join(",")];
    const progresso = isRecord(progress) ? progress : {};
    for (const item of Array.isArray(cards) ? cards : []) {
      if (!isRecord(item) || typeof item.id !== "string") continue;
      const rec = normalizeRecord(progresso[item.id]);
      const materia = item.materia;
      const tema = item.tema;
      const brutas = item.alternativas;
      const alternativas = Array.isArray(brutas) ? brutas : [];
      const lista = alternativas.map((alternativa, posicao) => letraAlternativa(posicao) + ") " + (typeof alternativa === "string" ? alternativa : "")).join("\n");
      const correta = typeof item.correta === "number" && Number.isInteger(item.correta) && item.correta >= 0 && item.correta < alternativas.length ? letraAlternativa(item.correta) : "";
      linhas.push([
        item.numero,
        materia,
        tema,
        item.tag || defaultTag(materia, tema),
        item.pergunta,
        item.resposta,
        item.dica || "",
        item.dica2 || "",
        rec.stage,
        rec.hits,
        rec.misses,
        rec.nextDue || "",
        rec.streak,
        isHidden(ocultos, item.id) ? "sim" : "nao",
        lista,
        correta
      ].map(campoCsv).join(","));
    }
    return "\uFEFF" + linhas.join("\r\n") + "\r\n";
  }
  function parseBackup(text, t = defaultT) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: t("backupInvalidJson") };
    }
    if (!isRecord(data)) return { ok: false, error: t("backupNotBackup") };
    if (data.app !== APP_ID && !(typeof data.app === "string" && LEGACY_APP_IDS.includes(data.app))) {
      return { ok: false, error: t("backupWrongApp") };
    }
    if (!isRecord(data.progress)) {
      return { ok: false, error: t("backupNoProgress") };
    }
    if (data.cards !== void 0 && !Array.isArray(data.cards)) {
      return { ok: false, error: t("backupCardsInvalid") };
    }
    if (data.deleted !== void 0 && !Array.isArray(data.deleted)) {
      return { ok: false, error: t("backupDeletedInvalid") };
    }
    const rawCards = Array.isArray(data.cards) ? data.cards : [];
    for (const card of rawCards) {
      if (!isRealCard(card)) return { ok: false, error: t("backupCardIncomplete") };
    }
    const progress = normalizeProgress(data.progress);
    const cards = normalizeCustomCards(rawCards, BASE_IDS);
    const tags = normalizeTagOverrides(data.tags);
    const themeDeleted = normalizeThemeDeleted(data.themeDeleted);
    const temasGravados = data.themes === void 0 ? {} : normalizeThemes(data.themes);
    const deveSemear = data.themes === void 0 || Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0;
    const base = deveSemear ? seedThemes(withTagOverrides(CARDS.concat(cards), tags), progress) : temasGravados;
    const state = {
      version: STATE_VERSION,
      progress,
      cards,
      deleted: normalizeDeleted(data.deleted),
      themes: applyThemeTombstones(base, themeDeleted),
      tags,
      themeDeleted,
      edits: normalizeEdits(data.edits),
      ocultos: normalizeHidden(data.ocultos),
      daily: mergeDaily(normalizeDaily(data.daily), dailyFromProgress(progress)),
      explicacoes: normalizeExplicacoes(data.explicacoes),
      semanas: normalizeSemanas(data.semanas),
      last: null
    };
    return { ok: true, state };
  }
  function montarBackup(state, zone) {
    const atual = migrateState(state);
    const today = todayISO(isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE);
    const cards = applyEdits(
      withTagOverrides(CARDS.concat(atual.cards || []), atual.tags),
      atual.edits
    ).filter((card) => isRecord(card) && typeof card.id === "string" && !isHidden(atual.ocultos, card.id));
    return { today, backup: buildBackup(atual, cards, today) };
  }
  function montarImportacao(base, imported, now) {
    const atual = migrateState(base);
    const stamp = typeof now === "string" && now !== "" ? now : (/* @__PURE__ */ new Date()).toISOString();
    const tombstones = tombstonesForImport(atual.cards, imported.cards, stamp);
    return {
      version: STATE_VERSION,
      progress: imported.progress,
      cards: imported.cards,
      deleted: mergeDeleted(imported.deleted, tombstones),
      themes: mergeThemes(atual.themes, imported.themes),
      tags: mergeTagOverrides(atual.tags, imported.tags),
      themeDeleted: mergeThemeDeleted(atual.themeDeleted, imported.themeDeleted),
      edits: mergeEdits(atual.edits, imported.edits),
      ocultos: mergeHidden(atual.ocultos, imported.ocultos),
      daily: mergeDaily(atual.daily, imported.daily),
      explicacoes: mergeExplicacoes(atual.explicacoes, imported.explicacoes),
      semanas: mergeSemanas(atual.semanas, imported.semanas),
      last: null
    };
  }

  // src/client/styles.ts
  var TEXTO = "var(--dsw-alias-label-primary, inherit)";
  var MUTED = "var(--dsw-alias-label-tertiary, inherit)";
  var BORDA = "1px solid var(--dsw-alias-border-l2, rgba(127,127,127,0.35))";
  var FUNDO = "var(--dsw-alias-card-fill, transparent)";
  var FUNDO_SUAVE = "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.12))";
  var AZUL = "var(--dsw-alias-state-business-primary)";
  var VERDE = "var(--dsw-alias-state-success-primary)";
  var AMBAR = "var(--dsw-alias-state-warn-primary)";
  var AMBAR_TEXTO = "var(--dsw-alias-state-warn-label)";
  var VERMELHO = "var(--dsw-alias-state-error-primary)";
  var FOCO_CSS = "[data-flashcards-panel] button:focus-visible,[data-flashcards-panel] input:focus-visible,[data-flashcards-panel] textarea:focus-visible,[data-flashcards-panel] a:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}[data-flashcards-panel] [data-quadro-rolagem]:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}[data-flashcards-panel] [data-enunciado-fixo-rolagem]:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}.fc-input{display:flex;width:100%;box-sizing:border-box;}.fc-input>input{width:100%;min-width:0;}[data-plugin-settings] button:focus-visible,[data-plugin-settings] input:focus-visible,[data-plugin-settings] textarea:focus-visible,[data-plugin-settings] a:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}";
  var estilos = {
    // O painel precisa rolar por conta propria: a coluna do DSH tem
    // overflow escondido, entao sem height e overflow aqui o conteudo que
    // passa do limite inferior da tela fica inalcancavel, principalmente no
    // celular e com o teclado aberto.
    raiz: {
      boxSizing: "border-box",
      height: "100%",
      overflowY: "auto",
      overflowX: "hidden",
      WebkitOverflowScrolling: "touch",
      overscrollBehaviorY: "contain",
      padding: "18px 20px 28px",
      paddingBottom: "max(28px, env(safe-area-inset-bottom))",
      // No desktop o painel usa a largura da coluna até 1180 px e centraliza
      // o que sobrar. No celular a coluna é menor, as margens automáticas
      // valem zero e o painel continua encostado nas bordas.
      maxWidth: 1180,
      width: "100%",
      marginLeft: "auto",
      marginRight: "auto",
      color: TEXTO
    },
    caixa: { border: BORDA, borderRadius: "10px", padding: "16px 18px", marginTop: "12px", background: FUNDO },
    titulo: { fontSize: "16px", fontWeight: 600, marginBottom: "6px" },
    subtitulo: { fontSize: "14px", fontWeight: 600, marginBottom: "10px" },
    muted: { color: MUTED, fontSize: "12px" },
    meta: { fontSize: "13px", marginBottom: "10px" },
    pergunta: { fontSize: "14px", lineHeight: 1.5, marginBottom: "12px", whiteSpace: "pre-wrap" },
    enunciadoFixo: {
      background: "var(--dsw-alias-bg-layer-1)",
      border: BORDA,
      borderRadius: "10px",
      padding: "12px 14px",
      marginTop: "12px",
      boxSizing: "border-box"
    },
    lacuna: {
      display: "inline-block",
      minWidth: "2.6em",
      padding: "0 8px",
      margin: "0 2px",
      border: "1px dashed " + MUTED,
      borderRadius: "6px",
      color: MUTED,
      textAlign: "center",
      fontWeight: 600
    },
    lacunaCheia: {
      display: "inline-block",
      padding: "0 6px",
      margin: "0 2px",
      borderRadius: "6px",
      background: "color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)"
    },
    dica: { fontSize: "13px", lineHeight: 1.5, background: FUNDO_SUAVE, borderLeft: "3px solid var(--dsw-alias-state-warn-primary)", borderRadius: "8px", padding: "10px 12px", marginBottom: "12px", whiteSpace: "pre-wrap" },
    resposta: { fontSize: "14px", lineHeight: 1.5, background: FUNDO_SUAVE, borderRadius: "8px", padding: "12px", marginBottom: "12px", whiteSpace: "pre-wrap" },
    linha: { display: "flex", gap: "10px", flexWrap: "wrap" },
    entrada: { width: "100%", boxSizing: "border-box", fontSize: "13px", padding: "8px 10px", borderRadius: "8px", border: BORDA, background: "var(--dsw-alias-bg-layer-1)", color: TEXTO },
    tag: {
      display: "inline-block",
      fontSize: "12px",
      fontWeight: 600,
      color: AZUL,
      background: FUNDO_SUAVE,
      border: "1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent)",
      borderRadius: "999px",
      padding: "3px 10px",
      marginBottom: "10px"
    },
    temaLinha: { padding: "9px 0", borderBottom: BORDA },
    barra: { display: "inline-flex", gap: "3px", flexShrink: 0 },
    celulaCheia: { width: "12px", height: "8px", borderRadius: "2px", background: AZUL, display: "inline-block" },
    celulaVazia: { width: "12px", height: "8px", borderRadius: "2px", background: "transparent", border: BORDA, display: "inline-block" },
    selo: {
      fontSize: "11px",
      fontWeight: 600,
      color: MUTED,
      border: BORDA,
      borderRadius: "999px",
      padding: "1px 8px",
      whiteSpace: "nowrap"
    },
    link: {
      background: "none",
      border: "none",
      padding: 0,
      color: AZUL,
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: 600
    },
    avisoCartao: {
      fontSize: "13px",
      lineHeight: 1.5,
      background: "color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)",
      border: "1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent)",
      borderLeft: "3px solid var(--dsw-alias-state-warn-primary)",
      borderRadius: "8px",
      padding: "10px 12px",
      marginBottom: "12px"
    },
    motivo: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "10px" },
    chip: {
      cursor: "pointer",
      borderRadius: "999px",
      padding: "6px 12px",
      fontSize: "12px",
      fontWeight: 600,
      color: TEXTO,
      background: "transparent",
      borderWidth: "1px",
      borderStyle: "solid",
      borderColor: "var(--dsw-alias-border-l2, rgba(127,127,127,0.35))"
    }
  };

  // src/client/lib/math.ts
  var katexPromessa = null;
  function carregarKatex() {
    if (typeof window === "undefined" || typeof document === "undefined") return Promise.resolve(null);
    if (window.katex && typeof window.katex.renderToString === "function") return Promise.resolve(window.katex);
    if (katexPromessa) return katexPromessa;
    katexPromessa = new Promise((resolve) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = KATEX_CSS;
      document.head.appendChild(css);
      const script = document.createElement("script");
      script.src = KATEX_JS;
      script.async = true;
      script.onload = () => resolve(window.katex && typeof window.katex.renderToString === "function" ? window.katex : null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
    return katexPromessa;
  }
  function dividirMatematica(texto3) {
    const s = String(texto3 === void 0 || texto3 === null ? "" : texto3);
    const partes = [];
    let buffer = "";
    const despeja = () => {
      if (buffer !== "") {
        partes.push({ tipo: "texto", valor: buffer });
        buffer = "";
      }
    };
    let i = 0;
    while (i < s.length) {
      if (s.startsWith("$$", i)) {
        const fim = s.indexOf("$$", i + 2);
        if (fim !== -1) {
          const corpo = s.slice(i + 2, fim).trim();
          if (corpo !== "") {
            despeja();
            partes.push({ tipo: "bloco", valor: corpo });
            i = fim + 2;
            continue;
          }
        }
        buffer += "$$";
        i += 2;
        continue;
      }
      if (s[i] === "$") {
        const fim = s.indexOf("$", i + 1);
        if (fim !== -1) {
          const corpo = s.slice(i + 1, fim);
          const abre = s[i + 1] ?? "";
          const fecha = s[fim - 1] ?? "";
          const semEspaco = !/\s/.test(abre) && !/\s/.test(fecha);
          if (corpo.trim() !== "" && !corpo.includes("\n") && semEspaco) {
            despeja();
            partes.push({ tipo: "inline", valor: corpo.trim() });
            i = fim + 1;
            continue;
          }
        }
      }
      buffer += s[i] ?? "";
      i += 1;
    }
    despeja();
    return partes;
  }
  function dividirLacunas(texto3) {
    const fonte = typeof texto3 === "string" ? texto3 : "";
    const partes = [];
    let atual = "";
    let i = 0;
    while (i < fonte.length) {
      const abre = fonte.indexOf("[[", i);
      if (abre < 0) {
        atual += fonte.slice(i);
        break;
      }
      atual += fonte.slice(i, abre);
      const fecha = fonte.indexOf("]]", abre + 2);
      const conteudo = fecha < 0 ? "" : fonte.slice(abre + 2, fecha);
      if (fecha < 0) {
        atual += fonte.slice(abre);
        break;
      }
      if (conteudo.includes("[[") || conteudo.trim() === "") {
        atual += "[[";
        i = abre + 2;
        continue;
      }
      if (atual !== "") {
        partes.push({ tipo: "texto", valor: atual });
        atual = "";
      }
      partes.push({ tipo: "lacuna", valor: conteudo });
      i = fecha + 2;
    }
    if (atual !== "") partes.push({ tipo: "texto", valor: atual });
    return partes;
  }
  function quantasLacunas(texto3) {
    return dividirLacunas(texto3).filter((parte) => parte.tipo === "lacuna").length;
  }
  function isReactElement(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) && "type" in value;
  }
  function renderizarTexto(texto3, katex) {
    const { h } = getRuntime();
    const partes = dividirMatematica(texto3);
    if (!katex || typeof katex.renderToString !== "function") {
      return partes.map((parte) => {
        if (parte.tipo === "inline") return "$" + parte.valor + "$";
        if (parte.tipo === "bloco") return "$$" + parte.valor + "$$";
        return parte.valor;
      });
    }
    return partes.map((parte, indice) => {
      if (parte.tipo === "texto") return parte.valor;
      let html;
      try {
        html = katex.renderToString(parte.valor, {
          displayMode: parte.tipo === "bloco",
          throwOnError: false,
          strict: false
        });
      } catch (error) {
        return parte.valor;
      }
      const bloco = parte.tipo === "bloco";
      return h(bloco ? "div" : "span", {
        key: "matematica-" + indice,
        style: bloco ? { overflowX: "auto", margin: "8px 0" } : void 0,
        dangerouslySetInnerHTML: { __html: html }
      });
    });
  }
  function trechosDoEnunciado(texto3, katex, mostrar, prefixo) {
    const { h } = getRuntime();
    const saida = [];
    dividirLacunas(texto3).forEach((parte, indice) => {
      const chave = (prefixo || "texto") + "-" + indice;
      if (parte.tipo === "texto") {
        const trechos = renderizarTexto(parte.valor, katex);
        trechos.forEach((trecho, posicao) => {
          if (isReactElement(trecho)) {
            saida.push({ ...trecho, key: chave + "-t" + posicao });
          } else {
            saida.push(trecho);
          }
        });
        return;
      }
      if (mostrar) {
        const trechos = renderizarTexto(parte.valor, katex);
        saida.push(h("span", { key: chave, style: estilos.lacunaCheia }, ...trechos));
        return;
      }
      saida.push(h("span", {
        key: chave,
        "aria-label": "lacuna escondida",
        style: estilos.lacuna
      }, "\u22EF"));
    });
    return saida;
  }

  // src/client/lib/prompts.ts
  function montarPromptVariacao({
    card,
    tema,
    t = defaultT
  }) {
    const tag = card.tag || defaultTag(card.materia, card.tema);
    const linhas = [
      t("promptVariationIntro"),
      "",
      t("promptVariationOriginal", { numero: card.numero, tag }),
      t("promptStatement", { texto: card.pergunta }),
      t("promptVariationAnswer", { texto: card.resposta }),
      "",
      t("promptVariationInstructions"),
      "",
      t("promptVariationRegister", { id: card.id })
    ];
    if (tema) {
      linhas.push("", t("promptTopicContext", {
        level: tema.level,
        hits: tema.hits,
        misses: tema.misses
      }));
    }
    return linhas.join("\n");
  }
  function montarPromptDestravar({
    card,
    tema,
    motivo,
    erros,
    explicacao,
    t = defaultT
  }) {
    const linhas = [
      t("promptUnlockIntro"),
      "",
      t("promptQuestion", { texto: card.pergunta }),
      t("promptExpectedAnswer", { texto: card.resposta }),
      t("promptReasonMarked", {
        motivo: typeof motivo === "string" && causaTexto(t, motivo, "title") || t("promptReasonNone")
      })
    ];
    const escrito = normalizeExplicacao(explicacao);
    if (escrito) {
      linhas.push(t("promptMyAttempt", { texto: escrito.texto }));
    }
    if (tema) {
      linhas.push(t("promptTopicLine", {
        label: tema.label,
        level: tema.level,
        hits: tema.hits,
        misses: tema.misses
      }));
    }
    if (Array.isArray(erros) && erros.length > 0) {
      linhas.push(t("promptLastErrors"));
      for (const item of erros) {
        const causa = item.rec.ultimaCausa ? t("promptErrorCause", { causa: causaTexto(t, item.rec.ultimaCausa, "short") }) : "";
        linhas.push(t("promptErrorLine", {
          numero: item.card.numero,
          pergunta: item.card.pergunta,
          motivo: causa
        }));
      }
    }
    linhas.push(
      "",
      escrito ? t("promptUnlockWithWriting") : t("promptUnlockWithoutWriting")
    );
    return linhas.join("\n");
  }
  function montarPromptAjuda({
    card,
    tema,
    erros,
    explicacao,
    t = defaultT
  }) {
    const tag = card.tag || defaultTag(card.materia, card.tema);
    const linhas = [
      t("promptHelpIntro"),
      "",
      t("promptQuestion", { texto: card.pergunta }),
      t("promptHelpExpected", { texto: card.resposta })
    ];
    if (tema) {
      linhas.push(t("promptTopicLine", {
        label: tema.label,
        level: tema.level,
        hits: tema.hits,
        misses: tema.misses
      }));
    } else {
      linhas.push(t("promptTopicSimple", { tag }));
    }
    if (Array.isArray(erros) && erros.length > 0) {
      linhas.push(t("promptLastErrors"));
      for (const item of erros) {
        const causa = item.rec.ultimaCausa ? t("promptErrorCause", { causa: causaTexto(t, item.rec.ultimaCausa, "short") }) : "";
        linhas.push(t("promptErrorLine", {
          numero: item.card.numero,
          pergunta: item.card.pergunta,
          motivo: causa
        }));
      }
    }
    const escrito = normalizeExplicacao(explicacao);
    if (escrito) {
      linhas.push(t("promptHelpLastAttempt", { texto: escrito.texto }));
    }
    linhas.push("", t("promptHelpInstructions"));
    return linhas.join("\n");
  }

  // src/client/lib/services.ts
  function serviceOf(ctx, name) {
    if (!isRecord(ctx) || typeof ctx.get !== "function") return null;
    return ctx.get.call(ctx, name);
  }

  // src/client/lib/chat.ts
  function messageOf(value) {
    return isRecord(value) && typeof value.message === "string" ? value.message : "";
  }
  async function abrirConversa({
    sessions,
    uiWorkspace,
    workspaces,
    cwd,
    texto: texto3,
    t = defaultT
  }) {
    if (!isRecord(sessions) || typeof sessions.create !== "function") {
      throw new Error(t("chatServiceMissing"));
    }
    if (!isRecord(uiWorkspace) || typeof uiWorkspace.openSession !== "function") {
      throw new Error(t("chatNavigatorMissing"));
    }
    let destino = cwd ? { cwd } : {};
    if (cwd && isRecord(workspaces) && typeof workspaces.create === "function") {
      try {
        const workspace = await workspaces.create.call(workspaces, { path: cwd });
        if (isRecord(workspace) && typeof workspace.workspaceId === "string" && workspace.workspaceId !== "") {
          destino = { workspaceId: workspace.workspaceId };
        }
      } catch (error) {
      }
    }
    const sessionId = await sessions.create.call(sessions, destino);
    let referencia;
    try {
      if (typeof sessions.retain !== "function") throw new Error(t("chatServiceMissing"));
      referencia = sessions.retain.call(sessions, sessionId, { source: "gateway" });
      await referencia.ready;
      const resultado = await referencia.binding.session.prompt([{ type: "text", text: texto3 }], "queue");
      if (!isRecord(resultado) || resultado.ok !== true) {
        const detalhe = isRecord(resultado) && resultado.error ? messageOf(resultado.error) : "";
        throw new Error(detalhe || t("chatSendRefused"));
      }
    } finally {
      if (referencia) referencia.release();
    }
    uiWorkspace.openSession.call(uiWorkspace, sessionId);
    return sessionId;
  }
  function abrirChatDoSimuladoCustom(opcoes) {
    const t = typeof opcoes.t === "function" ? opcoes.t : defaultT;
    if (opcoes.jaIniciando) return;
    if (opcoes.workspaceRoot === "") {
      opcoes.setNotice(t("noticeCustomSimNoWorkspace"));
      return;
    }
    const sessions = serviceOf(opcoes.appCtx, "sessions");
    const uiWorkspace = serviceOf(opcoes.appCtx, "uiWorkspace");
    const workspaces = serviceOf(opcoes.appCtx, "workspaces");
    opcoes.aoMudarIniciando(true);
    opcoes.setNotice(t("noticeCustomSimChatOpening"));
    void abrirConversa({
      sessions,
      uiWorkspace,
      workspaces,
      cwd: opcoes.workspaceRoot,
      texto: t("promptCreateSimulado"),
      t
    }).then(() => opcoes.setNotice(t("noticeCustomSimChatOpened"))).catch((error) => opcoes.setNotice(t("noticeCustomSimChatError", {
      message: errorMessage(error) || t("noticeUnknownError")
    }))).finally(() => opcoes.aoMudarIniciando(false));
  }

  // src/client/lib/navigation.ts
  function isElementWithScrollIntoView(value) {
    return isRecord(value) && typeof value.scrollIntoView === "function";
  }
  function isElementWithScrollTo(value) {
    return isRecord(value) && typeof value.scrollTo === "function";
  }
  function isSettingsDocument(value) {
    return isRecord(value) && typeof value.querySelector === "function";
  }
  function isPluginNavigation(value) {
    return isRecord(value) && typeof value.openBundle === "function";
  }
  function scrollToPluginSettings(documentRef, timeoutMs) {
    if (documentRef === null || documentRef === void 0) return;
    const started = Date.now();
    const step = () => {
      const element = documentRef.querySelector("[data-plugin-settings]");
      if (element !== null) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (Date.now() - started < timeoutMs) setTimeout(step, 150);
    };
    setTimeout(step, 200);
  }
  function openPluginSettings(ctx, packageName, options = {}) {
    try {
      if (!isRecord(ctx) || typeof ctx.get !== "function") return false;
      const get = ctx.get;
      const navigationValue = get.call(ctx, "pluginNavigation");
      if (!isPluginNavigation(navigationValue)) return false;
      const result = navigationValue.openBundle(packageName);
      if (result === false) return false;
      const optionsDoc = options.document !== void 0 ? options.document : typeof document === "undefined" ? void 0 : document;
      const documentRef = isSettingsDocument(optionsDoc) ? optionsDoc : null;
      const timeoutMs = typeof options.timeoutMs === "number" && Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3e3;
      scrollToPluginSettings(documentRef, timeoutMs);
      return true;
    } catch {
      return false;
    }
  }
  function rolarParaTopoDoCartao(cartao, raiz) {
    if (isElementWithScrollIntoView(cartao)) {
      cartao.scrollIntoView({ block: "start", behavior: "smooth" });
      return true;
    }
    if (isElementWithScrollTo(raiz)) {
      raiz.scrollTo({ top: 0, behavior: "smooth" });
      return true;
    }
    return false;
  }
  function abrirConfiguracoesDoPlugin(ctx) {
    return openPluginSettings(ctx, PACKAGE_NAME);
  }

  // src/client/components/Cabecalho.ts
  function Cabecalho(props) {
    const { h, primitives } = getRuntime();
    const {
      today,
      pendentes,
      naFila,
      feitasHoje,
      limiteHoje,
      simulado,
      saved,
      localSaveOk,
      cartoes,
      hits,
      misses,
      onOpenSettings,
      examName,
      examDate,
      onSettingsUnavailable
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const faltamProva = diasEntre(today, examDate);
    const rotuloProva = examDate === "" || faltamProva === null ? "" : faltamProva > 0 ? " \xB7 " + t("examInDays", { days: plural(faltamProva, t("dayOne"), t("dayMany")) }) : faltamProva === 0 ? " \xB7 " + t("examToday") : " \xB7 " + t("examPassed", { days: plural(-faltamProva, t("dayOne"), t("dayMany")) });
    const savedLabel = saved === "disk" ? t("savedDisk") : saved === "local" ? localSaveOk ? t("savedBrowser") : t("savedSession") : t("savedChecking");
    const savedTitle = saved === "local" ? localSaveOk ? t("savedTitleBrowser") : t("savedTitleSession") : t("savedTitleDisk");
    const resumoFila = simulado ? t("simRunning", { current: simulado.indice + 1, total: simulado.itens.length }) + (simulado.fase === "resumo" ? t("simFinishedSuffix") : "") : pendentes === 0 ? t("summaryFinished") + (feitasHoje ? " \xB7 " + contar(t, feitasHoje, "reviewedOne", "reviewedMany") : "") : naFila > 0 ? t("summaryQueue", { inQueue: naFila, pending: pendentes, limit: limiteHoje }) + (feitasHoje ? " \xB7 " + contar(t, feitasHoje, "doneOne", "doneMany") : "") : t("summaryCap", { limit: limiteHoje, pending: pendentes });
    return h(
      "div",
      { style: { marginBottom: "4px" } },
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "4px"
          }
        },
        h("div", { style: { fontSize: "16px", fontWeight: 600 } }, t("panelTitle")),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "8px" } },
          h(
            primitives.Tooltip,
            { label: t("openSettings"), side: "bottom" },
            h(primitives.Button, {
              variant: "ghost",
              size: "sm",
              "aria-label": t("openSettings"),
              "data-plugin-settings-shortcut": true,
              icon: h(primitives.IconSettingsOutlineRegular, { size: 18 }),
              onClick: () => {
                if (typeof onOpenSettings !== "function" || onOpenSettings() === false) {
                  if (typeof onSettingsUnavailable === "function") onSettingsUnavailable();
                }
              }
            })
          )
        )
      ),
      h("div", { style: estilos.muted }, t("examReview") + (examName ? " " + examName : "") + " \xB7 " + today + " \xB7 " + resumoFila + rotuloProva),
      h(
        "div",
        { title: savedTitle, style: { ...estilos.muted, marginTop: "4px" } },
        contar(t, cartoes, "cardOne", "cardMany") + " \xB7 " + contar(t, hits, "hitOne", "hitMany") + " \xB7 " + contar(t, misses, "missOne", "missMany") + " \xB7 " + savedLabel + " \xB7 " + t("versionLabel", { version: VERSION })
      )
    );
  }

  // src/client/hooks/useConfiguracoes.ts
  function settingsOf(data) {
    return isRecord(data) ? data.settings : void 0;
  }
  function pastaDe(settings) {
    if (!isRecord(settings) || !Array.isArray(settings.workspaceRoots)) return "";
    const roots = settings.workspaceRoots;
    return typeof roots[0] === "string" ? roots[0] : "";
  }
  function nomeDe(settings) {
    return isRecord(settings) && typeof settings.examName === "string" ? settings.examName : "";
  }
  function dataDe(settings) {
    return isRecord(settings) && typeof settings.examDate === "string" ? settings.examDate : "";
  }
  function useConfiguracoes({ appCtx, t = defaultT }) {
    const { React } = getRuntime();
    const [aba, setAba] = React.useState("general");
    const [ajustes, setAjustes] = React.useState({
      submitFromChats: true,
      sourcesEnabled: true,
      allowSourceRequests: true
    });
    const [pasta, setPasta] = React.useState("");
    const [nome, setNome] = React.useState("");
    const [diaProva, setDiaProva] = React.useState("");
    const [loaded, setLoaded] = React.useState(false);
    const [falhou, setFalhou] = React.useState(false);
    const [salvando, setSalvando] = React.useState("");
    const [ocupado, setOcupado] = React.useState("");
    const [aviso, setAviso] = React.useState("");
    const [arquivoPendente, setArquivoPendente] = React.useState(null);
    const fileRef = React.useRef(null);
    const aliveRef = React.useRef({ alive: true });
    const loadSeqRef = React.useRef(0);
    const aplicarAjustes = (data) => {
      const settings = settingsOf(data);
      if (!isRecord(settings)) return;
      setAjustes((atual) => ({
        submitFromChats: typeof settings.submitFromChats === "boolean" ? settings.submitFromChats : atual.submitFromChats,
        sourcesEnabled: typeof settings.sourcesEnabled === "boolean" ? settings.sourcesEnabled : atual.sourcesEnabled,
        allowSourceRequests: typeof settings.allowSourceRequests === "boolean" ? settings.allowSourceRequests : atual.allowSourceRequests
      }));
    };
    const carregar = () => {
      if (typeof fetch !== "function") {
        setLoaded(true);
        setAviso(t("errorBrowserSettings"));
        return;
      }
      const seq = loadSeqRef.current + 1;
      loadSeqRef.current = seq;
      const atual = () => aliveRef.current.alive && loadSeqRef.current === seq;
      setLoaded(false);
      setFalhou(false);
      setAviso("");
      fetch(HOST_SETTINGS, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!atual()) return;
        aplicarAjustes(data);
        const settings = settingsOf(data);
        setPasta(pastaDe(settings));
        setNome(nomeDe(settings));
        setDiaProva(dataDe(settings));
        setLoaded(true);
      }).catch(() => {
        if (!atual()) return;
        setLoaded(true);
        setFalhou(true);
        setAviso(t("errorLoadSettings"));
      });
    };
    React.useEffect(() => {
      aliveRef.current.alive = true;
      carregar();
      return () => {
        aliveRef.current.alive = false;
      };
    }, []);
    const enviar = (patch, mensagem, aoConcluir) => {
      if (typeof fetch !== "function") {
        setAviso(t("errorBrowserSave"));
        return;
      }
      setSalvando("ajuste");
      setAviso("");
      fetch(HOST_SETTINGS, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch)
      }).then((response) => response.json().catch(() => null).then((data) => {
        if (!response.ok) {
          const erro = isRecord(data) && isRecord(data.error) ? data.error : null;
          const motivo = erro && typeof erro.message === "string" ? erro.message : "http " + response.status;
          throw new Error(motivo);
        }
        return data;
      })).then((data) => {
        if (!aliveRef.current.alive) return;
        aplicarAjustes(data);
        if (aoConcluir) aoConcluir(data);
        setAviso(mensagem);
      }).catch((error) => {
        if (!aliveRef.current.alive) return;
        setAviso(t("errorSaveSettings") + (errorMessage(error) ? " " + errorMessage(error) : ""));
      }).finally(() => {
        if (aliveRef.current.alive) setSalvando("");
      });
    };
    const salvar = (campo2, valor) => {
      const mensagem = campo2 === "submitFromChats" ? t(valor ? "noticeSubmitOn" : "noticeSubmitOff") : campo2 === "sourcesEnabled" ? t(valor ? "noticeSourcesOn" : "noticeSourcesOff") : t(valor ? "noticeRequestsOn" : "noticeRequestsOff");
      enviar({ [campo2]: valor }, mensagem);
    };
    const salvarPasta = () => {
      const caminho = pasta.trim();
      enviar(
        { workspaceRoots: caminho === "" ? [] : [caminho] },
        caminho === "" ? t("noticeFolderCleared") : t("noticeFolderSaved"),
        (data) => setPasta(pastaDe(settingsOf(data)))
      );
    };
    const salvarNome = () => {
      enviar(
        { examName: nome.trim() },
        t("noticeNameSaved"),
        (data) => setNome(nomeDe(settingsOf(data)))
      );
    };
    const salvarDataProva = () => {
      enviar(
        { examDate: diaProva.trim() },
        diaProva.trim() === "" ? t("noticeDateCleared") : t("noticeDateSaved"),
        (data) => setDiaProva(dataDe(settingsOf(data)))
      );
    };
    const escolherPasta = async () => {
      const uiWorkspace = isRecord(appCtx) && typeof appCtx.get === "function" ? appCtx.get.call(appCtx, "uiWorkspace") : null;
      if (!isRecord(uiWorkspace) || typeof uiWorkspace.pickDirectory !== "function") {
        setAviso(t("noticePickerUnavailable"));
        return;
      }
      try {
        const pick = uiWorkspace.pickDirectory;
        const escolhida = await pick.call(uiWorkspace);
        if (typeof escolhida === "string" && escolhida.trim() !== "") {
          setPasta(escolhida);
          setAviso(t("noticeFolderPicked"));
        }
      } catch (error) {
        setAviso(t("noticePickerError"));
      }
    };
    const buscarConfigEEstado = async () => {
      const [configResp, stateResp] = await Promise.all([
        fetch(HOST_SETTINGS, { headers: { accept: "application/json" } }),
        fetch(HOST_STATE, { headers: { accept: "application/json" } })
      ]);
      if (!configResp.ok || !stateResp.ok) throw new Error("http");
      const configData = await configResp.json();
      const stateData = await stateResp.json();
      if (!isRecord(stateData) || !stateData.state) throw new Error("sem estado");
      const settings = settingsOf(configData);
      const zone = isRecord(settings) && isValidTimeZone(settings.timeZone) ? settings.timeZone : DEFAULT_TIME_ZONE;
      return { zone, state: stateData.state };
    };
    const baixarArquivo = (texto3, tipo, nomeArquivo) => {
      const blob = new Blob([texto3], { type: tipo });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeArquivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e3);
    };
    const exportar = async () => {
      if (typeof fetch !== "function") {
        setAviso(t("errorBrowserBackup"));
        return;
      }
      setOcupado("exportar");
      setAviso("");
      try {
        const { zone, state } = await buscarConfigEEstado();
        if (!aliveRef.current.alive) return;
        const { today, backup } = montarBackup(state, zone);
        baixarArquivo(JSON.stringify(backup, null, 2), "application/json", "flashcards-progresso-" + today + ".json");
        setAviso(t("noticeBackupDownloaded"));
      } catch (error) {
        if (aliveRef.current.alive) setAviso(t("noticeBackupError"));
      } finally {
        if (aliveRef.current.alive) setOcupado("");
      }
    };
    const exportarCartoes = async () => {
      if (typeof fetch !== "function") {
        setAviso(t("errorBrowserCsv"));
        return;
      }
      setOcupado("csv");
      setAviso("");
      try {
        const { zone, state } = await buscarConfigEEstado();
        if (!aliveRef.current.alive) return;
        const hoje = todayISO(zone);
        const estado = migrateState(state);
        const cards = applyEdits(withTagOverrides(CARDS.concat(estado.cards || []), estado.tags), estado.edits);
        const texto3 = csvDeCartoes(cards, estado.progress, estado.ocultos);
        baixarArquivo(texto3, "text/csv;charset=utf-8", "flashcards-cartoes-" + hoje + ".csv");
        setAviso(contar(t, cards.length, "noticeCsvDownloadedOne", "noticeCsvDownloadedMany"));
      } catch (error) {
        if (aliveRef.current.alive) setAviso(t("noticeCsvError"));
      } finally {
        if (aliveRef.current.alive) setOcupado("");
      }
    };
    const importar = (event) => {
      const files = event.target.files;
      const file = files && files[0] ? files[0] : null;
      event.target.value = "";
      if (!file) return;
      setOcupado("importar");
      setAviso("");
      file.text().then((texto3) => {
        if (!aliveRef.current.alive) return;
        const parsed = parseBackup(texto3, t);
        if (!parsed.ok) {
          setAviso(parsed.error);
          return;
        }
        setArquivoPendente(parsed.state);
      }).catch(() => {
        if (aliveRef.current.alive) setAviso(t("noticeImportError"));
      }).finally(() => {
        if (aliveRef.current.alive) setOcupado("");
      });
    };
    const confirmarImportacao = async () => {
      const pendente = arquivoPendente;
      setArquivoPendente(null);
      if (!pendente) return;
      if (typeof fetch !== "function") {
        setAviso(t("errorBrowserImport"));
        return;
      }
      setOcupado("importar");
      setAviso("");
      try {
        let base = null;
        try {
          const response2 = await fetch(HOST_STATE, { headers: { accept: "application/json" } });
          if (response2.ok) {
            const data = await response2.json();
            if (isRecord(data) && data.state) base = data.state;
          }
        } catch (e) {
        }
        if (!base) {
          if (aliveRef.current.alive) setAviso(t("errorImportRead"));
          return;
        }
        const proximo = montarImportacao(base, pendente, (/* @__PURE__ */ new Date()).toISOString());
        const response = await fetch(HOST_STATE, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ state: proximo })
        });
        if (!response.ok) throw new Error("http " + response.status);
        if (aliveRef.current.alive) setAviso(t("noticeImported"));
      } catch {
        if (aliveRef.current.alive) setAviso(t("noticeImportError"));
      } finally {
        if (aliveRef.current.alive) setOcupado("");
      }
    };
    return {
      aba,
      setAba,
      ajustes,
      setAjustes,
      pasta,
      setPasta,
      nome,
      setNome,
      diaProva,
      setDiaProva,
      loaded,
      falhou,
      salvando,
      ocupado,
      aviso,
      arquivoPendente,
      setArquivoPendente,
      fileRef,
      carregar,
      salvar,
      salvarPasta,
      salvarNome,
      salvarDataProva,
      escolherPasta,
      exportar,
      exportarCartoes,
      importar,
      confirmarImportacao
    };
  }

  // src/client/components/settings/BackupTab.ts
  function BackupTab(props) {
    const { h, primitives } = getRuntime();
    const { ocupado, botoesTravados, fileRef, exportar, exportarCartoes, importar } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    return h(
      "div",
      {},
      h("div", { style: estilos.subtitulo }, t("tabBackup")),
      h("div", { style: { fontSize: "14px", fontWeight: 600 } }, t("backupTitle")),
      h("div", { style: { ...estilos.muted, marginTop: "4px" } }, t("backupDesc")),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "10px" } },
        h(primitives.Button, {
          variant: "outline",
          size: "sm",
          disabled: botoesTravados,
          onClick: () => {
            void exportar();
          }
        }, ocupado === "exportar" ? t("btnPreparing") : t("btnExportProgress")),
        h(primitives.Button, {
          variant: "outline",
          size: "sm",
          disabled: botoesTravados,
          onClick: () => {
            void exportarCartoes();
          }
        }, ocupado === "csv" ? t("btnBuilding") : t("btnExportCsv")),
        h(primitives.Button, {
          variant: "outline",
          size: "sm",
          disabled: botoesTravados,
          onClick: () => {
            if (fileRef.current) fileRef.current.click();
          }
        }, ocupado === "importar" ? t("btnImporting") : t("btnImport")),
        h("input", {
          ref: fileRef,
          type: "file",
          accept: "application/json,.json",
          onChange: importar,
          style: { display: "none" }
        })
      )
    );
  }

  // src/client/components/settings/GeneralTab.ts
  function GeneralTab(props) {
    const { h, primitives } = getRuntime();
    const {
      pasta,
      setPasta,
      nome,
      setNome,
      diaProva,
      setDiaProva,
      travado,
      botoesTravados,
      salvarPasta,
      salvarNome,
      salvarDataProva,
      escolherPasta
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const campoTexto = (id, label, hint, text, placeholder, onEdit, onReset) => h(primitives.SettingsValueField, {
      id,
      label,
      hint,
      text,
      overridden: false,
      invalid: false,
      overriddenLabel: t("overriddenLabel"),
      resetLabel: t("resetLabel"),
      invalidLabel: t("invalidValue"),
      disabled: travado,
      placeholder,
      onEdit,
      onReset
    });
    return h(
      "div",
      {},
      h("div", { style: estilos.subtitulo }, t("tabGeneral")),
      h(
        "div",
        { style: { padding: "14px 0", borderBottom: BORDA } },
        h(
          "form",
          { onSubmit: (event) => {
            event.preventDefault();
            salvarPasta();
          } },
          campoTexto(
            "flashcards-settings-folder",
            t("studyFolder"),
            pasta.trim() === "" ? t("studyFolderHelpEmpty") : t("studyFolderHelp"),
            pasta,
            t("studyFolderPlaceholder"),
            setPasta,
            () => setPasta("")
          ),
          h(
            "div",
            { style: { ...estilos.linha, marginTop: "8px" } },
            h(primitives.Button, {
              variant: "outline",
              size: "sm",
              disabled: botoesTravados,
              onClick: () => {
                void escolherPasta();
              }
            }, t("btnChooseFolder")),
            h(primitives.Button, {
              variant: "primary",
              size: "sm",
              type: "submit",
              disabled: botoesTravados
            }, t("btnSaveFolder"))
          ),
          h("div", { style: { ...estilos.muted, marginTop: "6px" } }, t("studyFolderDesc"))
        )
      ),
      h(
        "div",
        { style: { padding: "14px 0", borderBottom: BORDA } },
        h("label", {
          htmlFor: "flashcards-settings-exam-date",
          style: { display: "block", fontSize: "14px", fontWeight: 600 }
        }, t("examDateLabel")),
        h(
          "div",
          { style: { marginTop: "6px", maxWidth: 220 } },
          h(primitives.Input, {
            id: "flashcards-settings-exam-date",
            type: "date",
            className: "fc-input",
            value: diaProva,
            "aria-label": t("examDateLabel"),
            disabled: travado,
            onChange: (event) => setDiaProva(event.target.value)
          })
        ),
        h("div", { style: { ...estilos.muted, marginTop: "4px" } }, t("examDateDesc")),
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "8px" } },
          h(primitives.Button, {
            variant: "primary",
            size: "sm",
            disabled: botoesTravados,
            onClick: salvarDataProva
          }, t("btnSaveDate"))
        )
      ),
      h(
        "div",
        { style: { padding: "14px 0" } },
        h(
          "form",
          { onSubmit: (event) => {
            event.preventDefault();
            salvarNome();
          } },
          campoTexto(
            "flashcards-settings-exam-name",
            t("examNameLabel"),
            t("examNameDesc"),
            nome,
            t("examNamePlaceholder"),
            setNome,
            () => setNome("")
          ),
          h(
            "div",
            { style: { ...estilos.linha, marginTop: "8px" } },
            h(primitives.Button, {
              variant: "primary",
              size: "sm",
              type: "submit",
              disabled: botoesTravados
            }, t("btnSaveName"))
          )
        )
      )
    );
  }

  // src/client/components/settings/SourcesTab.ts
  function SourcesTab(props) {
    const { h, primitives } = getRuntime();
    const { ajustes, travado, salvar } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const linhaAjuste = (campo2, titulo, descricao, comBorda = false) => h(
      "div",
      {
        key: campo2,
        style: { padding: "12px 0", borderBottom: comBorda ? BORDA : "none" }
      },
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        h("div", { style: { fontSize: "14px", fontWeight: 600 } }, titulo),
        h(primitives.Switch, {
          checked: Boolean(ajustes[campo2]),
          disabled: travado,
          label: titulo,
          title: descricao,
          onChange: (next) => salvar(campo2, next)
        }),
        h("div", { style: { ...estilos.muted } }, descricao)
      )
    );
    return h(
      "div",
      {},
      h("div", { style: estilos.subtitulo }, t("tabSources")),
      linhaAjuste(
        "submitFromChats",
        t("settingSubmitLabel"),
        ajustes.submitFromChats ? t("settingSubmitDescOn") : t("settingSubmitDescOff"),
        true
      ),
      linhaAjuste(
        "sourcesEnabled",
        t("settingSourcesLabel"),
        ajustes.sourcesEnabled ? t("settingSourcesDescOn") : t("settingSourcesDescOff"),
        true
      ),
      linhaAjuste(
        "allowSourceRequests",
        t("settingRequestsLabel"),
        ajustes.allowSourceRequests ? t("settingRequestsDescOn") : t("settingRequestsDescOff"),
        false
      )
    );
  }

  // src/client/components/ConfiguracoesDoPlugin.ts
  function ConfiguracoesDoPlugin(props) {
    const { h, primitives } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const appCtx = props && props.ctx ? props.ctx : null;
    const config2 = useConfiguracoes({ appCtx, t });
    const {
      aba,
      setAba,
      ajustes,
      pasta,
      setPasta,
      nome,
      setNome,
      diaProva,
      setDiaProva,
      loaded,
      falhou,
      salvando,
      ocupado,
      aviso,
      arquivoPendente,
      setArquivoPendente,
      fileRef,
      carregar,
      salvar,
      salvarPasta,
      salvarNome,
      salvarDataProva,
      escolherPasta,
      exportar,
      exportarCartoes,
      importar,
      confirmarImportacao
    } = config2;
    const travado = !loaded || salvando !== "";
    const botoesTravados = travado || ocupado !== "";
    const tabs = [
      {
        value: "general",
        label: t("tabGeneral"),
        id: "flashcards-settings-tab-general",
        panelId: "flashcards-settings-panel-general"
      },
      {
        value: "sources",
        label: t("tabSources"),
        id: "flashcards-settings-tab-sources",
        panelId: "flashcards-settings-panel-sources"
      },
      {
        value: "backup",
        label: t("tabBackup"),
        id: "flashcards-settings-tab-backup",
        panelId: "flashcards-settings-panel-backup"
      }
    ];
    const tabAtiva = tabs.find((item) => item.value === aba) ?? tabs[0];
    let painel = null;
    if (tabAtiva.value === "general") {
      painel = h(GeneralTab, {
        pasta,
        setPasta,
        nome,
        setNome,
        diaProva,
        setDiaProva,
        travado,
        botoesTravados,
        salvarPasta,
        salvarNome,
        salvarDataProva,
        escolherPasta,
        t
      });
    } else if (tabAtiva.value === "sources") {
      painel = h(SourcesTab, { ajustes, travado, salvar, t });
    } else {
      painel = h(BackupTab, {
        ocupado,
        botoesTravados,
        fileRef,
        exportar,
        exportarCartoes,
        importar,
        t
      });
    }
    return h(
      "div",
      {
        "data-plugin-settings": "",
        "data-flashcards-config": "",
        style: { marginTop: "2px", color: TEXTO }
      },
      h("style", null, FOCO_CSS),
      h("div", { style: { fontSize: "15px", fontWeight: 600, marginBottom: "4px" } }, t("settingsTitle")),
      h("div", { style: estilos.muted }, t("settingsSubtitle")),
      !loaded ? h(
        "div",
        { role: "status", style: { ...estilos.muted, marginTop: "8px" } },
        t("settingsLoading")
      ) : null,
      h(
        "div",
        { style: { marginTop: "12px" } },
        h(primitives.SegmentedTabs, {
          items: tabs,
          value: tabAtiva.value,
          onChange: setAba,
          label: t("settingsTabsLabel"),
          size: "sm"
        })
      ),
      h("div", {
        role: "tabpanel",
        id: tabAtiva.panelId,
        "aria-labelledby": tabAtiva.id,
        style: { marginTop: "4px" }
      }, painel),
      aviso ? h("div", { role: "status", "aria-live": "polite", style: { ...estilos.muted, marginTop: "10px" } }, aviso) : null,
      falhou ? h(
        "div",
        { style: { marginTop: "8px" } },
        h(primitives.Button, { variant: "ghost", size: "sm", onClick: carregar }, t("btnRetry"))
      ) : null,
      h(primitives.Modal, {
        open: arquivoPendente !== null,
        onClose: () => setArquivoPendente(null),
        title: t("importConfirmTitle"),
        closeLabel: t("btnClose"),
        footer: h(
          "div",
          { style: { ...estilos.linha, justifyContent: "flex-end" } },
          h(primitives.Button, { variant: "outline", size: "sm", onClick: () => setArquivoPendente(null) }, t("btnCancel")),
          h(primitives.Button, { variant: "primary", size: "sm", onClick: () => {
            void confirmarImportacao();
          } }, t("btnImportConfirm"))
        )
      }, h("p", { style: { margin: 0 } }, t("importConfirmBody")))
    );
  }

  // src/client/components/RevisaoIcon.ts
  function RevisaoIcon({ size }) {
    const { h } = getRuntime();
    return h(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block" }
      },
      h("rect", { x: 3, y: 4, width: 13, height: 16, rx: 2, fill: "none", stroke: "currentColor", strokeWidth: 1.6 }),
      h("path", { d: "M7 4.5 18 4.5 21 7.5 21 20 8 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6 }),
      h("path", { d: "M7 9h5M7 12.5h5", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" })
    );
  }

  // src/client/hooks/usePainelBase.ts
  function usePainelBase() {
    const { React } = getRuntime();
    const [state, setState] = React.useState(loadState);
    const [revealed, setRevealed] = React.useState(false);
    const [hint, setHint] = React.useState(0);
    const [showAllThemes, setShowAllThemes] = React.useState(false);
    const [editingTheme, setEditingTheme] = React.useState("");
    const [themeDraft, setThemeDraft] = React.useState("");
    const [showForm, setShowForm] = React.useState(false);
    const [notice, setNotice] = React.useState("");
    const [draft, setDraft] = React.useState({
      materia: "",
      tema: "",
      tag: "",
      pergunta: "",
      resposta: "",
      dica: "",
      dica2: "",
      alternativas: ["", ""],
      correta: 0,
      imagem: null
    });
    return {
      state,
      setState,
      revealed,
      setRevealed,
      hint,
      setHint,
      showAllThemes,
      setShowAllThemes,
      editingTheme,
      setEditingTheme,
      themeDraft,
      setThemeDraft,
      showForm,
      setShowForm,
      notice,
      setNotice,
      draft,
      setDraft
    };
  }

  // src/client/hooks/useHostSettingsState.ts
  function useHostSettingsState() {
    const { React } = getRuntime();
    const [saved, setSaved] = React.useState("checking");
    const [mode, setMode] = React.useState(true);
    const [modeLoaded, setModeLoaded] = React.useState(false);
    const [dailyLimit, setDailyLimit] = React.useState(DAILY_LIMIT_DEFAULT);
    const [extraToday, setExtraToday] = React.useState(0);
    const [zone, setZone] = React.useState(DEFAULT_TIME_ZONE);
    const [workspaceRoot, setWorkspaceRoot] = React.useState("");
    return {
      saved,
      setSaved,
      mode,
      setMode,
      modeLoaded,
      setModeLoaded,
      dailyLimit,
      setDailyLimit,
      extraToday,
      setExtraToday,
      zone,
      setZone,
      workspaceRoot,
      setWorkspaceRoot
    };
  }

  // src/client/hooks/useRevisaoUiState.ts
  function useRevisaoUiState() {
    const { React } = getRuntime();
    const [resultado, setResultado] = React.useState(null);
    const [enviando, setEnviando] = React.useState("");
    const [busca, setBusca] = React.useState("");
    const [statusFiltro, setStatusFiltro] = React.useState("todos");
    const [materiaFiltro, setMateriaFiltro] = React.useState("");
    const [mesclando, setMesclando] = React.useState("");
    const [destinoMescla, setDestinoMescla] = React.useState("");
    const [detalheTema, setDetalheTema] = React.useState("");
    const [mostrarArquivados, setMostrarArquivados] = React.useState(false);
    const [editandoCartao, setEditandoCartao] = React.useState("");
    const [editDraft, setEditDraft] = React.useState(null);
    return {
      resultado,
      setResultado,
      enviando,
      setEnviando,
      busca,
      setBusca,
      statusFiltro,
      setStatusFiltro,
      materiaFiltro,
      setMateriaFiltro,
      mesclando,
      setMesclando,
      destinoMescla,
      setDestinoMescla,
      detalheTema,
      setDetalheTema,
      mostrarArquivados,
      setMostrarArquivados,
      editandoCartao,
      setEditandoCartao,
      editDraft,
      setEditDraft
    };
  }

  // src/client/hooks/useDisplayRuntimeState.ts
  function useDisplayRuntimeState() {
    const { React } = getRuntime();
    const [today, setToday] = React.useState(() => todayISO(DEFAULT_TIME_ZONE));
    const [katex, setKatex] = React.useState(null);
    const [enviandoImagem, setEnviandoImagem] = React.useState("");
    const [alvoImagem, setAlvoImagem] = React.useState("");
    return { today, setToday, katex, setKatex, enviandoImagem, setEnviandoImagem, alvoImagem, setAlvoImagem };
  }

  // src/client/hooks/useSimuladoState.ts
  function useSimuladoState(inicial = null, minimizadoInicial = false) {
    const { React } = getRuntime();
    const [simulado, setSimulado] = React.useState(inicial);
    const [minimizado, setMinimizado] = React.useState(minimizadoInicial);
    const [caixaSimulado, setCaixaSimulado] = React.useState(false);
    const [simuladoQtd, setSimuladoQtd] = React.useState(10);
    const [simuladoSegundos, setSimuladoSegundos] = React.useState(150);
    const [simuladoMateria, setSimuladoMateria] = React.useState("");
    const [simuladoArea, setSimuladoArea] = React.useState("");
    const [simuladoStatus, setSimuladoStatus] = React.useState("todos");
    const [treinoLivre, setTreinoLivre] = React.useState(false);
    const [faixaDias, setFaixaDias] = React.useState(CONSTANCIA_DIAS);
    return {
      simulado,
      setSimulado,
      minimizado,
      setMinimizado,
      alternarMinimizado: () => setMinimizado((atual) => !atual),
      caixaSimulado,
      setCaixaSimulado,
      simuladoQtd,
      setSimuladoQtd,
      simuladoSegundos,
      setSimuladoSegundos,
      simuladoMateria,
      setSimuladoMateria,
      simuladoArea,
      setSimuladoArea,
      simuladoStatus,
      setSimuladoStatus,
      treinoLivre,
      setTreinoLivre,
      faixaDias,
      setFaixaDias
    };
  }

  // src/client/hooks/useSourcesState.ts
  function useSourcesState() {
    const { React } = getRuntime();
    const [localSaveOk, setLocalSaveOk] = React.useState(true);
    const [sourcesEnabled, setSourcesEnabled] = React.useState(true);
    const [allowedDomains, setAllowedDomains] = React.useState([]);
    const [allowSourceRequests, setAllowSourceRequests] = React.useState(true);
    const [sourcesBlocked, setSourcesBlocked] = React.useState([]);
    const [domainDraft, setDomainDraft] = React.useState("");
    const [examName, setExamName] = React.useState("");
    return {
      localSaveOk,
      setLocalSaveOk,
      sourcesEnabled,
      setSourcesEnabled,
      allowedDomains,
      setAllowedDomains,
      allowSourceRequests,
      setAllowSourceRequests,
      sourcesBlocked,
      setSourcesBlocked,
      domainDraft,
      setDomainDraft,
      examName,
      setExamName
    };
  }

  // src/client/hooks/useQuestionsState.ts
  function useQuestionsState() {
    const { React } = getRuntime();
    const [lacunasVisiveis, setLacunasVisiveis] = React.useState(false);
    const [examDate, setExamDate] = React.useState("");
    const [focoFuturo, setFocoFuturo] = React.useState("");
    const [mostrarTodasFuturas, setMostrarTodasFuturas] = React.useState(false);
    const [confirmRemove, setConfirmRemove] = React.useState("");
    const [mergeConfirm, setMergeConfirm] = React.useState(null);
    return {
      lacunasVisiveis,
      setLacunasVisiveis,
      examDate,
      setExamDate,
      focoFuturo,
      setFocoFuturo,
      mostrarTodasFuturas,
      setMostrarTodasFuturas,
      confirmRemove,
      setConfirmRemove,
      mergeConfirm,
      setMergeConfirm
    };
  }

  // src/client/hooks/usePanelRefs.ts
  function usePanelRefs(initialState) {
    const { React } = getRuntime();
    const stateRef = React.useRef(initialState);
    const hostRef = React.useRef({ ok: false, savedAt: "" });
    const pushRef = React.useRef({ running: false, dirty: false, blocked: false });
    const formRef = React.useRef(null);
    const imagemRef = React.useRef(null);
    const explicacaoRef = React.useRef(null);
    const raizRef = React.useRef(null);
    const cartaoRef = React.useRef(null);
    const simuladoRef = React.useRef(null);
    const adiantandoRef = React.useRef(false);
    return {
      stateRef,
      hostRef,
      pushRef,
      formRef,
      imagemRef,
      explicacaoRef,
      raizRef,
      cartaoRef,
      simuladoRef,
      adiantandoRef
    };
  }

  // src/client/hooks/usePanelDerived.ts
  function deriveCore(input) {
    const { state, today, dailyLimit, extraToday, focoFuturo } = input;
    const cartoesTodos = asFlashcards(applyEdits(withTagOverrides(CARDS.concat(state.cards || []), state.tags), state.edits));
    const cards = cartoesTodos.filter((card) => !isHidden(state.ocultos, card.id));
    const cartoesPorTema = /* @__PURE__ */ new Map();
    for (const card of cartoesTodos) {
      const label = card.tag || defaultTag(card.materia, card.tema);
      const key = themeKey(label);
      if (!key) continue;
      const list = cartoesPorTema.get(key);
      if (list) list.push(card);
      else cartoesPorTema.set(key, [card]);
    }
    const limiteHoje = toLimit2(dailyLimit) + extraToday;
    const todasVencidas = dueCards(state.progress, cards, today);
    const respondidasHoje = reviewsToday(state.progress, today);
    const due = asFlashcards(queueForToday(state.progress, cards, state.themes, today, limiteHoje));
    const upcoming2 = upcomingList(state.progress, cards, today);
    const foco = focoFuturo ? cards.find((card) => card.id === focoFuturo) || null : null;
    const current = (foco && isDue(state.progress[foco.id], today) ? foco : null) || due[0] || null;
    const temas = themeRanking(state.themes, cards, state.progress, today);
    const leeches = cards.map((card) => ({ card, rec: normalizeRecord(state.progress[card.id]) })).filter((item) => item.rec.streak >= LEECH_AT);
    const variacoesPendentes = cards.filter((card) => Boolean(card.variacaoDe) && normalizeRecord(state.progress[card.id]).answeredOn === null).map((card) => ({ card, pai: cardPai(cards, card) }));
    const idsNaFila = new Set(due.map((card) => card.id));
    const variacoesForaDoTeto = variacoesPendentes.filter((item) => !idsNaFila.has(item.card.id) && todasVencidas.some((vencida) => vencida.id === item.card.id));
    const causasGerais = emptyCausas();
    for (const row of temas) {
      for (const key of CAUSAS) totalDeCausas(causasGerais, row, key);
    }
    const materiasDisponiveis = contarMateriasPorTema(temas);
    const temasEmpacotados = /* @__PURE__ */ new Set();
    for (const item of leeches) {
      temasEmpacotados.add(themeKey(item.card.tag || defaultTag(item.card.materia, item.card.tema)));
    }
    const diagnostico = diagnosticoCompleto(state, today);
    const piorMateria = diagnostico.find((row) => row.taxa !== null) || null;
    const materiasComErro = contarMateriasComErro(cards, state.progress);
    const areasComErro = areasComMarcacoes(materiasComErro);
    let hits = 0;
    let misses = 0;
    for (const card of cards) {
      const rec = normalizeRecord(state.progress[card.id]);
      hits += rec.hits;
      misses += rec.misses;
    }
    return {
      cartoesTodos,
      cards,
      cartoesPorTema,
      limiteHoje,
      todasVencidas,
      respondidasHoje,
      due,
      upcoming: upcoming2,
      foco,
      current,
      temas,
      leeches,
      variacoesPendentes,
      idsNaFila,
      variacoesForaDoTeto,
      causasGerais,
      materiasDisponiveis,
      temasEmpacotados,
      diagnostico,
      piorMateria,
      materiasComErro,
      areasComErro,
      hits,
      misses
    };
  }
  function totalDeCausas(total, row, key) {
    total[key] += toCausas(row.causas)[key];
  }
  function contarMateriasPorTema(temas) {
    const contagem = /* @__PURE__ */ new Map();
    for (const row of temas) {
      for (const materia of row.materias || []) {
        contagem.set(materia, (contagem.get(materia) || 0) + 1);
      }
    }
    return [...contagem.entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  }
  function contarMateriasComErro(cards, progress) {
    const contagem = /* @__PURE__ */ new Map();
    for (const card of cards) {
      if (normalizeRecord(progress[card.id]).misses <= 0) continue;
      const materia = typeof card.materia === "string" && card.materia !== "" ? card.materia : "Geral";
      contagem.set(materia, (contagem.get(materia) || 0) + 1);
    }
    return [...contagem.entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  }
  function areasComMarcacoes(materiasComErro) {
    const vistas = /* @__PURE__ */ new Set();
    for (const [materia] of materiasComErro) {
      const area2 = areaDaMateria(materia);
      if (area2 !== "") vistas.add(area2);
    }
    return Object.keys(AREAS).concat("Outras").filter((area2) => vistas.has(area2));
  }
  function filtrarTemas(temas, cartoesPorTema, temasEmpacotados, statusFiltro, materiaFiltro, buscaChave) {
    return temas.filter((row) => {
      if (statusFiltro === "atencao" && !(row.level <= 1 && row.misses > 0)) return false;
      if (statusFiltro === "hoje" && row.due === 0) return false;
      if (statusFiltro === "dominados" && row.level !== THEME_MAX) return false;
      if (statusFiltro === "empacotados" && !temasEmpacotados.has(row.key)) return false;
      if (materiaFiltro !== "" && !(row.materias || []).includes(materiaFiltro)) return false;
      if (buscaChave !== "") {
        const doTema = cartoesPorTema.get(row.key) || [];
        const casa = normalizaBusca(row.label).includes(buscaChave) || (row.materias || []).some((materia) => normalizaBusca(materia).includes(buscaChave)) || doTema.some((card) => normalizaBusca(card.pergunta).includes(buscaChave));
        if (!casa) return false;
      }
      return true;
    });
  }
  function derivePanel(input) {
    const core = deriveCore(input);
    const buscaChave = normalizaBusca(input.busca);
    const temasFiltrados = filtrarTemas(
      core.temas,
      core.cartoesPorTema,
      core.temasEmpacotados,
      input.statusFiltro,
      input.materiaFiltro,
      buscaChave
    );
    return {
      ...core,
      buscaChave,
      temasFiltrados,
      faixaConstancia: constancia(input.state.daily, input.today, { janela: input.faixaDias }),
      evolucao: evolucaoSemanal(input.state.semanas, input.today, input.state.themes),
      filtrosAtivos: input.statusFiltro !== "todos" || input.materiaFiltro !== "" || input.busca !== ""
    };
  }
  function usePanelDerived(input) {
    const { React } = getRuntime();
    const { state, today, faixaDias, statusFiltro, materiaFiltro, busca } = input;
    const core = React.useMemo(
      () => deriveCore(input),
      [state, today, input.dailyLimit, input.extraToday, input.focoFuturo]
    );
    const faixaConstancia = React.useMemo(
      () => constancia(state.daily, today, { janela: faixaDias }),
      [state.daily, today, faixaDias]
    );
    const evolucao = React.useMemo(
      () => evolucaoSemanal(state.semanas, today, state.themes),
      [state.semanas, today, state.themes]
    );
    const buscaChave = normalizaBusca(busca);
    const temasFiltrados = React.useMemo(
      () => filtrarTemas(
        core.temas,
        core.cartoesPorTema,
        core.temasEmpacotados,
        statusFiltro,
        materiaFiltro,
        buscaChave
      ),
      [core.temas, core.cartoesPorTema, core.temasEmpacotados, statusFiltro, materiaFiltro, buscaChave]
    );
    const filtrosAtivos = statusFiltro !== "todos" || materiaFiltro !== "" || busca !== "";
    return {
      ...core,
      buscaChave,
      temasFiltrados,
      faixaConstancia,
      evolucao,
      filtrosAtivos
    };
  }

  // src/client/hooks/useHostSync.ts
  var PushHttpError = class extends Error {
    info;
    constructor(message, info) {
      super(message);
      this.info = info;
    }
  };
  function useHostSync(options) {
    const { React } = getRuntime();
    const { base, host, sources, questions, refs } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const { setState, setNotice } = base;
    const {
      setSaved,
      setMode,
      setModeLoaded,
      setDailyLimit,
      setZone,
      setWorkspaceRoot,
      dailyLimit
    } = host;
    const { setLocalSaveOk } = sources;
    const { stateRef, hostRef, pushRef } = refs;
    const settingsSeqRef = React.useRef(0);
    const aliveRef = React.useRef({ alive: true });
    const pullInFlightRef = React.useRef(false);
    const applySettings = (data) => {
      if (!isRecord(data) || !isRecord(data.settings)) return;
      const settings = data.settings;
      if (typeof settings.submitFromChats === "boolean") setMode(settings.submitFromChats);
      if (isValidTimeZone(settings.timeZone)) setZone(settings.timeZone);
      const limite = Number(settings.dailyLimit);
      if (Number.isInteger(limite) && limite >= 1 && limite <= DAILY_LIMIT_MAX) setDailyLimit(limite);
      const pastas = Array.isArray(settings.workspaceRoots) ? settings.workspaceRoots : [];
      setWorkspaceRoot(typeof pastas[0] === "string" ? pastas[0] : "");
      if (typeof settings.examName === "string") sources.setExamName(settings.examName);
      if (typeof settings.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(settings.examDate)) {
        questions.setExamDate(settings.examDate);
      } else {
        questions.setExamDate("");
      }
      if (typeof settings.sourcesEnabled === "boolean") sources.setSourcesEnabled(settings.sourcesEnabled);
      if (typeof settings.allowSourceRequests === "boolean") sources.setAllowSourceRequests(settings.allowSourceRequests);
      if (Array.isArray(settings.allowedDomains)) {
        sources.setAllowedDomains(settings.allowedDomains.filter((item) => typeof item === "string" && item.trim() !== ""));
      }
    };
    const refreshSettings = () => {
      if (typeof fetch !== "function") return Promise.resolve(false);
      const seq = settingsSeqRef.current + 1;
      settingsSeqRef.current = seq;
      return fetch(HOST_SETTINGS, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!aliveRef.current.alive || settingsSeqRef.current !== seq) return false;
        applySettings(data);
        return true;
      }).catch(() => false);
    };
    function runPush() {
      if (!aliveRef.current.alive) return;
      if (typeof fetch !== "function") {
        setSaved("local");
        return;
      }
      if (pushRef.current.blocked) return;
      if (pushRef.current.running) {
        pushRef.current.dirty = true;
        return;
      }
      pushRef.current.running = true;
      const sent = diskPayload(stateRef.current);
      fetch(HOST_STATE, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ state: sent })
      }).then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok) {
          throw new PushHttpError("http " + response.status, pushErrorInfo(response, body));
        }
        return body;
      }).then((data) => {
        if (!aliveRef.current.alive) return;
        const payload = isRecord(data) ? data : {};
        hostRef.current.ok = true;
        if (typeof payload.savedAt === "string") hostRef.current.savedAt = payload.savedAt;
        if (payload.state) {
          const remote = migrateState(payload.state);
          const currentState = stateRef.current;
          const merged = mergePanelStates(currentState, remote);
          const next = { ...merged, last: currentState.last, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
          if (contentKey(next) !== contentKey(currentState)) {
            stateRef.current = next;
            setState(next);
            setLocalSaveOk(saveState(next));
          }
        }
        setSaved("disk");
        if (contentKey(diskPayload(stateRef.current)) !== contentKey(sent)) {
          pushRef.current.dirty = true;
        }
      }).catch((error) => {
        if (!aliveRef.current.alive) return;
        hostRef.current.ok = false;
        setSaved("local");
        if (error instanceof PushHttpError && error.info.tooLarge) {
          pushRef.current.blocked = true;
          pushRef.current.dirty = false;
          setNotice(t("noticeTooLarge"));
        }
      }).finally(() => {
        pushRef.current.running = false;
        if (aliveRef.current.alive && pushRef.current.dirty && !pushRef.current.blocked) {
          pushRef.current.dirty = false;
          runPush();
        }
      });
    }
    const pullState = () => {
      if (typeof fetch !== "function" || !aliveRef.current.alive || pullInFlightRef.current) {
        return Promise.resolve(false);
      }
      pullInFlightRef.current = true;
      return fetch(HOST_STATE, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!aliveRef.current.alive) return false;
        hostRef.current.ok = true;
        setSaved("disk");
        if (!isRecord(data) || !data.state) return true;
        const diskAt = isRecord(data.state) && typeof data.state.savedAt === "string" ? data.state.savedAt : "";
        if (diskAt !== "" && diskAt === hostRef.current.savedAt) return true;
        hostRef.current.savedAt = diskAt;
        const local = stateRef.current;
        const disk = migrateState(data.state);
        const localIds = new Set((local.cards || []).map((card) => card.id));
        const chegouDoChat = (disk.cards || []).some((card) => !localIds.has(card.id) && card.origem === "chat");
        const temasAntes = themeContentKey(local.themes);
        const progressoAntes = contentKey({ version: 2, progress: local.progress, cards: [], deleted: [], themes: {} });
        const merged = mergePanelStates(local, disk);
        const next = { ...merged, last: local.last, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
        if (contentKey(next) !== contentKey(local)) {
          stateRef.current = next;
          setState(next);
          setLocalSaveOk(saveState(next));
          const temaMudou = themeContentKey(next.themes) !== temasAntes;
          const progressoMudou = contentKey({ version: 2, progress: next.progress, cards: [], deleted: [], themes: {} }) !== progressoAntes;
          setNotice(chegouDoChat ? t("noticeNewChatCard") : temaMudou && !progressoMudou ? t("noticeThemeProgress") : t("noticeOtherDevice"));
        }
        if (!pushRef.current.blocked && contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
          runPush();
        }
        return true;
      }).catch(() => {
        if (aliveRef.current.alive) {
          hostRef.current.ok = false;
          setSaved("local");
        }
        return false;
      }).finally(() => {
        pullInFlightRef.current = false;
      });
    };
    const commit = (next) => {
      pushRef.current.blocked = false;
      const stamped = { ...next, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
      stateRef.current = stamped;
      setState(stamped);
      setLocalSaveOk(saveState(stamped, stamped.updatedAt));
      runPush();
    };
    React.useEffect(() => {
      aliveRef.current.alive = true;
      let alive = true;
      if (typeof fetch !== "function") {
        setSaved("local");
        return () => {
          alive = false;
          aliveRef.current.alive = false;
        };
      }
      fetch(HOST_STATE, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!alive) return;
        hostRef.current.ok = true;
        setSaved("disk");
        if (!isRecord(data) || !data.state) {
          runPush();
          return;
        }
        const disk = migrateState(data.state);
        hostRef.current.savedAt = isRecord(data.state) && typeof data.state.savedAt === "string" ? data.state.savedAt : "";
        const local = stateRef.current;
        const merged = mergePanelStates(local, disk);
        const next = { ...merged, last: local.last, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
        if (contentKey(next) !== contentKey(local)) {
          stateRef.current = next;
          setState(next);
          setLocalSaveOk(saveState(next));
        }
        if (contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
          runPush();
        }
      }).catch(() => {
        if (!alive) return;
        hostRef.current.ok = false;
        setSaved("local");
      });
      return () => {
        alive = false;
        aliveRef.current.alive = false;
      };
    }, []);
    React.useEffect(() => {
      let alive = true;
      if (typeof fetch !== "function") {
        setModeLoaded(true);
        return () => {
          alive = false;
        };
      }
      fetch(HOST_SETTINGS, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!alive) return;
        applySettings(data);
        setModeLoaded(true);
      }).catch(() => {
        if (alive) setModeLoaded(true);
      });
      return () => {
        alive = false;
      };
    }, []);
    const changeLimit = (value) => {
      if (!aliveRef.current.alive) return;
      const limite = Number(value);
      if (!Number.isInteger(limite) || limite < 1 || limite > DAILY_LIMIT_MAX) return;
      const anterior = dailyLimit;
      setDailyLimit(limite);
      setNotice(t("noticeDailyLimit", { count: limite }));
      if (typeof fetch !== "function") return;
      fetch(HOST_SETTINGS, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dailyLimit: limite })
      }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!aliveRef.current.alive) return;
        if (isRecord(data) && data.settings) applySettings(data);
      }).catch(() => {
        if (!aliveRef.current.alive) return;
        setDailyLimit(anterior);
        setNotice(t("errorDailyLimit"));
      });
    };
    return { applySettings, refreshSettings, pullState, commit, changeLimit };
  }

  // src/client/hooks/useSources.ts
  function useSources(options) {
    const { React } = getRuntime();
    const { base, sources, applySettings } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const { setNotice } = base;
    const {
      allowedDomains,
      domainDraft,
      setDomainDraft,
      setSourcesBlocked
    } = sources;
    const refreshSeqRef = React.useRef(0);
    const aliveRef = React.useRef({ alive: true });
    const refreshSources = () => {
      if (typeof fetch !== "function" || !aliveRef.current.alive) return Promise.resolve(false);
      const seq = refreshSeqRef.current + 1;
      refreshSeqRef.current = seq;
      return fetch(HOST_SOURCES, { headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!aliveRef.current.alive || seq !== refreshSeqRef.current) return false;
        const lista = isRecord(data) && Array.isArray(data.blocked) ? data.blocked : [];
        setSourcesBlocked(lista.filter((item) => isRecord(item) && typeof item.host === "string"));
        return true;
      }).catch(() => false);
    };
    React.useEffect(() => {
      aliveRef.current.alive = true;
      void refreshSources();
      return () => {
        aliveRef.current.alive = false;
      };
    }, []);
    const salvarAjuste = (patch, aoFalhar, aoConcluir) => {
      if (typeof fetch !== "function") {
        if (aoFalhar) aoFalhar(t("serverNoResponse"));
        return;
      }
      fetch(HOST_SETTINGS, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch)
      }).then((response) => response.json().catch(() => null).then((data) => {
        if (!response.ok) {
          const erro = isRecord(data) && isRecord(data.error) ? data.error : null;
          const motivo = erro && typeof erro.message === "string" ? erro.message : "http " + response.status;
          throw new Error(motivo);
        }
        return data;
      })).then((data) => {
        if (isRecord(data) && data.settings) applySettings(data);
        if (aoConcluir) aoConcluir();
      }).catch((error) => {
        if (aoFalhar) aoFalhar(errorMessage(error));
      });
    };
    const addDomain = () => {
      const texto3 = domainDraft.trim();
      if (texto3 === "") {
        setNotice(t("noticeSourceEmptyInput"));
        return;
      }
      salvarAjuste({ allowedDomains: [...allowedDomains, texto3] }, (motivo) => {
        setNotice(t("noticeSourceRejected") + (motivo ? " " + motivo : ""));
      }, () => {
        setDomainDraft("");
        setNotice(t("noticeSourceAdded"));
      });
    };
    const removeDomain = (domain) => {
      const proxima = allowedDomains.filter((item) => item !== domain);
      salvarAjuste({ allowedDomains: proxima }, (motivo) => {
        setNotice(t("noticeSourceRemoveError") + (motivo ? " " + motivo : ""));
      }, () => setNotice(t("noticeSourceRemoved")));
    };
    const allowBlockedHost = (host) => {
      const proxima = allowedDomains.includes(host) ? allowedDomains : [...allowedDomains, host];
      salvarAjuste({ allowedDomains: proxima }, (motivo) => {
        setNotice(t("noticeSourceUnlockError") + (motivo ? " " + motivo : ""));
      }, () => {
        setNotice(t("noticeSourceUnlocked", { host }));
        refreshSources();
      });
    };
    const clearBlockedList = () => {
      if (typeof fetch !== "function") return;
      fetch(HOST_SOURCES + "/clear", { method: "POST" }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then(() => {
        setSourcesBlocked([]);
        setNotice(t("noticeBlockedCleared"));
      }).catch(() => setNotice(t("noticeBlockedClearError")));
    };
    return { refreshSources, addDomain, removeDomain, allowBlockedHost, clearBlockedList };
  }

  // src/client/hooks/useReviewSession.ts
  function useReviewSession(options) {
    const { React } = getRuntime();
    const { appCtx, base, host, ui, display, sources, questions, refs, derived, commit } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const {
      state,
      setRevealed,
      setHint,
      showForm,
      notice,
      setNotice
    } = base;
    const { zone, setExtraToday } = host;
    const { resultado, setResultado, enviando, setEnviando, setBusca, setStatusFiltro, setMateriaFiltro } = ui;
    const { today, setToday, setKatex } = display;
    const { setFocoFuturo, focoFuturo, setLacunasVisiveis, examDate } = questions;
    const { stateRef, explicacaoRef, formRef, cartaoRef, raizRef, adiantandoRef } = refs;
    const { current, cards, cartoesTodos, temas, upcoming: upcoming2, limiteHoje, todasVencidas } = derived;
    const { workspaceRoot } = sources;
    React.useEffect(() => {
      let vivo = true;
      carregarKatex().then((motor) => {
        if (vivo && motor) setKatex(motor);
      });
      return () => {
        vivo = false;
      };
    }, []);
    React.useEffect(() => {
      const tick = () => setToday(todayISO(zone));
      tick();
      const timer = setInterval(tick, 3e4);
      return () => clearInterval(timer);
    }, [zone]);
    React.useEffect(() => {
      setExtraToday(0);
    }, [today]);
    React.useEffect(() => {
      if (!showForm || !formRef.current) return;
      if (typeof formRef.current.scrollIntoView !== "function") return;
      formRef.current.scrollIntoView({ block: "start", behavior: "smooth" });
    }, [showForm]);
    React.useEffect(() => {
      if (!resultado) return;
      rolarParaTopoDoCartao(cartaoRef.current, raizRef.current);
    }, [resultado]);
    React.useEffect(() => {
      if (!notice) return void 0;
      const timer = setTimeout(() => setNotice(""), 6e3);
      return () => clearTimeout(timer);
    }, [notice]);
    const currentId = current ? current.id : "";
    React.useEffect(() => {
      setRevealed(false);
      setHint(0);
      setLacunasVisiveis(false);
      if (explicacaoRef.current) explicacaoRef.current.value = "";
    }, [currentId]);
    React.useEffect(() => {
      if (!focoFuturo) return;
      const cartao = cards.find((card) => card.id === focoFuturo);
      if (!cartao || !isDue(state.progress[focoFuturo], today)) setFocoFuturo("");
    }, [focoFuturo, cards, state.progress, today]);
    const temaDoCartao = (card) => {
      const label = card ? card.tag || defaultTag(card.materia, card.tema) : "";
      return temas.find((row) => row.key === themeKey(label)) || null;
    };
    const abrirConfiguracoes = () => openPluginSettings(appCtx, PACKAGE_NAME);
    const iniciarChat = (tipo, cardAlvo, resultadoAlvo, workspaceRootAlvo) => {
      const resultadoAtual = resultadoAlvo === void 0 ? resultado : resultadoAlvo;
      const cwd = workspaceRootAlvo === void 0 ? workspaceRoot : workspaceRootAlvo;
      const alvo = cardAlvo || resultadoAtual && resultadoAtual.card;
      if (!alvo || enviando !== "") return;
      const sessions = serviceOf(appCtx, "sessions");
      const uiWorkspace = serviceOf(appCtx, "uiWorkspace");
      const workspaces = serviceOf(appCtx, "workspaces");
      const tema = temaDoCartao(alvo);
      const tag = alvo.tag || defaultTag(alvo.materia, alvo.tema);
      const explicacao = stateRef.current.explicacoes ? stateRef.current.explicacoes[alvo.id] : null;
      const erros = errosDoTema(cards, stateRef.current.progress, tag, 3);
      const texto3 = tipo === "variacao" ? montarPromptVariacao({ card: alvo, tema, t }) : tipo === "ajuda" ? montarPromptAjuda({ card: alvo, tema, erros, explicacao, t }) : montarPromptDestravar({
        card: alvo,
        tema,
        motivo: resultadoAtual ? resultadoAtual.causa : "",
        erros,
        explicacao,
        t
      });
      setEnviando(tipo);
      setNotice(tipo === "variacao" ? t("noticeChatVariationOpening") : tipo === "ajuda" ? t("noticeChatHelpOpening") : t("noticeChatUnlockOpening"));
      abrirConversa({ sessions, uiWorkspace, workspaces, cwd, texto: texto3, t }).then(() => setNotice(tipo === "variacao" ? t("noticeChatVariationOpened") : tipo === "ajuda" ? t("noticeChatHelpOpened") : t("noticeChatUnlockOpened"))).catch((error) => setNotice(t("noticeChatOpenError", {
        message: errorMessage(error) || t("noticeUnknownError")
      }))).finally(() => setEnviando(""));
    };
    const answer = (ok, causa) => {
      if (!current) return;
      const baseState = stateRef.current;
      const motivo = ok ? "" : normalizeCause(causa);
      const escrito = explicacaoRef.current ? explicacaoRef.current.value : "";
      const next = answerState(baseState, current, ok, today, (/* @__PURE__ */ new Date()).toISOString(), motivo, escrito);
      if (explicacaoRef.current) explicacaoRef.current.value = "";
      commit(next);
      const rec = next.progress[current.id];
      const nextDue = rec ? rec.nextDue : null;
      setRevealed(false);
      setHint(0);
      setLacunasVisiveis(false);
      setFocoFuturo("");
      setResultado({ card: current, ok, causa: motivo, nextDue });
      setNotice(ok ? t("resultCorrect", { date: fmtDate(nextDue, today) }) : motivo ? t("resultWrongCause", { cause: causaTexto(t, motivo, "short"), date: fmtDate(nextDue, today) }) : t("noticeWrongNoCause", { date: fmtDate(nextDue, today) }));
    };
    const snooze = () => {
      if (!current) return;
      commit(snoozeState(stateRef.current, current, today, (/* @__PURE__ */ new Date()).toISOString()));
      setRevealed(false);
      setHint(0);
      setLacunasVisiveis(false);
      setFocoFuturo("");
      setNotice(t("noticeSnoozed"));
    };
    const undo = () => {
      const baseState = stateRef.current;
      const last = baseState.last;
      if (!last) return;
      const at = (/* @__PURE__ */ new Date()).toISOString();
      const anterior = last.previous;
      const progress = { ...baseState.progress };
      progress[last.cardId] = anterior ? { ...anterior, at } : registroNeutro(at);
      const cartao = cartoesTodos.find((candidato) => candidato.id === last.cardId);
      const key = last.themeKey || (cartao ? themeKey(cartao.tag || defaultTag(cartao.materia, cartao.tema)) : "");
      commit({ ...baseState, progress, themes: undoTheme(last.themes, baseState.themes, key, at), last: null });
      setResultado(null);
      setNotice(t("noticeUndone"));
    };
    const lerBaseAtualizada = async () => {
      let baseState = stateRef.current;
      if (typeof fetch === "function") {
        try {
          const response = await fetch(HOST_STATE, { headers: { accept: "application/json" } });
          if (response.ok) {
            const data = await response.json();
            if (isRecord(data) && data.state) {
              const disco = migrateState(data.state);
              baseState = { ...mergePanelStates(baseState, disco), last: baseState.last, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
            }
          }
        } catch (e) {
        }
      }
      return baseState;
    };
    const adiantarUma = async (cardId = "") => {
      if (adiantandoRef.current) return;
      adiantandoRef.current = true;
      try {
        const baseState = await lerBaseAtualizada();
        const pedido = typeof cardId === "string" ? cardId : "";
        const alvo = alvoAdiantavel(
          upcomingList(baseState.progress, cards, today),
          baseState.progress,
          today,
          pedido,
          { permitirRespondidaHoje: pedido !== "" }
        );
        if (!alvo) {
          if (pedido !== "") {
            const atual2 = normalizeRecord(baseState.progress[pedido]);
            if (atual2.answeredOn === today) {
              setNotice(t("noticeAnsweredToday"));
            } else if (atual2.nextDue && atual2.nextDue <= today) {
              setFocoFuturo(pedido);
              setNotice(t("noticeAlreadyInQueue"));
            } else {
              setNotice(t("noticeQuestionUnavailable"));
            }
          } else {
            setNotice(t("noticeNoFutureReview"));
          }
          return;
        }
        const atual = normalizeRecord(baseState.progress[alvo.card.id]);
        if (!atual.nextDue || atual.nextDue <= today) {
          setFocoFuturo(alvo.card.id);
          setNotice(t("noticeCardAlreadyInQueue"));
          return;
        }
        const respondidas = reviewsToday(baseState.progress, today);
        const precisaVaga = respondidas >= limiteHoje;
        setExtraToday((atualExtra) => {
          const limite = toLimit2(host.dailyLimit) + atualExtra;
          const faltando = Math.max(0, respondidas - limite + 1);
          return faltando > 0 ? atualExtra + faltando : atualExtra;
        });
        const rec = adiantarRecord(atual, today, (/* @__PURE__ */ new Date()).toISOString());
        commit({ ...baseState, progress: { ...baseState.progress, [alvo.card.id]: rec } });
        setResultado(null);
        setFocoFuturo(alvo.card.id);
        setRevealed(false);
        setHint(0);
        setLacunasVisiveis(false);
        if (explicacaoRef.current) explicacaoRef.current.value = "";
        setNotice(t("noticePulled", {
          materia: alvo.card.materia,
          numero: alvo.card.numero,
          tag: alvo.card.tag || alvo.card.tema
        }) + (precisaVaga ? " " + t("noticeExtraSlot") : ""));
      } finally {
        adiantandoRef.current = false;
      }
    };
    const limparFiltros = () => {
      setStatusFiltro("todos");
      setMateriaFiltro("");
      setBusca("");
    };
    const quedaProva = (() => {
      const faltam = diasEntre(today, examDate);
      if (examDate === "" || faltam === null) return null;
      const carga = [];
      for (let i = 0; i < 7; i += 1) {
        const dia = addDays(today, i);
        let total = 0;
        for (const card of cards) {
          const rec = normalizeRecord(stateRef.current.progress[card.id]);
          if (!rec.nextDue) continue;
          if (i === 0 ? rec.nextDue <= dia : rec.nextDue === dia) total += 1;
        }
        carga.push({ dia, count: total });
      }
      const pendentes = todasVencidas.length;
      const ritmo = faltam > 0 && pendentes > 0 ? Math.ceil(pendentes / faltam) : null;
      return { faltam, carga, pendentes, ritmo, hoje: today };
    })();
    return {
      abrirConfiguracoes,
      iniciarChat,
      answer,
      snooze,
      undo,
      adiantarUma,
      limparFiltros,
      examLoad: quedaProva
    };
  }

  // src/client/hooks/useSimuladoEngine.ts
  function faseValida(value, fallback) {
    return value === "pergunta" || value === "revelado" || value === "marcado" || value === "resumo" ? value : fallback;
  }
  function useSimuladoEngine(options) {
    const { React } = getRuntime();
    const { base, ui, sim, questions, refs, cards, today, commit, fecharSimuladoCustom } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const { setNotice } = base;
    const { setResultado } = ui;
    const {
      simulado,
      setSimulado,
      minimizado,
      setMinimizado,
      caixaSimulado,
      setCaixaSimulado,
      simuladoQtd,
      simuladoSegundos,
      simuladoMateria,
      setSimuladoMateria,
      simuladoArea,
      setSimuladoArea,
      simuladoStatus,
      treinoLivre
    } = sim;
    const { setLacunasVisiveis } = questions;
    const { stateRef, simuladoRef, raizRef } = refs;
    React.useEffect(() => {
      if (!simulado || simulado.fase !== "pergunta" || minimizado) return void 0;
      const timer = setInterval(() => {
        setSimulado((atual) => {
          if (!atual) return atual;
          const avancado = ticSimulado(atual);
          if (!avancado) return atual;
          return {
            ...atual,
            restante: avancado.restante,
            fase: faseValida(avancado.fase, atual.fase),
            esgotado: avancado.esgotado === true
          };
        });
      }, 1e3);
      return () => clearInterval(timer);
    }, [simulado ? simulado.fase : "", simulado ? simulado.indice : -1, minimizado]);
    React.useEffect(() => {
      if (simulado && simulado.esgotado && simulado.fase === "revelado") {
        setNotice(t("noticeTimeUp"));
      }
    }, [simulado ? simulado.esgotado : false, simulado ? simulado.fase : ""]);
    React.useEffect(() => {
      if (!caixaSimulado || !simuladoRef.current) return;
      if (typeof simuladoRef.current.scrollIntoView !== "function") return;
      simuladoRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, [caixaSimulado]);
    const escolherMateriaSimulado = (materia) => {
      setSimuladoMateria(materia);
      if (materia !== "") setSimuladoArea("");
    };
    const escolherAreaSimulado = (area2) => {
      setSimuladoArea(area2);
      if (area2 !== "" && simuladoMateria !== "" && areaDaMateria(simuladoMateria) !== area2) {
        setSimuladoMateria("");
      }
    };
    const abrirBateria = (lista, filtros) => {
      const duracao = Number(simuladoSegundos) || 150;
      setSimulado({
        itens: lista.itens.map((id) => String(id)),
        indice: 0,
        fase: "pergunta",
        restante: duracao,
        duracao,
        esgotado: false,
        respostas: [],
        semente: lista.semente,
        filtros,
        livre: treinoLivre
      });
      setMinimizado(false);
      setCaixaSimulado(false);
      setResultado(null);
      setLacunasVisiveis(false);
      if (raizRef.current && typeof raizRef.current.scrollTo === "function") {
        raizRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    const iniciarSimulado = () => {
      const lista = montarSimulado(cards, stateRef.current.progress, {
        quantidade: simuladoQtd,
        semente: Date.now(),
        materia: simuladoMateria,
        area: simuladoArea,
        status: simuladoStatus,
        themes: stateRef.current.themes
      });
      if (lista.itens.length === 0) {
        setNotice(simuladoMateria === "" && simuladoArea === "" && simuladoStatus === "todos" ? t("noticeSimNoErrors") : t("noticeSimNoFilter"));
        return;
      }
      abrirBateria(lista, {
        materia: String(lista.filtros.materia || ""),
        area: String(lista.filtros.area || ""),
        status: String(lista.filtros.status || "todos"),
        tema: ""
      });
      setNotice(lista.itens.length < lista.pedido ? t("noticeSimStartedFewer", { count: lista.itens.length }) : t("noticeSimStarted", { count: lista.itens.length }));
    };
    const treinarTema = (key, label) => {
      const lista = montarSimulado(cards, stateRef.current.progress, {
        tema: key,
        quantidade: simuladoQtd,
        semente: Date.now()
      });
      if (lista.itens.length === 0) {
        setNotice(t("themeEmpty"));
        return;
      }
      fecharSimuladoCustom();
      abrirBateria(lista, {
        materia: "",
        area: "",
        status: "todos",
        tema: label
      });
      setNotice(t("noticeSimStarted", { count: lista.itens.length }));
    };
    const revelarSimulado = () => {
      setSimulado((atual) => atual && atual.fase === "pergunta" ? { ...atual, fase: "revelado" } : atual);
    };
    const marcarSimulado = (ok, causa) => {
      const atual = simulado;
      if (!atual || atual.fase !== "revelado") return;
      const cardId = atual.itens[atual.indice];
      const card = cards.find((candidato) => candidato.id === cardId) || null;
      const segundos = segundosUsados(atual);
      const motivo = ok ? "" : normalizeCause(causa);
      if (card && !atual.livre) {
        commit(answerState(stateRef.current, card, ok, today, (/* @__PURE__ */ new Date()).toISOString(), motivo));
      }
      setSimulado({
        ...atual,
        fase: "marcado",
        respostas: atual.respostas.concat([{
          cardId,
          ok,
          causa: motivo,
          segundos,
          esgotado: !!atual.esgotado
        }])
      });
    };
    const pularSimulado = () => {
      const atual = simulado;
      if (!atual || atual.fase === "marcado" || atual.fase === "resumo") return;
      const cardId = atual.itens[atual.indice];
      setSimulado({
        ...atual,
        fase: "marcado",
        respostas: atual.respostas.concat([{
          cardId,
          ok: null,
          causa: "",
          segundos: segundosUsados(atual),
          esgotado: !!atual.esgotado
        }])
      });
    };
    const proximaSimulado = () => {
      const atual = simulado;
      if (!atual) return;
      if (atual.indice + 1 >= atual.itens.length) {
        setSimulado({ ...atual, fase: "resumo" });
        return;
      }
      setLacunasVisiveis(false);
      setSimulado({
        ...atual,
        indice: atual.indice + 1,
        fase: "pergunta",
        restante: atual.duracao,
        esgotado: false
      });
    };
    const fecharSimulado = () => {
      setSimulado(null);
      setNotice(t("noticeSimClosed"));
    };
    return {
      escolherMateriaSimulado,
      escolherAreaSimulado,
      iniciarSimulado,
      revelarSimulado,
      marcarSimulado,
      pularSimulado,
      proximaSimulado,
      fecharSimulado,
      treinarTema
    };
  }

  // src/client/hooks/useThemeAdmin.ts
  function useThemeAdmin(options) {
    const { base, ui, questions, refs, temas, commit } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const { setNotice, setEditingTheme, themeDraft, setThemeDraft } = base;
    const {
      setMesclando,
      setDestinoMescla,
      destinoMescla,
      detalheTema,
      setDetalheTema
    } = ui;
    const { mergeConfirm, setMergeConfirm } = questions;
    const { stateRef } = refs;
    const saveThemeName = (key) => {
      try {
        const next = renameThemeInState(stateRef.current, key, themeDraft, (/* @__PURE__ */ new Date()).toISOString());
        commit(next);
        setEditingTheme("");
        setThemeDraft("");
        setNotice(t("noticeThemeRenamed"));
      } catch (error) {
        const mensagem = error instanceof Error && /ja existe/.test(error.message) ? t("noticeThemeExists") : error instanceof Error && /informe a tag/.test(error.message) ? t("noticeThemeEmpty") : t("noticeThemeRenameError");
        setNotice(mensagem);
      }
    };
    const salvarMescla = (fromKey, fromLabel) => {
      if (destinoMescla === "") {
        setNotice(t("noticeMergeNoTarget"));
        return;
      }
      const destino = temas.find((row) => row.key === destinoMescla);
      const alvo = destino ? destino.label : t("chooseTheme");
      setMergeConfirm({ fromKey, fromLabel, intoKey: destinoMescla, intoLabel: alvo });
    };
    const confirmarMescla = () => {
      if (!mergeConfirm) return;
      const { fromKey, intoKey } = mergeConfirm;
      setMergeConfirm(null);
      try {
        const next = mergeThemesInState(stateRef.current, fromKey, intoKey, (/* @__PURE__ */ new Date()).toISOString());
        commit(next);
        setMesclando("");
        setDestinoMescla("");
        if (detalheTema === fromKey) setDetalheTema("");
        setNotice(t("noticeMerged"));
      } catch (error) {
        setNotice(error instanceof Error && /diferente/.test(error.message) ? t("noticeMergeSame") : t("noticeMergeError"));
      }
    };
    return { saveThemeName, salvarMescla, confirmarMescla };
  }

  // src/client/lib/image.ts
  function comprimirImagem(file, t = defaultT) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
        reject(new Error(t("imageChooseType")));
        return;
      }
      if (typeof document === "undefined" || typeof Image === "undefined") {
        reject(new Error(t("imagePrepareUnsupported")));
        return;
      }
      const imagem = new Image();
      const url = URL.createObjectURL(file);
      imagem.onload = () => {
        const limite = 1400;
        const escala = Math.min(1, limite / Math.max(imagem.width, imagem.height));
        const largura = Math.max(1, Math.round(imagem.width * escala));
        const altura = Math.max(1, Math.round(imagem.height * escala));
        const canvas = document.createElement("canvas");
        canvas.width = largura;
        canvas.height = altura;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error(t("imagePrepareUnsupported")));
          return;
        }
        ctx.drawImage(imagem, 0, 0, largura, altura);
        URL.revokeObjectURL(url);
        const tipo = file.type === "image/png" ? "image/png" : "image/jpeg";
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error(t("imagePrepareFailed")));
            return;
          }
          const leitor = new FileReader();
          leitor.onload = () => resolve({
            data: String(leitor.result).replace(/^data:[^;]+;base64,/, ""),
            mediaType: blob.type,
            width: largura,
            height: altura
          });
          leitor.onerror = () => reject(new Error(t("imageReadFailed")));
          leitor.readAsDataURL(blob);
        }, tipo, 0.9);
      };
      imagem.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(t("imageInvalid")));
      };
      imagem.src = url;
    });
  }
  async function enviarImagem(dados, t = defaultT) {
    const resposta = await fetch(HOST_IMAGE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: dados.data })
    });
    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = isRecord(corpo) && isRecord(corpo.error) ? corpo.error : null;
      const detalhe = erro && typeof erro.message === "string" ? erro.message : "";
      throw new Error(detalhe || t("imageUploadFailed"));
    }
    const payload = isRecord(corpo) ? corpo : null;
    const image = payload && isRecord(payload.image) ? payload.image : null;
    const id = image ? image.id : null;
    if (typeof id !== "string") {
      throw new Error(t("imageServerMissing"));
    }
    return {
      id,
      mediaType: image && typeof image.mediaType === "string" && image.mediaType ? image.mediaType : dados.mediaType,
      width: dados.width,
      height: dados.height,
      alt: ""
    };
  }

  // src/client/hooks/useCardAdmin.ts
  function useCardAdmin(options) {
    const { base, host, ui, display, questions, refs, commit } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const { setNotice, setShowForm, draft, setDraft } = base;
    const { setExtraToday } = host;
    const {
      setEditandoCartao,
      editDraft,
      setEditDraft
    } = ui;
    const { setEnviandoImagem, alvoImagem, setAlvoImagem } = display;
    const { confirmRemove, setConfirmRemove } = questions;
    const { stateRef, imagemRef } = refs;
    const EDIT_LIMITS = {
      pergunta: config.edits.question,
      resposta: config.edits.answer,
      dica: config.edits.hint,
      dica2: config.edits.hint2
    };
    const EXTRA_STEP = config.daily.extraStep;
    const abrirEdicao = (card) => {
      if (!card) return;
      setEditandoCartao(card.id);
      setEditDraft({
        pergunta: card.pergunta || "",
        resposta: card.resposta || "",
        dica: cardDica(card),
        dica2: cardDica2(card),
        imagem: normalizeImage(card.imagem)
      });
    };
    const salvarEdicao = (cardId) => {
      if (!editDraft) return;
      const pergunta = editDraft.pergunta.trim();
      const resposta = editDraft.resposta.trim();
      if (pergunta === "" || resposta === "") {
        setNotice(t("noticeEditRequired"));
        return;
      }
      const state = stateRef.current;
      const edits = { ...normalizeEdits(state.edits) };
      edits[cardId] = {
        pergunta: pergunta.slice(0, EDIT_LIMITS.pergunta),
        resposta: resposta.slice(0, EDIT_LIMITS.resposta),
        dica: editDraft.dica.trim().slice(0, EDIT_LIMITS.dica),
        dica2: editDraft.dica2.trim().slice(0, EDIT_LIMITS.dica2),
        imagem: editDraft.imagem || null,
        at: (/* @__PURE__ */ new Date()).toISOString()
      };
      commit({ ...state, edits });
      setEditandoCartao("");
      setEditDraft(null);
      setNotice(t("noticeEditSaved"));
    };
    const escolherImagem = (alvo) => {
      setAlvoImagem(alvo);
      if (imagemRef.current) imagemRef.current.click();
    };
    const anexarImagem = (file, alvo) => {
      if (!file) return;
      const onde = alvo || alvoImagem;
      setEnviandoImagem(onde === "edicao" ? "edicao" : "nova");
      comprimirImagem(file, t).then((dados) => enviarImagem(dados, t)).then((imagem) => {
        if (onde === "edicao") setEditDraft((atual) => atual ? { ...atual, imagem } : atual);
        else setDraft((atual) => ({ ...atual, imagem }));
        setNotice(t("noticeImageAttached"));
      }).catch((error) => setNotice(t("noticeImageAttachError", {
        message: errorMessage(error) || t("noticeUnknownError")
      }))).finally(() => setEnviandoImagem(""));
    };
    const aoEscolherArquivo = (event) => {
      const arquivo = event.target.files && event.target.files[0] ? event.target.files[0] : null;
      event.target.value = "";
      if (arquivo) anexarImagem(arquivo, alvoImagem);
    };
    const removerImagem = (alvo) => {
      if (alvo === "edicao") setEditDraft((atual) => atual ? { ...atual, imagem: null } : atual);
      else setDraft((atual) => ({ ...atual, imagem: null }));
    };
    const colarImagem = (event, alvo) => {
      const itens = event && event.clipboardData && event.clipboardData.items ? [...event.clipboardData.items] : [];
      const item = itens.find((candidato) => candidato.kind === "file" && /^image\//.test(candidato.type));
      if (!item) return;
      const arquivo = item.getAsFile();
      if (!arquivo) return;
      event.preventDefault();
      anexarImagem(arquivo, alvo);
    };
    const arquivarCartao = (cardId, oculto) => {
      const state = stateRef.current;
      commit({ ...state, ocultos: setHidden(state.ocultos, cardId, oculto, (/* @__PURE__ */ new Date()).toISOString()) });
      setNotice(oculto ? t("noticeCardArchived") : t("noticeCardRestored"));
    };
    const revisarAgora = () => {
      setExtraToday((atual) => atual + EXTRA_STEP);
      setNotice(t("noticeMoreReviews", { step: EXTRA_STEP }));
    };
    const startSmallCard = (card) => {
      if (!card) return;
      const tag = card.tag || defaultTag(card.materia, card.tema);
      setDraft({
        materia: card.materia,
        tema: card.tema,
        tag,
        pergunta: "",
        resposta: "",
        dica: "",
        dica2: "",
        alternativas: ["", ""],
        correta: 0,
        imagem: null
      });
      setShowForm(true);
      setNotice(t("noticeSmallCard"));
    };
    const addCard = () => {
      const pergunta = draft.pergunta.trim();
      const resposta = draft.resposta.trim();
      if (!pergunta || !resposta) {
        setNotice(t("noticeAddRequired"));
        return;
      }
      const alternativas = draft.alternativas.map((valor) => valor.trim());
      while (alternativas.length > config.simulado.minAlternatives && alternativas[alternativas.length - 1] === "") {
        alternativas.pop();
      }
      const lidas = normalizarAlternativas(alternativas, draft.correta);
      if (!lidas) {
        setNotice(t("noticeAlternativesRequired"));
        return;
      }
      const state = stateRef.current;
      const materia = draft.materia.trim() || "Geral";
      const tema = draft.tema.trim() || "Sem tema";
      const at = (/* @__PURE__ */ new Date()).toISOString();
      const tag = normalizeTag(draft.tag) || defaultTag(materia, tema);
      const card = {
        id: newId(),
        numero: nextNumero(state.cards, "Extra"),
        materia,
        tema,
        tag,
        pergunta,
        resposta,
        dica: draft.dica.trim(),
        dica2: draft.dica2.trim(),
        alternativas: lidas.alternativas,
        correta: lidas.correta,
        imagem: draft.imagem || null,
        tipo: "outro",
        referencia: "",
        origem: "manual",
        at
      };
      commit({
        ...state,
        cards: state.cards.concat(card),
        themes: applyThemeResult(state.themes, { tag, acertos: 0, erros: 0, at })
      });
      setDraft({
        materia: "",
        tema: "",
        tag: "",
        pergunta: "",
        resposta: "",
        dica: "",
        dica2: "",
        alternativas: ["", ""],
        correta: 0,
        imagem: null
      });
      setShowForm(false);
      setNotice(t("noticeCardAdded"));
    };
    const confirmarRemoveCard = () => {
      const id = confirmRemove;
      setConfirmRemove("");
      if (!id) return;
      const state = stateRef.current;
      const progress = { ...state.progress };
      delete progress[id];
      commit({
        ...state,
        cards: state.cards.filter((card) => card.id !== id),
        deleted: (state.deleted || []).concat({ id, at: (/* @__PURE__ */ new Date()).toISOString() }),
        progress,
        last: state.last && state.last.cardId === id ? null : state.last
      });
      setNotice(t("noticeCardRemoved"));
    };
    const pedirRemoveCard = (id) => {
      setConfirmRemove(id);
    };
    return {
      abrirEdicao,
      salvarEdicao,
      escolherImagem,
      aoEscolherArquivo,
      removerImagem,
      colarImagem,
      arquivarCartao,
      revisarAgora,
      startSmallCard,
      addCard,
      confirmarRemoveCard,
      pedirRemoveCard
    };
  }

  // src/shared/simulado-custom.ts
  var LIMITES2 = config.simulado;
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
    const titulo = texto2(raw.titulo, "o t\xEDtulo", LIMITES2.maxTitle, { obrigatorio: true, umaLinha: true });
    if (!Array.isArray(raw.questoes)) throw new Error("informe a lista de quest\xF5es");
    if (raw.questoes.length < 1) throw new Error("informe pelo menos 1 quest\xE3o");
    if (raw.questoes.length > LIMITES2.maxQuestions) {
      throw new Error("o simulado passa de " + LIMITES2.maxQuestions + " quest\xF5es");
    }
    const questoes = [];
    raw.questoes.forEach((item, indice) => {
      const numero = "quest\xE3o " + (indice + 1);
      if (!isRecord(item)) throw new Error(numero + ": os dados precisam ser um objeto");
      const enunciado = texto2(item.enunciado, "o enunciado", LIMITES2.maxQuestion, { obrigatorio: true, prefixo: numero });
      if (!Array.isArray(item.alternativas)) {
        throw new Error(numero + ": informe de " + LIMITES2.minAlternatives + " a " + LIMITES2.maxAlternatives + " alternativas");
      }
      if (item.alternativas.length < LIMITES2.minAlternatives || item.alternativas.length > LIMITES2.maxAlternatives) {
        throw new Error(numero + ": informe de " + LIMITES2.minAlternatives + " a " + LIMITES2.maxAlternatives + " alternativas");
      }
      const alternativas = item.alternativas.map((alternativa, posicao) => texto2(
        alternativa,
        "a alternativa " + (posicao + 1),
        LIMITES2.maxAlternative,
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
      const explicacao = texto2(item.explicacao, "a explica\xE7\xE3o", LIMITES2.maxExplanation, { obrigatorio: false, prefixo: numero });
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
  function normalizarSimuladoCustom(raw) {
    try {
      return parseSimuladoCustom(raw);
    } catch (error) {
      return null;
    }
  }

  // src/client/hooks/useSimuladoCustom.ts
  var INICIAL = {
    simulado: null,
    aberto: false,
    minimizado: false,
    carregando: false,
    tentativa: null,
    iniciandoChat: false,
    avisoRevisao: false,
    confirmandoNovo: false
  };
  function useSimuladoCustom(options) {
    const { React } = getRuntime();
    const {
      appCtx,
      workspaceRoot,
      setNotice,
      miniSimuladoAtivo,
      fecharCaixaMini,
      registrarQuestaoErrada
    } = options;
    const t = typeof options.t === "function" ? options.t : defaultT;
    const [ui, setUi] = React.useState(INICIAL);
    const sessaoInicial = options.sessaoInicial ?? null;
    const tocouRef = React.useRef(false);
    const aliveRef = React.useRef({ alive: true });
    const idAtualRef = React.useRef("");
    const jaCarregouRef = React.useRef(false);
    const falhaAvisadaRef = React.useRef(false);
    const gerandoRef = React.useRef(false);
    const restaurarDaSecao = (secao, simulado, atual) => {
      if (tocouRef.current || !secao || secao.simuladoId !== simulado.id) return null;
      const restaurada = tentativaDaSecao(secao, simulado, atual.tentativa);
      if (!restaurada && !secao.aberto) return null;
      tocouRef.current = true;
      if (restaurada) {
        processadasRef.current = restaurada.respostas.length;
        simuladoProcessadoRef.current = simulado.id;
      }
      return {
        ...atual,
        aberto: true,
        minimizado: secao.minimizado,
        tentativa: restaurada ?? atual.tentativa ?? criarTentativa(),
        avisoRevisao: false,
        confirmandoNovo: false
      };
    };
    const carregar = () => {
      if (typeof fetch !== "function" || !aliveRef.current.alive) return Promise.resolve(false);
      return fetch(HOST_SIMULADO, { headers: { accept: "application/json" } }).then(async (response) => {
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }).then((data) => {
        if (!aliveRef.current.alive) return false;
        if (!isRecord(data) || !Object.prototype.hasOwnProperty.call(data, "simulado")) {
          throw new Error("resposta sem simulado");
        }
        falhaAvisadaRef.current = false;
        if (data.simulado === null) {
          idAtualRef.current = "";
          jaCarregouRef.current = true;
          setUi((atual) => atual.simulado === null && atual.tentativa === null && !atual.carregando ? atual : {
            ...atual,
            simulado: null,
            tentativa: null,
            minimizado: false,
            carregando: false,
            avisoRevisao: false,
            confirmandoNovo: false
          });
          return true;
        }
        const simulado = normalizarSimuladoCustom(data.simulado);
        if (!simulado) throw new Error("simulado invalido");
        const anterior = idAtualRef.current;
        idAtualRef.current = simulado.id;
        setUi((atual) => {
          const restaurado = restaurarDaSecao(sessaoInicial, simulado, atual);
          if (anterior === simulado.id && atual.simulado && atual.simulado.id === simulado.id) {
            return restaurado ? { ...restaurado, carregando: false } : atual.carregando ? { ...atual, carregando: false } : atual;
          }
          if (restaurado) return { ...restaurado, simulado, carregando: false };
          return {
            ...atual,
            simulado,
            carregando: false,
            tentativa: atual.aberto ? criarTentativa() : null,
            avisoRevisao: false,
            confirmandoNovo: false
          };
        });
        if (jaCarregouRef.current && anterior !== simulado.id) {
          setNotice(t("noticeCustomSimNew", {
            title: simulado.titulo,
            count: simulado.questoes.length
          }));
        }
        jaCarregouRef.current = true;
        return true;
      }).catch(() => {
        if (!aliveRef.current.alive) return false;
        setUi((atual) => atual.carregando ? { ...atual, carregando: false } : atual);
        if (!falhaAvisadaRef.current) {
          falhaAvisadaRef.current = true;
          setNotice(t("noticeCustomSimLoadError"));
        }
        return false;
      });
    };
    React.useEffect(() => {
      aliveRef.current.alive = true;
      void carregar();
      return () => {
        aliveRef.current.alive = false;
      };
    }, []);
    const processadasRef = React.useRef(0);
    const simuladoProcessadoRef = React.useRef("");
    React.useEffect(() => {
      const simulado = ui.simulado;
      const tentativa = ui.tentativa;
      if (!simulado || !tentativa) {
        processadasRef.current = 0;
        simuladoProcessadoRef.current = "";
        return;
      }
      const resultado = processarNovasRespostas(
        simulado,
        tentativa,
        processadasRef.current,
        simuladoProcessadoRef.current,
        registrarQuestaoErrada
      );
      processadasRef.current = resultado.processadas;
      simuladoProcessadoRef.current = resultado.simuladoId;
      if (resultado.avisou) {
        setUi((atual) => atual.avisoRevisao ? atual : { ...atual, avisoRevisao: true });
      }
    }, [ui.simulado, ui.tentativa]);
    const alternar = () => {
      if (ui.aberto) {
        setUi((atual) => ({ ...atual, aberto: false }));
        return;
      }
      if (miniSimuladoAtivo) {
        setNotice(t("noticeCustomSimBlocked"));
        return;
      }
      fecharCaixaMini();
      setUi((atual) => ({
        ...atual,
        aberto: true,
        minimizado: false,
        carregando: atual.simulado === null,
        tentativa: atual.simulado ? atual.tentativa ?? criarTentativa() : atual.tentativa
      }));
      carregar();
    };
    const fechar = () => {
      setUi((atual) => atual.aberto ? { ...atual, aberto: false } : atual);
    };
    const selecionar = (indice) => {
      if (ui.simulado && ui.tentativa) tocouRef.current = true;
      setUi((atual) => {
        if (!atual.simulado || !atual.tentativa) return atual;
        const questao = atual.simulado.questoes[atual.tentativa.indice];
        if (!questao) return atual;
        const tentativa = selecionarAlternativa(atual.tentativa, indice, questao.alternativas.length);
        return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
      });
    };
    const confirmar = () => {
      if (ui.tentativa) tocouRef.current = true;
      setUi((atual) => {
        if (!atual.simulado || !atual.tentativa) return atual;
        const tentativa = confirmarResposta(atual.tentativa, atual.simulado);
        return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
      });
    };
    const marcarChute = () => {
      const simulado = ui.simulado;
      const tentativa = ui.tentativa;
      if (!simulado || !tentativa) return;
      const proxima = marcarRespostaComoChute(tentativa);
      if (proxima === tentativa) return;
      tocouRef.current = true;
      const registrou = registrarQuestaoErrada(simulado, tentativa.indice, "chute");
      if (simuladoProcessadoRef.current === simulado.id) {
        processadasRef.current = Math.max(processadasRef.current, tentativa.indice + 1);
      } else {
        simuladoProcessadoRef.current = simulado.id;
        processadasRef.current = tentativa.indice + 1;
      }
      setUi((atual) => atual.tentativa === tentativa ? { ...atual, tentativa: proxima, avisoRevisao: registrou || atual.avisoRevisao } : atual);
    };
    const avancar = () => {
      if (ui.tentativa) tocouRef.current = true;
      setUi((atual) => {
        if (!atual.simulado || !atual.tentativa) return atual;
        const tentativa = avancarQuestao(atual.tentativa, atual.simulado.questoes.length);
        return tentativa === atual.tentativa ? atual : { ...atual, tentativa, avisoRevisao: false, confirmandoNovo: false };
      });
    };
    const refazer = () => {
      if (ui.simulado) tocouRef.current = true;
      setUi((atual) => atual.simulado ? { ...atual, tentativa: criarTentativa(), minimizado: false, avisoRevisao: false, confirmandoNovo: false } : atual);
    };
    const iniciarChat = () => {
      abrirChatDoSimuladoCustom({
        appCtx,
        workspaceRoot,
        jaIniciando: ui.iniciandoChat,
        setNotice,
        aoMudarIniciando: (iniciando) => setUi((atual) => atual.iniciandoChat === iniciando ? atual : { ...atual, iniciandoChat: iniciando }),
        t
      });
    };
    const pedirGeracaoNovo = () => {
      setUi((atual) => atual.simulado && !atual.confirmandoNovo ? { ...atual, confirmandoNovo: true } : atual);
    };
    const cancelarGeracaoNovo = () => {
      setUi((atual) => atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual);
    };
    const gerarNovoSimulado = () => {
      if (gerandoRef.current) return;
      if (workspaceRoot === "") {
        setUi((atual) => atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual);
        setNotice(t("noticeCustomSimNoWorkspace"));
        return;
      }
      if (typeof fetch !== "function") {
        setUi((atual) => atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual);
        setNotice(t("noticeCustomSimClearError"));
        return;
      }
      gerandoRef.current = true;
      fetch(HOST_SIMULADO + "/clear", { method: "POST", headers: { accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error("http " + response.status);
      }).then(() => {
        if (!aliveRef.current.alive) return;
        idAtualRef.current = "";
        setUi((atual) => ({
          ...atual,
          simulado: null,
          tentativa: null,
          minimizado: false,
          carregando: false,
          avisoRevisao: false,
          confirmandoNovo: false
        }));
        iniciarChat();
      }).catch(() => {
        if (!aliveRef.current.alive) return;
        setUi((atual) => atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual);
        setNotice(t("noticeCustomSimClearError"));
      }).finally(() => {
        gerandoRef.current = false;
      });
    };
    const aplicarSessaoSalva = (secao) => {
      setUi((atual) => {
        if (!atual.simulado) return atual;
        return restaurarDaSecao(secao, atual.simulado, atual) ?? atual;
      });
    };
    const alternarMinimizado = () => {
      setUi((atual) => atual.aberto ? { ...atual, minimizado: !atual.minimizado } : atual);
    };
    return {
      ...ui,
      aplicarSessaoSalva,
      alternarMinimizado,
      alternar,
      fechar,
      selecionar,
      confirmar,
      marcarChute,
      avancar,
      refazer,
      iniciarChat,
      pedirGeracaoNovo,
      cancelarGeracaoNovo,
      gerarNovoSimulado,
      recarregar: carregar
    };
  }

  // src/client/lib/quadro.ts
  var CORES_DO_QUADRO = Object.freeze([
    "tinta",
    "azul",
    "vermelho",
    "verde"
  ]);
  var TOKENS_DE_COR = Object.freeze({
    tinta: "--dsw-alias-label-primary",
    azul: "--dsw-alias-state-business-primary",
    vermelho: "--dsw-alias-state-error-primary",
    verde: "--dsw-alias-state-success-primary"
  });
  function tokenDaCor(cor) {
    return TOKENS_DE_COR[cor];
  }
  function pontoNoQuadro(clientX, clientY, retangulo) {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    if (!(retangulo.width > 0) || !(retangulo.height > 0)) return null;
    const x = (clientX - retangulo.left) / retangulo.width;
    const y = (clientY - retangulo.top) / retangulo.height;
    return {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y))
    };
  }
  function pontoNaTela(ponto, largura, altura) {
    return { x: ponto.x * largura, y: ponto.y * altura };
  }
  function acrescentarTraco(tracos, traco) {
    return [...tracos, traco];
  }
  function desfazerUltimoTraco(tracos) {
    return tracos.length > 0 ? tracos.slice(0, -1) : [];
  }
  function chaveDaQuestaoAtiva(simulado, customAberto, custom, diaId) {
    if (simulado) return "sim:" + simulado.semente + ":" + simulado.indice;
    if (customAberto) {
      return "custom:" + custom.id + ":" + (custom.indice === null ? "" : custom.indice);
    }
    return "dia:" + diaId;
  }

  // src/client/hooks/useQuadroState.ts
  function useQuadroState(inicial = null) {
    const { React } = getRuntime();
    const [aberto, setAberto] = React.useState(inicial?.aberto ?? false);
    const [cor, setCor] = React.useState(inicial?.cor ?? "tinta");
    const [ferramenta, setFerramenta] = React.useState(inicial?.ferramenta ?? "escrever");
    const [minimizado, setMinimizado] = React.useState(inicial?.minimizado ?? false);
    const [enunciadoFixo, setEnunciadoFixo] = React.useState(inicial?.enunciadoFixo ?? true);
    const [enunciadoAlturaMaxima, setEnunciadoAlturaMaxima] = React.useState(inicial?.enunciadoAlturaMaxima ?? false);
    return {
      aberto,
      alternar: () => {
        if (!aberto) setMinimizado(false);
        setAberto(!aberto);
      },
      cor,
      selecionarCor: (escolhida) => setCor(escolhida),
      ferramenta,
      selecionarFerramenta: (escolhida) => setFerramenta(escolhida),
      minimizado,
      minimizar: () => setMinimizado(true),
      expandir: () => {
        setMinimizado(false);
        setAberto(true);
      },
      enunciadoFixo,
      selecionarEnunciadoFixo: (valor) => setEnunciadoFixo(valor),
      enunciadoAlturaMaxima,
      selecionarEnunciadoAlturaMaxima: (valor) => setEnunciadoAlturaMaxima(valor),
      restaurar: (salvo) => {
        setAberto(salvo.aberto);
        setCor(salvo.cor);
        setFerramenta(salvo.ferramenta);
        setMinimizado(salvo.minimizado);
        setEnunciadoFixo(salvo.enunciadoFixo ?? true);
        setEnunciadoAlturaMaxima(salvo.enunciadoAlturaMaxima ?? false);
      }
    };
  }

  // src/client/hooks/useAlternativaDaFila.ts
  function useAlternativaDaFila(cardId, revealed) {
    const { React } = getRuntime();
    const [escolha, setEscolha] = React.useState(null);
    React.useEffect(() => {
      setEscolha(null);
    }, [cardId]);
    React.useEffect(() => {
      if (!revealed) setEscolha(null);
    }, [revealed]);
    const selecionada = escolha && escolha.cardId === cardId ? escolha.indice : null;
    return {
      selecionada,
      selecionar: (indice) => setEscolha({ cardId, indice })
    };
  }

  // src/client/hooks/useHostPulse.ts
  var CANAIS = ["state", "settings", "simulado", "sources"];
  function useHostPulse(options) {
    const { React } = getRuntime();
    const handlersRef = React.useRef(options.handlers);
    handlersRef.current = options.handlers;
    const tokensRef = React.useRef({});
    const linhaDeBaseRef = React.useRef(false);
    const busyRef = React.useRef(false);
    const aliveRef = React.useRef({ alive: true });
    const intervalMs = options.intervalMs ?? 1e4;
    React.useEffect(() => {
      if (typeof fetch !== "function" || typeof window === "undefined") return void 0;
      aliveRef.current.alive = true;
      const check = () => {
        if (!aliveRef.current.alive || busyRef.current) return;
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
        busyRef.current = true;
        fetch(HOST_PULSE, { headers: { accept: "application/json" } }).then((response) => {
          if (!response.ok) throw new Error("http " + response.status);
          return response.json();
        }).then(async (data) => {
          if (!aliveRef.current.alive) return;
          if (!isRecord(data) || !isRecord(data.tokens)) return;
          const tokens = data.tokens;
          if (!linhaDeBaseRef.current) {
            linhaDeBaseRef.current = true;
            const base = {};
            for (const canal of CANAIS) {
              const valor = tokens[canal];
              if (typeof valor === "string") base[canal] = valor;
            }
            tokensRef.current = base;
            return;
          }
          for (const canal of CANAIS) {
            const valor = tokens[canal];
            if (typeof valor !== "string") continue;
            if (tokensRef.current[canal] === valor) continue;
            const ok = await handlersRef.current[canal]().catch(() => false);
            if (!aliveRef.current.alive) return;
            if (ok) tokensRef.current = { ...tokensRef.current, [canal]: valor };
          }
        }).catch(() => {
        }).finally(() => {
          busyRef.current = false;
        });
      };
      const timer = setInterval(check, intervalMs);
      const onWake = () => {
        check();
      };
      window.addEventListener("focus", onWake);
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", onWake);
      return () => {
        aliveRef.current.alive = false;
        clearInterval(timer);
        window.removeEventListener("focus", onWake);
        if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onWake);
      };
    }, [intervalMs]);
  }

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
    const faseValida2 = typeof bruto.fase === "string" && FASES_CUSTOM.has(bruto.fase);
    const indice = typeof bruto.indice === "number" && Number.isFinite(bruto.indice) ? Math.floor(bruto.indice) : -1;
    if (!faseValida2 || indice < 0) return null;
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
  function secaoMaisNova(local, remoto) {
    if (!remoto) return local;
    if (!local) return remoto;
    return remoto.salvoEm > local.salvoEm ? remoto : local;
  }
  function fundirSessaoPainel(local, remoto) {
    const base = local ?? documentoVazioSessao();
    const outro = remoto ?? documentoVazioSessao();
    return {
      versao: 1,
      mini: secaoMaisNova(base.mini, outro.mini),
      custom: secaoMaisNova(base.custom, outro.custom),
      quadro: secaoMaisNova(base.quadro, outro.quadro)
    };
  }

  // src/client/lib/sessao-storage.ts
  function limitesSessaoPainel() {
    return {
      maxTracos: config.sessao.maxTracos,
      maxPontosPorTraco: config.sessao.maxPontosPorTraco,
      maxPontosTotal: config.sessao.maxPontosTotal,
      maxTextoReconhecido: config.boardOcr.maxTextLength
    };
  }
  function lerSessaoLocal() {
    try {
      if (typeof window === "undefined") return null;
      const raw = window.localStorage.getItem(SESSAO_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return normalizeSessaoPainel(parsed, limitesSessaoPainel());
    } catch {
      return null;
    }
  }
  function gravarSessaoLocal(doc) {
    try {
      if (typeof window === "undefined") return false;
      window.localStorage.setItem(SESSAO_STORAGE_KEY, JSON.stringify(doc));
      return true;
    } catch {
      return false;
    }
  }
  function gravarSecaoLocal(nome, secao) {
    const atual = lerSessaoLocal() ?? documentoVazioSessao();
    const novo = {
      versao: 1,
      mini: nome === "mini" ? secao : atual.mini,
      custom: nome === "custom" ? secao : atual.custom,
      quadro: nome === "quadro" ? secao : atual.quadro
    };
    gravarSessaoLocal(novo);
    return novo;
  }

  // src/client/hooks/useSessaoPainel.ts
  var ESPERA_ENVIO_MS = 500;
  var INTERVALO_RESTANTE_MS = 15e3;
  function useSessaoInicial() {
    const { React } = getRuntime();
    const [doc] = React.useState(() => lerSessaoLocal());
    return doc;
  }
  function agora() {
    return (/* @__PURE__ */ new Date()).toISOString();
  }
  function enviarDocumento(doc, keepalive = false) {
    if (typeof fetch !== "function") return;
    void fetch(HOST_SESSION, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessao: doc }),
      keepalive
    }).catch(() => {
    });
  }
  function useSessaoPainel(options) {
    const { React } = getRuntime();
    const { sim, custom, quadro } = options;
    const [quadroRemoto, setQuadroRemoto] = React.useState(null);
    const envioTimerRef = React.useRef(null);
    const miniAtualRef = React.useRef(sim.simulado);
    const miniMinimizadoRef = React.useRef(sim.minimizado);
    const customAtualRef = React.useRef({ id: "", aberto: false, minimizado: false, tentativa: custom.tentativa });
    const prefsAtualRef = React.useRef({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
    const ultimoMiniRef = React.useRef(null);
    const ultimoCustomRef = React.useRef(null);
    const ultimaPrefsRef = React.useRef(null);
    const miniSujaRef = React.useRef(false);
    const customSujaRef = React.useRef(false);
    const prefsSujaRef = React.useRef(false);
    miniAtualRef.current = sim.simulado;
    miniMinimizadoRef.current = sim.minimizado;
    customAtualRef.current = {
      id: custom.simulado?.id ?? "",
      aberto: custom.aberto,
      minimizado: custom.minimizado,
      tentativa: custom.tentativa
    };
    prefsAtualRef.current = { aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima };
    const agendarEnvio = (doc) => {
      if (envioTimerRef.current !== null) clearTimeout(envioTimerRef.current);
      envioTimerRef.current = setTimeout(() => {
        envioTimerRef.current = null;
        enviarDocumento(lerSessaoLocal() ?? doc);
      }, ESPERA_ENVIO_MS);
    };
    const salvarMini = (estado, minimizado) => {
      const secao = {
        salvoEm: agora(),
        minimizado,
        estado
      };
      agendarEnvio(gravarSecaoLocal("mini", secao));
    };
    const salvarCustom = (secaoBase) => {
      if (secaoBase.simuladoId === "") {
        agendarEnvio(gravarSecaoLocal("custom", null));
        return;
      }
      const secao = { ...secaoBase, salvoEm: agora() };
      agendarEnvio(gravarSecaoLocal("custom", secao));
    };
    const salvarQuadro = (campos) => {
      const doc = lerSessaoLocal() ?? documentoVazioSessao();
      const base = doc.quadro ?? {
        salvoEm: "",
        chaveQuestao: "",
        aberto: prefsAtualRef.current.aberto,
        cor: prefsAtualRef.current.cor,
        ferramenta: prefsAtualRef.current.ferramenta,
        minimizado: prefsAtualRef.current.minimizado,
        limparAoTrocar: false,
        enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
        enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
        textoReconhecido: "",
        tracos: []
      };
      agendarEnvio(gravarSecaoLocal("quadro", { ...base, ...campos, salvoEm: agora() }));
    };
    React.useEffect(() => {
      const atual = sim.simulado;
      const significado = atual === null ? "nulo" : JSON.stringify({
        indice: atual.indice,
        fase: atual.fase,
        respostas: atual.respostas,
        itens: atual.itens,
        semente: atual.semente,
        esgotado: atual.esgotado,
        duracao: atual.duracao,
        livre: atual.livre,
        filtros: atual.filtros,
        minimizado: miniMinimizadoRef.current
      });
      if (ultimoMiniRef.current === significado) return void 0;
      const primeiro = ultimoMiniRef.current === null;
      ultimoMiniRef.current = significado;
      if (primeiro) return void 0;
      miniSujaRef.current = true;
      salvarMini(atual, miniMinimizadoRef.current);
      return void 0;
    }, [sim.simulado, sim.minimizado]);
    React.useEffect(() => {
      if (!sim.simulado || sim.simulado.fase !== "pergunta" || sim.minimizado) return void 0;
      const timer = setInterval(() => {
        const atual = miniAtualRef.current;
        if (atual) salvarMini(atual, miniMinimizadoRef.current);
      }, INTERVALO_RESTANTE_MS);
      return () => clearInterval(timer);
    }, [sim.simulado ? sim.simulado.fase : "", sim.simulado ? sim.simulado.indice : -1, sim.minimizado]);
    React.useEffect(() => {
      const id = custom.simulado?.id ?? "";
      const assinatura = JSON.stringify({ id, aberto: custom.aberto, minimizado: custom.minimizado, tentativa: custom.tentativa });
      if (ultimoCustomRef.current === assinatura) return void 0;
      const primeiro = ultimoCustomRef.current === null;
      ultimoCustomRef.current = assinatura;
      if (primeiro) return void 0;
      customSujaRef.current = true;
      salvarCustom({ simuladoId: id, aberto: custom.aberto, minimizado: custom.minimizado, tentativa: custom.tentativa });
      return void 0;
    }, [custom.tentativa, custom.aberto, custom.minimizado, custom.simulado ? custom.simulado.id : ""]);
    React.useEffect(() => {
      const assinatura = JSON.stringify({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
      if (ultimaPrefsRef.current === assinatura) return void 0;
      const primeiro = ultimaPrefsRef.current === null;
      ultimaPrefsRef.current = assinatura;
      if (primeiro) return void 0;
      prefsSujaRef.current = true;
      salvarQuadro({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
      return void 0;
    }, [quadro.aberto, quadro.cor, quadro.ferramenta, quadro.minimizado, quadro.enunciadoFixo, quadro.enunciadoAlturaMaxima]);
    React.useEffect(() => {
      let cancelado = false;
      if (typeof fetch === "function") {
        void fetch(HOST_SESSION, { headers: { accept: "application/json" } }).then(async (resposta) => resposta.ok ? resposta.json() : null).then((data) => {
          if (cancelado) return;
          const bruto = isRecord(data) ? data.sessao : null;
          if (!bruto) return;
          const remoto = normalizeSessaoPainel(bruto, limitesSessaoPainel());
          const localDoc = lerSessaoLocal() ?? documentoVazioSessao();
          const fundido = fundirSessaoPainel(localDoc, remoto);
          if (JSON.stringify(fundido) !== JSON.stringify(localDoc)) gravarSessaoLocal(fundido);
          const inicial = options.inicialLocal;
          const secMini = remoto.mini;
          if (secMini && secMini.salvoEm > (inicial?.mini?.salvoEm ?? "") && !miniSujaRef.current) {
            sim.setSimulado(secMini.estado);
            sim.setMinimizado(secMini.minimizado);
          }
          const secCustom = remoto.custom;
          if (secCustom && secCustom.salvoEm > (inicial?.custom?.salvoEm ?? "") && !customSujaRef.current) {
            custom.aplicarSessaoSalva(secCustom);
          }
          const secQuadro = remoto.quadro;
          if (secQuadro) {
            if (secQuadro.salvoEm > (inicial?.quadro?.salvoEm ?? "") && !prefsSujaRef.current) {
              quadro.restaurar({ aberto: secQuadro.aberto, cor: secQuadro.cor, ferramenta: secQuadro.ferramenta, minimizado: secQuadro.minimizado, enunciadoFixo: secQuadro.enunciadoFixo, enunciadoAlturaMaxima: secQuadro.enunciadoAlturaMaxima });
            }
            setQuadroRemoto(secQuadro);
          }
        }).catch(() => {
        });
      }
      return () => {
        cancelado = true;
        const doc = lerSessaoLocal();
        if (doc) enviarDocumento(doc, true);
      };
    }, []);
    React.useEffect(() => {
      const aoSumir = () => {
        let doc = gravarSecaoLocal("mini", {
          salvoEm: agora(),
          minimizado: miniMinimizadoRef.current,
          estado: miniAtualRef.current
        });
        const atualCustom = customAtualRef.current;
        doc = atualCustom.id === "" ? gravarSecaoLocal("custom", null) : gravarSecaoLocal("custom", {
          salvoEm: agora(),
          simuladoId: atualCustom.id,
          aberto: atualCustom.aberto,
          minimizado: atualCustom.minimizado,
          tentativa: atualCustom.tentativa
        });
        const baseQuadro = doc.quadro ?? {
          salvoEm: "",
          chaveQuestao: "",
          aberto: prefsAtualRef.current.aberto,
          cor: prefsAtualRef.current.cor,
          ferramenta: prefsAtualRef.current.ferramenta,
          minimizado: prefsAtualRef.current.minimizado,
          limparAoTrocar: false,
          enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
          enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
          textoReconhecido: "",
          tracos: []
        };
        doc = gravarSecaoLocal("quadro", {
          ...baseQuadro,
          aberto: prefsAtualRef.current.aberto,
          cor: prefsAtualRef.current.cor,
          ferramenta: prefsAtualRef.current.ferramenta,
          minimizado: prefsAtualRef.current.minimizado,
          enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
          enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
          salvoEm: agora()
        });
        enviarDocumento(doc, true);
      };
      const aoEsconder = () => {
        if (typeof document !== "undefined" && document.visibilityState === "hidden") aoSumir();
      };
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("pagehide", aoSumir);
      }
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("visibilitychange", aoEsconder);
      }
      return () => {
        if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
          window.removeEventListener("pagehide", aoSumir);
        }
        if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
          document.removeEventListener("visibilitychange", aoEsconder);
        }
      };
    }, []);
    return {
      inicialLocal: options.inicialLocal,
      quadroRemoto,
      salvarQuadro
    };
  }

  // src/client/lib/simulado-review.ts
  function idDoCartaoDoSimulado(simulado, indice) {
    return "sim-" + simulado.id + "-q" + (indice + 1);
  }
  function montarCartaoDoSimulado(simulado, indice, at, causa = "") {
    const questao = simulado.questoes[indice];
    if (!questao) return null;
    const alternativaCorreta = questao.alternativas[questao.correta];
    if (alternativaCorreta === void 0) return null;
    const titulo = normalizeTag(simulado.titulo) || "Simulado";
    const gabarito = "Resposta correta: " + letraAlternativa(questao.correta) + ") " + alternativaCorreta;
    const explicacao = questao.explicacao.trim();
    const resposta = explicacao !== "" ? gabarito + "\n\n" + explicacao : gabarito;
    return {
      id: idDoCartaoDoSimulado(simulado, indice),
      numero: "Q" + (indice + 1),
      materia: "Simulado",
      tema: titulo,
      tag: defaultTag("Simulado", titulo),
      pergunta: questao.enunciado,
      alternativas: questao.alternativas.slice(),
      correta: questao.correta,
      resposta,
      dica: "",
      dica2: "",
      tipo: "questao_errada",
      referencia: ("Simulado: " + simulado.titulo + " - quest\xE3o " + (indice + 1)).slice(0, 200),
      origem: "chat",
      at,
      causaOriginal: normalizeCause(causa),
      variacaoDe: "",
      imagem: null
    };
  }
  function registrarRespostaDoSimulado(state, simulado, indice, correta, today, at, causa = "") {
    const semMudanca = { state, incluido: false, criado: false };
    if (correta) return semMudanca;
    const questao = simulado.questoes[indice];
    if (!questao) return semMudanca;
    const id = idDoCartaoDoSimulado(simulado, indice);
    if (isHidden(state.ocultos, id)) return semMudanca;
    const existente = (state.cards || []).find((card2) => card2.id === id);
    if (!existente) {
      const removido = (state.deleted || []).some((item) => item.id === id);
      if (removido) return semMudanca;
    }
    let base = state;
    let card = null;
    let criado = false;
    if (existente) {
      card = normalizeCustomCards(withTagOverrides([existente], state.tags))[0] || null;
    } else {
      card = montarCartaoDoSimulado(simulado, indice, at, causa);
      if (!card) return semMudanca;
      base = { ...state, cards: [...state.cards || [], card] };
      criado = true;
    }
    if (!card) return semMudanca;
    return {
      state: answerState(base, card, false, today, at, causa, ""),
      incluido: true,
      criado
    };
  }

  // src/client/hooks/useRevisaoPanel.ts
  function useRevisaoPanel(props) {
    const appCtx = props && props.ctx ? props.ctx : null;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const sessaoInicial = useSessaoInicial();
    const base = usePainelBase();
    const host = useHostSettingsState();
    const ui = useRevisaoUiState();
    const display = useDisplayRuntimeState();
    const sim = useSimuladoState(
      sessaoInicial?.mini?.estado ?? null,
      sessaoInicial?.mini?.minimizado ?? false
    );
    const sources = useSourcesState();
    const questions = useQuestionsState();
    const refs = usePanelRefs(base.state);
    const derived = usePanelDerived({
      state: base.state,
      today: display.today,
      dailyLimit: host.dailyLimit,
      extraToday: host.extraToday,
      focoFuturo: questions.focoFuturo,
      statusFiltro: ui.statusFiltro,
      materiaFiltro: ui.materiaFiltro,
      busca: ui.busca,
      faixaDias: sim.faixaDias
    });
    const hostSync = useHostSync({ base, host, sources, questions, refs, t });
    const sourcesActions = useSources({ base, sources, applySettings: hostSync.applySettings, t });
    const review = useReviewSession({
      appCtx,
      base,
      host,
      ui,
      display,
      sim,
      sources: { workspaceRoot: host.workspaceRoot },
      questions,
      refs,
      derived,
      commit: hostSync.commit,
      t
    });
    const custom = useSimuladoCustom({
      appCtx,
      workspaceRoot: host.workspaceRoot,
      setNotice: base.setNotice,
      miniSimuladoAtivo: sim.simulado !== null,
      fecharCaixaMini: () => sim.setCaixaSimulado(false),
      sessaoInicial: sessaoInicial?.custom ?? null,
      registrarQuestaoErrada: (simulado, indice, causa) => {
        const resultado = registrarRespostaDoSimulado(
          refs.stateRef.current,
          simulado,
          indice,
          false,
          display.today,
          (/* @__PURE__ */ new Date()).toISOString(),
          causa
        );
        if (!resultado.incluido) return false;
        hostSync.commit(resultado.state);
        return true;
      },
      t
    });
    const simActions = useSimuladoEngine({
      base,
      ui,
      sim,
      questions,
      refs,
      cards: derived.cards,
      today: display.today,
      commit: hostSync.commit,
      fecharSimuladoCustom: custom.fechar,
      t
    });
    const themeAdmin = useThemeAdmin({
      base,
      ui,
      questions,
      refs,
      temas: derived.temas,
      commit: hostSync.commit,
      t
    });
    const cardAdmin = useCardAdmin({
      base,
      host,
      ui,
      display,
      questions,
      refs,
      commit: hostSync.commit,
      t
    });
    const alternativa = useAlternativaDaFila(derived.current ? derived.current.id : "", base.revealed);
    const secaoQuadroInicial = sessaoInicial?.quadro ?? null;
    const quadro = useQuadroState(secaoQuadroInicial ? {
      aberto: secaoQuadroInicial.aberto,
      cor: secaoQuadroInicial.cor,
      ferramenta: secaoQuadroInicial.ferramenta,
      minimizado: secaoQuadroInicial.minimizado,
      enunciadoFixo: secaoQuadroInicial.enunciadoFixo,
      enunciadoAlturaMaxima: secaoQuadroInicial.enunciadoAlturaMaxima
    } : null);
    const sessao = useSessaoPainel({ sim, custom, quadro, inicialLocal: sessaoInicial });
    useHostPulse({
      handlers: {
        state: hostSync.pullState,
        settings: hostSync.refreshSettings,
        simulado: custom.recarregar,
        sources: sourcesActions.refreshSources
      }
    });
    return {
      base,
      host,
      ui,
      display,
      sim,
      sources,
      questions,
      refs,
      derived,
      hostSync,
      sourcesActions,
      review,
      simActions,
      themeAdmin,
      cardAdmin,
      custom,
      quadro,
      alternativa,
      sessao
    };
  }

  // src/client/lib/enunciado-ativo.ts
  function enunciadoDaQuestaoAtiva(entrada) {
    if (entrada.simulado) {
      if (entrada.simuladoMinimizado || entrada.simulado.fase === "resumo") return null;
      const card = entrada.cards.find((candidato) => candidato.id === entrada.simulado?.itens[entrada.simulado.indice]) ?? null;
      if (!card) return null;
      return {
        texto: card.pergunta,
        imagem: card.imagem ?? null,
        usarLacunas: true,
        mostrarLacunas: entrada.lacunasVisiveis || entrada.simulado.fase !== "pergunta"
      };
    }
    if (entrada.customAberto) {
      if (entrada.customMinimizado) return null;
      const tentativa = entrada.customTentativa;
      if (!tentativa || tentativa.fase === "resumo") return null;
      const questao = entrada.customSimulado?.questoes[tentativa.indice] ?? null;
      if (!questao) return null;
      return {
        texto: questao.enunciado,
        imagem: null,
        usarLacunas: false,
        mostrarLacunas: true
      };
    }
    const dia = entrada.cardDia;
    if (!dia) return null;
    return {
      texto: dia.pergunta,
      imagem: dia.imagem ?? null,
      usarLacunas: true,
      mostrarLacunas: entrada.lacunasVisiveis || entrada.diaRevelado
    };
  }

  // src/shared/reconhecimento.ts
  function limparTextoReconhecido(value, maximo) {
    if (typeof value !== "string") return "";
    const teto = Number.isFinite(maximo) && maximo > 0 ? Math.floor(maximo) : 0;
    if (teto === 0) return "";
    const linhas = value.replace(/\r\n?/g, "\n").split("\n").map((linha) => linha.replace(/[ \t]+$/g, ""));
    return linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, teto).trimEnd();
  }

  // src/client/lib/reconhecimento-quadro.ts
  var ALTURA_ALVO_PX = 960;
  var LADO_MAIOR_MAXIMO_PX = 2e3;
  var ESCALA_MINIMA = 1;
  var ESCALA_MAXIMA = 4;
  var MARGEM_BASE_PX = 24;
  var TAMANHO_MINIMO_CAIXA_PX = 8;
  var ESPESSURA_BASE = 3;
  var ErroReconhecimento = class extends Error {
    codigo;
    constructor(codigo, message, options) {
      super(message, options);
      this.codigo = codigo;
    }
  };
  function caixaDosTracos(tracos) {
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const traco of tracos) {
      for (const ponto of traco.pontos) {
        if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) continue;
        if (ponto.x < minX) minX = ponto.x;
        if (ponto.y < minY) minY = ponto.y;
        if (ponto.x > maxX) maxX = ponto.x;
        if (ponto.y > maxY) maxY = ponto.y;
      }
    }
    if (!Number.isFinite(minX)) return null;
    return { minX, minY, maxX, maxY };
  }
  function escalaParaReconhecimento(larguraCaixaPx, alturaCaixaPx) {
    const pelaAltura = ALTURA_ALVO_PX / alturaCaixaPx;
    const pelaLargura = LADO_MAIOR_MAXIMO_PX / larguraCaixaPx;
    const desejada = Math.min(pelaAltura, pelaLargura);
    return Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, desejada));
  }
  function pontoParaImagem(ponto, origemXpx, origemYpx, escala, margem, larguraFolha, alturaFolha) {
    return {
      x: (ponto.x * larguraFolha - origemXpx) * escala + margem,
      y: (ponto.y * alturaFolha - origemYpx) * escala + margem
    };
  }
  function renderizarTracosParaPng(tracos, larguraFolha, alturaFolha, criarCanvas) {
    const caixa = caixaDosTracos(tracos);
    if (!caixa) return null;
    if (!(larguraFolha > 0) || !(alturaFolha > 0)) return null;
    if (!Number.isFinite(larguraFolha) || !Number.isFinite(alturaFolha)) return null;
    const origemXpx = caixa.minX * larguraFolha;
    const origemYpx = caixa.minY * alturaFolha;
    const larguraCaixaPx = Math.max(TAMANHO_MINIMO_CAIXA_PX, (caixa.maxX - caixa.minX) * larguraFolha);
    const alturaCaixaPx = Math.max(TAMANHO_MINIMO_CAIXA_PX, (caixa.maxY - caixa.minY) * alturaFolha);
    const escala = escalaParaReconhecimento(larguraCaixaPx, alturaCaixaPx);
    const margem = Math.max(MARGEM_BASE_PX, Math.round(MARGEM_BASE_PX * escala));
    const largura = Math.round(larguraCaixaPx * escala) + margem * 2;
    const altura = Math.round(alturaCaixaPx * escala) + margem * 2;
    const canvas = criarCanvas();
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const espessura = Math.max(2, Math.round(ESPESSURA_BASE * escala));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largura, altura);
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#000000";
    ctx.lineWidth = espessura;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const traco of tracos) {
      const pontos = traco.pontos.filter((ponto) => Number.isFinite(ponto.x) && Number.isFinite(ponto.y));
      const primeiro = pontos[0];
      if (!primeiro) continue;
      const inicio = pontoParaImagem(primeiro, origemXpx, origemYpx, escala, margem, larguraFolha, alturaFolha);
      if (pontos.length === 1) {
        ctx.beginPath();
        ctx.arc(inicio.x, inicio.y, Math.max(1, espessura / 2), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(inicio.x, inicio.y);
      for (let indice = 1; indice < pontos.length; indice += 1) {
        const ponto = pontos[indice];
        if (!ponto) continue;
        const alvo = pontoParaImagem(ponto, origemXpx, origemYpx, escala, margem, larguraFolha, alturaFolha);
        ctx.lineTo(alvo.x, alvo.y);
      }
      ctx.stroke();
    }
    return canvas.toDataURL("image/png");
  }
  function anexarTextoAExplicacao(atual, novo, maximo) {
    const limpo = novo.trim();
    if (limpo === "") return { texto: atual, truncou: false };
    const combinado = atual.trim() === "" ? limpo : atual.replace(/\s+$/g, "") + "\n\n" + limpo;
    if (combinado.length <= maximo) return { texto: combinado, truncou: false };
    return { texto: combinado.slice(0, maximo), truncou: true };
  }
  function codigoDoServidor(code) {
    switch (code) {
      case "ocr-unavailable":
        return "indisponivel";
      case "ocr-timeout":
        return "timeout";
      case "bad-image":
        return "invalida";
      case "body-too-large":
        return "grande";
      default:
        return "falha";
    }
  }
  async function reconhecerImagemDoQuadro(dataUrl, buscar = (entrada, init) => fetch(entrada, init)) {
    let resposta;
    try {
      resposta = await buscar(HOST_BOARD_OCR, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: dataUrl })
      });
    } catch (error) {
      throw new ErroReconhecimento("rede", "falha de rede ao converter a escrita", { cause: error });
    }
    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = isRecord(corpo) && isRecord(corpo.error) ? corpo.error : null;
      const codigo = codigoDoServidor(erro ? erro.code : void 0);
      const detalhe = erro && typeof erro.message === "string" ? erro.message : "";
      throw new ErroReconhecimento(codigo, detalhe || "o servidor n\xE3o conseguiu converter a escrita");
    }
    const texto3 = isRecord(corpo) && typeof corpo.texto === "string" ? corpo.texto : "";
    return limparTextoReconhecido(texto3, config.boardOcr.maxTextLength);
  }

  // src/client/components/AvisoLocal.ts
  function AvisoLocal(props) {
    const { h } = getRuntime();
    const { saved, localSaveOk } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (saved !== "local") return null;
    return h(
      "div",
      {
        role: "alert",
        style: {
          marginTop: "10px",
          border: "1px solid var(--dsw-alias-state-warn-primary)",
          borderRadius: "10px",
          background: "color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)",
          padding: "10px 12px",
          fontSize: "13px",
          lineHeight: 1.45
        }
      },
      h(
        "div",
        { style: { fontWeight: 600, color: AMBAR_TEXTO, marginBottom: "4px" } },
        t("localModeTitle")
      ),
      h(
        "div",
        {},
        localSaveOk ? t("localModeNoSave") : t("localModeNoLocal")
      )
    );
  }

  // src/client/components/ui.ts
  function botao(label, _cor, aoClicar) {
    const { h, primitives } = getRuntime();
    return h(primitives.Button, {
      variant: "primary",
      onClick: aoClicar
    }, label);
  }
  function botaoClaro(label, aoClicar) {
    const { h, primitives } = getRuntime();
    return h(primitives.Button, {
      variant: "outline",
      size: "sm",
      onClick: aoClicar
    }, label);
  }
  function botaoAzul(label, aoClicar) {
    const { h, primitives } = getRuntime();
    return h(primitives.Button, {
      variant: "primary",
      onClick: aoClicar,
      style: {
        backgroundColor: AZUL,
        borderColor: AZUL,
        color: "var(--dsw-alias-bg-layer-1)"
      }
    }, label);
  }
  function campo(rotulo, valor, aoMudar, exemplo, limite) {
    const { h, primitives } = getRuntime();
    return h(
      "label",
      { style: { display: "block", marginBottom: "10px" } },
      h("div", { style: { ...estilos.muted, marginBottom: "4px" } }, rotulo),
      h(primitives.Input, {
        className: "fc-input",
        "aria-label": rotulo,
        value: valor,
        placeholder: exemplo || "",
        maxLength: limite,
        onChange: (e) => aoMudar(e.target.value)
      })
    );
  }
  function area(rotulo, valor, aoMudar, exemplo, linhas) {
    const { h } = getRuntime();
    return h(
      "label",
      { style: { display: "block", marginBottom: "10px" } },
      h("div", { style: { ...estilos.muted, marginBottom: "4px" } }, rotulo),
      h("textarea", {
        "aria-label": rotulo,
        value: valor,
        placeholder: exemplo || "",
        rows: linhas || 3,
        onChange: (e) => aoMudar(e.target.value),
        style: { ...estilos.entrada, resize: "vertical", fontFamily: "inherit" }
      })
    );
  }
  function campoImagem(imagem, enviando, aoEscolher, aoRemover, t = defaultT) {
    const { h } = getRuntime();
    return h(
      "div",
      { style: { marginBottom: "10px" } },
      h("div", { style: { ...estilos.muted, marginBottom: "4px" } }, t("imageOptional")),
      imagem ? h(
        "div",
        {},
        h("img", {
          src: HOST_IMAGE + "/" + imagem.id,
          alt: imagem.alt || t("imageAltFallback"),
          style: { maxWidth: "100%", maxHeight: "180px", borderRadius: "8px", border: BORDA, display: "block", marginBottom: "6px" }
        }),
        botaoClaro(t("imageRemove"), aoRemover)
      ) : h(
        "div",
        { style: { ...estilos.linha, alignItems: "center" } },
        botaoClaro(enviando ? t("imageSending") : t("imageChoose"), aoEscolher),
        h("span", { style: estilos.muted }, t("imagePasteHint"))
      )
    );
  }
  function corDaConstancia(count, maior) {
    if (!count) return "var(--dsw-alias-bg-layer-2)";
    const degrau = maior <= 1 ? 4 : Math.min(4, Math.max(1, Math.ceil(count / maior * 4)));
    const degraus = [
      "color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent)",
      "color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)",
      "color-mix(in srgb, var(--dsw-alias-state-business-primary) 65%, transparent)",
      "color-mix(in srgb, var(--dsw-alias-state-business-primary) 90%, transparent)"
    ];
    return degraus[degrau - 1] ?? degraus[0] ?? "";
  }
  function pilula(rotulo, ativo, aoClicar, chave) {
    const { h, primitives } = getRuntime();
    return h(primitives.Pill, {
      key: chave,
      onClick: aoClicar,
      active: ativo,
      "aria-pressed": ativo
    }, rotulo);
  }
  function estiloDeEscolha(ativo) {
    return {
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      padding: "5px 9px",
      borderRadius: "999px",
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: ativo ? 600 : 400,
      color: "inherit",
      borderWidth: "1px",
      borderStyle: "solid",
      borderColor: ativo ? "var(--dsw-alias-state-business-primary)" : "var(--dsw-alias-border-l2, rgba(127,127,127,0.35))",
      background: ativo ? "var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.12))" : "transparent",
      boxShadow: ativo ? "0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent)" : "none"
    };
  }
  function botaoAlternancia(rotulo, ativo, aoClicar) {
    const { h, primitives } = getRuntime();
    return h(primitives.Pill, {
      active: ativo,
      "aria-label": rotulo,
      "aria-pressed": ativo,
      title: rotulo,
      onClick: aoClicar,
      style: estiloDeEscolha(ativo)
    }, rotulo);
  }

  // src/client/components/BlocoEmpacotados.ts
  function BlocoEmpacotados(props) {
    const { h } = getRuntime();
    const { leeches, startSmallCard, pedirRemoveCard } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!leeches.length) return null;
    return h(
      "details",
      { open: true, style: { marginTop: "14px" } },
      h(
        "summary",
        { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: AMBAR_TEXTO } },
        t("rewriteTitle", { count: leeches.length })
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("rewriteHint", { count: LEECH_AT })
      ),
      leeches.map((item) => {
        const dominante = dominantCause(item.rec);
        return h(
          "div",
          {
            key: item.card.id,
            style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: BORDA }
          },
          h(
            "div",
            { style: { fontSize: "13px" } },
            item.card.materia + " \xB7 " + item.card.numero + " " + (item.card.tag || item.card.tema),
            h(
              "span",
              { style: { ...estilos.muted, marginLeft: "8px" } },
              contar(t, item.rec.streak, "streakErrorOne", "streakErrorMany") + (dominante ? " \xB7 " + causaTexto(t, dominante, "short") : "")
            )
          ),
          h(
            "div",
            { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
            botaoClaro(t("btnCreateSmall"), () => startSmallCard(item.card)),
            botaoClaro(t("btnRemove"), () => pedirRemoveCard(item.card.id))
          )
        );
      })
    );
  }

  // src/client/components/BlocoResultado.ts
  function BlocoResultado(props) {
    const { h } = getRuntime();
    const {
      resultado,
      cards,
      progress,
      enviando,
      today,
      aoRevisarVariacao,
      aoGerarVariacao,
      aoDestravar,
      aoFechar
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!resultado) return null;
    const variacaoDoResultado = variacaoPendenteDe(cards, progress, resultado.card.id);
    const titulo = resultado.ok ? t("resultCorrect", { date: fmtDate(resultado.nextDue, today) }) : resultado.causa ? t("resultWrongCause", {
      cause: causaTexto(t, resultado.causa, "short"),
      date: fmtDate(resultado.nextDue, today)
    }) : t("resultWrong", { date: fmtDate(resultado.nextDue, today) });
    return h(
      "div",
      { style: estilos.caixa },
      h("div", { style: estilos.subtitulo }, titulo),
      h(
        "div",
        { style: estilos.meta },
        resultado.card.numero + " \xB7 " + (resultado.card.tag || defaultTag(resultado.card.materia, resultado.card.tema))
      ),
      variacaoDoResultado ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "4px" } },
        t("resultPendingVariation", { number: variacaoDoResultado.card.numero })
      ) : null,
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "10px" } },
        variacaoDoResultado ? botaoClaro(t("btnReviewVariationNow"), aoRevisarVariacao) : botao(enviando === "variacao" ? t("btnOpeningConversation") : t("btnGenerateVariation"), AZUL, aoGerarVariacao),
        !resultado.ok ? botaoClaro(enviando === "destravar" ? t("btnOpeningConversation") : t("btnUnlockChat"), aoDestravar) : null,
        botaoClaro(t("btnClose"), aoFechar)
      )
    );
  }

  // src/client/components/Constancia.ts
  function Constancia(props) {
    const { h, primitives } = getRuntime();
    const { faixaConstancia, faixaDias, setFaixaDias, today, evolucao } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const maiorDia = faixaConstancia.dias.reduce((maior, dia) => dia.count > maior ? dia.count : maior, 0);
    const rotuloSequencia = faixaConstancia.sequencia > 0 ? contar(t, faixaConstancia.sequencia, "sequenceDaysOne", "sequenceDaysMany") : t("noSequence");
    const resumoConstancia = t("constanciaAria", {
      days: faixaConstancia.janela,
      reviews: contar(t, faixaConstancia.total, "reviewOne", "reviewMany"),
      sequence: rotuloSequencia
    });
    return h(
      "div",
      { style: { marginTop: "10px" } },
      h(
        "div",
        { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } },
        h(
          "span",
          { style: { ...estilos.muted, fontWeight: 600 } },
          t("constanciaTitle", {
            reviews: contar(t, faixaConstancia.total, "reviewOne", "reviewMany"),
            days: faixaConstancia.janela
          })
        ),
        h(
          "span",
          { style: { display: "inline-flex", alignItems: "center", gap: "8px" } },
          h("span", { style: estilos.muted }, rotuloSequencia),
          h(
            "span",
            { style: { display: "inline-flex", gap: "4px" } },
            CONSTANCIA_OPCOES.map((dias) => h(primitives.Pill, {
              key: "constancia-" + dias,
              onClick: () => setFaixaDias(dias),
              active: faixaDias === dias,
              "aria-pressed": faixaDias === dias,
              title: t("constanciaWindowTitle", { days: dias })
            }, String(dias)))
          )
        )
      ),
      faixaConstancia.semHistorico ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "4px" } },
        t("constanciaNoHistory")
      ) : h("div", {
        role: "img",
        "aria-label": resumoConstancia,
        style: { display: "flex", gap: "2px", marginTop: "6px" }
      }, faixaConstancia.dias.map((dia) => h("div", {
        key: "dia-" + dia.date,
        title: t("constanciaDayTitle", {
          date: fmtDate(dia.date, today),
          reviews: contar(t, dia.count, "reviewOne", "reviewMany")
        }),
        style: {
          flex: "1 1 0",
          minWidth: "2px",
          height: "12px",
          borderRadius: "2px",
          background: corDaConstancia(dia.count, maiorDia),
          outline: dia.date === today ? "1px solid " + AZUL : "none",
          outlineOffset: "-1px"
        }
      }))),
      evolucao && evolucao.temAtual ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "5px" } },
        t("evolutionWeek", {
          hits: evolucao.estaSemana.h,
          hitWord: palavra(t, evolucao.estaSemana.h, "wordHitOne", "wordHitMany"),
          misses: evolucao.estaSemana.m,
          missWord: palavra(t, evolucao.estaSemana.m, "wordMissOne", "wordMissMany")
        }) + (evolucao.temAnterior ? t("evolutionLastWeek", { hits: evolucao.semanaAnterior.h, misses: evolucao.semanaAnterior.m }) : "")
      ) : null
    );
  }

  // src/client/components/TemaCartaoLinha.ts
  function TemaCartaoLinha(props) {
    const { h } = getRuntime();
    const {
      card,
      progress,
      ocultos,
      current,
      today,
      editandoCartao,
      editDraft,
      setEditDraft,
      salvarEdicao,
      abrirEdicao,
      arquivarCartao,
      revisarAgora,
      enviandoImagem,
      escolherImagem,
      removerImagem,
      colarImagem,
      setEditandoCartao
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const rec = normalizeRecord(progress[card.id]);
    const oculto = isHidden(ocultos, card.id);
    const naFila = current !== null && current.id === card.id;
    const resumo = card.pergunta.length > 140 ? card.pergunta.slice(0, 140) + "\u2026" : card.pergunta;
    const editando = editandoCartao === card.id && editDraft;
    return h(
      "div",
      { style: { padding: "8px 0", borderTop: BORDA } },
      h(
        "div",
        { style: { display: "flex", justifyContent: "space-between", gap: "10px", alignItems: "baseline", flexWrap: "wrap" } },
        h(
          "div",
          { style: { fontSize: "12px", fontWeight: 600, color: oculto ? MUTED : TEXTO } },
          card.numero + (oculto ? t("cardArchivedSuffix") : "") + (naFila ? t("cardInQueueSuffix") : "")
        ),
        h(
          "div",
          { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
          botaoClaro(t("btnEdit"), () => abrirEdicao(card)),
          oculto ? botaoClaro(t("btnRestore"), () => arquivarCartao(card.id, false)) : botaoClaro(t("btnArchive"), () => arquivarCartao(card.id, true)),
          oculto ? null : botaoClaro(t("btnReviewNow"), revisarAgora)
        )
      ),
      h("div", { style: { ...estilos.muted, marginTop: "3px" } }, resumo),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "2px" } },
        (rec.nextDue ? t("nextReview", { date: fmtDate(rec.nextDue, today) }) : t("noReview")) + " \xB7 " + contar(t, rec.hits, "hitOne", "hitMany") + " \xB7 " + contar(t, rec.misses, "missOne", "missMany") + (rec.streak >= LEECH_AT ? t("streakSuffix", { count: rec.streak }) : "")
      ),
      editando ? h(
        "div",
        { style: { marginTop: "8px" }, onPaste: (e) => colarImagem(e, "edicao") },
        area(t("formLabelStatement"), editDraft.pergunta, (v) => setEditDraft({ ...editDraft, pergunta: v }), t("formPlaceholderStatement"), 6),
        area(t("formLabelResolution"), editDraft.resposta, (v) => setEditDraft({ ...editDraft, resposta: v }), t("formPlaceholderResolution")),
        campo(t("formLabelHint"), editDraft.dica, (v) => setEditDraft({ ...editDraft, dica: v }), t("formPlaceholderHint"), 400),
        campo(t("formLabelHint2"), editDraft.dica2, (v) => setEditDraft({ ...editDraft, dica2: v }), t("formPlaceholderHint2"), 400),
        campoImagem(editDraft.imagem, enviandoImagem === "edicao", () => escolherImagem("edicao"), () => removerImagem("edicao"), t),
        h(
          "div",
          { style: estilos.linha },
          botao(t("btnSaveEdit"), AZUL, () => salvarEdicao(card.id)),
          botaoClaro(t("btnCancel"), () => {
            setEditandoCartao("");
            setEditDraft(null);
          })
        )
      ) : null
    );
  }

  // src/client/components/TemaLinha.ts
  function TemaLinha(props) {
    const { h, primitives } = getRuntime();
    const {
      item,
      temas,
      editingTheme,
      themeDraft,
      setEditingTheme,
      setThemeDraft,
      saveThemeName,
      detalheTema,
      setDetalheTema,
      mesclando,
      setMesclando,
      destinoMescla,
      setDestinoMescla,
      salvarMescla,
      treinarTema,
      mostrarArquivados,
      setMostrarArquivados,
      cartoesPorTema,
      ocultos,
      progress,
      current,
      today,
      editandoCartao,
      editDraft,
      setEditDraft,
      setEditandoCartao,
      salvarEdicao,
      abrirEdicao,
      arquivarCartao,
      revisarAgora,
      enviandoImagem,
      escolherImagem,
      removerImagem,
      colarImagem,
      evolucao
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const editando = editingTheme === item.key;
    const motivos = listaCausas(item.causas, t);
    const doTema = cartoesPorTema.get(item.key) || [];
    const arquivados = doTema.filter((card) => isHidden(ocultos, card.id));
    const visiveis = doTema.filter((card) => !isHidden(ocultos, card.id));
    const detalhando = detalheTema === item.key;
    const mesclandoAqui = mesclando === item.key;
    const semanaPassada = evolucao && evolucao.porTemaSemanaPassada ? evolucao.porTemaSemanaPassada[item.key] : void 0;
    const barra = (nivel) => h("span", {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": THEME_MAX,
      "aria-valuenow": nivel,
      "aria-label": t("levelAria", { level: nivel, max: THEME_MAX }),
      style: estilos.barra
    }, [0, 1, 2, 3, 4].map((indice) => h("span", {
      key: indice,
      "aria-hidden": true,
      style: indice < nivel ? estilos.celulaCheia : estilos.celulaVazia
    })));
    const seloDoTema = () => {
      if (item.level === THEME_MAX) {
        return h(primitives.Tag, { tone: "success" }, t("sealMastered"));
      }
      if (item.level === 0 && item.misses > 0) {
        return h(primitives.Tag, { tone: "warning" }, t("sealAttention"));
      }
      if (item.cards === 0) return h(primitives.Tag, { tone: "neutral" }, t("sealNoCard"));
      return null;
    };
    return h(
      "div",
      { style: estilos.temaLinha },
      editando ? h(
        "div",
        { style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" } },
        h(
          "div",
          { style: { flex: "1 1 260px" } },
          h(primitives.Input, {
            className: "fc-input",
            value: themeDraft,
            maxLength: THEME_MAX_LEN,
            "aria-label": t("ariaNewThemeName"),
            onChange: (e) => setThemeDraft(e.target.value)
          })
        ),
        botao(t("btnSaveThemeName"), AZUL, () => saveThemeName(item.key)),
        botaoClaro(t("btnCancel"), () => {
          setEditingTheme("");
          setThemeDraft("");
        })
      ) : h(
        "div",
        { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "10px" } },
        h("div", { style: { fontSize: "13px", fontWeight: 600 } }, item.label),
        h(
          "div",
          { style: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" } },
          h(primitives.Button, {
            variant: "ghost",
            size: "sm",
            onClick: () => setDetalheTema(detalhando ? "" : item.key),
            "aria-expanded": detalhando
          }, detalhando ? t("btnCloseCards") : t("btnCardsCount", { count: doTema.length })),
          h(primitives.Button, {
            variant: "ghost",
            size: "sm",
            onClick: () => {
              setEditingTheme(item.key);
              setThemeDraft(item.label);
            }
          }, t("btnEditThemeName")),
          h(primitives.Button, {
            variant: "ghost",
            size: "sm",
            onClick: () => {
              setMesclando(mesclandoAqui ? "" : item.key);
              setDestinoMescla("");
            }
          }, t("btnMerge")),
          visiveis.length > 0 ? h(primitives.Button, {
            variant: "ghost",
            size: "sm",
            onClick: () => treinarTema(item.key, item.label)
          }, t("btnTrainTheme")) : null,
          seloDoTema()
        )
      ),
      mesclandoAqui ? h(
        "div",
        { style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "6px" } },
        h("div", { style: { flex: "1 1 220px", minWidth: 200 } }, h(SearchableSelect, {
          label: t("mergeInto"),
          value: destinoMescla,
          options: temas.filter((row) => row.key !== item.key).map((row) => ({ value: row.key, label: row.label })),
          onChange: (value) => setDestinoMescla(String(value)),
          placeholder: t("chooseTheme"),
          searchLabel: t("searchOptions"),
          emptyMessage: t("noMatches"),
          clearLabel: t("clearSearch")
        })),
        botao(t("btnMergeAction"), AZUL, () => salvarMescla(item.key, item.label)),
        botaoClaro(t("btnCancel"), () => {
          setMesclando("");
          setDestinoMescla("");
        })
      ) : null,
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "8px", marginTop: "5px", flexWrap: "wrap" } },
        barra(item.level),
        h("span", { style: estilos.muted }, t("levelOf", { level: item.level, max: THEME_MAX })),
        h("span", { style: estilos.muted }, contar(t, item.hits, "hitOne", "hitMany")),
        h("span", { style: estilos.muted }, contar(t, item.misses, "missOne", "missMany")),
        h("span", { style: estilos.muted }, contar(t, item.cards, "cardOne", "cardMany")),
        item.due > 0 ? h("span", { style: { ...estilos.muted, color: AZUL } }, t("dueToday", { count: item.due })) : null
      ),
      motivos ? h("div", { style: { ...estilos.muted, marginTop: "3px" } }, t("motivos", { list: motivos })) : null,
      semanaPassada ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "3px" } },
        t("lastWeekLine", {
          hits: semanaPassada.h,
          misses: semanaPassada.m
        })
      ) : null,
      detalhando ? h(
        "div",
        { style: { marginTop: "6px", paddingLeft: "2px" } },
        doTema.length === 0 ? h("div", { style: estilos.muted }, t("themeEmpty")) : h(
          "div",
          {},
          h(
            "div",
            { style: { ...estilos.muted, marginTop: "4px" } },
            contar(t, visiveis.length, "activeOne", "activeMany") + (arquivados.length > 0 ? " \xB7 " + contar(t, arquivados.length, "archivedOne", "archivedMany") : "")
          ),
          (mostrarArquivados ? doTema : visiveis).map((card) => h(TemaCartaoLinha, {
            key: card.id,
            card,
            progress,
            ocultos,
            current,
            today,
            editandoCartao,
            editDraft,
            setEditDraft,
            salvarEdicao,
            abrirEdicao,
            arquivarCartao,
            revisarAgora,
            enviandoImagem,
            escolherImagem,
            removerImagem,
            colarImagem,
            setEditandoCartao,
            t
          })),
          arquivados.length > 0 ? h(
            "div",
            { style: { marginTop: "6px" } },
            botaoClaro(
              mostrarArquivados ? t("btnHideArchived") : t("btnShowArchived", { count: arquivados.length }),
              () => setMostrarArquivados(!mostrarArquivados)
            )
          ) : null
        )
      ) : null
    );
  }

  // src/client/components/DashboardTemas.ts
  function DashboardTemas(props) {
    const { h, primitives } = getRuntime();
    const {
      temas,
      temasFiltrados,
      showAllThemes,
      setShowAllThemes,
      causasGerais,
      diagnostico,
      piorMateria,
      materiasDisponiveis,
      cartoesPorTema,
      ocultos,
      progress,
      current,
      today,
      statusFiltro,
      setStatusFiltro,
      materiaFiltro,
      setMateriaFiltro,
      busca,
      setBusca,
      filtrosAtivos,
      limparFiltros,
      editingTheme,
      setEditingTheme,
      themeDraft,
      setThemeDraft,
      saveThemeName,
      detalheTema,
      setDetalheTema,
      mesclando,
      setMesclando,
      destinoMescla,
      setDestinoMescla,
      salvarMescla,
      treinarTema,
      mostrarArquivados,
      setMostrarArquivados,
      editandoCartao,
      editDraft,
      setEditDraft,
      setEditandoCartao,
      salvarEdicao,
      abrirEdicao,
      arquivarCartao,
      revisarAgora,
      enviandoImagem,
      escolherImagem,
      removerImagem,
      colarImagem,
      evolucao
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const atencao = temas.filter((item) => item.level <= 1 && item.misses > 0).length;
    const piorPercent = piorMateria && piorMateria.taxa !== null ? Math.round(piorMateria.taxa * 100) : null;
    const resumoTemas = (temas.length === 0 ? t("themesSummaryEmpty") : atencao === 0 ? t("themesSummaryNoAttention") : t("themesSummaryAttention", { count: atencao })) + (piorMateria && piorPercent !== null ? t("worstMateriaSuffix", {
      materia: piorMateria.materia,
      percent: piorPercent
    }) : "");
    const temasVisiveis = showAllThemes ? temasFiltrados : temasFiltrados.slice(0, 8);
    const motivosGerais = listaCausas(causasGerais, t);
    const blocoDiagnostico = diagnostico.length > 0 ? h(
      "div",
      { style: { marginTop: "8px" } },
      h("div", { style: { ...estilos.muted, fontWeight: 600, marginBottom: "4px" } }, t("diagnosisTitle")),
      diagnostico.map((row) => h(
        primitives.Button,
        {
          key: row.materia,
          variant: "ghost",
          onClick: () => setMateriaFiltro(row.materia),
          title: t("diagnosisFilterTitle", { materia: row.materia }),
          style: {
            display: "flex",
            alignItems: "center",
            gap: "8px",
            width: "100%",
            height: "auto",
            padding: "4px 0",
            justifyContent: "flex-start",
            textAlign: "left",
            color: TEXTO
          }
        },
        h("span", { style: { fontSize: "12px", minWidth: "82px", fontWeight: 600 } }, row.materia),
        h("span", {
          style: {
            flex: 1,
            height: "6px",
            borderRadius: "3px",
            background: FUNDO_SUAVE,
            overflow: "hidden",
            display: "inline-block",
            minWidth: "60px"
          }
        }, row.taxa === null ? null : h("span", {
          style: {
            display: "block",
            width: Math.max(2, Math.round(row.taxa * 100)) + "%",
            height: "100%",
            background: row.taxa < 0.5 ? VERMELHO : row.taxa < 0.75 ? AMBAR : VERDE
          }
        })),
        h(
          "span",
          { style: { ...estilos.muted, minWidth: "64px", textAlign: "right" } },
          row.taxa === null ? t("noData") : Math.round(row.taxa * 100) + "%"
        ),
        h(
          "span",
          { style: { ...estilos.muted, minWidth: "54px", textAlign: "right" } },
          contar(t, row.erros, "missOne", "missMany")
        )
      ))
    ) : null;
    const barraFiltros = h(
      "div",
      { style: { marginTop: "8px" } },
      h(
        "div",
        { style: { ...estilos.linha, gap: "6px" } },
        pilula(t("filterAll"), statusFiltro === "todos", () => setStatusFiltro("todos"), "todos"),
        pilula(t("filterAttention"), statusFiltro === "atencao", () => setStatusFiltro("atencao"), "atencao"),
        pilula(t("filterDueToday"), statusFiltro === "hoje", () => setStatusFiltro("hoje"), "hoje"),
        pilula(t("filterMastered"), statusFiltro === "dominados", () => setStatusFiltro("dominados"), "dominados"),
        pilula(t("filterEmpacotados"), statusFiltro === "empacotados", () => setStatusFiltro("empacotados"), "empacotados")
      ),
      materiasDisponiveis.length > 0 ? h(
        "div",
        { style: { ...estilos.linha, gap: "6px", marginTop: "6px" } },
        pilula(t("filterAllSubjects"), materiaFiltro === "", () => setMateriaFiltro(""), "materia-todas"),
        materiasDisponiveis.map(([materia, quantidade]) => pilula(
          materia + " (" + quantidade + ")",
          materiaFiltro === materia,
          () => setMateriaFiltro(materia),
          "materia-" + materia
        ))
      ) : null,
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "6px", alignItems: "center" } },
        h(
          "div",
          { style: { flex: "1 1 240px", minWidth: 180 } },
          h(primitives.Input, {
            className: "fc-input",
            value: busca,
            placeholder: t("searchPlaceholder"),
            "aria-label": t("searchAria"),
            onChange: (e) => setBusca(e.target.value)
          })
        ),
        busca !== "" ? botaoClaro(t("btnClearSearch"), () => setBusca("")) : null
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("themesCount", { shown: temasFiltrados.length, total: temas.length }) + (filtrosAtivos ? t("activeFiltersSuffix") : "")
      )
    );
    return h(
      "details",
      { style: { marginTop: "14px" } },
      h(
        "summary",
        { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: TEXTO } },
        t("themesDetails", { count: temas.length, summary: resumoTemas })
      ),
      motivosGerais ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "8px" } },
        t("causesSummary", { list: motivosGerais })
      ) : null,
      temas.length === 0 ? h(
        "div",
        { style: { ...estilos.muted, marginTop: "8px" } },
        t("themesEmpty")
      ) : h(
        "div",
        {},
        blocoDiagnostico,
        barraFiltros,
        temasFiltrados.length === 0 ? h(
          "div",
          { style: { ...estilos.muted, marginTop: "8px" } },
          t("noFilteredThemes") + " ",
          botaoClaro(t("btnClearFilters"), limparFiltros)
        ) : h(
          "div",
          { style: { marginTop: "4px" } },
          temasVisiveis.map((item) => h(TemaLinha, {
            key: item.key,
            item,
            temas,
            editingTheme,
            themeDraft,
            setEditingTheme,
            setThemeDraft,
            saveThemeName,
            detalheTema,
            setDetalheTema,
            mesclando,
            setMesclando,
            destinoMescla,
            setDestinoMescla,
            salvarMescla,
            treinarTema,
            mostrarArquivados,
            setMostrarArquivados,
            cartoesPorTema,
            ocultos,
            progress,
            current,
            today,
            editandoCartao,
            editDraft,
            setEditDraft,
            setEditandoCartao,
            salvarEdicao,
            abrirEdicao,
            arquivarCartao,
            revisarAgora,
            enviandoImagem,
            escolherImagem,
            removerImagem,
            colarImagem,
            evolucao,
            t
          })),
          temasFiltrados.length > 8 ? h(
            "div",
            { style: { marginTop: "8px" } },
            botaoClaro(
              showAllThemes ? t("btnShowLessThemes") : t("btnShowAllThemes", { count: temasFiltrados.length }),
              () => setShowAllThemes(!showAllThemes)
            )
          ) : null
        )
      )
    );
  }

  // src/client/components/ImagemDoCartao.ts
  function ImagemDoCartao(props) {
    const { React, h } = getRuntime();
    const imagem = props && props.imagem ? props.imagem : null;
    const t = props && typeof props.t === "function" ? props.t : defaultT;
    const [falhou, setFalhou] = React.useState(false);
    if (!imagem) return null;
    const url = HOST_IMAGE + "/" + imagem.id;
    if (falhou) {
      return h(
        "div",
        { style: { ...estilos.muted, marginBottom: "10px" } },
        t("imageMissing")
      );
    }
    return h("a", {
      href: url,
      target: "_blank",
      rel: "noreferrer",
      style: { display: "block", marginBottom: "12px" }
    }, h("img", {
      src: url,
      alt: imagem.alt || t("imageAltFallback"),
      onError: () => setFalhou(true),
      style: { maxWidth: "100%", maxHeight: "360px", borderRadius: "8px", border: BORDA, display: "block" }
    }));
  }

  // src/client/components/EnunciadoFixo.ts
  var ALTURA_MAXIMA_DA_FAIXA = "40vh";
  function EnunciadoFixo(props) {
    const { h } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const conteudo = props.usarLacunas ? trechosDoEnunciado(props.texto, props.katex, props.mostrarLacunas, "fixo") : renderizarTexto(props.texto, props.katex);
    return h(
      "div",
      {
        "data-enunciado-fixo": "",
        style: {
          ...estilos.enunciadoFixo,
          ...props.fixo ? { position: "sticky", top: 0, zIndex: 30, boxShadow: "0 6px 18px rgba(0,0,0,0.12)" } : {}
        }
      },
      h(
        "div",
        { style: { ...estilos.linha, marginBottom: "8px" } },
        botaoClaro(
          props.alturaMaxima ? t("boardPromptShowAll") : t("boardPromptLimitHeight"),
          props.aoAlternarAlturaMaxima
        )
      ),
      h(
        "div",
        {
          "data-enunciado-fixo-rolagem": "",
          ...props.alturaMaxima ? {
            role: "region",
            tabIndex: 0,
            "aria-label": t("boardFixedPromptRegion")
          } : {},
          style: props.alturaMaxima ? {
            maxHeight: ALTURA_MAXIMA_DA_FAIXA,
            overflowY: "auto",
            overflowX: "hidden",
            WebkitOverflowScrolling: "touch"
          } : {}
        },
        h(ImagemDoCartao, { imagem: props.imagem ?? null, t }),
        h("div", { style: { ...estilos.pergunta, marginBottom: 0 } }, ...conteudo)
      )
    );
  }
  function AreaDoEnunciado(props) {
    const { h } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const ativo = props.enunciado;
    return h(
      "div",
      {
        "data-enunciado-quadro-area": "",
        style: { position: "relative" }
      },
      ativo ? h(EnunciadoFixo, {
        texto: ativo.texto,
        imagem: ativo.imagem,
        usarLacunas: ativo.usarLacunas,
        mostrarLacunas: ativo.mostrarLacunas,
        katex: props.katex,
        fixo: props.fixo,
        alturaMaxima: props.alturaMaxima,
        aoAlternarAlturaMaxima: props.aoAlternarAlturaMaxima,
        t
      }) : null,
      props.children
    );
  }

  // src/client/components/Ferramentas.ts
  function Ferramentas(props) {
    const { h } = getRuntime();
    const {
      caixaSimulado,
      alternarMini,
      simuladoCustomAberto,
      alternarSimuladoCustom,
      simuladoCustomMinimizado,
      restaurarSimuladoCustom,
      showForm,
      setShowForm,
      imagemRef,
      aoEscolherArquivo,
      last,
      undo
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const customMinimizado = simuladoCustomAberto && simuladoCustomMinimizado === true;
    const rotuloCustom = customMinimizado ? t("btnRestoreSim") : simuladoCustomAberto ? t("btnCloseCustomSim") : t("btnCustomSim");
    const aoClicarCustom = customMinimizado && typeof restaurarSimuladoCustom === "function" ? restaurarSimuladoCustom : alternarSimuladoCustom;
    return h(
      "div",
      { style: { ...estilos.linha, marginTop: "14px" } },
      botaoAzul(rotuloCustom, aoClicarCustom),
      botaoClaro(caixaSimulado ? t("btnCloseMiniTest") : t("btnMiniTest"), alternarMini),
      botaoClaro(showForm ? t("btnCloseForm") : t("btnNewDifficulty"), () => setShowForm(!showForm)),
      h("input", {
        ref: imagemRef,
        type: "file",
        accept: "image/png,image/jpeg,image/webp",
        onChange: aoEscolherArquivo,
        style: { display: "none" }
      }),
      last ? botaoClaro(t("btnUndoLast"), undo) : null
    );
  }

  // src/client/components/AlternativasDaQuestao.ts
  var BORDA_NEUTRA = "var(--dsw-alias-border-l2, rgba(127,127,127,0.35))";
  var FUNDO_AZUL = "color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)";
  var FUNDO_VERDE = "color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)";
  var FUNDO_VERMELHO = "color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)";
  function estiloDaAlternativa(indice, selecionada, revelada, correta) {
    if (!revelada) {
      return selecionada === indice ? { borderColor: AZUL, background: FUNDO_AZUL } : { borderColor: BORDA_NEUTRA, background: "transparent" };
    }
    if (indice === correta) return { borderColor: VERDE, background: FUNDO_VERDE };
    if (indice === selecionada) return { borderColor: VERMELHO, background: FUNDO_VERMELHO };
    return { borderColor: BORDA_NEUTRA, background: "transparent" };
  }
  function estiloLinhaAlternativa(base, desabilitada) {
    return {
      display: "flex",
      alignItems: "flex-start",
      gap: "8px",
      padding: "10px 12px",
      marginTop: "6px",
      borderRadius: "8px",
      borderWidth: "1px",
      borderStyle: "solid",
      borderColor: base.borderColor,
      background: base.background,
      cursor: desabilitada ? "default" : "pointer",
      lineHeight: 1.45,
      fontSize: "14px"
    };
  }
  function AlternativasDaQuestao(props) {
    const { h } = getRuntime();
    const {
      alternativas,
      correta,
      selecionada,
      revelada,
      nome,
      aoSelecionar,
      katex
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    return h(
      "fieldset",
      { style: { borderWidth: 0, borderStyle: "none", padding: 0, margin: 0 } },
      h("legend", { style: { ...estilos.muted, padding: 0, marginBottom: "2px" } }, t("customSimAlternatives")),
      alternativas.map((alternativa, indice) => {
        const estilo = estiloDaAlternativa(indice, selecionada, revelada, correta);
        return h(
          "label",
          {
            key: "alternativa-" + nome + "-" + indice,
            style: estiloLinhaAlternativa(estilo, revelada)
          },
          h("input", {
            type: "radio",
            name: nome,
            checked: selecionada === indice,
            disabled: revelada,
            onChange: () => aoSelecionar(indice),
            style: { marginTop: "3px" }
          }),
          h("span", { style: { fontWeight: 600, minWidth: "18px" } }, letraAlternativa(indice) + "."),
          h("span", { style: { whiteSpace: "pre-wrap" } }, ...renderizarTexto(alternativa, katex))
        );
      })
    );
  }

  // src/client/components/FilaDoDia.ts
  function FilaDoDia(props) {
    const { h, primitives, React } = getRuntime();
    const {
      current,
      pendentes,
      feitasHoje,
      limiteHoje,
      upcoming: upcoming2,
      today,
      extraToday,
      setExtraToday,
      setNotice,
      adiantarUma,
      setCaixaSimulado,
      progress,
      cards,
      katex,
      hint,
      setHint,
      revealed,
      setRevealed,
      alternativaSelecionada,
      selecionarAlternativa: selecionarAlternativa2,
      answer,
      snooze,
      startSmallCard,
      explicacoes,
      explicacaoRef,
      cartaoRef,
      zone,
      lacunasVisiveis,
      setLacunasVisiveis,
      enviando,
      aoPedirAjuda,
      quadroAberto,
      alternarQuadro,
      ocultarEnunciado
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const EXTRA_STEP = config.daily.extraStep;
    const botaoQuadro = botaoClaro(
      quadroAberto ? t("btnCloseBoard") : t("btnOpenBoard"),
      alternarQuadro
    );
    const alternativas = current ? normalizarAlternativas(current.alternativas, current.correta) : null;
    const selecionada = alternativas !== null && alternativaSelecionada !== null && alternativaSelecionada >= 0 && alternativaSelecionada < alternativas.alternativas.length ? alternativaSelecionada : null;
    const confirmada = alternativas !== null && revealed && selecionada !== null;
    const acertou = confirmada && alternativas !== null && selecionada === alternativas.correta;
    const mostrarAcertei = !confirmada || acertou;
    const mostrarChute = !confirmada || acertou;
    const mostrarMotivos = !confirmada || !acertou;
    const acoesRef = React.useRef(null);
    React.useEffect(() => {
      if (!confirmada || !acoesRef.current || typeof acoesRef.current.querySelector !== "function") return;
      const alvo = acoesRef.current.querySelector('[data-acao-principal="true"]');
      if (alvo && typeof alvo.focus === "function") alvo.focus();
    }, [confirmada, revealed, current ? current.id : ""]);
    let corpo;
    if (!current) {
      if (pendentes > 0) {
        corpo = h(
          "div",
          { style: estilos.caixa },
          h("div", { style: estilos.subtitulo }, t("dailyCapTitle")),
          h(
            "div",
            { style: estilos.meta },
            t(pendentes === 1 ? "dailyCapBodyOne" : "dailyCapBodyMany", {
              done: feitasHoje,
              limit: limiteHoje,
              pending: pendentes
            })
          ),
          h(
            "div",
            { style: estilos.muted },
            t("dailyCapNote")
          ),
          h(
            "div",
            { style: { ...estilos.linha, marginTop: "10px" } },
            botaoClaro(t("btnReleaseMore", { step: EXTRA_STEP }), () => {
              setExtraToday((atual) => atual + EXTRA_STEP);
              setNotice(t("noticeMoreReviews", { step: EXTRA_STEP }));
            })
          )
        );
      } else {
        const proxima = upcoming2[0];
        corpo = h(
          "div",
          { style: estilos.caixa },
          h("div", { style: estilos.subtitulo }, t("allDoneTitle")),
          h(
            "div",
            { style: estilos.meta },
            proxima ? t("nextReviewLine", {
              date: fmtDate(proxima.nextDue, today),
              materia: proxima.card.materia,
              tema: proxima.card.tema
            }) : t("noReviewScheduled")
          ),
          h(
            "div",
            { style: estilos.muted },
            t("allDoneHint")
          ),
          h(
            "div",
            { style: { ...estilos.linha, marginTop: "10px" } },
            botaoClaro(t("btnAdvanceOne"), () => {
              void adiantarUma();
            }),
            botaoClaro(t("btnOpenMiniTest"), () => setCaixaSimulado(true))
          )
        );
      }
    } else {
      const dica = cardDica(current);
      const dica2 = cardDica2(current);
      const lacunasNaPergunta = quantasLacunas(current.pergunta);
      const dicaVisivel = dica !== "" && (hint >= 1 || revealed);
      const dica2Visivel = dica2 !== "" && (hint >= 1 || revealed);
      const blocoDica = dicaVisivel ? h(
        "div",
        { style: estilos.dica },
        h(
          "div",
          { style: { fontWeight: 600, marginBottom: "4px" } },
          dica2 !== "" ? t("hintLabel1") : t("hintLabelSingle")
        ),
        h("div", { style: { whiteSpace: "pre-wrap" } }, ...renderizarTexto(dica, katex))
      ) : null;
      const blocoDica2 = dica2Visivel ? h(
        "div",
        { style: { ...estilos.dica, borderLeftColor: VERMELHO } },
        h(
          "div",
          { style: { fontWeight: 600, marginBottom: "4px" } },
          dica !== "" ? t("hintLabel2") : t("hintLabel2Single")
        ),
        h("div", { style: { whiteSpace: "pre-wrap" } }, ...renderizarTexto(dica2, katex))
      ) : null;
      const registro = normalizeRecord(progress[current.id]);
      const cartaoEmpacado = registro.streak >= LEECH_AT;
      const motivoOriginal = normalizeCause(current.causaOriginal);
      const pai = cardPai(cards, current);
      const variantes = variacoesDoCartao(cards, progress, current.id);
      const avisoEmpacado = cartaoEmpacado ? h(
        "div",
        { style: estilos.avisoCartao },
        h(
          "div",
          { style: { fontWeight: 600, marginBottom: "4px" } },
          t("leechWarnTitle", { count: registro.streak })
        ),
        h(
          "div",
          {},
          t("leechWarnBody")
        ),
        h(
          "div",
          { style: { marginTop: "8px" } },
          botaoClaro(t("btnCreateSmallCard"), () => startSmallCard(current))
        )
      ) : null;
      const ultimaExplicacao = normalizeExplicacao(explicacoes ? explicacoes[current.id] : null);
      const quando = ultimaExplicacao && typeof ultimaExplicacao.at === "string" ? Date.parse(ultimaExplicacao.at) : NaN;
      const diaDaExplicacao = Number.isFinite(quando) ? todayISO(zone, new Date(quando)) : "";
      const explicacaoAnterior = ultimaExplicacao && diaDaExplicacao !== today ? ultimaExplicacao : null;
      const acoes = revealed ? h(
        "div",
        { ref: acoesRef },
        confirmada && alternativas ? h("div", {
          "aria-live": "polite",
          style: { marginTop: "12px", fontWeight: 600, color: acertou ? VERDE : VERMELHO }
        }, acertou ? t("customSimCorrect") : t("customSimWrong", { letter: letraAlternativa(alternativas.correta) })) : null,
        h("div", { style: estilos.resposta }, ...renderizarTexto(current.resposta, katex)),
        explicacaoAnterior ? h(
          "div",
          { style: estilos.dica },
          h("div", { style: { fontWeight: 600, marginBottom: "4px" } }, t("lastTimeWrote")),
          h("div", { style: { whiteSpace: "pre-wrap" } }, explicacaoAnterior.texto)
        ) : null,
        h(
          "label",
          { style: { display: "block", margin: "10px 0 0" } },
          h(
            "div",
            { style: { ...estilos.muted, marginBottom: "4px" } },
            t("explanationLabel")
          ),
          h("textarea", {
            ref: explicacaoRef,
            "aria-label": t("explanationLabel"),
            rows: 2,
            maxLength: EXPLICACAO_MAX,
            placeholder: t("explanationPlaceholder"),
            style: { ...estilos.entrada, resize: "vertical", fontFamily: "inherit" }
          })
        ),
        h(
          "div",
          { style: estilos.linha },
          mostrarAcertei ? confirmada ? h(primitives.Button, {
            variant: "primary",
            "data-acao-principal": "true",
            onClick: () => answer(true)
          }, t("btnCorrect")) : botao(t("btnCorrect"), VERDE, () => answer(true)) : null,
          mostrarChute ? botaoClaro(t("btnGuessed"), () => answer(false, "chute")) : null,
          botaoClaro(enviando === "ajuda" ? t("btnOpeningConversation") : t("btnAskHelp"), aoPedirAjuda),
          botaoClaro(t("btnSnooze"), snooze),
          botaoQuadro
        ),
        mostrarMotivos ? h(
          "div",
          { style: estilos.motivo },
          h("span", { style: estilos.muted }, t("wrongFor")),
          CAUSAS.filter((causa) => causa !== "chute").map((causa, indice) => h(primitives.Button, {
            key: causa,
            variant: "outline",
            size: "sm",
            title: causaTexto(t, causa, "title"),
            ...confirmada && !acertou && indice === 0 ? { "data-acao-principal": "true" } : {},
            onClick: () => answer(false, causa)
          }, causaTexto(t, causa, "label")))
        ) : null
      ) : h(
        "div",
        { style: estilos.linha },
        alternativas ? h(primitives.Button, {
          variant: "primary",
          disabled: selecionada === null,
          onClick: () => setRevealed(true)
        }, t("btnConfirmAnswer")) : botao(t("btnShowAnswer"), AZUL, () => setRevealed(true)),
        hint < 1 && (dica !== "" || dica2 !== "") ? botaoClaro(dica !== "" && dica2 !== "" ? t("btnShowHintsPlural") : t("btnShowHintsSingle"), () => setHint(1)) : null,
        lacunasNaPergunta > 0 && !lacunasVisiveis ? botaoClaro(lacunasNaPergunta === 1 ? t("btnShowGapOne") : t("btnShowGapMany"), () => setLacunasVisiveis(true)) : null,
        botaoClaro(enviando === "ajuda" ? t("btnOpeningConversation") : t("btnAskHelp"), aoPedirAjuda),
        botaoClaro(t("btnSnooze"), snooze),
        botaoQuadro
      );
      const marca = current.origem === "chat" ? t("chatBadge") : "";
      const marcaMotivo = motivoOriginal ? t("originalCauseSuffix", { cause: causaTexto(t, motivoOriginal, "short") }) : "";
      const marcaVariacao = pai ? t("variationOf", { number: pai.numero }) : "";
      corpo = h(
        "div",
        { ref: cartaoRef, style: estilos.caixa },
        h("div", { style: estilos.meta }, current.materia + " \xB7 " + current.numero + marca + marcaMotivo + marcaVariacao),
        h("div", { style: estilos.tag }, current.tag || defaultTag(current.materia, current.tema)),
        ocultarEnunciado ? null : h(ImagemDoCartao, { imagem: current.imagem, t }),
        variantes.length > 0 ? h(
          "div",
          { style: { ...estilos.muted, marginBottom: "8px" } },
          t("variationsListPrefix") + variantes.map((item) => item.card.numero + (item.rec.answeredOn === null ? t("variationPendingSuffix") : t("variationAnsweredSuffix"))).join(", ")
        ) : null,
        avisoEmpacado,
        ocultarEnunciado ? null : h(
          "div",
          { style: estilos.pergunta },
          t("writeOnPaper"),
          ...trechosDoEnunciado(current.pergunta, katex, lacunasVisiveis || revealed, "dia")
        ),
        alternativas ? h(AlternativasDaQuestao, {
          alternativas: alternativas.alternativas,
          correta: alternativas.correta,
          selecionada,
          revelada: revealed,
          nome: "dia-" + current.id,
          aoSelecionar: (indice) => {
            if (!revealed) selecionarAlternativa2(indice);
          },
          katex,
          t
        }) : null,
        blocoDica,
        blocoDica2,
        acoes
      );
    }
    return corpo;
  }

  // src/client/components/Fontes.ts
  function Fontes(props) {
    const { h, primitives } = getRuntime();
    const {
      enabled,
      loaded,
      domains,
      allowRequests,
      draft,
      setDraft,
      addDomain,
      removeDomain,
      blocked,
      allowBlockedHost,
      refreshSources,
      clearBlocked
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const semLista = enabled && domains.length === 0;
    return h(
      "div",
      { style: { ...estilos.caixa, marginTop: "12px" } },
      h(
        "div",
        { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "10px" } },
        h("div", { style: { fontSize: "14px", fontWeight: 600 } }, t("sourcesTitle")),
        h(primitives.Tag, { tone: "outline" }, contar(t, domains.length, "domainOne", "domainMany"))
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "10px" } },
        !loaded ? t("sourcesLoading") : enabled ? semLista ? t("sourcesLockedEmpty") : t("sourcesLocked") : t("sourcesOff")
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "4px" } },
        allowRequests ? t("sourcesRequestsOn") : t("sourcesRequestsOff")
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "4px" } },
        t("sourcesConfigNote")
      ),
      domains.length === 0 ? h("div", { style: { ...estilos.muted, marginTop: "10px" } }, t("sourcesEmpty")) : h(
        "details",
        { style: { marginTop: "10px" } },
        h(
          "summary",
          { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: AZUL } },
          t("showDomains")
        ),
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "8px" } },
          domains.map((domain) => h(
            "span",
            {
              key: domain,
              style: { display: "inline-flex", alignItems: "center", gap: "6px", border: BORDA, borderRadius: "999px", padding: "2px 4px 2px 10px", fontSize: "12px", color: MUTED }
            },
            domain,
            h(
              primitives.Tooltip,
              { label: t("removeDomainTitle", { domain }), side: "top" },
              h(primitives.Button, {
                variant: "ghost",
                size: "sm",
                "aria-label": t("removeDomainTitle", { domain }),
                onClick: () => removeDomain(domain)
              }, "\xD7")
            )
          ))
        )
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "10px", alignItems: "center" } },
        h(
          "div",
          { style: { flex: "1 1 220px", minWidth: 160 } },
          h(primitives.Input, {
            className: "fc-input",
            value: draft,
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Enter") addDomain();
            },
            placeholder: t("domainInputPlaceholder"),
            "aria-label": t("domainInputAria")
          })
        ),
        botao(t("btnAdd"), AZUL, addDomain)
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("sourcesHint")
      ),
      blocked.length > 0 ? h(
        "details",
        {
          style: { marginTop: "12px", paddingTop: "10px", borderTop: BORDA },
          onToggle: (event) => {
            const target = event.target;
            if (target instanceof HTMLDetailsElement && target.open) refreshSources();
          }
        },
        h(
          "summary",
          { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: AZUL } },
          t("blockedTitle", { count: blocked.length })
        ),
        h(
          "div",
          { style: { ...estilos.muted, marginTop: "6px" } },
          t("blockedHint")
        ),
        blocked.map((item) => h(
          "div",
          {
            key: item.host,
            style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "7px 0", borderBottom: BORDA }
          },
          h(
            "div",
            { style: { fontSize: "13px" } },
            item.host,
            h(
              "span",
              { style: { ...estilos.muted, marginLeft: "8px" } },
              contar(t, Number(item.count) || 1, "attemptOne", "attemptMany")
            )
          ),
          botaoClaro(t("btnUnlock"), () => allowBlockedHost(item.host))
        )),
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "8px" } },
          h(primitives.Button, { variant: "ghost", size: "sm", onClick: refreshSources }, t("btnRefresh")),
          h(primitives.Button, { variant: "ghost", size: "sm", onClick: clearBlocked }, t("btnClearList"))
        )
      ) : null
    );
  }

  // src/client/components/EditorDeAlternativas.ts
  function letraDaAlternativa(indice) {
    return String.fromCharCode(65 + indice);
  }
  function EditorDeAlternativas(props) {
    const { h } = getRuntime();
    const { alternativas, correta, onChange } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const minimo = config.simulado.minAlternatives;
    const maximo = config.simulado.maxAlternatives;
    const alterarTexto = (indice, valor) => {
      onChange(alternativas.map((alternativa, posicao) => posicao === indice ? valor : alternativa), correta);
    };
    const remover = (indice) => {
      if (alternativas.length <= minimo) return;
      const restantes = alternativas.filter((_, posicao) => posicao !== indice);
      let novaCorreta = correta;
      if (indice < correta) novaCorreta -= 1;
      else if (indice === correta) novaCorreta = 0;
      onChange(restantes, Math.min(Math.max(novaCorreta, 0), restantes.length - 1));
    };
    return h(
      "fieldset",
      { style: { borderWidth: 0, borderStyle: "none", padding: 0, margin: "0 0 10px" } },
      h("legend", { style: { ...estilos.muted, padding: 0, marginBottom: "4px" } }, t("formAlternativesTitle")),
      alternativas.map((alternativa, indice) => {
        const letra = letraDaAlternativa(indice);
        const rotulo = t("formAlternativeLabel", { letter: letra });
        return h(
          "div",
          {
            key: "form-alternativa-" + indice,
            style: { display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "6px" }
          },
          h("input", {
            type: "radio",
            name: "form-alternativa-correta",
            checked: correta === indice,
            "aria-label": t("formAlternativeCorrect", { letter: letra }),
            onChange: () => onChange(alternativas.slice(), indice),
            style: { marginTop: "22px" }
          }),
          h(
            "label",
            { style: { flex: 1 } },
            h("div", { style: { ...estilos.muted, marginBottom: "3px" } }, rotulo),
            h("input", {
              className: "fc-input",
              "aria-label": rotulo,
              value: alternativa,
              maxLength: config.simulado.maxAlternative,
              onChange: (event) => alterarTexto(indice, event.target.value),
              style: { ...estilos.entrada, width: "100%", boxSizing: "border-box" }
            })
          ),
          alternativas.length > minimo ? botaoClaro(t("formAlternativeRemove", { letter: letra }), () => remover(indice)) : null
        );
      }),
      alternativas.length < maximo ? h(
        "div",
        { style: estilos.linha },
        botaoClaro(t("formAlternativeAdd"), () => onChange(alternativas.concat([""]), correta))
      ) : null
    );
  }

  // src/client/components/Formulario.ts
  function Formulario(props) {
    const { h } = getRuntime();
    const {
      showForm,
      formRef,
      draft,
      setDraft,
      enviandoImagem,
      escolherImagem,
      removerImagem,
      colarImagem,
      addCard,
      setShowForm
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!showForm) return null;
    return h(
      "div",
      { ref: formRef, style: estilos.caixa, onPaste: (e) => colarImagem(e, "nova") },
      h("div", { style: estilos.subtitulo }, t("formTitleNew")),
      campo(t("formLabelSubject"), draft.materia, (v) => setDraft({ ...draft, materia: v }), t("formPlaceholderSubject")),
      campo(t("formLabelTopic"), draft.tema, (v) => setDraft({ ...draft, tema: v }), t("formPlaceholderTopic")),
      campo(t("formLabelTag"), draft.tag, (v) => setDraft({ ...draft, tag: v }), t("formPlaceholderTag"), 80),
      area(t("formLabelStatement"), draft.pergunta, (v) => setDraft({ ...draft, pergunta: v }), t("formPlaceholderStatement"), 6),
      area(t("formLabelResolution"), draft.resposta, (v) => setDraft({ ...draft, resposta: v }), t("formPlaceholderResolution")),
      h(EditorDeAlternativas, {
        alternativas: draft.alternativas,
        correta: draft.correta,
        onChange: (alternativas, correta) => setDraft({ ...draft, alternativas, correta }),
        t
      }),
      campo(t("formLabelHint"), draft.dica, (v) => setDraft({ ...draft, dica: v }), t("formPlaceholderHint"), 400),
      campo(t("formLabelHint2"), draft.dica2, (v) => setDraft({ ...draft, dica2: v }), t("formPlaceholderHint2"), 400),
      campoImagem(draft.imagem, enviandoImagem === "nova", () => escolherImagem("nova"), () => removerImagem("nova"), t),
      h(
        "div",
        { style: estilos.linha },
        botao(t("btnSaveDifficulty"), AZUL, addCard),
        botaoClaro(t("btnCancel"), () => setShowForm(false))
      )
    );
  }

  // src/client/components/MeusCartoes.ts
  function MeusCartoes(props) {
    const { h } = getRuntime();
    const { cards, progress, removeCard } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!cards.length) return null;
    return h(
      "details",
      { style: { marginTop: "14px" } },
      h(
        "summary",
        { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "var(--dsw-alias-label-primary, inherit)" } },
        t("extraCardsTitle", { count: cards.length })
      ),
      cards.map((card) => h(
        "div",
        {
          key: card.id,
          style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: BORDA }
        },
        h(
          "div",
          { style: { fontSize: "13px" } },
          card.materia + " \xB7 " + (card.tag || card.tema),
          h("span", { style: { ...estilos.muted, marginLeft: "8px" } }, card.origem === "chat" ? t("originChat") : t("originManual")),
          isLeech(progress[card.id]) ? h("span", { style: { ...estilos.muted, marginLeft: "8px", color: AMBAR_TEXTO } }, t("badgeLeech")) : null
        ),
        botaoClaro(t("btnRemove"), () => removeCard(card.id))
      ))
    );
  }

  // src/client/components/Modo.ts
  var DAILY_LIMIT_OPTIONS = config.daily.options;
  function Modo(props) {
    const { h, primitives } = getRuntime();
    const { mode, modeLoaded, dailyLimit, changeLimit } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const opcoes = DAILY_LIMIT_OPTIONS.includes(dailyLimit) ? DAILY_LIMIT_OPTIONS : DAILY_LIMIT_OPTIONS.concat([dailyLimit]);
    return h(
      "div",
      { style: { ...estilos.caixa, marginTop: "12px" } },
      h(
        "div",
        { style: { ...estilos.muted } },
        modeLoaded ? mode ? t("modeOn") : t("modeOff") : t("modeChecking")
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "12px", paddingTop: "10px", borderTop: BORDA } },
        t("reviewsPerDay")
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "6px" } },
        opcoes.map((valor) => h(primitives.Pill, {
          key: valor,
          onClick: () => changeLimit(valor),
          active: dailyLimit === valor,
          "aria-pressed": dailyLimit === valor,
          title: t("dailyLimitTitle", { count: valor })
        }, String(valor)))
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("dailyLimitNote")
      )
    );
  }

  // src/client/components/ModaisDeConfirmacao.ts
  function ModaisDeConfirmacao(props) {
    const { h, primitives } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const rodape = (aoFechar, aoConfirmar, rotuloConfirmar) => h(
      "div",
      { style: { ...estilos.linha, justifyContent: "flex-end" } },
      h(primitives.Button, { variant: "outline", size: "sm", onClick: aoFechar }, t("btnCancel")),
      h(primitives.Button, { variant: "primary", size: "sm", onClick: aoConfirmar }, rotuloConfirmar)
    );
    return h(
      "div",
      null,
      h(primitives.Modal, {
        open: props.removerAberto,
        onClose: props.aoFecharRemover,
        title: t("removeCardTitle"),
        closeLabel: t("btnClose"),
        tone: "warning",
        footer: rodape(props.aoFecharRemover, props.aoConfirmarRemover, t("btnRemoveConfirm"))
      }, h("p", { style: { margin: 0 } }, t("removeCardBody"))),
      h(primitives.Modal, {
        open: props.fundirAberto,
        onClose: props.aoFecharFundir,
        title: t("mergeModalTitle"),
        closeLabel: t("btnClose"),
        tone: "warning",
        footer: rodape(props.aoFecharFundir, props.aoConfirmarFundir, t("btnMergeAction"))
      }, h(
        "p",
        { style: { margin: 0, whiteSpace: "pre-wrap" } },
        props.fundirAberto ? t("mergeModalBody", { from: props.fundirDe, to: props.fundirPara }) : ""
      ))
    );
  }

  // src/client/components/PerguntasFuturas.ts
  function PerguntasFuturas(props) {
    const { h } = getRuntime();
    const { upcoming: upcoming2, mostrarTodasFuturas, setMostrarTodasFuturas, today, progress, adiantarUma } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!upcoming2.length) return null;
    const futurasVisiveis = mostrarTodasFuturas ? upcoming2 : upcoming2.slice(0, 24);
    return h(
      "details",
      { style: { marginTop: "14px" } },
      h(
        "summary",
        { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: TEXTO } },
        t("futureQuestionsTitle", { count: upcoming2.length })
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("futureQuestionsHint")
      ),
      futurasVisiveis.map((item) => {
        const rec = normalizeRecord(progress[item.card.id]);
        const respondidaHoje = rec.answeredOn === today;
        const dias = diasEntre(today, item.nextDue);
        const quando = dias !== null && dias > 0 ? fmtDate(item.nextDue, today) + " (" + t("relativeInDays", {
          days: plural(dias, t("dayOne"), t("dayMany"))
        }) + ")" : fmtDate(item.nextDue, today);
        return h(
          "div",
          {
            key: item.card.id,
            style: {
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              padding: "8px 0",
              borderBottom: BORDA,
              flexWrap: "wrap"
            }
          },
          h(
            "div",
            { style: { fontSize: "13px" } },
            quando + " \xB7 " + item.card.materia + " \xB7 " + item.card.numero + " " + (item.card.tag || item.card.tema)
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
            respondidaHoje ? h("span", { style: { ...estilos.muted, fontSize: "12px" } }, t("answeredTodayBadge")) : null,
            botaoClaro(t("btnAnswerNow"), () => {
              void adiantarUma(item.card.id);
            })
          )
        );
      }),
      upcoming2.length > 24 ? h(
        "div",
        { style: { marginTop: "8px" } },
        botaoClaro(
          mostrarTodasFuturas ? t("btnShowLess") : t("btnShowAllFuture", { count: upcoming2.length }),
          () => setMostrarTodasFuturas(!mostrarTodasFuturas)
        )
      ) : null
    );
  }

  // src/client/hooks/useQuadroTracos.ts
  function useQuadroTracos(inicial = []) {
    const { React } = getRuntime();
    const [tracos, setTracos] = React.useState(inicial);
    return {
      tracos,
      adicionar: (traco) => setTracos((atuais) => acrescentarTraco(atuais, traco)),
      desfazer: () => setTracos((atuais) => desfazerUltimoTraco(atuais)),
      limpar: () => setTracos([]),
      definir: (novos) => setTracos([...novos])
    };
  }

  // src/client/hooks/useQuadroReconhecimento.ts
  function useQuadroReconhecimento(textoInicial = "") {
    const { React } = getRuntime();
    const [status, setStatus] = React.useState(textoInicial === "" ? "ocioso" : "pronto");
    const [texto3, setTexto] = React.useState(textoInicial);
    const [codigoErro, setCodigoErro] = React.useState(null);
    const converter = (dataUrl) => {
      if (status === "convertendo") return;
      setStatus("convertendo");
      setCodigoErro(null);
      void reconhecerImagemDoQuadro(dataUrl).then((reconhecido) => {
        setTexto(reconhecido);
        setStatus("pronto");
      }).catch((erro) => {
        setCodigoErro(erro instanceof ErroReconhecimento ? erro.codigo : "falha");
        setStatus("erro");
      });
    };
    return {
      status,
      texto: texto3,
      codigoErro,
      converter,
      alterarTexto: (novo) => {
        setTexto(novo);
        if (status === "pronto" || status === "erro") setStatus("ocioso");
      },
      limparTexto: () => {
        setTexto("");
        setCodigoErro(null);
        setStatus("ocioso");
      },
      definirTexto: (novo) => {
        setTexto(novo);
        setCodigoErro(null);
        setStatus(novo === "" ? "ocioso" : "pronto");
      }
    };
  }

  // src/client/components/ControlesDoQuadro.ts
  var NOMES_DAS_CORES = Object.freeze({
    tinta: "boardColorInk",
    azul: "boardColorBlue",
    vermelho: "boardColorRed",
    verde: "boardColorGreen"
  });
  function ControlesDoQuadro(props) {
    const { h, primitives } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const botoesDeCor = CORES_DO_QUADRO.map((cor) => {
      const ativo = props.cor === cor;
      const nome = t(NOMES_DAS_CORES[cor]);
      return h(
        primitives.Pill,
        {
          key: "cor-" + cor,
          active: ativo,
          "aria-label": nome,
          "aria-pressed": ativo,
          title: nome,
          onClick: () => props.aoSelecionarCor(cor),
          style: estiloDeEscolha(ativo)
        },
        h("span", {
          "aria-hidden": "true",
          style: {
            display: "inline-block",
            width: "14px",
            height: "14px",
            borderRadius: "50%",
            background: "var(" + tokenDaCor(cor) + ")",
            border: BORDA,
            boxSizing: "border-box"
          }
        }),
        nome
      );
    });
    return h(
      "div",
      {
        style: {
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          alignItems: "center"
        }
      },
      h("div", {
        role: "group",
        "aria-label": t("boardColorGroup"),
        style: { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }
      }, botoesDeCor)
    );
  }

  // src/client/components/ReconhecimentoDoQuadro.ts
  var MENSAGENS_DE_ERRO = Object.freeze({
    indisponivel: "boardOcrUnavailable",
    timeout: "boardOcrTimeout",
    invalida: "boardOcrInvalidImage",
    grande: "boardOcrInvalidImage",
    falha: "boardOcrFailed",
    rede: "boardOcrNetwork"
  });
  function ReconhecimentoDoQuadro(props) {
    const { h, primitives, React } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const [aviso, setAviso] = React.useState("");
    const convertendo = props.status === "convertendo";
    const vazio = props.texto === "";
    const copiar = () => {
      const navegacao = typeof navigator !== "undefined" ? navigator : void 0;
      const clipboard = navegacao ? navegacao.clipboard : void 0;
      if (!clipboard || typeof clipboard.writeText !== "function" || vazio) {
        setAviso("copiar-falhou");
        return;
      }
      void clipboard.writeText(props.texto).then(() => setAviso("copiado")).catch(() => setAviso("copiar-falhou"));
    };
    const usarNaExplicacao = () => {
      if (!props.aoUsarNaExplicacao || vazio) return;
      const resultado = props.aoUsarNaExplicacao(props.texto);
      setAviso(resultado === "ok" ? "" : resultado === "truncado" ? "truncou" : "sem-campo");
    };
    const mensagemAviso = () => {
      switch (aviso) {
        case "copiado":
          return t("boardOcrCopied");
        case "copiar-falhou":
          return t("boardOcrCopyFailed");
        case "truncou":
          return t("boardOcrTruncated");
        case "sem-campo":
          return t("boardOcrNoExplanationField");
        default:
          return null;
      }
    };
    const avisoTexto = mensagemAviso();
    const botoes = [
      h(primitives.Button, {
        key: "converter",
        variant: "primary",
        size: "sm",
        disabled: !props.temTracos || convertendo,
        onClick: props.aoConverter
      }, convertendo ? t("boardOcrWorking") : t("boardOcrConvert")),
      h(primitives.Button, {
        key: "copiar",
        variant: "outline",
        size: "sm",
        disabled: vazio || convertendo,
        onClick: copiar
      }, t("boardOcrCopy"))
    ];
    if (props.aoUsarNaExplicacao) {
      botoes.push(h(primitives.Button, {
        key: "usar",
        variant: "outline",
        size: "sm",
        disabled: vazio || convertendo,
        onClick: usarNaExplicacao
      }, t("boardOcrUseInExplanation")));
    }
    if (!vazio && !convertendo) {
      botoes.push(botaoClaro(t("boardOcrClearText"), () => {
        props.aoAlterarTexto("");
        setAviso("");
      }));
    }
    return h(
      "div",
      {
        "data-board-ocr": "",
        style: { marginTop: "10px" }
      },
      h(
        "details",
        {},
        h(
          "summary",
          { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: TEXTO } },
          t("boardOcrTitle")
        ),
        h(
          "div",
          { style: { marginTop: "6px" } },
          h(
            "label",
            { style: { display: "block" } },
            h("textarea", {
              "aria-label": t("boardOcrTitle"),
              value: props.texto,
              rows: 3,
              placeholder: t("boardOcrPlaceholder"),
              disabled: convertendo,
              onChange: (event) => props.aoAlterarTexto(event.target.value),
              style: { ...estilos.entrada, resize: "vertical", fontFamily: "inherit" }
            })
          ),
          convertendo ? h("div", { "aria-live": "polite", style: { ...estilos.muted, marginTop: "6px" } }, t("boardOcrWorking")) : null,
          props.status === "pronto" && vazio ? h("div", { style: { ...estilos.muted, marginTop: "6px" } }, t("boardOcrNoText")) : null,
          props.status === "erro" && props.codigoErro ? h("div", {
            "aria-live": "polite",
            style: { marginTop: "6px", color: "var(--dsw-alias-state-error-primary)" }
          }, t(MENSAGENS_DE_ERRO[props.codigoErro])) : null,
          avisoTexto ? h("div", { "aria-live": "polite", style: { ...estilos.muted, marginTop: "6px" } }, avisoTexto) : null,
          h("div", { style: { ...estilos.linha, marginTop: "8px" } }, ...botoes)
        )
      )
    );
  }

  // src/client/components/QuadroDeAnotacoes.ts
  var ALTURA_DA_FOLHA = "1200px";
  var ALTURA_VISIVEL = "clamp(320px, 60vh, 640px)";
  var ESPESSURA_DO_TRACO = 3;
  var DISTANCIA_MINIMA_DO_PONTO = 1;
  var ESCALA_MAXIMA2 = 3;
  var CORES_DE_RESERVA = Object.freeze({
    tinta: "#111111",
    azul: "#2563eb",
    vermelho: "#dc2626",
    verde: "#16a34a"
  });
  function resolverCores(canvas) {
    const cores = { ...CORES_DE_RESERVA };
    if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") return cores;
    const estilo = window.getComputedStyle(canvas);
    if (estilo.color) cores.tinta = estilo.color;
    const anterior = canvas.style.color;
    try {
      for (const cor of CORES_DO_QUADRO) {
        if (cor === "tinta") continue;
        const token = tokenDaCor(cor);
        if (estilo.getPropertyValue(token).trim() === "") continue;
        canvas.style.color = "var(" + token + ")";
        const resolvida = window.getComputedStyle(canvas).color;
        if (resolvida) cores[cor] = resolvida;
      }
    } finally {
      canvas.style.color = anterior;
    }
    return cores;
  }
  function desenharTraco(ctx, traco, largura, altura) {
    const primeiro = traco.pontos[0];
    if (!primeiro) return;
    const inicio = pontoNaTela(primeiro, largura, altura);
    if (traco.pontos.length === 1) {
      ctx.beginPath();
      ctx.arc(inicio.x, inicio.y, ESPESSURA_DO_TRACO / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(inicio.x, inicio.y);
    for (let indice = 1; indice < traco.pontos.length; indice += 1) {
      const ponto = traco.pontos[indice];
      if (!ponto) continue;
      const alvo = pontoNaTela(ponto, largura, altura);
      ctx.lineTo(alvo.x, alvo.y);
    }
    ctx.stroke();
  }
  function QuadroDeAnotacoes(props) {
    const { h, React } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const raizRef = React.useRef(null);
    const canvasRef = React.useRef(null);
    const contextoRef = React.useRef(null);
    const tamanhoRef = React.useRef({ width: 0, height: 0 });
    const coresRef = React.useRef(CORES_DE_RESERVA);
    const tracosRef = React.useRef(props.tracos);
    const ponteiroAtivoRef = React.useRef(null);
    const tracoAtualRef = React.useRef([]);
    const corAtualRef = React.useRef(props.cor);
    const [suportado, setSuportado] = React.useState(true);
    tracosRef.current = props.tracos;
    const redesenhar = () => {
      const ctx = contextoRef.current;
      const canvas = canvasRef.current;
      if (!ctx || !canvas) return;
      const largura = tamanhoRef.current.width;
      const altura = tamanhoRef.current.height;
      if (!(largura > 0) || !(altura > 0)) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      ctx.lineWidth = ESPESSURA_DO_TRACO;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const traco of tracosRef.current) {
        const cor = coresRef.current[traco.cor] || coresRef.current.tinta;
        ctx.strokeStyle = cor;
        ctx.fillStyle = cor;
        desenharTraco(ctx, traco, largura, altura);
      }
    };
    const ajustarTamanho = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setSuportado(false);
        return;
      }
      contextoRef.current = ctx;
      const retangulo = canvas.getBoundingClientRect();
      const largura = Math.max(1, Math.round(retangulo.width));
      const altura = Math.max(1, Math.round(retangulo.height));
      const dpr = Math.min(
        ESCALA_MAXIMA2,
        Math.max(1, typeof window !== "undefined" && window.devicePixelRatio || 1)
      );
      const larguraFisica = Math.round(largura * dpr);
      const alturaFisica = Math.round(altura * dpr);
      if (canvas.width !== larguraFisica || canvas.height !== alturaFisica) {
        canvas.width = larguraFisica;
        canvas.height = alturaFisica;
      }
      tamanhoRef.current = { width: largura, height: altura };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      coresRef.current = resolverCores(canvas);
      redesenhar();
    };
    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return void 0;
      ajustarTamanho();
      const janela = typeof window !== "undefined" ? window : null;
      if (janela && typeof janela.addEventListener === "function") {
        janela.addEventListener("resize", ajustarTamanho);
      }
      let observador = null;
      if (typeof ResizeObserver !== "undefined") {
        observador = new ResizeObserver(() => {
          ajustarTamanho();
        });
        observador.observe(canvas);
      }
      return () => {
        if (janela && typeof janela.removeEventListener === "function") {
          janela.removeEventListener("resize", ajustarTamanho);
        }
        if (observador) observador.disconnect();
      };
    }, []);
    React.useEffect(() => {
      redesenhar();
    }, [props.tracos]);
    React.useEffect(() => {
      const raiz = raizRef.current;
      if (raiz && typeof raiz.scrollIntoView === "function") {
        raiz.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }, []);
    const estenderTraco = (event) => {
      if (event.pointerId !== ponteiroAtivoRef.current) return null;
      const canvas = event.currentTarget;
      const ponto = pontoNoQuadro(event.clientX, event.clientY, canvas.getBoundingClientRect());
      if (!ponto) return null;
      event.preventDefault();
      const atual = tracoAtualRef.current;
      const ultimo = atual[atual.length - 1];
      const largura = tamanhoRef.current.width;
      const altura = tamanhoRef.current.height;
      if (ultimo) {
        const dx = (ponto.x - ultimo.x) * largura;
        const dy = (ponto.y - ultimo.y) * altura;
        if (dx * dx + dy * dy < DISTANCIA_MINIMA_DO_PONTO * DISTANCIA_MINIMA_DO_PONTO) {
          return null;
        }
      }
      atual.push(ponto);
      const ctx = contextoRef.current;
      if (ctx && ultimo) {
        const inicio = pontoNaTela(ultimo, largura, altura);
        const fim = pontoNaTela(ponto, largura, altura);
        const cor = coresRef.current[corAtualRef.current] || coresRef.current.tinta;
        ctx.strokeStyle = cor;
        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.moveTo(inicio.x, inicio.y);
        ctx.lineTo(fim.x, fim.y);
        ctx.stroke();
      }
      return ponto;
    };
    const iniciarTraco = (event) => {
      if (props.ferramenta !== "escrever") return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (ponteiroAtivoRef.current !== null) return;
      const canvas = event.currentTarget;
      const ponto = pontoNoQuadro(event.clientX, event.clientY, canvas.getBoundingClientRect());
      if (!ponto) return;
      event.preventDefault();
      ponteiroAtivoRef.current = event.pointerId;
      tracoAtualRef.current = [ponto];
      corAtualRef.current = props.cor;
      try {
        if (typeof canvas.setPointerCapture === "function") {
          canvas.setPointerCapture(event.pointerId);
        }
      } catch {
      }
    };
    const moverTraco = (event) => {
      if (event.pointerId !== ponteiroAtivoRef.current) return;
      estenderTraco(event);
    };
    const terminarTraco = (event, cancelar) => {
      if (event.pointerId !== ponteiroAtivoRef.current) return;
      if (!cancelar) estenderTraco(event);
      ponteiroAtivoRef.current = null;
      const pontos = tracoAtualRef.current;
      tracoAtualRef.current = [];
      const canvas = event.currentTarget;
      try {
        if (typeof canvas.releasePointerCapture === "function") {
          canvas.releasePointerCapture(event.pointerId);
        }
      } catch {
      }
      if (cancelar) {
        redesenhar();
        return;
      }
      if (pontos.length > 0) {
        props.aoTerminarTraco({ cor: corAtualRef.current, pontos });
      }
    };
    const perderCaptura = (event) => {
      if (event.pointerId === ponteiroAtivoRef.current) terminarTraco(event, false);
    };
    const converterEscrita = () => {
      if (!props.aoConverterEscrita) return;
      if (typeof document === "undefined") return;
      const criarCanvas = () => document.createElement("canvas");
      const dataUrl = renderizarTracosParaPng(
        tracosRef.current,
        tamanhoRef.current.width,
        tamanhoRef.current.height,
        criarCanvas
      );
      if (dataUrl) props.aoConverterEscrita(dataUrl);
    };
    return h(
      "div",
      {
        ref: raizRef,
        "data-quadro": "",
        style: { ...estilos.caixa, marginTop: "12px" }
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "8px",
            marginBottom: "8px"
          }
        },
        h("div", { style: { ...estilos.subtitulo, marginBottom: 0 } }, t("boardTitle")),
        h("div", { style: estilos.muted }, t("boardHint"))
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginBottom: "10px" } },
        botaoAlternancia(t("boardToolWrite"), props.ferramenta === "escrever", () => {
          props.aoSelecionarFerramenta(props.ferramenta === "escrever" ? "mover" : "escrever");
        }),
        botaoAlternancia(t("boardClearOnQuestionChange"), props.limparAoTrocar, () => {
          props.aoAlterarLimparAoTrocar(!props.limparAoTrocar);
        }),
        botaoAlternancia(t("boardFixedPrompt"), props.enunciadoFixo, () => {
          props.aoSelecionarEnunciadoFixo(!props.enunciadoFixo);
        }),
        botaoClaro(t("btnBoardUndo"), props.aoDesfazer),
        botaoClaro(t("btnBoardClear"), props.aoLimpar),
        botaoClaro(t("boardMinimize"), props.aoMinimizar)
      ),
      suportado ? h(
        "div",
        {
          "data-quadro-rolagem": "",
          role: "region",
          tabIndex: 0,
          "aria-label": t("boardScrollLabel"),
          style: {
            height: ALTURA_VISIVEL,
            overflowY: "auto",
            overflowX: "hidden",
            WebkitOverflowScrolling: "touch",
            borderRadius: "8px",
            border: BORDA,
            background: "var(--dsw-alias-bg-layer-1)"
          }
        },
        h("canvas", {
          ref: canvasRef,
          "aria-label": props.ferramenta === "mover" ? t("boardCanvasMoveLabel") : t("boardCanvasLabel"),
          onPointerDown: iniciarTraco,
          onPointerMove: moverTraco,
          onPointerUp: (event) => terminarTraco(event, false),
          onPointerCancel: (event) => terminarTraco(event, true),
          onLostPointerCapture: perderCaptura,
          style: {
            display: "block",
            width: "100%",
            height: ALTURA_DA_FOLHA,
            touchAction: props.ferramenta === "mover" ? "pan-y" : "none",
            userSelect: "none",
            WebkitUserSelect: "none",
            cursor: props.ferramenta === "mover" ? "grab" : "crosshair",
            background: "var(--dsw-alias-bg-layer-1)",
            color: TEXTO
          }
        })
      ) : h("div", { style: { ...estilos.muted, padding: "12px 0" } }, t("boardUnsupported")),
      h(
        "div",
        { style: { marginTop: "10px" } },
        h(ControlesDoQuadro, {
          cor: props.cor,
          aoSelecionarCor: props.aoSelecionarCor,
          t
        })
      ),
      props.aoConverterEscrita ? h(ReconhecimentoDoQuadro, {
        status: props.reconhecimentoStatus ?? "ocioso",
        texto: props.textoReconhecido ?? "",
        codigoErro: props.codigoErroReconhecimento ?? null,
        temTracos: props.tracos.length > 0,
        aoConverter: converterEscrita,
        aoAlterarTexto: props.aoAlterarTextoReconhecido ?? (() => {
        }),
        aoUsarNaExplicacao: props.aoUsarTextoReconhecidoNaExplicacao,
        t
      }) : null
    );
  }

  // src/client/components/QuadroDaSessao.ts
  function QuadroDaSessao(props) {
    const { h, React } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const inicial = props.sessaoQuadroInicial ?? null;
    const inicialAplicavel = inicial !== null && (inicial.chaveQuestao === props.chaveQuestao || !inicial.limparAoTrocar) ? inicial : null;
    const tracos = useQuadroTracos(inicialAplicavel?.tracos ?? []);
    const reconhecimento = useQuadroReconhecimento(inicialAplicavel?.textoReconhecido ?? "");
    const [limparAoTrocar, setLimparAoTrocar] = React.useState(inicial?.limparAoTrocar ?? false);
    const chaveAnteriorRef = React.useRef(props.chaveQuestao);
    const tocouRef = React.useRef(false);
    const remotaAplicadaRef = React.useRef(false);
    const montouRef = React.useRef(false);
    React.useEffect(() => {
      if (chaveAnteriorRef.current === props.chaveQuestao) return;
      chaveAnteriorRef.current = props.chaveQuestao;
      if (limparAoTrocar) {
        tracos.limpar();
        reconhecimento.limparTexto();
      }
    }, [props.chaveQuestao]);
    React.useEffect(() => {
      const remota = props.sessaoQuadroRemota;
      if (!remota || remotaAplicadaRef.current || tocouRef.current) return;
      if (remota.salvoEm <= (inicial?.salvoEm ?? "")) return;
      if (remota.chaveQuestao !== props.chaveQuestao && remota.limparAoTrocar) return;
      remotaAplicadaRef.current = true;
      tracos.definir(remota.tracos);
      setLimparAoTrocar(remota.limparAoTrocar);
      reconhecimento.definirTexto(remota.textoReconhecido);
    }, [props.sessaoQuadroRemota]);
    React.useEffect(() => {
      if (!montouRef.current) {
        montouRef.current = true;
        return;
      }
      if (typeof props.aoSalvarSessaoQuadro === "function") {
        props.aoSalvarSessaoQuadro({
          chaveQuestao: props.chaveQuestao,
          limparAoTrocar,
          textoReconhecido: reconhecimento.texto,
          tracos: tracos.tracos
        });
      }
    }, [tracos.tracos, limparAoTrocar, reconhecimento.texto, props.chaveQuestao]);
    React.useEffect(() => {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
      const aoSair = () => {
        if (typeof props.aoSalvarSessaoQuadro === "function") {
          props.aoSalvarSessaoQuadro({
            chaveQuestao: props.chaveQuestao,
            limparAoTrocar,
            textoReconhecido: reconhecimento.texto,
            tracos: tracos.tracos
          });
        }
      };
      window.addEventListener("pagehide", aoSair);
      return () => {
        if (typeof window.removeEventListener === "function") window.removeEventListener("pagehide", aoSair);
      };
    }, [tracos.tracos, reconhecimento.texto, limparAoTrocar, props.chaveQuestao]);
    const adicionarTraco = (traco) => {
      tocouRef.current = true;
      tracos.adicionar(traco);
    };
    const desfazerTraco = () => {
      tocouRef.current = true;
      tracos.desfazer();
    };
    const limparTracos = () => {
      tocouRef.current = true;
      tracos.limpar();
    };
    const alterarTexto = (texto3) => {
      tocouRef.current = true;
      reconhecimento.alterarTexto(texto3);
    };
    const mostrarBarrinha = props.aberto && props.minimizado || !props.aberto && props.emSimulado;
    if (mostrarBarrinha) {
      return h(
        "div",
        {
          "data-quadro-minimizado": "",
          style: { ...estilos.caixa, marginTop: "12px" }
        },
        h(
          "div",
          {
            style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }
          },
          h("div", { style: { ...estilos.subtitulo, marginBottom: 0 } }, t("boardTitle")),
          botaoClaro(t("btnOpenBoard"), props.aoExpandir)
        )
      );
    }
    if (!props.aberto) return null;
    return h(QuadroDeAnotacoes, {
      tracos: tracos.tracos,
      cor: props.cor,
      aoSelecionarCor: props.aoSelecionarCor,
      ferramenta: props.ferramenta,
      aoSelecionarFerramenta: props.aoSelecionarFerramenta,
      aoTerminarTraco: adicionarTraco,
      aoDesfazer: desfazerTraco,
      aoLimpar: limparTracos,
      aoMinimizar: props.aoMinimizar,
      enunciadoFixo: props.enunciadoFixo,
      aoSelecionarEnunciadoFixo: props.aoSelecionarEnunciadoFixo,
      limparAoTrocar,
      aoAlterarLimparAoTrocar: setLimparAoTrocar,
      reconhecimentoStatus: reconhecimento.status,
      textoReconhecido: reconhecimento.texto,
      codigoErroReconhecimento: reconhecimento.codigoErro,
      aoConverterEscrita: reconhecimento.converter,
      aoAlterarTextoReconhecido: alterarTexto,
      aoUsarTextoReconhecidoNaExplicacao: props.aoUsarTextoNaExplicacao,
      t
    });
  }

  // src/client/components/RumoProva.ts
  function RumoProva(props) {
    const { h } = getRuntime();
    const { faltam, carga, pendentes, ritmo, hoje } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (faltam === null) return null;
    const maior = carga.reduce((maiorAte, dia) => Math.max(maiorAte, dia.count), 0);
    const titulo = faltam > 0 ? t("rumoTitleDays", { days: plural(faltam, t("dayOne"), t("dayMany")) }) : faltam === 0 ? t("rumoTitleToday") : t("rumoTitlePassed", { days: plural(-faltam, t("dayOne"), t("dayMany")) });
    const resumo = pendentes === 0 ? t("rumoNoPending") : contar(t, pendentes, "rumoPendingOne", "rumoPendingMany") + (ritmo ? t("rumoPace", { rate: ritmo }) : "");
    return h(
      "div",
      { style: estilos.caixa },
      h("div", { style: estilos.subtitulo }, titulo),
      h("div", { style: estilos.meta }, resumo),
      carga.length > 0 && maior > 0 ? h(
        "div",
        { style: { marginTop: "4px" } },
        h("div", { style: { ...estilos.muted, marginBottom: "4px" } }, t("rumoLoadTitle")),
        h(
          "div",
          {
            role: "img",
            "aria-label": t("rumoLoadAria", {
              list: carga.map((dia) => fmtDate(dia.dia, hoje) + ": " + dia.count).join(", ")
            }),
            style: { display: "flex", alignItems: "flex-end", gap: "6px", height: "46px" }
          },
          carga.map((dia) => h(
            "div",
            {
              key: "carga-" + dia.dia,
              title: t("dayCardsTitle", {
                date: fmtDate(dia.dia, hoje),
                count: dia.count,
                cardWord: palavra(t, dia.count, "wordCardOne", "wordCardMany")
              }),
              style: { flex: "1 1 0", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%", gap: "2px" }
            },
            h("div", {
              style: {
                height: maior > 0 ? Math.max(3, Math.round(dia.count / maior * 34)) : 3,
                borderRadius: "3px",
                background: dia.dia === hoje ? AZUL : "color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)"
              }
            }),
            h(
              "div",
              { style: { fontSize: "10px", color: MUTED, textAlign: "center" } },
              fmtDate(dia.dia, hoje)
            )
          ))
        )
      ) : h(
        "div",
        { style: { ...estilos.muted, marginTop: "4px" } },
        t("rumoNone")
      )
    );
  }

  // src/client/components/SimuladoBloco.ts
  function SimuladoBloco(props) {
    const { h, primitives } = getRuntime();
    const {
      simulado,
      cards,
      katex,
      revelarSimulado,
      pularSimulado,
      proximaSimulado,
      marcarSimulado,
      iniciarSimulado,
      fecharSimulado,
      lacunasVisiveis,
      setLacunasVisiveis
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!simulado) return null;
    const botaoMinimizar = typeof props.alternarMinimizado === "function" ? botaoClaro(t("btnMinimizeSim"), props.alternarMinimizado) : null;
    const resumoS = resumirSimulado(simulado, cards);
    const cardSimulado = simulado.fase !== "resumo" ? cards.find((candidato) => candidato.id === simulado.itens[simulado.indice]) || null : null;
    const rotuloSimulado = (() => {
      if (!simulado) return "";
      const partes = [];
      const filtros = simulado.filtros || {};
      if (filtros.tema) partes.push(filtros.tema);
      if (filtros.materia) partes.push(filtros.materia);
      if (filtros.area) partes.push(areaTexto(t, filtros.area));
      if (filtros.status === "atencao") partes.push(t("simFilterAttention"));
      if (filtros.status === "empacotados") partes.push(t("simFilterStuck"));
      if (simulado.livre) partes.push(t("simFilterFree"));
      return partes.join(" \xB7 ");
    })();
    if (props.minimizado) {
      return h(
        "div",
        { "data-simulado-minimizado": "", style: estilos.caixa },
        h(
          "div",
          { style: { ...estilos.meta, display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } },
          h("span", {}, simulado.fase === "resumo" ? t("simFinishedTitle") : t("simProgress", { current: simulado.indice + 1, total: simulado.itens.length })),
          h("span", {
            style: { fontWeight: 600, color: simulado.restante <= 15 ? VERMELHO : AZUL },
            "aria-live": "off"
          }, formatarSegundos(simulado.restante))
        ),
        rotuloSimulado ? h("div", { style: estilos.muted }, rotuloSimulado) : null,
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "8px" } },
          botao(t("btnRestoreSim"), AZUL, () => props.alternarMinimizado?.()),
          botaoClaro(t("btnClose"), fecharSimulado)
        )
      );
    }
    if (simulado.fase === "resumo") {
      return h(
        "div",
        { style: estilos.caixa },
        h("div", { style: estilos.subtitulo }, t("simFinishedTitle")),
        rotuloSimulado ? h("div", { style: estilos.muted }, rotuloSimulado) : null,
        simulado.livre ? h(
          "div",
          { style: { ...estilos.muted, color: AMBAR_TEXTO, fontWeight: 600, marginTop: "4px" } },
          t("simFreeWarning")
        ) : null,
        h(
          "div",
          { style: estilos.meta },
          contar(t, resumoS.acertos, "hitOne", "hitMany") + " \xB7 " + contar(t, resumoS.erros, "missOne", "missMany") + " \xB7 " + contar(t, resumoS.puladas, "simSkippedOne", "simSkippedMany") + (resumoS.naoAlcancadas > 0 ? " \xB7 " + t("simNotReached", { count: resumoS.naoAlcancadas }) : "") + " \xB7 " + t("simTotalTime", { time: formatarSegundos(resumoS.totalSegundos) }) + " \xB7 " + t("simAverageTime", { time: formatarSegundos(resumoS.mediaSegundos) })
        ),
        resumoS.porMateria.map((row) => h("div", {
          key: row.materia,
          style: { ...estilos.meta, marginTop: "4px" }
        }, t("simPerSubject", {
          materia: row.materia,
          hits: row.acertos,
          misses: row.erros,
          skipped: row.puladas
        }))),
        h(
          "div",
          { style: { marginTop: "8px" } },
          resumoS.itens.map((item) => h("div", {
            key: item.cardId,
            style: { ...estilos.muted, marginTop: "3px" }
          }, (item.numero || t("simItemFallback")) + " \xB7 " + item.materia + " \xB7 " + (item.ok === true ? t("simAnswerCorrect") : item.ok === false ? item.causa ? t("simAnswerWrongCause", { cause: causaTexto(t, item.causa, "short") }) : t("simAnswerWrong") : item.pulada ? t("simAnswerSkipped") : t("simAnswerNotReached")) + " \xB7 " + formatarSegundos(item.segundos) + (item.esgotado ? t("simTimeUp") : "")))
        ),
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "10px" } },
          botao(t("btnNewSim"), AZUL, iniciarSimulado),
          botaoMinimizar,
          botaoClaro(t("btnClose"), fecharSimulado)
        )
      );
    }
    const conteudo = cardSimulado ? h(
      "div",
      {},
      h("div", { style: estilos.meta }, cardSimulado.materia + " \xB7 " + cardSimulado.numero),
      h("div", { style: estilos.tag }, cardSimulado.tag || defaultTag(cardSimulado.materia, cardSimulado.tema)),
      props.ocultarEnunciado ? null : h(ImagemDoCartao, { imagem: cardSimulado.imagem, t }),
      props.ocultarEnunciado ? null : h(
        "div",
        { style: estilos.pergunta },
        ...trechosDoEnunciado(cardSimulado.pergunta, katex, lacunasVisiveis || simulado.fase !== "pergunta", "simulado")
      ),
      simulado.fase === "pergunta" ? h(
        "div",
        { style: estilos.linha },
        quantasLacunas(cardSimulado.pergunta) > 0 && !lacunasVisiveis ? botaoClaro(
          quantasLacunas(cardSimulado.pergunta) === 1 ? t("btnShowGapOne") : t("btnShowGapMany"),
          () => setLacunasVisiveis(true)
        ) : null,
        botao(t("btnShowAnswer"), AZUL, revelarSimulado),
        botaoClaro(t("btnSkip"), pularSimulado)
      ) : h(
        "div",
        {},
        h("div", { style: estilos.resposta }, ...renderizarTexto(cardSimulado.resposta, katex)),
        simulado.fase === "marcado" ? h(
          "div",
          { style: { ...estilos.linha, marginTop: "10px" } },
          botao(simulado.indice + 1 >= simulado.itens.length ? t("btnShowSummary") : t("btnNextQuestion"), AZUL, proximaSimulado)
        ) : h(
          "div",
          { style: estilos.motivo },
          h("span", { style: estilos.muted }, t("simHowWasIt")),
          botao(t("btnCorrect"), VERDE, () => marcarSimulado(true)),
          botaoClaro(t("btnGuessed"), () => marcarSimulado(false, "chute")),
          CAUSAS.filter((causa) => causa !== "chute").map((causa) => h(primitives.Button, {
            key: causa,
            variant: "outline",
            size: "sm",
            title: causaTexto(t, causa, "title"),
            onClick: () => marcarSimulado(false, causa)
          }, causaTexto(t, causa, "label"))),
          botaoClaro(t("btnSkip"), pularSimulado)
        )
      )
    ) : h(
      "div",
      {},
      h("div", { style: estilos.muted }, t("simRemovedCard")),
      h("div", { style: { ...estilos.linha, marginTop: "8px" } }, botaoClaro(t("btnSkip"), pularSimulado))
    );
    return h(
      "div",
      { style: estilos.caixa },
      h(
        "div",
        { style: { ...estilos.meta, display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } },
        h("span", {}, t("simProgress", { current: simulado.indice + 1, total: simulado.itens.length })),
        h("span", {
          style: { fontWeight: 600, color: simulado.restante <= 15 ? VERMELHO : AZUL },
          "aria-live": "off"
        }, formatarSegundos(simulado.restante)),
        botaoMinimizar
      ),
      rotuloSimulado ? h("div", { style: estilos.muted }, rotuloSimulado) : null,
      conteudo
    );
  }

  // src/client/components/SimuladoCaixa.ts
  function SimuladoCaixa(props) {
    const { h, primitives } = getRuntime();
    const {
      caixaSimulado,
      setCaixaSimulado,
      simuladoRef,
      treinoLivre,
      setTreinoLivre,
      simuladoArea,
      escolherAreaSimulado,
      simuladoMateria,
      escolherMateriaSimulado,
      simuladoStatus,
      setSimuladoStatus,
      simuladoQtd,
      setSimuladoQtd,
      simuladoSegundos,
      setSimuladoSegundos,
      areasComErro,
      materiasComErro,
      iniciarSimulado
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (!caixaSimulado) return null;
    const materiasDoFiltro = simuladoArea === "" ? materiasComErro : materiasComErro.filter(([materia]) => areaDaMateria(materia) === simuladoArea);
    const opcoesTempo = [
      [120, t("time2min")],
      [150, t("time25min")],
      [180, t("time3min")]
    ];
    return h(
      "div",
      { ref: simuladoRef, style: estilos.caixa },
      h("div", { style: estilos.subtitulo }, t("simTitle")),
      h(
        "div",
        { style: estilos.meta },
        treinoLivre ? t("simDescFree") : t("simDescNormal")
      ),
      areasComErro.length > 0 ? h(
        "div",
        { style: { ...estilos.linha, marginTop: "8px", alignItems: "center" } },
        h("span", { style: estilos.muted }, t("labelArea")),
        pilula(t("pillAll"), simuladoArea === "", () => escolherAreaSimulado(""), "area-todas"),
        areasComErro.map((area2) => pilula(
          areaTexto(t, area2),
          simuladoArea === area2,
          () => escolherAreaSimulado(area2),
          "area-" + area2
        ))
      ) : null,
      materiasDoFiltro.length > 0 ? h(
        "div",
        { style: { ...estilos.linha, marginTop: "6px", alignItems: "center" } },
        h("span", { style: estilos.muted }, t("labelSubject")),
        pilula(t("pillAll"), simuladoMateria === "", () => escolherMateriaSimulado(""), "materia-sim-todas"),
        materiasDoFiltro.map(([materia, quantidade]) => pilula(
          materia + " (" + quantidade + ")",
          simuladoMateria === materia,
          () => escolherMateriaSimulado(materia),
          "materia-sim-" + materia
        ))
      ) : null,
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "6px", alignItems: "center" } },
        h("span", { style: estilos.muted }, t("labelFocus")),
        pilula(t("focusAllErrors"), simuladoStatus === "todos", () => setSimuladoStatus("todos"), "foco-todos"),
        pilula(t("focusAttention"), simuladoStatus === "atencao", () => setSimuladoStatus("atencao"), "foco-atencao"),
        pilula(t("focusStuck"), simuladoStatus === "empacotados", () => setSimuladoStatus("empacotados"), "foco-empacotados")
      ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", marginTop: "10px" } },
        h("span", { style: { fontSize: "13px", fontWeight: 600 } }, t("treinoLivreLabel")),
        h(primitives.Switch, {
          checked: treinoLivre,
          onChange: (next) => setTreinoLivre(next),
          label: t("treinoLivreLabel")
        })
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "8px", alignItems: "center" } },
        h("span", { style: estilos.muted }, t("labelQuestions")),
        [5, 10, 15].map((quantidade) => pilula(String(quantidade), simuladoQtd === quantidade, () => setSimuladoQtd(quantidade), "qtd-" + quantidade))
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "6px", alignItems: "center" } },
        h("span", { style: estilos.muted }, t("labelTimePerItem")),
        opcoesTempo.map(([segundos, rotulo]) => pilula(
          rotulo,
          simuladoSegundos === segundos,
          () => setSimuladoSegundos(segundos),
          "tempo-" + segundos
        ))
      ),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "10px" } },
        botao(t("btnStart"), AZUL, iniciarSimulado),
        botaoClaro(t("btnCancel"), () => setCaixaSimulado(false))
      )
    );
  }

  // src/client/components/SimuladoCustomBloco.ts
  function SimuladoCustomBloco(props) {
    const { h, primitives, React } = getRuntime();
    const {
      simulado,
      carregando,
      tentativa,
      iniciandoChat,
      katex,
      selecionar,
      confirmar,
      avancar,
      refazer,
      fechar,
      iniciarChat
    } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    const raizRef = React.useRef(null);
    const confirmacaoDeNovo = () => h(
      "div",
      { style: { marginTop: "10px" } },
      h("div", { style: estilos.meta }, t("customSimNewConfirmBody")),
      h(
        "div",
        { style: { ...estilos.linha, marginTop: "8px" } },
        botao(t("btnNewCustomSimConfirm"), VERMELHO, () => props.gerarNovoSimulado?.()),
        botaoClaro(t("btnCancel"), () => props.cancelarGeracaoNovo?.())
      )
    );
    const acoesDoSimulado = (mostrarRecomecar) => {
      if (props.confirmandoNovo) {
        return confirmacaoDeNovo();
      }
      return h(
        "div",
        { style: { ...estilos.linha, marginTop: "10px" } },
        mostrarRecomecar ? botaoClaro(t("btnRestartSim"), refazer) : null,
        typeof props.alternarMinimizado === "function" ? botaoClaro(t("btnMinimizeSim"), props.alternarMinimizado) : null,
        botaoClaro(t("btnNewCustomSim"), () => props.pedirGeracaoNovo?.())
      );
    };
    React.useEffect(() => {
      if (raizRef.current && typeof raizRef.current.scrollIntoView === "function") {
        raizRef.current.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    }, []);
    if (!simulado) {
      return h(
        "div",
        { ref: raizRef, "data-custom-simulado": "", style: estilos.caixa },
        h("div", { style: estilos.subtitulo }, t("customSimEmptyTitle")),
        carregando ? h("div", { style: estilos.meta }, t("customSimLoading")) : h(
          "div",
          {},
          h("div", { style: estilos.meta }, t("customSimEmptyBody")),
          h(primitives.Button, {
            variant: "primary",
            disabled: iniciandoChat,
            onClick: iniciarChat
          }, t("btnCreateSimInChat"))
        )
      );
    }
    if (props.minimizado) {
      return h(
        "div",
        { ref: raizRef, "data-custom-simulado-minimizado": "", style: estilos.caixa },
        h("div", { style: estilos.subtitulo }, simulado.titulo),
        tentativa ? h("div", { style: estilos.meta }, tentativa.fase === "resumo" ? t("customSimFinishedTitle") : t("customSimProgress", { current: tentativa.indice + 1, total: simulado.questoes.length })) : null,
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "8px" } },
          botao(t("btnRestoreSim"), AZUL, () => props.alternarMinimizado?.()),
          botaoClaro(t("btnClose"), fechar)
        )
      );
    }
    if (!tentativa) {
      return h(
        "div",
        { ref: raizRef, "data-custom-simulado": "", style: estilos.caixa },
        h("div", { style: estilos.meta }, t("customSimLoading"))
      );
    }
    if (tentativa.fase === "resumo") {
      const resumo = resumirTentativa(tentativa);
      return h(
        "div",
        { ref: raizRef, "data-custom-simulado": "", style: estilos.caixa },
        h("div", { style: estilos.subtitulo }, t("customSimFinishedTitle")),
        h("div", { style: estilos.meta }, simulado.titulo),
        h("div", { style: { ...estilos.meta, fontWeight: 600 } }, t("customSimScore", {
          hits: resumo.acertos,
          total: resumo.total,
          percent: resumo.percentual
        })),
        h(
          "ol",
          { style: { paddingLeft: "20px", margin: "10px 0 0" } },
          simulado.questoes.map((questao2, indice) => {
            const resposta = tentativa.respostas[indice];
            const linhaResposta = resposta ? resposta.chute === true ? t("customSimAnswerGuessed", { right: letraAlternativa(questao2.correta) }) : resposta.correta ? t("customSimAnswerRight", { letter: letraAlternativa(resposta.escolhida) }) : t("customSimAnswerWrong", {
              letter: letraAlternativa(resposta.escolhida),
              right: letraAlternativa(questao2.correta)
            }) : "";
            return h(
              "li",
              { key: "custom-sim-resultado-" + indice, style: { marginTop: "10px" } },
              h(
                "div",
                { style: { fontSize: "14px", lineHeight: 1.45, whiteSpace: "pre-wrap" } },
                ...renderizarTexto(questao2.enunciado, katex)
              ),
              h("div", {
                style: {
                  fontSize: "13px",
                  fontWeight: 600,
                  marginTop: "3px",
                  color: resposta && resposta.correta ? VERDE : VERMELHO
                }
              }, linhaResposta)
            );
          })
        ),
        props.confirmandoNovo ? confirmacaoDeNovo() : h(
          "div",
          { style: { ...estilos.linha, marginTop: "12px" } },
          botao(t("btnRetry"), AZUL, refazer),
          botaoClaro(t("btnNewCustomSim"), () => props.pedirGeracaoNovo?.()),
          typeof props.alternarMinimizado === "function" ? botaoClaro(t("btnMinimizeSim"), props.alternarMinimizado) : null,
          botaoClaro(t("btnClose"), fechar)
        )
      );
    }
    const questao = simulado.questoes[tentativa.indice];
    if (!questao) {
      return h(
        "div",
        { ref: raizRef, "data-custom-simulado": "", style: estilos.caixa },
        h("div", { style: estilos.muted }, t("customSimLoading"))
      );
    }
    const respondendo = tentativa.fase === "respondendo";
    const respostaAtual = tentativa.respostas[tentativa.indice];
    const acertou = respostaAtual ? respostaAtual.correta : false;
    const ultima = tentativa.indice + 1 >= simulado.questoes.length;
    return h(
      "div",
      { ref: raizRef, "data-custom-simulado": "", style: estilos.caixa },
      h("div", { style: estilos.subtitulo }, simulado.titulo),
      h("div", { style: estilos.meta }, t("customSimProgress", {
        current: tentativa.indice + 1,
        total: simulado.questoes.length
      })),
      acoesDoSimulado(tentativa.respostas.length > 0),
      props.ocultarEnunciado ? null : h("div", { style: estilos.pergunta }, ...renderizarTexto(questao.enunciado, katex)),
      h(AlternativasDaQuestao, {
        alternativas: questao.alternativas,
        correta: questao.correta,
        selecionada: tentativa.selecionada,
        revelada: !respondendo,
        nome: "custom-sim-" + simulado.id,
        aoSelecionar: selecionar,
        katex,
        t
      }),
      respondendo ? h(
        "div",
        { style: { ...estilos.linha, marginTop: "12px" } },
        h(primitives.Button, {
          variant: "primary",
          disabled: tentativa.selecionada === null,
          onClick: confirmar
        }, t("btnConfirmAnswer"))
      ) : h(
        "div",
        {},
        h("div", {
          "aria-live": "polite",
          style: { marginTop: "12px", fontWeight: 600, color: acertou ? VERDE : VERMELHO }
        }, respostaAtual?.chute === true ? t("customSimGuessedNotice") : acertou ? t("customSimCorrect") : t("customSimWrong", { letter: letraAlternativa(questao.correta) })),
        !acertou && props.avisoRevisao ? h("div", { style: { ...estilos.muted, marginTop: "4px" } }, t("customSimToReview")) : null,
        questao.explicacao ? h(
          "div",
          { style: { ...estilos.resposta, marginTop: "10px" } },
          h(
            "div",
            { style: { ...estilos.muted, fontWeight: 600, marginBottom: "4px" } },
            t("customSimExplanation")
          ),
          ...renderizarTexto(questao.explicacao, katex)
        ) : null,
        h(
          "div",
          { style: { ...estilos.linha, marginTop: "10px" } },
          acertou ? botaoClaro(t("btnGuessed"), () => props.marcarChute()) : null,
          botao(ultima ? t("btnSeeResult") : t("btnNextQuestion"), AZUL, avancar)
        )
      )
    );
  }

  // src/client/components/VariacoesProntas.ts
  function VariacoesProntas(props) {
    const { h } = getRuntime();
    const { variacoesForaDoTeto, onReviewNow } = props;
    const t = typeof props.t === "function" ? props.t : defaultT;
    if (variacoesForaDoTeto.length === 0) return null;
    return h(
      "details",
      { open: true, style: { marginTop: "14px" } },
      h(
        "summary",
        { style: { cursor: "pointer", fontSize: "13px", fontWeight: 600, color: AZUL } },
        t("variationsReadyTitle", { count: variacoesForaDoTeto.length })
      ),
      h(
        "div",
        { style: { ...estilos.muted, marginTop: "6px" } },
        t("variationsReadyHint")
      ),
      variacoesForaDoTeto.map((item) => h(
        "div",
        {
          key: item.card.id,
          style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: BORDA }
        },
        h(
          "div",
          { style: { fontSize: "13px" } },
          item.card.numero + " \xB7 " + (item.card.tag || item.card.tema),
          h(
            "span",
            { style: { ...estilos.muted, marginLeft: "8px" } },
            t("fromCard", { number: item.pai ? item.pai.numero : t("cardRemoved") })
          )
        ),
        botaoClaro(t("btnReviewNowCaps"), onReviewNow)
      ))
    );
  }

  // src/client/components/RevisaoPanelView.ts
  function RevisaoPanelView(props) {
    const { h, primitives } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const model = props.model;
    const {
      base,
      host,
      ui,
      display,
      sim,
      sources,
      questions,
      refs,
      derived,
      hostSync,
      sourcesActions,
      review,
      simActions,
      themeAdmin,
      cardAdmin,
      custom,
      quadro,
      alternativa,
      sessao
    } = model;
    const { state, notice, setNotice, setShowForm, setShowAllThemes } = base;
    const { setResultado } = ui;
    const customAberto = custom.aberto && sim.simulado === null;
    const chaveQuestao = chaveDaQuestaoAtiva(
      sim.simulado,
      customAberto,
      {
        id: custom.simulado ? custom.simulado.id : "",
        indice: custom.tentativa ? custom.tentativa.indice : null
      },
      derived.current ? derived.current.id : ""
    );
    const enunciadoAtivo = enunciadoDaQuestaoAtiva({
      simulado: sim.simulado,
      simuladoMinimizado: sim.minimizado,
      customAberto,
      customMinimizado: custom.minimizado,
      customSimulado: custom.simulado,
      customTentativa: custom.tentativa,
      cards: derived.cards,
      cardDia: derived.current,
      lacunasVisiveis: questions.lacunasVisiveis,
      diaRevelado: base.revealed
    });
    const extrairEnunciado = quadro.aberto && !quadro.minimizado && enunciadoAtivo !== null;
    return h(
      "div",
      { ref: refs.raizRef, "data-flashcards-panel": "", style: estilos.raiz },
      h("style", null, FOCO_CSS),
      h(Cabecalho, {
        today: display.today,
        pendentes: derived.todasVencidas.length,
        naFila: derived.due.length,
        feitasHoje: derived.respondidasHoje,
        limiteHoje: derived.limiteHoje,
        simulado: sim.simulado,
        saved: host.saved,
        localSaveOk: sources.localSaveOk,
        cartoes: derived.cards.length,
        hits: derived.hits,
        misses: derived.misses,
        onOpenSettings: review.abrirConfiguracoes,
        onSettingsUnavailable: () => setNotice(t("settingsUnavailable")),
        examName: sources.examName,
        examDate: questions.examDate,
        t
      }),
      h(AvisoLocal, { saved: host.saved, localSaveOk: sources.localSaveOk, t }),
      h("div", {
        role: "status",
        "aria-live": "polite",
        style: { ...estilos.muted, minHeight: "18px", marginTop: "8px" }
      }, notice),
      h(Constancia, {
        faixaConstancia: derived.faixaConstancia,
        faixaDias: sim.faixaDias,
        setFaixaDias: sim.setFaixaDias,
        today: display.today,
        evolucao: derived.evolucao,
        t
      }),
      sim.simulado || customAberto ? null : h(BlocoResultado, {
        resultado: ui.resultado,
        cards: derived.cards,
        progress: state.progress,
        enviando: ui.enviando,
        today: display.today,
        aoRevisarVariacao: () => {
          setResultado(null);
          cardAdmin.revisarAgora();
        },
        aoGerarVariacao: () => review.iniciarChat("variacao", null, ui.resultado, host.workspaceRoot),
        aoDestravar: () => review.iniciarChat("destravar", null, ui.resultado, host.workspaceRoot),
        aoFechar: () => setResultado(null),
        t
      }),
      h(
        AreaDoEnunciado,
        {
          enunciado: extrairEnunciado ? enunciadoAtivo : null,
          katex: display.katex,
          fixo: quadro.enunciadoFixo,
          alturaMaxima: quadro.enunciadoAlturaMaxima,
          aoAlternarAlturaMaxima: () => quadro.selecionarEnunciadoAlturaMaxima(!quadro.enunciadoAlturaMaxima),
          t
        },
        sim.simulado ? h(SimuladoBloco, {
          simulado: sim.simulado,
          cards: derived.cards,
          katex: display.katex,
          revelarSimulado: simActions.revelarSimulado,
          pularSimulado: simActions.pularSimulado,
          proximaSimulado: simActions.proximaSimulado,
          marcarSimulado: simActions.marcarSimulado,
          iniciarSimulado: simActions.iniciarSimulado,
          fecharSimulado: simActions.fecharSimulado,
          lacunasVisiveis: questions.lacunasVisiveis,
          setLacunasVisiveis: questions.setLacunasVisiveis,
          minimizado: sim.minimizado,
          alternarMinimizado: sim.alternarMinimizado,
          ocultarEnunciado: extrairEnunciado,
          t
        }) : customAberto ? h(SimuladoCustomBloco, {
          simulado: custom.simulado,
          carregando: custom.carregando,
          tentativa: custom.tentativa,
          iniciandoChat: custom.iniciandoChat,
          katex: display.katex,
          selecionar: custom.selecionar,
          minimizado: custom.minimizado,
          alternarMinimizado: custom.alternarMinimizado,
          confirmar: custom.confirmar,
          marcarChute: custom.marcarChute,
          avancar: custom.avancar,
          refazer: custom.refazer,
          fechar: custom.fechar,
          iniciarChat: custom.iniciarChat,
          avisoRevisao: custom.avisoRevisao,
          confirmandoNovo: custom.confirmandoNovo,
          pedirGeracaoNovo: custom.pedirGeracaoNovo,
          cancelarGeracaoNovo: custom.cancelarGeracaoNovo,
          gerarNovoSimulado: custom.gerarNovoSimulado,
          ocultarEnunciado: extrairEnunciado,
          t
        }) : h(FilaDoDia, {
          current: derived.current,
          pendentes: derived.todasVencidas.length,
          feitasHoje: derived.respondidasHoje,
          limiteHoje: derived.limiteHoje,
          upcoming: derived.upcoming,
          today: display.today,
          extraToday: host.extraToday,
          setExtraToday: host.setExtraToday,
          setNotice,
          adiantarUma: () => {
            void review.adiantarUma();
          },
          setCaixaSimulado: sim.setCaixaSimulado,
          progress: state.progress,
          cards: derived.cards,
          katex: display.katex,
          hint: base.hint,
          setHint: base.setHint,
          revealed: base.revealed,
          setRevealed: base.setRevealed,
          alternativaSelecionada: alternativa.selecionada,
          selecionarAlternativa: alternativa.selecionar,
          answer: review.answer,
          snooze: review.snooze,
          startSmallCard: cardAdmin.startSmallCard,
          explicacoes: state.explicacoes,
          explicacaoRef: refs.explicacaoRef,
          cartaoRef: refs.cartaoRef,
          zone: host.zone,
          lacunasVisiveis: questions.lacunasVisiveis,
          setLacunasVisiveis: questions.setLacunasVisiveis,
          enviando: ui.enviando,
          aoPedirAjuda: () => review.iniciarChat("ajuda", derived.current, void 0, host.workspaceRoot),
          quadroAberto: quadro.aberto,
          alternarQuadro: quadro.alternar,
          ocultarEnunciado: extrairEnunciado,
          t
        }),
        h(QuadroDaSessao, {
          aberto: quadro.aberto,
          minimizado: quadro.minimizado,
          emSimulado: Boolean(sim.simulado || customAberto),
          chaveQuestao,
          cor: quadro.cor,
          aoSelecionarCor: quadro.selecionarCor,
          ferramenta: quadro.ferramenta,
          aoSelecionarFerramenta: quadro.selecionarFerramenta,
          aoMinimizar: quadro.minimizar,
          aoExpandir: quadro.expandir,
          enunciadoFixo: quadro.enunciadoFixo,
          aoSelecionarEnunciadoFixo: quadro.selecionarEnunciadoFixo,
          sessaoQuadroInicial: sessao.inicialLocal?.quadro ?? null,
          sessaoQuadroRemota: sessao.quadroRemoto,
          aoSalvarSessaoQuadro: sessao.salvarQuadro,
          aoUsarTextoNaExplicacao: (texto3) => {
            const campo2 = refs.explicacaoRef.current;
            if (!campo2) return "sem-campo";
            const anexado = anexarTextoAExplicacao(campo2.value, texto3, EXPLICACAO_MAX);
            campo2.value = anexado.texto;
            campo2.focus();
            return anexado.truncou ? "truncado" : "ok";
          },
          t
        })
      ),
      sim.simulado || customAberto ? null : h(PerguntasFuturas, {
        upcoming: derived.upcoming,
        mostrarTodasFuturas: questions.mostrarTodasFuturas,
        setMostrarTodasFuturas: questions.setMostrarTodasFuturas,
        today: display.today,
        progress: state.progress,
        adiantarUma: (cardId) => review.adiantarUma(cardId),
        t
      }),
      sim.simulado || customAberto || !review.examLoad ? null : h(RumoProva, {
        faltam: review.examLoad.faltam,
        carga: review.examLoad.carga,
        pendentes: review.examLoad.pendentes,
        ritmo: review.examLoad.ritmo,
        hoje: review.examLoad.hoje,
        t
      }),
      h(Modo, {
        mode: host.mode,
        modeLoaded: host.modeLoaded,
        dailyLimit: host.dailyLimit,
        changeLimit: hostSync.changeLimit,
        t
      }),
      h(Fontes, {
        enabled: sources.sourcesEnabled,
        loaded: host.modeLoaded,
        domains: sources.allowedDomains,
        allowRequests: sources.allowSourceRequests,
        draft: sources.domainDraft,
        setDraft: sources.setDomainDraft,
        addDomain: sourcesActions.addDomain,
        removeDomain: sourcesActions.removeDomain,
        blocked: sources.sourcesBlocked,
        allowBlockedHost: sourcesActions.allowBlockedHost,
        refreshSources: sourcesActions.refreshSources,
        clearBlocked: sourcesActions.clearBlockedList,
        t
      }),
      h(VariacoesProntas, {
        variacoesForaDoTeto: derived.variacoesForaDoTeto,
        onReviewNow: cardAdmin.revisarAgora,
        t
      }),
      h(BlocoEmpacotados, {
        leeches: derived.leeches,
        startSmallCard: cardAdmin.startSmallCard,
        pedirRemoveCard: cardAdmin.pedirRemoveCard,
        t
      }),
      h(DashboardTemas, {
        temas: derived.temas,
        temasFiltrados: derived.temasFiltrados,
        showAllThemes: base.showAllThemes,
        setShowAllThemes,
        causasGerais: derived.causasGerais,
        diagnostico: derived.diagnostico,
        piorMateria: derived.piorMateria,
        materiasDisponiveis: derived.materiasDisponiveis,
        cartoesPorTema: derived.cartoesPorTema,
        ocultos: state.ocultos,
        progress: state.progress,
        current: derived.current,
        today: display.today,
        statusFiltro: ui.statusFiltro,
        setStatusFiltro: ui.setStatusFiltro,
        materiaFiltro: ui.materiaFiltro,
        setMateriaFiltro: ui.setMateriaFiltro,
        busca: ui.busca,
        setBusca: ui.setBusca,
        filtrosAtivos: derived.filtrosAtivos,
        limparFiltros: review.limparFiltros,
        editingTheme: base.editingTheme,
        setEditingTheme: base.setEditingTheme,
        themeDraft: base.themeDraft,
        setThemeDraft: base.setThemeDraft,
        saveThemeName: themeAdmin.saveThemeName,
        detalheTema: ui.detalheTema,
        setDetalheTema: ui.setDetalheTema,
        mesclando: ui.mesclando,
        setMesclando: ui.setMesclando,
        destinoMescla: ui.destinoMescla,
        setDestinoMescla: ui.setDestinoMescla,
        salvarMescla: themeAdmin.salvarMescla,
        treinarTema: simActions.treinarTema,
        mostrarArquivados: ui.mostrarArquivados,
        setMostrarArquivados: ui.setMostrarArquivados,
        editandoCartao: ui.editandoCartao,
        editDraft: ui.editDraft,
        setEditDraft: ui.setEditDraft,
        setEditandoCartao: ui.setEditandoCartao,
        salvarEdicao: cardAdmin.salvarEdicao,
        abrirEdicao: cardAdmin.abrirEdicao,
        arquivarCartao: cardAdmin.arquivarCartao,
        revisarAgora: cardAdmin.revisarAgora,
        enviandoImagem: display.enviandoImagem,
        escolherImagem: cardAdmin.escolherImagem,
        removerImagem: cardAdmin.removerImagem,
        colarImagem: cardAdmin.colarImagem,
        evolucao: derived.evolucao,
        t
      }),
      h(Ferramentas, {
        caixaSimulado: sim.caixaSimulado,
        alternarMini: () => {
          if (!sim.caixaSimulado) custom.fechar();
          sim.setCaixaSimulado(!sim.caixaSimulado);
        },
        simuladoCustomAberto: customAberto,
        alternarSimuladoCustom: custom.alternar,
        simuladoCustomMinimizado: custom.minimizado,
        restaurarSimuladoCustom: custom.alternarMinimizado,
        showForm: base.showForm,
        setShowForm,
        imagemRef: refs.imagemRef,
        aoEscolherArquivo: cardAdmin.aoEscolherArquivo,
        last: state.last,
        undo: review.undo,
        t
      }),
      h(SimuladoCaixa, {
        caixaSimulado: sim.caixaSimulado,
        setCaixaSimulado: sim.setCaixaSimulado,
        simuladoRef: refs.simuladoRef,
        treinoLivre: sim.treinoLivre,
        setTreinoLivre: sim.setTreinoLivre,
        simuladoArea: sim.simuladoArea,
        escolherAreaSimulado: simActions.escolherAreaSimulado,
        simuladoMateria: sim.simuladoMateria,
        escolherMateriaSimulado: simActions.escolherMateriaSimulado,
        simuladoStatus: sim.simuladoStatus,
        setSimuladoStatus: sim.setSimuladoStatus,
        simuladoQtd: sim.simuladoQtd,
        setSimuladoQtd: sim.setSimuladoQtd,
        simuladoSegundos: sim.simuladoSegundos,
        setSimuladoSegundos: sim.setSimuladoSegundos,
        areasComErro: derived.areasComErro,
        materiasComErro: derived.materiasComErro,
        iniciarSimulado: simActions.iniciarSimulado,
        t
      }),
      h(Formulario, {
        showForm: base.showForm,
        formRef: refs.formRef,
        draft: base.draft,
        setDraft: base.setDraft,
        enviandoImagem: display.enviandoImagem,
        escolherImagem: cardAdmin.escolherImagem,
        removerImagem: cardAdmin.removerImagem,
        colarImagem: cardAdmin.colarImagem,
        addCard: cardAdmin.addCard,
        setShowForm,
        t
      }),
      h(MeusCartoes, {
        cards: state.cards,
        progress: state.progress,
        removeCard: cardAdmin.pedirRemoveCard,
        t
      }),
      h(ModaisDeConfirmacao, {
        removerAberto: questions.confirmRemove !== "",
        aoFecharRemover: () => questions.setConfirmRemove(""),
        aoConfirmarRemover: cardAdmin.confirmarRemoveCard,
        fundirAberto: questions.mergeConfirm !== null,
        fundirDe: questions.mergeConfirm ? questions.mergeConfirm.fromLabel : "",
        fundirPara: questions.mergeConfirm ? questions.mergeConfirm.intoLabel : "",
        aoFecharFundir: () => questions.setMergeConfirm(null),
        aoConfirmarFundir: themeAdmin.confirmarMescla,
        t
      })
    );
  }

  // src/client/components/RevisaoPanel.ts
  function RevisaoPanel(props) {
    const { h } = getRuntime();
    const t = typeof props.t === "function" ? props.t : defaultT;
    const model = useRevisaoPanel(props);
    return h(RevisaoPanelView, { model, t });
  }

  // src/client/plugin.ts
  function testHooks() {
    return {
      CARDS,
      BASE_IDS,
      VERSION,
      NS,
      LOCALE_IDS,
      DICTIONARIES,
      defaultT,
      filterOptions,
      SearchableSelect,
      SearchableMultiSelect,
      openPluginSettings,
      INTERVALS,
      CAUSAS,
      LEECH_AT,
      DAILY_LIMIT_DEFAULT,
      DAILY_LIMIT_MAX,
      THEME_MAX,
      THEME_MAX_LEN,
      themeKey,
      cleanTag,
      normalizeTag,
      defaultTag,
      emptyCausas,
      toCausas,
      normalizeCause,
      causeTotal,
      normalizeThemeRecord,
      normalizeThemes,
      applyThemeResult,
      answerState,
      snoozeState,
      undoTheme,
      saveState,
      pushErrorInfo,
      registroNeutro,
      withTagOverrides,
      normalizeTagOverrides,
      mergeTagOverrides,
      normalizeThemeDeleted,
      mergeThemeDeleted,
      applyThemeTombstones,
      renameTheme,
      renameThemeInState,
      seedThemes,
      mergeThemes,
      compareThemeRecords,
      themeRanking,
      DEFAULT_TIME_ZONE,
      addDays,
      diasEntre,
      todayISO,
      Cabecalho,
      RumoProva,
      isValidTimeZone,
      newId,
      nextNumero,
      normalizeRecord,
      isDue,
      dueCards,
      upcomingList,
      nextRecord,
      nextDueFor,
      snoozeRecord,
      adiantarRecord,
      STATE_VERSION,
      CONSTANCIA_DIAS,
      CONSTANCIA_OPCOES,
      normalizeDaily,
      mergeDaily,
      comRevisao,
      dailyFromProgress,
      constancia,
      EXPLICACAO_MAX,
      SEMANAS_MAX,
      normalizeExplicacao,
      normalizeExplicacoes,
      mergeExplicacoes,
      comExplicacao,
      semanaDe,
      temaContagens,
      normalizeSemanas,
      mergeSemanas,
      comRetratoSemanal,
      evolucaoSemanal,
      AREAS,
      areaDaMateria,
      materiasDaArea,
      fuzzDays,
      intervalFor,
      causeStageLoss,
      errorDays,
      isLeech,
      dominantCause,
      reviewsToday,
      queueForToday,
      toLimit: toLimit2,
      migrateState,
      buildBackup,
      parseBackup,
      campoCsv,
      csvDeCartoes,
      montarBackup,
      montarImportacao,
      mergeStates,
      mergeProgress,
      mergeCards,
      mergeDeleted,
      contentKey,
      tombstonesForImport,
      cardDica,
      cardDica2,
      normalizeCustomCards,
      normalizeEdit,
      normalizeEdits,
      mergeEdits,
      applyEdits,
      normalizeHidden,
      mergeHidden,
      isHidden,
      setHidden,
      normalizaBusca,
      diagnosticoPorMateria,
      diagnosticoCompleto,
      montarSimulado,
      ticSimulado,
      segundosUsados,
      resumirSimulado,
      formatarSegundos,
      normalizeImage,
      dividirMatematica,
      dividirLacunas,
      quantasLacunas,
      trechosDoEnunciado,
      renderizarTexto,
      mergeThemeInto,
      mergeThemesInState,
      primeiroAdiantavel,
      alvoAdiantavel,
      cardPai,
      variacoesDoCartao,
      variacaoPendenteDe,
      errosDoTema,
      montarPromptVariacao,
      montarPromptDestravar,
      montarPromptAjuda,
      abrirConversa,
      abrirConfiguracoesDoPlugin,
      rolarParaTopoDoCartao,
      derivePanel,
      RevisaoPanelView,
      useRevisaoPanel
    };
  }
  function createPlugin() {
    const plugin = {
      inject: ["slots", "locale"],
      apply(ctx) {
        const { h } = getRuntime();
        const t = ctx.locale && typeof ctx.locale.bind === "function" ? ctx.locale.bind(NS) : defaultT;
        if (ctx.locale && typeof ctx.locale.register === "function") {
          const localeService = ctx.locale;
          const registrar = () => localeService.register?.(NS, {
            en: DICTIONARIES.en,
            pt: DICTIONARIES.pt,
            es: DICTIONARIES.es,
            zh: DICTIONARIES.zh
          });
          if (typeof ctx.effect === "function") ctx.effect(registrar, "@local/dsh-flashcards: dictionaries");
          else registrar();
        }
        ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
          name: "sidebar.panellist",
          id: PANEL_ID,
          order: 20,
          locale: NS,
          label: () => t("panelTitle")
        }, RevisaoIcon));
        ctx.slots.inject("main", () => ctx.slots.register({
          name: "main",
          key: PANEL_ID,
          locale: NS
        }, (props) => h(RevisaoPanel, { ...props || {}, ctx })));
        ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
          name: "plugins.bundle.config",
          key: PACKAGE_NAME,
          locale: NS
        }, (props) => h(ConfiguracoesDoPlugin, { ...props || {}, ctx })));
      }
    };
    Object.defineProperty(plugin, "__test", {
      enumerable: false,
      value: testHooks()
    });
    return plugin;
  }

  // src/client/index.ts
  window.__ModuleLoader__.load({
    id: "@local/dsh-flashcards",
    factory(requireModule) {
      initializeRuntime(requireModule);
      return createPlugin();
    }
  });
})();
