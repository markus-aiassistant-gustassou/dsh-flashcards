window.__ModuleLoader__.load({
  id: '@local/dsh-flashcards',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PANEL_ID = 'flashcards';
    const STORE_KEY = 'dsh-flashcards:v2';
    const LEGACY_KEYS = ['revisor-de-erros:v2', 'revisor-de-erros:v1'];
    const APP_ID = 'dsh-flashcards';
    // Nome do pacote no perfil. O botao de configuracoes abre a pagina deste
    // bundle no painel de Plugins do DSH, que e indexada por este nome.
    const PACKAGE_NAME = '@local/dsh-flashcards';
    const LEGACY_APP_IDS = ['revisor-de-erros'];
    const HOST_STATE = '/dsh-flashcards/state';
    const HOST_SETTINGS = '/dsh-flashcards/settings';
    const HOST_SOURCES = '/dsh-flashcards/sources';
    const HOST_IMAGE = '/dsh-flashcards/image';
    const KATEX_CSS = '/dsh-flashcards/vendor/katex/katex.min.css';
    const KATEX_JS = '/dsh-flashcards/vendor/katex/katex.min.js';
    const VERSION = '2.4.1';
    // Escada do acerto. Quem acerta sobe um degrau e volta no intervalo daquele
    // degrau, com um desvio pequeno e deterministico. O primeiro acerto cai em
    // 3 ou 4 dias, que e o que separa o acerto do erro.
    const INTERVALS = [3, 6, 12, 24, 45];
    const MAX_STAGE = INTERVALS.length - 1;
    const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';
    const CAUSAS = ['conceito', 'conta', 'leitura'];
    const CAUSA_LABELS = { conceito: 'Lacuna', conta: 'Conta', leitura: 'Enunciado' };
    const CAUSA_TITLES = {
      conceito: 'Lacuna teórica: não sabia o conteúdo',
      conta: 'Conta ou distração: sabia, mas errei a conta',
      leitura: 'Enunciado: entendi errado o que pedia',
    };
    const CAUSA_SHORT = { conceito: 'lacuna', conta: 'conta', leitura: 'leitura' };
    const CAUSA_PLURAL = { conceito: 'lacunas', conta: 'contas', leitura: 'leituras' };
    const LEECH_AT = 3;
    const DAILY_LIMIT_DEFAULT = 8;
    const DAILY_LIMIT_MAX = 50;
    const DAILY_LIMIT_OPTIONS = [4, 6, 8, 10, 12, 15, 20];
    const EXTRA_STEP = 5;
    // Versao do estado que este painel entende. O mapa de constancia nasceu na
    // 3; a explicacao escrita e o retrato semanal nasceram na 4. A loja do host
    // grava o backup de pre-migracao antes de trocar o formato de um arquivo 2.
    const STATE_VERSION = 4;
    const DAILY_HISTORY_DAYS = 90;
    const DAILY_MAX_IDS = 200;
    const EXPLICACAO_MAX = 600;
    const SEMANAS_MAX = 12;
    const CONSTANCIA_DIAS = 30;
    const CONSTANCIA_OPCOES = [30, 60];
    // Areas do vestibular, usadas no filtro do mini-simulado. A comparacao
    // ignora acento e caixa, porque a materia pode vir dos chats escrita de
    // qualquer jeito.
    const AREAS = {
      Exatas: ['Matemática', 'Física', 'Química'],
      Humanas: ['História', 'Geografia', 'Filosofia', 'Sociologia'],
      Linguagens: ['Português', 'Inglês', 'Literatura', 'Redação'],
      Biológicas: ['Biologia'],
    };

    // Os 11 cartoes de exemplo da prova 2026. Cada um traz o que escrever, uma
    // dica para pensar e a resolucao para conferir. A dica nao entrega o
    // gabarito: ela aponta o caminho de deducao, que e como quem usa aprende
    // melhor. O enunciado segue a prova, sem resumir o que muda a resposta.
    const CARDS = [
      { id: 'q3', numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', tag: 'Análise combinatória - princípio multiplicativo', pergunta: 'Heloisa vai criar uma senha de 5 caracteres distintos, usando as 4 vogais do nome dela, {a, e, i, o}, e um algarismo de 0 a 9 no fim. Quantas senhas diferentes ela pode formar?', dica: 'São duas decisões independentes: arrumar as quatro vogais nas quatro primeiras posições e escolher o algarismo da última. Multiplique uma escolha pela outra.', resposta: 'Vogais nas 4 primeiras posições: 4 x 3 x 2 x 1 = 24 arranjos. Algarismo final: 10 opções (0 a 9). Total: 24 x 10 = 240. Gabarito A.' },
      { id: 'q27', numero: 'Q27', materia: 'História', tema: 'Atenas', tag: 'História antiga - democracia ateniense', pergunta: 'O que caracterizava o modelo democrático de Atenas na Antiguidade, e quem ficava de fora dele?', dica: 'Em Atenas quem decidia era a assembleia, com as pessoas presentes na praça. Compare isso com eleger alguém para decidir no seu lugar.', resposta: 'A participação direta dos cidadãos na assembleia (Eclésia), que decidia sem eleger representantes. Mulheres, estrangeiros e escravizados ficavam de fora. Gabarito D.' },
      { id: 'q28', numero: 'Q28', materia: 'História', tema: 'Renascimento', tag: 'Renascimento - humanismo', pergunta: 'No texto de Delumeau, a "injustiça" dos humanistas foi apresentar o Renascimento como ruptura com qual período?', dica: 'A crítica do historiador é ao jeito como os humanistas se apresentaram. Eles liam os clássicos gregos e romanos com admiração, então o período que eles desprezavam é outro.', resposta: 'Com a Idade Média, tratada como época de trevas. O Renascimento se via como retorno à Antiguidade greco-romana e rejeitava a arte medieval. Gabarito E.' },
      { id: 'q30', numero: 'Q30', materia: 'História', tema: 'Sistema de parceria', tag: 'Brasil imperial - imigração e café', pergunta: 'No contrato de Vergueiro com imigrantes alemães, eles recebiam metade do rendimento da safra e deviam ressarcir a passagem. Que sistema de trabalho é esse?', dica: 'O contrato divide a venda da safra pela metade e cobra a passagem adiantada. Qual nome de sistema de trabalho nasce dessa divisão da produção?', resposta: 'Sistema de parceria: o trabalhador recebia cotas equivalentes à metade do rendimento da venda da safra, após os custos. Colonato veio depois, com roça própria. Gabarito B.' },
      { id: 'q35', numero: 'Q35', materia: 'Geografia', tema: 'Convenção do Clima', tag: 'Questões ambientais - conferências do clima', pergunta: 'Qual tratado, adotado na Eco-92 (Rio, 1992), tem o objetivo de estabilizar a concentração de gases de efeito estufa na atmosfera?', dica: 'O nome do tratado está no próprio enunciado, ligado à Eco-92. Kyoto e Paris vieram depois, em outras conferências do clima.', resposta: 'Convenção do Clima, ou Convenção-Quadro das Nações Unidas sobre Mudança do Clima. Kyoto (1997) e Paris (2015) vieram depois. Agenda 21 é plano de ação, não tratado. Gabarito C.' },
      { id: 'q38', numero: 'Q38', materia: 'Geografia', tema: 'Sensoriamento remoto', tag: 'Cartografia - sensoriamento remoto', pergunta: 'Um projeto mede imóveis históricos com escaneamento a laser, fotogrametria, sobrevoos com drone e estação total. Que técnica de levantamento é essa?', dica: 'Os quatro métodos medem o objeto sem tocar nele. O nome da técnica vem daí. Cartografia tradicional parte de medições já feitas para desenhar o mapa.', resposta: 'Sensoriamento remoto: medir e registrar o objeto à distância, sem tocar nele. Cartografia tradicional parte de medições feitas no local. Gabarito C.' },
      { id: 'q40', numero: 'Q40', materia: 'Química', tema: 'Função oxigenada', tag: 'Química orgânica - funções oxigenadas', pergunta: 'A niacina (vitamina B3) tem, ligado ao anel piridínico, um grupo com dois oxigênios, um deles ligado a hidrogênio. Qual é a função oxigenada?', dica: 'Procure no desenho o grupo em que o oxigênio aparece ligado ao carbono do anel. Quantos oxigênios são e qual átomo acompanha o carbono: isso separa ácido carboxílico, éster, éter, álcool e amida.', resposta: 'Ácido carboxílico: o grupo carboxila tem um carbono ligado por dupla ligação a um oxigênio e por ligação simples a uma hidroxila. Amida é a nicotinamida, parecida. Gabarito B.' },
      { id: 'q43', numero: 'Q43', materia: 'Química', tema: 'Balanceamento', tag: 'Química geral - balanceamento de equações', pergunta: 'Balanceie KI + Pb(NO3)2 -> PbI2 + KNO3 com os menores coeficientes inteiros. Qual é a soma dos coeficientes e a função inorgânica do sólido amarelo (PbI2)?', dica: 'Balanceie começando pelo iodo, que aparece em dois no produto, e deixe o potássio para o fim. A soma inclui os coeficientes 1. Para a função, olhe o cátion de metal com ânion sem oxigênio.', resposta: '2 KI + 1 Pb(NO3)2 -> 1 PbI2 + 2 KNO3. Soma: 2 + 1 + 1 + 2 = 6. PbI2 é sal. Gabarito D.' },
      { id: 'q49', numero: 'Q49', materia: 'Biologia', tema: 'Vírus', tag: 'Citologia - vírus e seres acelulares', pergunta: 'Um bacteriófago tem cabeça icosaédrica e cauda contrátil, como uma "nave espacial". Que tipo de organismo é esse?', dica: 'A estrutura tem só uma cápsula de proteína guardando material genético. Compare com o que uma célula obrigatoriamente tem e pergunte do que esse organismo é feito.', resposta: 'Um vírus, portanto acelular: não tem célula, mitocôndria nem metabolismo próprio. Unicelular seria célula, e vírus não tem. Gabarito B.' },
      { id: 'q52', numero: 'Q52', materia: 'Física', tema: 'Energia potencial', tag: 'Física mecânica - energia potencial', pergunta: 'Um corpo a certa altura tem 100 J de energia potencial gravitacional. Se a altura dobra e o resto não muda, qual é a nova energia?', dica: 'Pense na energia como algo que cresce junto com a altura. Nada além da altura mudou, então a mudança no valor acompanha a mudança na altura.', resposta: 'A energia potencial é proporcional à altura (E = m g h). Dobrando h, a energia dobra: 200 J. Gabarito D.' },
      { id: 'q55', numero: 'Q55', materia: 'Física', tema: 'Espelho plano', tag: 'Óptica geométrica - espelho plano', pergunta: 'Um palito está a 8 cm de um espelho plano. No experimento 1 ele se afasta 2 cm; no 2, partindo da posição original, se aproxima 1 cm. Qual é a distância, em módulo, entre as duas imagens?', dica: 'Desenhe o espelho como uma linha e a imagem sempre do outro lado, à mesma distância do objeto. Resolva o experimento 1 e o 2 separados e só no fim compare as duas posições.', resposta: 'A imagem fica à mesma distância atrás do espelho. Exp 1: objeto a 10 cm, imagem a 10 cm. Exp 2: objeto a 7 cm, imagem a 7 cm. Diferença: 10 - 7 = 3 cm. Gabarito C.' },
    ];

    // Segunda camada de dica: o primeiro passo, a formula ou o conceito-chave.
    // Fica ao lado do cartao para o texto longo nao atrapalhar a leitura do
    // enunciado, e entra no cartao logo depois da lista.
    const DICAS2 = {
      q3: 'As vogais não se repetem e a ordem importa: 4 x 3 x 2 x 1. O algarismo final tem 10 opções.',
      q27: 'Cidadão ateniense era só o homem adulto, livre e filho de pais atenienses: uma parte pequena da população.',
      q28: 'Os humanistas traduziam e imitavam gregos e romanos, e se viam como continuidade deles. Pergunte o que eles liam com admiração e, por oposição, o que desprezavam.',
      q30: 'O contrato não paga salário fixo: divide o resultado da safra entre quem trabalha e quem financia. Procure o nome do sistema que descreve essa divisão.',
      q35: 'Kyoto e Paris carregam o nome da cidade onde nasceram. O tratado de 1992 tem um nome genérico, ligado ao próprio clima.',
      q38: 'Os quatro métodos medem sem tocar no objeto. Descarte o que depende de ir ao campo medir com régua ou trena.',
      q40: 'Conte os oxigênios do grupo e veja o que está ligado ao carbono: O com H é hidroxila, O entre dois carbonos é éter, O com N é amida.',
      q43: 'Comece pelo iodo: ele entra 1 no KI e sai 2 no PbI2. Ponha 2 no KI e siga pelo potássio, deixando o chumbo para o fim.',
      q49: 'Célula tem membrana, citoplasma e material genético. Olhe a figura e pergunte do que ela é feita, e não quantas células tem.',
      q52: 'A conta é m vezes g vezes h. Se só h dobra e o resto fica igual, o produto acompanha a mudança de h.',
      q55: 'Desenhe o espelho como uma linha. A imagem fica atrás, na mesma distância do objeto. Marque 8 cm atrás, depois 10 e depois 7.',
    };
    for (const card of CARDS) card.dica2 = DICAS2[card.id] || '';

    // Identificações que nenhum cartão próprio pode reutilizar.
    const BASE_IDS = new Set(CARDS.map((card) => card.id));

    // ---------------- datas ----------------

    function isValidTimeZone(zone) {
      if (typeof zone !== 'string' || zone.trim() === '') return false;
      try {
        new Intl.DateTimeFormat('en-CA', { timeZone: zone });
        return true;
      } catch (e) {
        return false;
      }
    }

    // O navegador e o servidor precisam concordar sobre o dia. O fuso vem do
    // host, que guarda a escolha em settings.json.
    function todayISO(timeZone, now) {
      const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
      const instant = now && typeof now.getTime === 'function' && Number.isFinite(now.getTime()) ? now : new Date();
      try {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: zone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(instant);
      } catch (e) {
        const m = String(instant.getMonth() + 1).padStart(2, '0');
        const day = String(instant.getDate()).padStart(2, '0');
        return instant.getFullYear() + '-' + m + '-' + day;
      }
    }

    function newId() {
      if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
        return 'c' + crypto.randomUUID();
      }
      return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }

    function nextNumero(cards, prefix) {
      const pattern = new RegExp('^' + prefix + ' (\\d+)$');
      let max = 0;
      for (const card of cards || []) {
        if (!card || typeof card.numero !== 'string') continue;
        const match = pattern.exec(card.numero);
        if (match) max = Math.max(max, Number(match[1]));
      }
      return prefix + ' ' + (max + 1);
    }

    function addDays(iso, days) {
      const parts = String(iso).split('-').map(Number);
      const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      return dt.getFullYear() + '-' + mm + '-' + dd;
    }

    function plural(quantidade, singular, pluralForm) {
      return quantidade + ' ' + (quantidade === 1 ? singular : pluralForm);
    }

    // Diferença em dias entre duas datas AAAA-MM-DD. Negativo quando a segunda
    // já passou. Devolve null quando uma das datas não existe.
    function diasEntre(deISO, ateISO) {
      const data = (iso) => {
        if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
        const [ano, mes, dia] = iso.split('-').map(Number);
        const valor = Date.UTC(ano, mes - 1, dia);
        const conferido = new Date(valor);
        if (conferido.getUTCFullYear() !== ano || conferido.getUTCMonth() !== mes - 1
          || conferido.getUTCDate() !== dia) return null;
        return valor;
      };
      const a = data(deISO);
      const b = data(ateISO);
      if (a === null || b === null) return null;
      return Math.round((b - a) / 86400000);
    }

    function fmtDate(iso, today) {
      if (!iso) return '';
      const parts = String(iso).split('-');
      if (parts.length !== 3) return iso;
      const short = parts[2] + '/' + parts[1];
      const year = String(today || '').slice(0, 4);
      return year && parts[0] !== year ? short + '/' + parts[0] : short;
    }

    // ---------------- regras puras ----------------

    function toCount(value) {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }

    function toStage(value) {
      const n = Number(value);
      if (!Number.isFinite(n)) return 0;
      return Math.min(MAX_STAGE, Math.max(0, Math.floor(n)));
    }

    function toISODate(value) {
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
    }

    function emptyCausas() {
      return { conceito: 0, conta: 0, leitura: 0 };
    }

    function toCausas(value) {
      const out = emptyCausas();
      if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
      for (const key of CAUSAS) out[key] = toCount(value[key]);
      return out;
    }

    function normalizeCause(value) {
      if (typeof value !== 'string') return '';
      const clean = value.trim().toLowerCase();
      return CAUSAS.includes(clean) ? clean : '';
    }

    function causeTotal(causas) {
      const value = toCausas(causas);
      let total = 0;
      for (const key of CAUSAS) total += value[key];
      return total;
    }

    // ---------------- mapa de constancia ----------------
    //
    // Data -> ids dos cartoes revisados naquele dia. Conjunto, nao contador:
    // a fusao entre dois aparelhos une os conjuntos, entao o mesmo dia nos
    // dois lados nao conta duas vezes. O mapa e aditivo; desfazer uma resposta
    // nao apaga a marca, porque a revisao aconteceu.

    function toISODay(value) {
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
    }

    function normalizeDaily(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      const keys = Object.keys(raw).filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)).sort();
      for (const key of keys.slice(-DAILY_HISTORY_DAYS)) {
        const value = raw[key];
        if (!Array.isArray(value)) continue;
        const ids = new Set();
        for (const id of value) {
          if (typeof id !== 'string' || id === '') continue;
          if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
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
      const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b))))
        .sort()
        .slice(-DAILY_HISTORY_DAYS);
      for (const key of keys) {
        const ids = new Set((a[key] || []).concat(b[key] || []));
        if (ids.size === 0) continue;
        out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
      }
      return out;
    }

    function comRevisao(daily, today, cardId) {
      const base = normalizeDaily(daily);
      const dia = toISODay(today);
      if (!dia || typeof cardId !== 'string' || cardId === '') return base;
      const ids = new Set(base[dia] || []);
      ids.add(cardId);
      return normalizeDaily({ ...base, [dia]: Array.from(ids) });
    }

    // Migracao da versao 2: cada registro so sabe o ultimo dia respondido.
    function dailyFromProgress(progress) {
      const source = progress && typeof progress === 'object' ? progress : {};
      const out = {};
      for (const id of Object.keys(source)) {
        const rec = source[id];
        const dia = rec && typeof rec === 'object' ? toISODay(rec.answeredOn) : null;
        if (!dia) continue;
        if (!out[dia]) out[dia] = [];
        out[dia].push(id);
      }
      return normalizeDaily(out);
    }

    // ---------------- explicacao do aluno e retrato semanal ----------------
    //
    // A explicacao e uma por cartao, e a mais nova vence. O retrato da semana e
    // o placar dos temas no primeiro dia da semana; para a mesma semana vale o
    // carimbo mais antigo, porque ele e a base da comparacao. As duas camadas
    // sao mapas pequenos e de fusao deterministica, e o teste de paridade
    // compara o comportamento com o do host.

    function limparExplicacao(value) {
      if (typeof value !== 'string') return '';
      return value
        .replace(/\r\n?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, EXPLICACAO_MAX)
        .trim();
    }

    function normalizeExplicacao(value) {
      if (!value || typeof value !== 'object') return null;
      const texto = limparExplicacao(value.texto);
      if (texto === '') return null;
      return { texto, at: typeof value.at === 'string' ? value.at : '' };
    }

    function normalizeExplicacoes(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const key of Object.keys(raw)) {
        if (key === '' || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        const value = normalizeExplicacao(raw[key]);
        if (value) out[key] = value;
      }
      return out;
    }

    function mergeExplicacoes(local, remote) {
      const a = normalizeExplicacoes(local);
      const b = normalizeExplicacoes(remote);
      const out = {};
      for (const key of new Set(Object.keys(a).concat(Object.keys(b)))) {
        const left = a[key];
        const right = b[key];
        if (!left) {
          out[key] = right;
          continue;
        }
        if (!right) {
          out[key] = left;
          continue;
        }
        if (left.at !== right.at) {
          out[key] = left.at > right.at ? left : right;
        } else {
          out[key] = left.texto >= right.texto ? left : right;
        }
      }
      return out;
    }

    // Texto vazio nao apaga a explicacao anterior.
    function comExplicacao(explicacoes, cardId, texto, at) {
      const base = normalizeExplicacoes(explicacoes);
      const limpo = limparExplicacao(texto);
      if (typeof cardId !== 'string' || cardId === '') return base;
      if (cardId === '__proto__' || cardId === 'constructor' || cardId === 'prototype') return base;
      if (limpo === '') return base;
      return normalizeExplicacoes({ ...base, [cardId]: { texto: limpo, at: typeof at === 'string' ? at : '' } });
    }

    function semanaDe(dateISO) {
      if (typeof dateISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return '';
      const [ano, mes, dia] = dateISO.split('-').map(Number);
      const data = new Date(Date.UTC(ano, mes - 1, dia));
      if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return '';
      const diaDaSemana = data.getUTCDay() || 7;
      data.setUTCDate(data.getUTCDate() + 4 - diaDaSemana);
      const anoISO = data.getUTCFullYear();
      const inicioDoAno = Date.UTC(anoISO, 0, 1);
      const semana = Math.ceil(((data.getTime() - inicioDoAno) / 86400000 + 1) / 7);
      return anoISO + '-W' + String(semana).padStart(2, '0');
    }

    function temaContagens(themes) {
      const map = normalizeThemes(themes);
      const out = {};
      for (const key of Object.keys(map)) {
        const item = map[key] || {};
        const h = Math.max(0, Math.floor(Number(item.hits) || 0));
        const m = Math.max(0, Math.floor(Number(item.misses) || 0));
        if (h === 0 && m === 0) continue;
        out[key] = { h, m };
      }
      return out;
    }

    function normalizeSemanas(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const semChave = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
      const chaves = Object.keys(raw).filter((key) => semChave.test(key)).sort().slice(-SEMANAS_MAX);
      const out = {};
      for (const chave of chaves) {
        const value = raw[chave];
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        const temas = {};
        const origens = value.temas;
        if (origens && typeof origens === 'object' && !Array.isArray(origens)) {
          for (const tema of Object.keys(origens)) {
            if (tema === '' || tema === '__proto__' || tema === 'constructor' || tema === 'prototype') continue;
            const conta = origens[tema];
            if (!conta || typeof conta !== 'object') continue;
            const h = Math.max(0, Math.floor(Number(conta.h) || 0));
            const m = Math.max(0, Math.floor(Number(conta.m) || 0));
            if (h === 0 && m === 0) continue;
            temas[tema] = { h, m };
          }
        }
        out[chave] = { at: typeof value.at === 'string' ? value.at : '', temas };
      }
      return out;
    }

    function mergeSemanas(local, remote) {
      const a = normalizeSemanas(local);
      const b = normalizeSemanas(remote);
      const out = {};
      for (const chave of new Set(Object.keys(a).concat(Object.keys(b)))) {
        const left = a[chave];
        const right = b[chave];
        if (!left) {
          out[chave] = right;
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
        for (const tema of new Set(Object.keys(left.temas).concat(Object.keys(right.temas)))) {
          const l = left.temas[tema] || { h: 0, m: 0 };
          const r = right.temas[tema] || { h: 0, m: 0 };
          temas[tema] = { h: Math.max(l.h, r.h), m: Math.max(l.m, r.m) };
        }
        out[chave] = { at: left.at, temas };
      }
      return normalizeSemanas(out);
    }

    function comRetratoSemanal(semanas, today, themes, at) {
      const base = normalizeSemanas(semanas);
      const chave = semanaDe(today);
      if (chave === '' || base[chave]) return base;
      return normalizeSemanas({
        ...base,
        [chave]: { at: typeof at === 'string' ? at : '', temas: temaContagens(themes) },
      });
    }

    // Diferenca entre a semana passada e esta. Tema que sumiu fica de fora para
    // a conta nunca ficar negativa.
    function evolucaoSemanal(semanas, today, themes) {
      const base = normalizeSemanas(semanas);
      const chaveAtual = semanaDe(today);
      const chaveAnterior = semanaDe(addDays(today, -7));
      const atual = base[chaveAtual] || null;
      const anterior = base[chaveAnterior] || null;
      const contagens = temaContagens(themes);
      const estaSemana = { h: 0, m: 0 };
      if (atual) {
        for (const tema of Object.keys(contagens)) {
          const agora = contagens[tema];
          const antes = atual.temas[tema] || { h: 0, m: 0 };
          estaSemana.h += Math.max(0, agora.h - antes.h);
          estaSemana.m += Math.max(0, agora.m - antes.m);
        }
      }
      const semanaAnterior = { h: 0, m: 0 };
      const porTemaSemanaPassada = {};
      if (atual && anterior) {
        for (const tema of Object.keys(atual.temas)) {
          const fim = atual.temas[tema];
          const inicio = anterior.temas[tema] || { h: 0, m: 0 };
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
        porTemaSemanaPassada,
      };
    }

    function semAcento(texto) {
      return String(texto === undefined || texto === null ? '' : texto)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    }

    function areaDaMateria(materia) {
      const chave = semAcento(materia);
      if (chave === '') return '';
      for (const area of Object.keys(AREAS)) {
        if (AREAS[area].some((nome) => semAcento(nome) === chave)) return area;
      }
      return 'Outras';
    }

    function materiasDaArea(area) {
      return typeof area === 'string' && Object.prototype.hasOwnProperty.call(AREAS, area) ? AREAS[area] : [];
    }

    function normalizeRecord(rec) {
      if (!rec || typeof rec !== 'object') {
        return {
          stage: 0, hits: 0, misses: 0, nextDue: null, at: '',
          streak: 0, causas: emptyCausas(), ultimaCausa: '', answeredOn: null,
        };
      }
      const hits = toCount(rec.hits);
      const misses = toCount(rec.misses);
      // Registro anterior a 0.7.0 não tem a sequência. Sem nenhum acerto
      // registrado, todo erro foi seguido.
      const hasStreak = Object.prototype.hasOwnProperty.call(rec, 'streak') && Number.isFinite(Number(rec.streak));
      return {
        stage: toStage(rec.stage),
        hits,
        misses,
        nextDue: toISODate(rec.nextDue),
        at: typeof rec.at === 'string' ? rec.at : '',
        streak: hasStreak ? toCount(rec.streak) : (hits === 0 ? misses : 0),
        causas: toCausas(rec.causas),
        ultimaCausa: normalizeCause(rec.ultimaCausa),
        answeredOn: toISODate(rec.answeredOn),
      };
    }

    function isDue(rec, today) {
      const r = normalizeRecord(rec);
      return !r.nextDue || r.nextDue <= today;
    }

    function dueCards(progress, cards, today) {
      const map = progress || {};
      return (cards || []).filter((card) => isDue(map[card.id], today));
    }

    function upcomingList(progress, cards, today) {
      const map = progress || {};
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

    // ---------------- sorteio determinístico ----------------
    //
    // Dois aparelhos e os testes precisam chegar à mesma data. Por isso o
    // desvio vem de um hash do cartão, do degrau e do dia, nunca de Math.random.


    // Escolhe a revisão futura que ainda não foi respondida hoje. Com
    // `cardId`, escolhe exatamente aquela pergunta. O botão da lista pode
    // pedir uma respondida hoje de propósito, mas o adiantamento automático
    // continua pulando essas para não puxar sozinho o que já foi revisado.
    function alvoAdiantavel(futuros, progress, today, cardId, options = {}) {
      const saved = progress && typeof progress === 'object' ? progress : {};
      const desejado = typeof cardId === 'string' ? cardId : '';
      const permitirRespondidaHoje = options && options.permitirRespondidaHoje === true;
      for (const item of Array.isArray(futuros) ? futuros : []) {
        const id = item && item.card && typeof item.card.id === 'string' ? item.card.id : '';
        if (id === '') continue;
        if (desejado !== '' && id !== desejado) continue;
        const rec = normalizeRecord(saved[id]);
        if (!rec.nextDue || rec.nextDue <= today) continue;
        if (rec.answeredOn === today && !permitirRespondidaHoje) continue;
        return item;
      }
      return null;
    }

    function primeiroAdiantavel(futuros, progress, today) {
      return alvoAdiantavel(futuros, progress, today, '');
    }

    function hashSeed(text) {
      let hash = 5381;
      for (let i = 0; i < text.length; i += 1) {
        hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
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
      return base + fuzzDays(cardId + '|' + s + '|' + today, base);
    }

    function causeStageLoss(stage, cause) {
      const s = toStage(stage);
      if (cause === 'conta') return Math.max(0, s - 1);
      if (cause === 'leitura') return Math.max(0, s - 2);
      return 0;
    }

    function errorDays(cause) {
      if (cause === 'conta' || cause === 'leitura') return 2;
      return 1;
    }

    function nextDueFor(prev, ok, cause, cardId, today) {
      if (ok) return addDays(today, intervalFor(normalizeRecord(prev).stage, cardId, today));
      return addDays(today, errorDays(normalizeCause(cause)));
    }

    function isLeech(rec) {
      return normalizeRecord(rec).streak >= LEECH_AT;
    }

    function dominantCause(rec) {
      const { causas } = normalizeRecord(rec);
      let best = '';
      let bestCount = 0;
      for (const key of CAUSAS) {
        if (causas[key] > bestCount) {
          best = key;
          bestCount = causas[key];
        }
      }
      return best;
    }

    function toLimit(value) {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
      return n;
    }

    // Quantos cartões já foram respondidos no dia. Sai do próprio estado: cada
    // registro guarda o dia da resposta, então dois aparelhos e o desfazer
    // continuam coerentes sem um contador separado.
    function reviewsToday(progress, today) {
      const source = progress && typeof progress === 'object' ? progress : {};
      let count = 0;
      for (const id of Object.keys(source)) {
        if (normalizeRecord(source[id]).answeredOn === today) count += 1;
      }
      return count;
    }

    // Volume de cartões revisados por dia e sequência ativa. Termina hoje; se
    // hoje ainda estiver zerado, termina ontem, para o número não parecer
    // quebrado antes da primeira revisão do dia.
    function constancia(daily, today, options = {}) {
      const pedida = Number(options.janela);
      const janela = Number.isInteger(pedida) && pedida >= 1 && pedida <= 90 ? pedida : CONSTANCIA_DIAS;
      const mapa = normalizeDaily(daily);
      const fim = toISODay(today) || todayISO(DEFAULT_TIME_ZONE);
      const dias = [];
      for (let atras = janela - 1; atras >= 0; atras -= 1) {
        const date = addDays(fim, -atras);
        dias.push({ date, count: (mapa[date] || []).length });
      }
      let total = 0;
      for (const dia of dias) total += dia.count;
      const ativaHoje = (mapa[fim] || []).length > 0;
      let cursor = ativaHoje ? fim : addDays(fim, -1);
      let sequencia = 0;
      while ((mapa[cursor] || []).length > 0 && sequencia < 400) {
        sequencia += 1;
        cursor = addDays(cursor, -1);
      }
      return {
        janela,
        dias,
        total,
        sequencia,
        ativaHoje,
        semHistorico: Object.keys(mapa).length === 0,
      };
    }

    function dayNumber(iso) {
      const parts = String(iso).split('-').map(Number);
      return Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000;
    }

    function themeLevelOf(themes, card) {
      const label = typeof card.tag === 'string' && card.tag ? card.tag : defaultTag(card.materia, card.tema);
      const rec = themes[themeKey(label)];
      return rec ? Number(rec.level) || 0 : 0;
    }

    // Os cartões que cabem hoje: mais atrasado primeiro, depois maior sequência
    // de erros, depois tema mais fraco, depois a ordem estável da lista.
    function queueForToday(progress, cards, themes, today, limit) {
      const saved = progress && typeof progress === 'object' ? progress : {};
      const map = normalizeThemes(themes);
      const due = [];
      (cards || []).forEach((card, index) => {
        if (!card || typeof card.id !== 'string') return;
        const rec = normalizeRecord(saved[card.id]);
        if (rec.nextDue && rec.nextDue > today) return;
        const late = rec.nextDue ? dayNumber(today) - dayNumber(rec.nextDue) : 0;
        // Variacao ainda nao respondida valida o conceito agora.
        const variacao = card.variacaoDe && rec.answeredOn === null ? 1 : 0;
        due.push({ card, index, late, variacao, streak: rec.streak, level: themeLevelOf(map, card) });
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

    // ---------------- diagnostico por materia ----------------

    // A taxa sai dos contadores dos cartoes, entao inclui revisao, simulado e
    // resultado relatado ao agente. Materia sem resposta vai para o fim.
    function diagnosticoPorMateria(cards, progress, today) {
      const saved = progress && typeof progress === 'object' ? progress : {};
      const map = new Map();
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
        const rec = normalizeRecord(saved[card.id]);
        const row = map.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
        row.cartoes += 1;
        row.acertos += rec.hits;
        row.erros += rec.misses;
        if (isDue(rec, today)) row.pendentes += 1;
        map.set(materia, row);
      }
      const rows = [...map.values()].map((row) => ({
        ...row,
        taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null,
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

    // Diagnóstico que inclui os resultados relatados: acertos e erros saem dos
    // temas, que já somam revisão, simulado e relato. Cartões e pendências
    // continuam saindo dos cartões, para não contar a mesma resposta duas vezes.
    function diagnosticoCompleto(state, today) {
      const cards = applyEdits(withTagOverrides(CARDS.concat(state.cards || []), state.tags), state.edits)
        .filter((card) => !isHidden(state.ocultos, card.id));
      const progress = state.progress && typeof state.progress === 'object' ? state.progress : {};
      const themes = normalizeThemes(state.themes);
      const materiaPorTag = new Map();
      const rows = new Map();
      for (const card of cards) {
        if (!card || typeof card.id !== 'string') continue;
        const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
        const tag = card.tag || defaultTag(card.materia, card.tema);
        const key = themeKey(tag);
        if (key && !materiaPorTag.has(key)) materiaPorTag.set(key, materia);
        const row = rows.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
        row.cartoes += 1;
        if (isDue(progress[card.id], today)) row.pendentes += 1;
        rows.set(materia, row);
      }
      for (const [key, rec] of Object.entries(themes)) {
        const prefixo = typeof rec.label === 'string' ? rec.label.split(' - ')[0].trim() : '';
        const materia = materiaPorTag.get(key) || prefixo || 'Geral';
        const row = rows.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
        row.acertos += rec.hits;
        row.erros += rec.misses;
        rows.set(materia, row);
      }
      const lista = [...rows.values()].map((row) => ({
        ...row,
        taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null,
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

    // ---------------- mini-simulado ----------------

    function mulberry32(semente) {
      let a = Number(semente) >>> 0;
      return function sorteio() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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
      if (!Number.isInteger(n) || n < 1 || n > 50) return 10;
      return n;
    }

    function montarSimulado(cards, progress, options = {}) {
      const quantidade = toQuantidade(options.quantidade);
      const semente = Number.isFinite(Number(options.semente)) ? Number(options.semente) : Date.now();
      const sorteio = mulberry32(semente);
      const saved = progress && typeof progress === 'object' ? progress : {};
      const materiaFiltro = typeof options.materia === 'string' ? options.materia : '';
      const areaFiltro = typeof options.area === 'string' ? options.area : '';
      const statusFiltro = options.status === 'atencao' || options.status === 'empacotados' ? options.status : 'todos';
      const temas = normalizeThemes(options.themes);
      const grupos = new Map();
      let disponiveis = 0;
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const rec = normalizeRecord(saved[card.id]);
        if (rec.misses <= 0) continue;
        const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
        if (materiaFiltro !== '' && materia !== materiaFiltro) continue;
        if (areaFiltro !== '' && areaDaMateria(materia) !== areaFiltro) continue;
        if (statusFiltro === 'empacotados' && !isLeech(rec)) continue;
        if (statusFiltro === 'atencao' && themeLevelOf(temas, card) > 1) continue;
        if (!grupos.has(materia)) grupos.set(materia, []);
        grupos.get(materia).push({ card, rec });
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
        filtros: { materia: materiaFiltro, area: areaFiltro, status: statusFiltro },
      };
    }

    function ticSimulado(simulado) {
      if (!simulado || typeof simulado !== 'object') return null;
      if (simulado.fase !== 'pergunta') return null;
      const restante = Math.max(0, (Number(simulado.restante) || 0) - 1);
      if (restante === 0) return { ...simulado, restante: 0, fase: 'revelado', esgotado: true };
      return { ...simulado, restante };
    }

    function segundosUsados(simulado) {
      if (!simulado || typeof simulado !== 'object') return 0;
      const duracao = Math.max(0, Number(simulado.duracao) || 0);
      const restante = Math.max(0, Math.min(duracao, Number(simulado.restante) || 0));
      return Math.max(0, duracao - restante);
    }

    function resumirSimulado(simulado, cards) {
      const byId = new Map();
      for (const card of Array.isArray(cards) ? cards : []) {
        if (card && typeof card.id === 'string') byId.set(card.id, card);
      }
      const respostas = Array.isArray(simulado && simulado.respostas) ? simulado.respostas : [];
      const itens = Array.isArray(simulado && simulado.itens) ? simulado.itens : [];
      const linhas = [];
      for (let i = 0; i < itens.length; i += 1) {
        const card = byId.get(itens[i]) || null;
        const resposta = respostas[i] || null;
        const materia = card && typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
        linhas.push({
          cardId: itens[i],
          numero: card ? card.numero : '',
          materia,
          ok: resposta ? resposta.ok : undefined,
          causa: resposta && typeof resposta.causa === 'string' ? resposta.causa : '',
          segundos: resposta ? Math.max(0, Number(resposta.segundos) || 0) : 0,
          esgotado: !!(resposta && resposta.esgotado),
          respondida: !!resposta && (resposta.ok === true || resposta.ok === false),
          pulada: !!resposta && resposta.ok === null,
        });
      }
      const porMateriaMap = new Map();
      let acertos = 0;
      let erros = 0;
      let puladas = 0;
      let totalSegundos = 0;
      for (const linha of linhas) {
        const row = porMateriaMap.get(linha.materia)
          || { materia: linha.materia, acertos: 0, erros: 0, puladas: 0, segundos: 0 };
        if (linha.ok === true) { acertos += 1; row.acertos += 1; }
        else if (linha.ok === false) { erros += 1; row.erros += 1; }
        else if (linha.pulada) { puladas += 1; row.puladas += 1; }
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
        itens: linhas,
      };
    }

    // ---------------- ponte com o chat ----------------
    //
    // O painel nao chama o modelo direto: ele abre uma conversa com o texto ja
    // montado. Assim a mensagem aparece como mensagem da pessoa, pode ser lida
    // e editada, e o agente usa as ferramentas de sempre para gravar.

    function cardPai(cards, card) {
      if (!card || typeof card.variacaoDe !== 'string' || card.variacaoDe === '') return null;
      return (cards || []).find((candidate) => candidate && candidate.id === card.variacaoDe) || null;
    }

    function variacoesDoCartao(cards, progress, cardId) {
      return (cards || [])
        .filter((card) => card && card.variacaoDe === cardId)
        .map((card) => ({ card, rec: normalizeRecord(progress[card.id]) }));
    }

    function variacaoPendenteDe(cards, progress, cardId) {
      return variacoesDoCartao(cards, progress, cardId)
        .find((item) => item.rec.answeredOn === null) || null;
    }

    function errosDoTema(cards, progress, tag, limite) {
      const key = themeKey(tag);
      const linhas = [];
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const label = typeof card.tag === 'string' && card.tag ? card.tag : defaultTag(card.materia, card.tema);
        if (themeKey(label) !== key) continue;
        const rec = normalizeRecord(progress[card.id]);
        if (rec.misses === 0) continue;
        linhas.push({ card, rec });
      }
      linhas.sort((a, b) => (a.rec.at < b.rec.at ? 1 : a.rec.at > b.rec.at ? -1 : 0));
      return linhas.slice(0, limite);
    }

    function montarPromptVariacao({ card, tema }) {
      const tag = card.tag || defaultTag(card.materia, card.tema);
      const linhas = [
        'Quero uma variação isomorfa de um cartão do painel, para testar se eu dominei o método ou decorei o gabarito.',
        '',
        'Cartão original: ' + card.numero + ' · ' + tag,
        'Enunciado: ' + card.pergunta,
        'Resolução que eu conferi: ' + card.resposta,
        '',
        'Mantenha o método, o conceito e o nível de dificuldade. Mude os números, os nomes e o contexto (histórico, científico ou do cotidiano), sem repetir o enunciado original.',
        '',
        'Depois de escrever, registre no painel com registrar_dificuldade, variacaoDe: "' + card.id + '", com pergunta (o enunciado completo da nova questão, com contexto e dados), resposta, dica (o caminho sem entregar a resposta) e dica2 (o primeiro passo ou a fórmula). Não copie a resolução do original.',
      ];
      if (tema) {
        linhas.push('', 'Contexto do tema: nível ' + tema.level + ' de 5, ' + tema.hits + ' acertos e ' + tema.misses + ' erros.');
      }
      return linhas.join('\n');
    }

    function montarPromptDestravar({ card, tema, motivo, erros, explicacao }) {
      const linhas = [
        'Estou revisando no painel de flashcards e errei este cartão. Quero destravar a dúvida no conceito, não receber a resposta inteira.',
        '',
        'Questão: ' + card.pergunta,
        'Resolução esperada: ' + card.resposta,
        'Motivo que eu marquei: ' + (CAUSA_TITLES[motivo] || 'não marquei o motivo'),
      ];
      const escrito = normalizeExplicacao(explicacao);
      if (escrito) {
        linhas.push('O que eu escrevi na tentativa: ' + escrito.texto);
      }
      if (tema) {
        linhas.push('Tema: ' + tema.label + ' (nível ' + tema.level + ' de 5, ' + tema.hits + ' acertos e ' + tema.misses + ' erros).');
      }
      if (Array.isArray(erros) && erros.length > 0) {
        linhas.push('Meus últimos erros neste tema:');
        for (const item of erros) {
          const causa = item.rec.ultimaCausa ? ' (motivo: ' + CAUSA_SHORT[item.rec.ultimaCausa] + ')' : '';
          linhas.push('- ' + item.card.numero + ': ' + item.card.pergunta + causa);
        }
      }
      linhas.push(
        '',
        escrito
          ? 'Já contei o que escrevi acima. Não peça de novo essa parte: pergunte só onde o raciocínio começou a sair do caminho. Depois explique só o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa de uma vez.'
          : 'Comece me perguntando, em uma frase, o que eu respondi e onde travei. Depois explique só o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa de uma vez.',
      );
      return linhas.join('\n');
    }

    function montarPromptAjuda({ card, tema, erros, explicacao }) {
      const tag = card.tag || defaultTag(card.materia, card.tema);
      const linhas = [
        'Estou com dificuldade nesta questão do painel e quero que você me explique o conceito com calma, sem entregar a resposta de primeira.',
        '',
        'Questão: ' + card.pergunta,
        'Resolução que eu vou conferir: ' + card.resposta,
      ];
      if (tema) {
        linhas.push('Tema: ' + tema.label + ' (nível ' + tema.level + ' de 5, ' + tema.hits + ' acertos e ' + tema.misses + ' erros).');
      } else {
        linhas.push('Tema: ' + tag + '.');
      }
      if (Array.isArray(erros) && erros.length > 0) {
        linhas.push('Meus últimos erros neste tema:');
        for (const item of erros) {
          const causa = item.rec.ultimaCausa ? ' (motivo: ' + CAUSA_SHORT[item.rec.ultimaCausa] + ')' : '';
          linhas.push('- ' + item.card.numero + ': ' + item.card.pergunta + causa);
        }
      }
      const escrito = normalizeExplicacao(explicacao);
      if (escrito) {
        linhas.push('O que eu escrevi na última tentativa: ' + escrito.texto);
      }
      linhas.push(
        '',
        'Comece me perguntando, em uma frase, o que eu já entendi e onde travei. Depois reconstrua o raciocínio passo a passo, explicando de onde vem cada ideia ou fórmula, com um exemplo pequeno ou uma figura descrita. Termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa antes de eu tentar de novo e não registre nada no painel.',
      );
      return linhas.join('\n');
    }

    /**
     * Cria a conversa, manda o texto como mensagem da pessoa e abre a Conversa.
     * A referencia e liberada sempre, inclusive quando o envio falha.
     */
    async function abrirConversa({ sessions, uiWorkspace, workspaces, cwd, texto }) {
      if (!sessions || typeof sessions.create !== 'function') {
        throw new Error('este painel não encontrou o serviço de conversas');
      }
      if (!uiWorkspace || typeof uiWorkspace.openSession !== 'function') {
        throw new Error('este painel não encontrou o navegador de conversas');
      }
      // A conversa precisa nascer dentro da pasta escolhida nas configurações.
      // So passar o cwd faz o agente trabalhar na pasta, mas a conversa fica
      // listada em "Sem pasta" na barra lateral. Resolver o workspace da pasta
      // e criar a conversa nele coloca a conversa na pasta certa.
      let destino = cwd ? { cwd } : {};
      if (cwd && workspaces && typeof workspaces.create === 'function') {
        try {
          const workspace = await workspaces.create({ path: cwd });
          if (workspace && typeof workspace.workspaceId === 'string' && workspace.workspaceId !== '') {
            destino = { workspaceId: workspace.workspaceId };
          }
        } catch (error) {
          // Pasta fora do registro de workspaces: cwd ainda abre a conversa
          // dentro dela, so sem o agrupamento.
        }
      }
      const sessionId = await sessions.create(destino);
      let referencia;
      try {
        referencia = sessions.retain(sessionId, { source: 'gateway' });
        await referencia.ready;
        const resultado = await referencia.binding.session.prompt([{ type: 'text', text: texto }], 'queue');
        if (!resultado || resultado.ok !== true) {
          const detalhe = resultado && resultado.error && resultado.error.message;
          throw new Error(detalhe || 'o envio da mensagem foi recusado');
        }
      } finally {
        if (referencia) referencia.release();
      }
      uiWorkspace.openSession(sessionId);
      return sessionId;
    }

    /**
     * Abre a pagina deste plugin no painel de Plugins do DSH, a mesma que o
     * dsh-context abre com o botao de configuracoes. La ficam o interruptor de
     * ligar e desligar e a desinstalacao; a atualizacao aparece quando o DSH
     * souber de uma versao nova.
     *
     * O servico e lido no clique, e nao no render, porque ele so existe
     * enquanto a interface tem acesso ao gerenciador de plugins.
     *
     * @param {unknown} ctx contexto do plugin no navegador
     * @returns {boolean} true quando a pagina foi aberta
     */
    function abrirConfiguracoesDoPlugin(ctx) {
      try {
        const navigation = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : null;
        const openBundle = navigation && navigation.openBundle;
        if (typeof openBundle !== 'function') return false;
        openBundle.call(navigation, PACKAGE_NAME);
        return true;
      } catch {
        return false;
      }
    }

    // ---------------- temas ----------------
    //
    // A tag de uma questão vira um placar de 0 a 5 por tema. O nível é gravado
    // em vez de recalculado de acertos menos erros, porque depois que o tema
    // bate no teto de 5 a diferença não sabe quanto havia sobrado acima dele:
    // um tema com 20 acertos e 1 erro precisa poder descer de 5 para 4.

    const THEME_MAX = 5;
    const THEME_MAX_LEN = 80;
    const THEME_KEY_MAX = 80;
    const LEGACY_THEME_KEY_MAX = 64;
    const THEME_FALLBACK_LABEL = 'Geral - sem tema';
    const THEME_FALLBACK_KEY = 'geral-sem-tema';
    const THEME_DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
    const THEME_DASHES = /\s*[\u2013\u2014\u2212]\s*/g;

    function themeOneLine(value) {
      return String(value).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function themeKey(value) {
      if (typeof value !== 'string') return '';
      const ascii = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return ascii
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, THEME_KEY_MAX)
        .replace(/-+$/, '');
    }

    function legacyKeyOf(key) {
      return String(key).slice(0, LEGACY_THEME_KEY_MAX).replace(/-+$/, '');
    }

    function cleanTag(value) {
      if (typeof value !== 'string') throw new Error('informe a tag do tema');
      const text = themeOneLine(value).replace(THEME_DASHES, ' - ').replace(/\s+/g, ' ').trim();
      if (text === '') throw new Error('informe a tag do tema');
      if (text.length > THEME_MAX_LEN) throw new Error('a tag do tema passa de ' + THEME_MAX_LEN + ' caracteres');
      return text;
    }

    function normalizeTag(value) {
      if (typeof value !== 'string') return '';
      const text = themeOneLine(value).replace(THEME_DASHES, ' - ').replace(/\s+/g, ' ').trim();
      if (text.length <= THEME_MAX_LEN) return text;
      const cut = text.slice(0, THEME_MAX_LEN);
      const space = cut.lastIndexOf(' ');
      return (space > 40 ? cut.slice(0, space) : cut).trim();
    }

    function defaultTag(materia, tema) {
      const a = normalizeTag(materia);
      const b = normalizeTag(tema);
      if (a && b) return normalizeTag(a + ' - ' + b);
      return a || b || THEME_FALLBACK_LABEL;
    }

    // Busca: sem acento, minúscula e com espaço simples. Não trunca como a
    // chave do tema, porque aqui o alvo pode ser a pergunta inteira.
    function normalizaBusca(value) {
      return String(value == null ? '' : value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    }

    // ---------------- matemática e imagens ----------------

    let katexPromessa = null;

    /** Carrega o KaTeX embarcado uma vez. Sem ele, a fórmula aparece crua. */
    function carregarKatex() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
      if (window.katex && typeof window.katex.renderToString === 'function') return Promise.resolve(window.katex);
      if (katexPromessa) return katexPromessa;
      katexPromessa = new Promise((resolve) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = KATEX_CSS;
        document.head.appendChild(css);
        const script = document.createElement('script');
        script.src = KATEX_JS;
        script.async = true;
        script.onload = () => resolve(window.katex && typeof window.katex.renderToString === 'function' ? window.katex : null);
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      });
      return katexPromessa;
    }

    /**
     * Separa `$...$` e `$$...$$` do texto comum. Função pura, testável sem
     * navegador; o texto de fora volta como string e o React escapa sozinho.
     */
    function dividirMatematica(texto) {
      const s = String(texto == null ? '' : texto);
      const partes = [];
      let buffer = '';
      const despeja = () => {
        if (buffer !== '') {
          partes.push({ tipo: 'texto', valor: buffer });
          buffer = '';
        }
      };
      let i = 0;
      while (i < s.length) {
        if (s.startsWith('$$', i)) {
          const fim = s.indexOf('$$', i + 2);
          if (fim !== -1) {
            const corpo = s.slice(i + 2, fim).trim();
            if (corpo !== '') {
              despeja();
              partes.push({ tipo: 'bloco', valor: corpo });
              i = fim + 2;
              continue;
            }
          }
          buffer += '$$';
          i += 2;
          continue;
        }
        if (s[i] === '$') {
          const fim = s.indexOf('$', i + 1);
          if (fim !== -1) {
            const corpo = s.slice(i + 1, fim);
            // Regra do Markdown: sem espaço logo depois da abertura nem logo
            // antes do fechamento. Sem isso, "custa $5 e $10" viraria fórmula.
            const abre = s[i + 1];
            const fecha = s[fim - 1];
            const semEspaco = !/\s/.test(abre) && !/\s/.test(fecha);
            if (corpo.trim() !== '' && !corpo.includes('\n') && semEspaco) {
              despeja();
              partes.push({ tipo: 'inline', valor: corpo.trim() });
              i = fim + 1;
              continue;
            }
          }
        }
        buffer += s[i];
        i += 1;
      }
      despeja();
      return partes;
    }

    /** Monta os nós de React do texto, renderizando as fórmulas quando há KaTeX. */
    // ---------------- lacunas do enunciado ----------------
    //
    // O marcador [[...]] esconde um trecho ate a hora de responder. Serve para
    // treinar a reconstrucao de uma formula sem apagar o enunciado inteiro.
    // Sem aninhamento: o que nao fecha ou fica vazio continua texto normal.

    function dividirLacunas(texto) {
      const fonte = typeof texto === 'string' ? texto : '';
      const partes = [];
      let atual = '';
      let i = 0;
      while (i < fonte.length) {
        const abre = fonte.indexOf('[[', i);
        if (abre < 0) {
          atual += fonte.slice(i);
          break;
        }
        atual += fonte.slice(i, abre);
        const fecha = fonte.indexOf(']]', abre + 2);
        const conteudo = fecha < 0 ? '' : fonte.slice(abre + 2, fecha);
        if (fecha < 0) {
          atual += fonte.slice(abre);
          break;
        }
        if (conteudo.includes('[[') || conteudo.trim() === '') {
          atual += '[[';
          i = abre + 2;
          continue;
        }
        if (atual !== '') {
          partes.push({ tipo: 'texto', valor: atual });
          atual = '';
        }
        partes.push({ tipo: 'lacuna', valor: conteudo });
        i = fecha + 2;
      }
      if (atual !== '') partes.push({ tipo: 'texto', valor: atual });
      return partes;
    }

    function quantasLacunas(texto) {
      return dividirLacunas(texto).filter((parte) => parte.tipo === 'lacuna').length;
    }

    /** Enunciado com as lacunas escondidas ou abertas, preservando o KaTeX. */
    function trechosDoEnunciado(texto, katex, mostrar, prefixo) {
      const saida = [];
      dividirLacunas(texto).forEach((parte, indice) => {
        const chave = (prefixo || 'texto') + '-' + indice;
        if (parte.tipo === 'texto') {
          const trechos = renderizarTexto(parte.valor, katex);
          trechos.forEach((trecho, posicao) => {
            saida.push(typeof trecho === 'string'
              ? trecho
              : { ...trecho, key: chave + '-t' + posicao });
          });
          return;
        }
        if (mostrar) {
          const trechos = renderizarTexto(parte.valor, katex);
          saida.push(h('span', { key: chave, style: estilos.lacunaCheia }, ...trechos));
          return;
        }
        saida.push(h('span', {
          key: chave,
          'aria-label': 'lacuna escondida',
          style: estilos.lacuna,
        }, '⋯'));
      });
      return saida;
    }

    function renderizarTexto(texto, katex) {
      const partes = dividirMatematica(texto);
      if (!katex || typeof katex.renderToString !== 'function') {
        // Sem KaTeX, os delimitadores continuam na tela para a fórmula ser
        // reconhecível, em vez de virar texto solto.
        return partes.map((parte) => {
          if (parte.tipo === 'inline') return '$' + parte.valor + '$';
          if (parte.tipo === 'bloco') return '$$' + parte.valor + '$$';
          return parte.valor;
        });
      }
      return partes.map((parte, indice) => {
        if (parte.tipo === 'texto') return parte.valor;
        let html;
        try {
          html = katex.renderToString(parte.valor, {
            displayMode: parte.tipo === 'bloco',
            throwOnError: false,
            strict: false,
          });
        } catch (error) {
          return parte.valor;
        }
        const bloco = parte.tipo === 'bloco';
        return h(bloco ? 'div' : 'span', {
          key: 'matematica-' + indice,
          style: bloco ? { overflowX: 'auto', margin: '8px 0' } : undefined,
          dangerouslySetInnerHTML: { __html: html },
        });
      });
    }

    /** Reduz a imagem no navegador para não subir arquivo gigante. */
    function comprimirImagem(file) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
          reject(new Error('Escolha uma imagem PNG, JPEG ou WebP.'));
          return;
        }
        if (typeof document === 'undefined' || typeof Image === 'undefined') {
          reject(new Error('Este navegador não conseguiu preparar a imagem.'));
          return;
        }
        const imagem = new Image();
        const url = URL.createObjectURL(file);
        imagem.onload = () => {
          const limite = 1400;
          const escala = Math.min(1, limite / Math.max(imagem.width, imagem.height));
          const largura = Math.max(1, Math.round(imagem.width * escala));
          const altura = Math.max(1, Math.round(imagem.height * escala));
          const canvas = document.createElement('canvas');
          canvas.width = largura;
          canvas.height = altura;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            reject(new Error('Este navegador não conseguiu preparar a imagem.'));
            return;
          }
          ctx.drawImage(imagem, 0, 0, largura, altura);
          URL.revokeObjectURL(url);
          const tipo = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('Não consegui preparar a imagem.'));
              return;
            }
            const leitor = new FileReader();
            leitor.onload = () => resolve({
              data: String(leitor.result).replace(/^data:[^;]+;base64,/, ''),
              mediaType: blob.type,
              width: largura,
              height: altura,
            });
            leitor.onerror = () => reject(new Error('Não consegui ler a imagem.'));
            leitor.readAsDataURL(blob);
          }, tipo, 0.9);
        };
        imagem.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('O arquivo não é uma imagem válida.'));
        };
        imagem.src = url;
      });
    }

    /** Envia a imagem e devolve os metadados que o cartão guarda. */
    async function enviarImagem(dados) {
      const resposta = await fetch(HOST_IMAGE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: dados.data }),
      });
      const corpo = await resposta.json().catch(() => null);
      if (!resposta.ok) {
        const detalhe = corpo && corpo.error && corpo.error.message;
        throw new Error(detalhe || 'o envio da imagem falhou');
      }
      if (!corpo || !corpo.image || typeof corpo.image.id !== 'string') {
        throw new Error('o servidor não devolveu a imagem');
      }
      return {
        id: corpo.image.id,
        mediaType: corpo.image.mediaType || dados.mediaType,
        width: dados.width,
        height: dados.height,
        alt: '',
      };
    }

    function formatarSegundos(total) {
      const segundos = Math.max(0, Math.round(Number(total) || 0));
      const minutos = Math.floor(segundos / 60);
      const resto = segundos % 60;
      return minutos + ':' + String(resto).padStart(2, '0');
    }

    function toLevel(value) {
      const n = Number(value);
      if (!Number.isFinite(n)) return 0;
      return Math.min(THEME_MAX, Math.max(0, Math.floor(n)));
    }

    function normalizeThemeRecord(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { label: THEME_FALLBACK_LABEL, level: 0, hits: 0, misses: 0, at: '', causas: emptyCausas() };
      }
      return {
        label: normalizeTag(raw.label) || THEME_FALLBACK_LABEL,
        level: toLevel(raw.level),
        hits: toCount(raw.hits),
        misses: toCount(raw.misses),
        at: typeof raw.at === 'string' ? raw.at : '',
        causas: toCausas(raw.causas),
      };
    }

    function compareThemeRecords(a, b) {
      const atLeft = typeof a.at === 'string' ? a.at : '';
      const atRight = typeof b.at === 'string' ? b.at : '';
      if (atLeft !== atRight) return atLeft < atRight ? -1 : 1;
      for (const key of ['level', 'hits', 'misses']) {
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
      const labelLeft = typeof a.label === 'string' ? a.label : '';
      const labelRight = typeof b.label === 'string' ? b.label : '';
      if (labelLeft === labelRight) return 0;
      return labelLeft < labelRight ? -1 : 1;
    }

    function normalizeThemes(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const rawKey of Object.keys(raw)) {
        if (THEME_DANGEROUS.has(rawKey)) continue;
        const value = raw[rawKey];
        const asObj = value && typeof value === 'object' && !Array.isArray(value) ? value : null;
        const explicit = asObj ? normalizeTag(asObj.label) : '';
        const record = normalizeThemeRecord(asObj);
        const key = themeKey(explicit) || themeKey(rawKey) || THEME_FALLBACK_KEY;
        if (THEME_DANGEROUS.has(key) || key === '') continue;
        const label = explicit
          || (record.label !== THEME_FALLBACK_LABEL ? record.label : '')
          || themeOneLine(rawKey.replace(/-/g, ' '))
          || THEME_FALLBACK_LABEL;
        const normalized = { ...record, label };
        const previous = out[key];
        out[key] = previous ? (compareThemeRecords(previous, normalized) >= 0 ? previous : normalized) : normalized;
      }
      return out;
    }

    function applyThemeResult(themes, input) {
      const dados = input && typeof input === 'object' ? input : {};
      const base = normalizeThemes(themes);
      const label = normalizeTag(dados.tag) || THEME_FALLBACK_LABEL;
      const key = themeKey(label) || THEME_FALLBACK_KEY;
      const acertos = toCount(dados.acertos);
      const erros = toCount(dados.erros);
      const causa = normalizeCause(dados.causa);
      const stamp = typeof dados.at === 'string' ? dados.at : '';
      const previous = base[key];

      if (acertos + erros === 0 && causa === '') {
        if (previous) return base;
        return { ...base, [key]: { label, level: 0, hits: 0, misses: 0, at: stamp, causas: emptyCausas() } };
      }

      const rec = previous || { label, level: 0, hits: 0, misses: 0, at: '', causas: emptyCausas() };
      const causas = { ...rec.causas };
      if (causa !== '') causas[causa] += 1;
      return {
        ...base,
        [key]: {
          label,
          level: toLevel(rec.level + acertos - erros),
          hits: rec.hits + acertos,
          misses: rec.misses + erros,
          at: stamp > rec.at ? stamp : rec.at,
          causas,
        },
      };
    }

    function seedThemes(cards, progress) {
      const list = Array.isArray(cards) ? cards : [];
      const saved = progress && typeof progress === 'object' && !Array.isArray(progress) ? progress : {};
      const out = {};
      for (const card of list) {
        if (!card || typeof card !== 'object') continue;
        const label = normalizeTag(card.tag) || defaultTag(card.materia, card.tema);
        const key = themeKey(label) || THEME_FALLBACK_KEY;
        if (THEME_DANGEROUS.has(key) || key === '') continue;
        const rec = saved[card.id] && typeof saved[card.id] === 'object' ? saved[card.id] : {};
        const hits = toCount(rec.hits);
        const misses = toCount(rec.misses);
        const causas = toCausas(rec.causas);
        const at = typeof rec.at === 'string' ? rec.at : '';
        const previous = out[key];
        if (!previous) {
          out[key] = { label, level: toLevel(hits - misses), hits, misses, at, causas };
          continue;
        }
        const totalHits = previous.hits + hits;
        const totalMisses = previous.misses + misses;
        const totalCausas = { ...previous.causas };
        for (const cause of CAUSAS) totalCausas[cause] += causas[cause];
        out[key] = {
          label: previous.label,
          level: toLevel(totalHits - totalMisses),
          hits: totalHits,
          misses: totalMisses,
          at: at > previous.at ? at : previous.at,
          causas: totalCausas,
        };
      }
      return out;
    }

    function mergeThemes(local, remote) {
      const a = normalizeThemes(local);
      const b = normalizeThemes(remote);
      const out = { ...a };
      for (const key of Object.keys(b)) {
        if (THEME_DANGEROUS.has(key)) continue;
        const left = out[key];
        out[key] = left ? (compareThemeRecords(left, b[key]) >= 0 ? left : b[key]) : b[key];
      }
      return out;
    }

    // ---------------- troca de nome do tema ----------------
    //
    // Renomear move o placar para a chave nova, marca a chave antiga com uma
    // lápide e troca a tag de cada cartão por um mapa por cartão, porque os
    // cartões de base vivem no código.

    function withTagOverrides(cards, tags) {
      const list = Array.isArray(cards) ? cards : [];
      const map = normalizeTagOverrides(tags);
      if (Object.keys(map).length === 0) return list;
      return list.map((card) => {
        if (!card || typeof card.id !== 'string') return card;
        const override = map[card.id];
        if (!override || override.tag === card.tag) return card;
        return { ...card, tag: override.tag };
      });
    }

    function normalizeTagOverrides(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const cardId of Object.keys(raw)) {
        if (THEME_DANGEROUS.has(cardId) || cardId === '') continue;
        const value = raw[cardId];
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        const tag = normalizeTag(value.tag);
        if (tag === '') continue;
        out[cardId] = { tag, at: typeof value.at === 'string' ? value.at : '' };
      }
      return out;
    }

    function mergeTagOverrides(local, remote) {
      const a = normalizeTagOverrides(local);
      const b = normalizeTagOverrides(remote);
      const out = { ...a };
      for (const cardId of Object.keys(b)) {
        if (THEME_DANGEROUS.has(cardId)) continue;
        const left = out[cardId];
        if (!left) {
          out[cardId] = b[cardId];
          continue;
        }
        if (left.at !== b[cardId].at) {
          out[cardId] = left.at > b[cardId].at ? left : b[cardId];
          continue;
        }
        out[cardId] = left.tag >= b[cardId].tag ? left : b[cardId];
      }
      return out;
    }

    function normalizeThemeDeleted(raw) {
      const map = new Map();
      for (const item of Array.isArray(raw) ? raw : []) {
        if (!item || typeof item !== 'object') continue;
        if (typeof item.key !== 'string' || item.key === '') continue;
        if (THEME_DANGEROUS.has(item.key)) continue;
        const at = typeof item.at === 'string' ? item.at : '';
        const previous = map.get(item.key);
        if (previous === undefined || at > previous) map.set(item.key, at);
      }
      return Array.from(map.entries())
        .map(([key, at]) => ({ key, at }))
        .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    }

    function mergeThemeDeleted(local, remote) {
      return normalizeThemeDeleted(
        [].concat(Array.isArray(local) ? local : [], Array.isArray(remote) ? remote : []),
      );
    }

    function applyThemeTombstones(themes, deleted) {
      const gone = new Map(normalizeThemeDeleted(deleted).map((item) => [item.key, item.at]));
      const out = {};
      const map = normalizeThemes(themes);
      for (const key of Object.keys(map)) {
        if (THEME_DANGEROUS.has(key)) continue;
        const ats = [gone.get(key), gone.get(legacyKeyOf(key))]
          .filter((value) => value !== undefined);
        const removedAt = ats.length > 0 ? ats.reduce((a, b) => (a > b ? a : b)) : undefined;
        if (removedAt !== undefined && !(map[key].at > removedAt)) continue;
        out[key] = map[key];
      }
      return out;
    }

    function renameTheme(themes, themeDeleted, tags, cards, key, label, at) {
      const clean = cleanTag(label);
      const stamp = typeof at === 'string' ? at : '';
      const normalized = normalizeThemes(themes);
      const source = normalized[key];
      if (!source) throw new Error('tema nao encontrado');

      const newKey = themeKey(clean) || THEME_FALLBACK_KEY;
      if (newKey !== key && normalized[newKey]) throw new Error('ja existe um tema com esse nome');

      const nextThemes = { ...normalized };
      delete nextThemes[key];
      nextThemes[newKey] = {
        ...source,
        label: clean,
        at: stamp > source.at ? stamp : source.at,
      };

      const nextTags = { ...normalizeTagOverrides(tags) };
      let count = 0;
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const atual = nextTags[card.id] ? nextTags[card.id].tag : card.tag;
        if ((themeKey(atual) || THEME_FALLBACK_KEY) !== key) continue;
        nextTags[card.id] = { tag: clean, at: stamp };
        count += 1;
      }

      const nextDeleted = newKey === key
        ? normalizeThemeDeleted(themeDeleted)
        : normalizeThemeDeleted(
            [].concat(Array.isArray(themeDeleted) ? themeDeleted : [], [{ key, at: stamp }]),
          );

      return {
        themes: applyThemeTombstones(nextThemes, nextDeleted),
        themeDeleted: nextDeleted,
        tags: nextTags,
        count,
      };
    }

    // Aplica a troca de nome no estado inteiro do painel.
    function renameThemeInState(state, key, label, at) {
      const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
      const renamed = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, at);
      return {
        ...state,
        themes: renamed.themes,
        themeDeleted: renamed.themeDeleted,
        tags: renamed.tags,
      };
    }

    /**
     * Junta dois temas num só. O placar do destino soma acertos, erros e
     * motivos; o nível vira a média ponderada pelo número de respostas, para
     * um tema com duas respostas não dominar um com vinte.
     */
    function mergeThemeInto(themes, themeDeleted, tags, cards, fromKey, intoKey, at) {
      const normalized = normalizeThemes(themes);
      if (fromKey === intoKey) throw new Error('escolha um tema diferente para mesclar');
      const from = normalized[fromKey];
      const into = normalized[intoKey];
      if (!from || !into) throw new Error('tema nao encontrado');
      const stamp = typeof at === 'string' ? at : '';
      const respostasOrigem = from.hits + from.misses;
      const respostasDestino = into.hits + into.misses;
      const respostas = respostasOrigem + respostasDestino;
      const nivel = respostas === 0
        ? Math.max(from.level, into.level)
        : Math.round(((from.level * respostasOrigem) + (into.level * respostasDestino)) / respostas);

      const causas = { ...toCausas(into.causas) };
      const causasOrigem = toCausas(from.causas);
      for (const key of CAUSAS) causas[key] += causasOrigem[key];

      const nextThemes = { ...normalized };
      nextThemes[intoKey] = {
        label: into.label,
        level: toLevel(nivel),
        hits: from.hits + into.hits,
        misses: from.misses + into.misses,
        at: stamp > into.at ? stamp : into.at,
        causas,
      };
      delete nextThemes[fromKey];

      const nextTags = { ...normalizeTagOverrides(tags) };
      let count = 0;
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const atual = nextTags[card.id] ? nextTags[card.id].tag : card.tag;
        if ((themeKey(atual) || THEME_FALLBACK_KEY) !== fromKey) continue;
        nextTags[card.id] = { tag: into.label, at: stamp };
        count += 1;
      }

      const nextDeleted = normalizeThemeDeleted(
        [].concat(Array.isArray(themeDeleted) ? themeDeleted : [], [{ key: fromKey, at: stamp }]),
      );

      return {
        themes: applyThemeTombstones(nextThemes, nextDeleted),
        themeDeleted: nextDeleted,
        tags: nextTags,
        count,
      };
    }

    function mergeThemesInState(state, fromKey, intoKey, at) {
      const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
      const merged = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, at);
      return {
        ...state,
        themes: merged.themes,
        themeDeleted: merged.themeDeleted,
        tags: merged.tags,
      };
    }

    // O tema mais fraco primeiro. Cartão com tag fora do mapa entra com nível
    // 0, para nada desaparecer da tela.
    function themeRanking(themes, cards, progress, today) {
      const saved = progress && typeof progress === 'object' ? progress : {};
      const counts = new Map();
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card !== 'object') continue;
        const tag = typeof card.tag === 'string' ? normalizeTag(card.tag) : '';
        const label = tag || defaultTag(card.materia, card.tema);
        const key = themeKey(label);
        if (!key) continue;
        const row = counts.get(key) || { label, cards: 0, due: 0, materias: new Set() };
        row.cards += 1;
        if (isDue(saved[card.id], today)) row.due += 1;
        if (typeof card.materia === 'string' && card.materia !== '') row.materias.add(card.materia);
        counts.set(key, row);
      }

      const rows = [];
      const seen = new Set();
      const map = normalizeThemes(themes);
      for (const key of Object.keys(map)) {
        const rec = map[key];
        const extra = counts.get(key) || { cards: 0, due: 0, materias: new Set() };
        rows.push({
          key,
          label: rec.label,
          level: rec.level,
          hits: rec.hits,
          misses: rec.misses,
          causas: rec.causas,
          cards: extra.cards,
          due: extra.due,
          materias: [...extra.materias].sort(),
        });
        seen.add(key);
      }
      for (const [key, extra] of counts) {
        if (seen.has(key)) continue;
        rows.push({
          key, label: extra.label, level: 0, hits: 0, misses: 0,
          causas: emptyCausas(), cards: extra.cards, due: extra.due,
          materias: [...extra.materias].sort(),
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

    // Registro novo depois de acertar ou errar. O motivo só entra no erro, e o
    // dia da resposta fica guardado para o teto diário. Adiar não passa aqui.
    function nextRecord(prev, input) {
      const dados = input && typeof input === 'object' ? input : {};
      const r = normalizeRecord(prev);
      const today = dados.today;
      const stamp = typeof dados.at === 'string' ? dados.at : '';
      const causa = normalizeCause(dados.causa);
      const causas = { ...r.causas };
      if (dados.ok === true) {
        return {
          stage: Math.min(r.stage + 1, MAX_STAGE),
          hits: r.hits + 1,
          misses: r.misses,
          nextDue: addDays(today, intervalFor(r.stage, dados.cardId || '', today)),
          at: stamp,
          streak: 0,
          causas,
          ultimaCausa: r.ultimaCausa,
          answeredOn: today,
        };
      }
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
        answeredOn: today,
      };
    }

    function snoozeRecord(prev, today, at) {
      const r = normalizeRecord(prev);
      return {
        stage: r.stage,
        hits: r.hits,
        misses: r.misses,
        nextDue: addDays(today, 1),
        at: typeof at === 'string' ? at : '',
        streak: r.streak,
        causas: r.causas,
        ultimaCausa: r.ultimaCausa,
        answeredOn: r.answeredOn,
      };
    }

    // Puxa a próxima revisão para hoje sem responder nada. O carimbo muda
    // porque a fusão ordena por ele. Acertos, erros, sequência, motivos e o
    // dia da resposta ficam como estavam.
    function adiantarRecord(prev, today, at) {
      const r = normalizeRecord(prev);
      return {
        ...r,
        nextDue: toISODay(today) || r.nextDue,
        at: typeof at === 'string' ? at : '',
      };
    }

    // Resposta de um cartão, incluindo o placar do tema. Fica pura para o
    // teste cobrir a descida de 5 para 4 sem precisar desenhar a tela.
    // A explicação escrita entra na mesma gravação. O retrato da semana é lido
    // do placar antes desta resposta, para a base da semana ser o começo dela.
    function answerState(base, card, ok, today, at, causa, explicacao) {
      const anterior = base.progress[card.id] ? { ...base.progress[card.id] } : null;
      const rec = nextRecord(anterior, { ok, causa, cardId: card.id, today, at });
      const tag = card.tag || defaultTag(card.materia, card.tema);
      return {
        ...base,
        progress: { ...base.progress, [card.id]: rec },
        // A marca de constância é aditiva: desfazer a resposta não a apaga,
        // porque a revisão aconteceu.
        daily: comRevisao(base.daily, today, card.id),
        explicacoes: comExplicacao(base.explicacoes, card.id, explicacao, at),
        semanas: comRetratoSemanal(base.semanas, today, base.themes, at),
        themes: applyThemeResult(base.themes, {
          tag,
          acertos: ok ? 1 : 0,
          erros: ok ? 0 : 1,
          causa: ok ? '' : normalizeCause(causa),
          at,
        }),
        last: {
          cardId: card.id,
          themeKey: themeKey(card.tag || defaultTag(card.materia, card.tema)),
          previous: anterior,
          themes: base.themes,
        },
      };
    }

    // Adiar muda só a data do cartão. O tema fica com o mesmo placar.
    function snoozeState(base, card, today, at) {
      const anterior = base.progress[card.id] ? { ...base.progress[card.id] } : null;
      return {
        ...base,
        progress: { ...base.progress, [card.id]: snoozeRecord(anterior, today, at) },
        last: {
          cardId: card.id,
          themeKey: themeKey(card.tag || defaultTag(card.materia, card.tema)),
          previous: anterior,
          themes: base.themes,
        },
      };
    }

    // Desfazer devolve o retrato do tema guardado com a última resposta. Sem
    // retrato, mantém o que está na tela em vez de apagar o mapa.
    // Registro neutro para o desfazer de uma primeira resposta, quando não
    // havia nada antes. Ele vence a fusão pelo carimbo novo, mas não conta
    // acerto, erro, sequência nem dia de resposta.
    function registroNeutro(at) {
      return normalizeRecord({ at });
    }

    // Restaura só o tema afetado, com carimbo novo. Carimbar o mapa inteiro
    // faria temas de outros assuntos vencerem mudanças feitas em outro aparelho.
    // Se o tema nasceu com a resposta, ele volta zerado em vez de sumir, para
    // a fusão também conseguir desfazer no disco.
    function undoTheme(snapshot, current, key, at) {
      const base = normalizeThemes(current);
      if (!key) return base;
      const anterior = normalizeThemes(snapshot);
      if (Object.prototype.hasOwnProperty.call(anterior, key)) {
        return { ...base, [key]: { ...anterior[key], at } };
      }
      const atual = base[key];
      return {
        ...base,
        [key]: {
          label: atual ? atual.label : THEME_FALLBACK_LABEL,
          level: 0,
          hits: 0,
          misses: 0,
          at,
          causas: emptyCausas(),
        },
      };
    }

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
        last: null,
      };
    }

    function normalizeDeleted(list) {
      if (!Array.isArray(list)) return [];
      const out = [];
      for (const item of list) {
        if (!item || typeof item.id !== 'string' || item.id === '') continue;
        out.push({ id: item.id, at: typeof item.at === 'string' ? item.at : '' });
      }
      return out;
    }

    // ---------------- edicao e arquivamento ----------------
    //
    // Camadas por cima do cartao, sem tocar no progresso. A edicao vale para
    // cartao de base e proprio; o arquivamento usa um booleano com carimbo
    // para a fusao escolher o estado mais novo.

    const EDIT_LIMITS = { pergunta: 2000, resposta: 4000, dica: 400, dica2: 400 };
    const IMAGE_MEDIA = ['image/png', 'image/jpeg', 'image/webp'];
    const IMAGE_ID = /^[a-f0-9]{64}$/;

    function normalizeImage(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      const id = typeof raw.id === 'string' ? raw.id.trim() : '';
      if (!IMAGE_ID.test(id)) return null;
      const mediaType = typeof raw.mediaType === 'string' && IMAGE_MEDIA.includes(raw.mediaType) ? raw.mediaType : '';
      if (mediaType === '') return null;
      const width = Number(raw.width);
      const height = Number(raw.height);
      return {
        id,
        mediaType,
        width: Number.isFinite(width) && width > 0 ? Math.floor(width) : 0,
        height: Number.isFinite(height) && height > 0 ? Math.floor(height) : 0,
        alt: typeof raw.alt === 'string' ? raw.alt.trim().slice(0, 200) : '',
      };
    }

    function textoDeEdicao(value, max) {
      if (typeof value !== 'string') return '';
      const clean = value
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map((line) => line.replace(/\s+$/, ''))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return clean.length > max ? clean.slice(0, max) : clean;
    }

    function normalizeEdit(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      const pergunta = textoDeEdicao(raw.pergunta, EDIT_LIMITS.pergunta);
      const resposta = textoDeEdicao(raw.resposta, EDIT_LIMITS.resposta);
      if (pergunta === '' || resposta === '') return null;
      return {
        pergunta,
        resposta,
        dica: textoDeEdicao(raw.dica, EDIT_LIMITS.dica),
        dica2: textoDeEdicao(raw.dica2, EDIT_LIMITS.dica2),
        imagem: normalizeImage(raw.imagem),
        at: typeof raw.at === 'string' ? raw.at : '',
      };
    }

    function normalizeEdits(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const id of Object.keys(raw)) {
        if (id === '' || THEME_DANGEROUS.has(id)) continue;
        const edit = normalizeEdit(raw[id]);
        if (edit) out[id] = edit;
      }
      return out;
    }

    function chaveDeEdicao(edit) {
      return [edit.pergunta, edit.resposta, edit.dica, edit.dica2, edit.imagem ? edit.imagem.id : ''].join('\u0001');
    }

    function mergeEdits(local, remote) {
      const a = normalizeEdits(local);
      const b = normalizeEdits(remote);
      const out = { ...a };
      for (const id of Object.keys(b)) {
        const left = out[id];
        if (!left) {
          out[id] = b[id];
          continue;
        }
        if (left.at !== b[id].at) {
          out[id] = left.at > b[id].at ? left : b[id];
          continue;
        }
        out[id] = chaveDeEdicao(left) >= chaveDeEdicao(b[id]) ? left : b[id];
      }
      return out;
    }

    function applyEdits(cards, edits) {
      const list = Array.isArray(cards) ? cards : [];
      const map = normalizeEdits(edits);
      if (Object.keys(map).length === 0) return list;
      return list.map((card) => {
        if (!card || typeof card.id !== 'string') return card;
        const edit = map[card.id];
        if (!edit) return card;
        return {
          ...card,
          pergunta: edit.pergunta,
          resposta: edit.resposta,
          dica: edit.dica,
          dica2: edit.dica2,
          imagem: edit.imagem,
          editadoEm: edit.at,
        };
      });
    }

    function normalizeHidden(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const id of Object.keys(raw)) {
        if (id === '' || THEME_DANGEROUS.has(id)) continue;
        const value = raw[id];
        if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
        out[id] = {
          at: typeof value.at === 'string' ? value.at : '',
          oculto: value.oculto === true,
        };
      }
      return out;
    }

    function mergeHidden(local, remote) {
      const a = normalizeHidden(local);
      const b = normalizeHidden(remote);
      const out = { ...a };
      for (const id of Object.keys(b)) {
        const left = out[id];
        if (!left) {
          out[id] = b[id];
          continue;
        }
        if (left.at !== b[id].at) {
          out[id] = left.at > b[id].at ? left : b[id];
          continue;
        }
        out[id] = left.oculto === b[id].oculto ? left : (left.oculto ? left : b[id]);
      }
      return out;
    }

    function isHidden(hidden, cardId) {
      const entry = hidden && typeof hidden === 'object' ? hidden[cardId] : null;
      return !!entry && typeof entry === 'object' && entry.oculto === true;
    }

    function setHidden(hidden, cardId, oculto, at) {
      const map = { ...normalizeHidden(hidden) };
      map[cardId] = { at: typeof at === 'string' ? at : '', oculto: oculto === true };
      return map;
    }

    function isRealCard(card) {
      return !!card && typeof card === 'object'
        && typeof card.pergunta === 'string' && card.pergunta.trim() !== ''
        && typeof card.resposta === 'string' && card.resposta.trim() !== '';
    }

    // A dica e opcional: cartao antigo ou importado sem ela continua valendo,
    // so nao ganha o botao de dica na tela. A segunda dica e a camada mais
    // perto do primeiro passo, e tambem e opcional.
    function cardDica(card) {
      return card && typeof card.dica === 'string' ? card.dica.trim() : '';
    }

    function cardDica2(card) {
      return card && typeof card.dica2 === 'string' ? card.dica2.trim() : '';
    }

    function normalizeCustomCards(list, reserved) {
      if (!Array.isArray(list)) return [];
      const out = [];
      const seen = new Set(reserved || []);
      for (const card of list) {
        if (!isRealCard(card)) continue;
        let id = typeof card.id === 'string' && card.id ? card.id : newId();
        // Identificação repetida ou igual a um cartão de base ganha uma nova,
        // para dois cartões não compartilharem progresso nem sumirem na fusão.
        if (seen.has(id)) id = newId();
        seen.add(id);
        const materia = typeof card.materia === 'string' && card.materia.trim() ? card.materia.trim() : 'Geral';
        const tema = typeof card.tema === 'string' && card.tema.trim() ? card.tema.trim() : 'Sem tema';
        out.push({
          id,
          numero: typeof card.numero === 'string' && card.numero ? card.numero : 'Extra',
          materia,
          tema,
          tag: normalizeTag(card.tag) || defaultTag(materia, tema),
          pergunta: card.pergunta.trim(),
          resposta: card.resposta.trim(),
          dica: cardDica(card),
          dica2: cardDica2(card),
          tipo: typeof card.tipo === 'string' && card.tipo ? card.tipo : 'outro',
          referencia: typeof card.referencia === 'string' ? card.referencia : '',
          origem: card.origem === 'chat' ? 'chat' : 'manual',
          at: typeof card.at === 'string' ? card.at : '',
          causaOriginal: normalizeCause(card.causaOriginal),
          variacaoDe: typeof card.variacaoDe === 'string' ? card.variacaoDe : '',
          imagem: normalizeImage(card.imagem),
        });
      }
      return out;
    }

    function normalizeProgress(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const key of Object.keys(raw)) {
        const value = raw[key];
        if (!value || typeof value !== 'object') continue;
        out[key] = normalizeRecord(value);
      }
      return out;
    }

    function migrateState(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyState();
      const version = Number(raw.version);
      if (Number.isFinite(version) && version >= 2) {
        let last = null;
        if (raw.last && typeof raw.last === 'object' && typeof raw.last.cardId === 'string') {
          last = {
            cardId: raw.last.cardId,
            previous: raw.last.previous ? normalizeRecord(raw.last.previous) : null,
          };
        }
        const progress = normalizeProgress(raw.progress);
        const cards = normalizeCustomCards(raw.cards);
        const tags = normalizeTagOverrides(raw.tags);
        const themeDeleted = normalizeThemeDeleted(raw.themeDeleted);
        // O arquivo antigo, ou o mapa vazio de uma versão anterior, é semeado
        // com os cartões de base também. Depois disso o nível gravado manda,
        // inclusive para descer de 5 para 4.
        const temMapa = Object.prototype.hasOwnProperty.call(raw, 'themes');
        const temasGravados = temMapa ? normalizeThemes(raw.themes) : {};
        const deveSemear = !temMapa || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
        const base = deveSemear
          ? seedThemes(withTagOverrides(CARDS.concat(cards), tags), progress)
          : temasGravados;
        // Migração da versão 2: o último dia respondido de cada cartão vira a
        // primeira marca do mapa. A união com o mapa já gravado é idempotente.
        const daily = mergeDaily(normalizeDaily(raw.daily), dailyFromProgress(progress));
        return {
          version: STATE_VERSION,
          progress,
          cards,
          deleted: normalizeDeleted(raw.deleted),
          themes: applyThemeTombstones(base, themeDeleted),
          tags,
          themeDeleted,
          edits: normalizeEdits(raw.edits),
          ocultos: normalizeHidden(raw.ocultos),
          daily,
          explicacoes: normalizeExplicacoes(raw.explicacoes),
          semanas: normalizeSemanas(raw.semanas),
          last,
        };
      }
      const progressoAntigo = normalizeProgress(raw);
      return {
        version: STATE_VERSION,
        progress: progressoAntigo,
        cards: [],
        deleted: [],
        themes: seedThemes(CARDS, progressoAntigo),
        tags: {},
        themeDeleted: [],
        edits: {},
        ocultos: {},
        daily: dailyFromProgress(progressoAntigo),
        explicacoes: {},
        semanas: {},
        last: null,
      };
    }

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
        semanas: normalizeSemanas(state.semanas),
      };
    }

    // Uma linha por cartão, com o progresso. Serve para abrir no Excel e para
    // guardar fora do plugin sem depender do JSON interno. O BOM faz o Excel
    // reconhecer o acento.
    function campoCsv(valor) {
      const texto = String(valor === undefined || valor === null ? '' : valor);
      return /[",\r\n]/.test(texto) ? '"' + texto.replace(/"/g, '""') + '"' : texto;
    }

    function csvDeCartoes(cards, progress, ocultos) {
      const colunas = [
        'numero', 'materia', 'tema', 'tag', 'pergunta', 'resposta', 'dica', 'dica2',
        'degrau', 'acertos', 'erros', 'proxima_revisao', 'sequencia_erros', 'arquivado',
      ];
      const linhas = [colunas.join(',')];
      for (const card of Array.isArray(cards) ? cards : []) {
        if (!card || typeof card.id !== 'string') continue;
        const rec = normalizeRecord((progress || {})[card.id]);
        linhas.push([
          card.numero,
          card.materia,
          card.tema,
          card.tag || defaultTag(card.materia, card.tema),
          card.pergunta,
          card.resposta,
          card.dica || '',
          card.dica2 || '',
          rec.stage,
          rec.hits,
          rec.misses,
          rec.nextDue || '',
          rec.streak,
          isHidden(ocultos, card.id) ? 'sim' : 'nao',
        ].map(campoCsv).join(','));
      }
      return '\ufeff' + linhas.join('\r\n') + '\r\n';
    }

    function parseBackup(text) {
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return { ok: false, error: 'O arquivo não é um JSON válido.' };
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { ok: false, error: 'O arquivo não parece um backup.' };
      }
      if (data.app !== APP_ID && !LEGACY_APP_IDS.includes(data.app)) {
        return { ok: false, error: 'Este arquivo não veio do dsh-flashcards.' };
      }
      if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
        return { ok: false, error: 'O arquivo não tem um bloco de progresso válido.' };
      }
      if (data.cards !== undefined && !Array.isArray(data.cards)) {
        return { ok: false, error: 'A lista de cartões está inválida.' };
      }
      if (data.deleted !== undefined && !Array.isArray(data.deleted)) {
        return { ok: false, error: 'A lista de removidos está inválida.' };
      }
      const rawCards = data.cards || [];
      for (const card of rawCards) {
        if (!isRealCard(card)) return { ok: false, error: 'Um dos cartões do arquivo está incompleto.' };
      }
      const progress = normalizeProgress(data.progress);
      const cards = normalizeCustomCards(rawCards, BASE_IDS);
      const tags = normalizeTagOverrides(data.tags);
      const themeDeleted = normalizeThemeDeleted(data.themeDeleted);
      const temasGravados = data.themes === undefined ? {} : normalizeThemes(data.themes);
      const deveSemear = data.themes === undefined
        || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
      const base = deveSemear
        ? seedThemes(withTagOverrides(CARDS.concat(cards), tags), progress)
        : temasGravados;
      return {
        ok: true,
        state: {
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
          last: null,
        },
      };
    }

    // Monta o backup da pagina de configuracoes a partir do estado que veio
    // do host. A lista de cartoes precisa passar pelas mesmas camadas do
    // painel, porque o backup conta e exporta o que a pessoa ve.
    function montarBackup(state, zone) {
      const atual = migrateState(state);
      const today = todayISO(isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE);
      const cards = applyEdits(
        withTagOverrides(CARDS.concat(atual.cards || []), atual.tags),
        atual.edits,
      ).filter((card) => !isHidden(atual.ocultos, card.id));
      return { today, backup: buildBackup(atual, cards, today) };
    }

    // O estado que a importacao manda de volta ao host. As lapides marcam os
    // cartoes criados depois do backup, para a fusao do servidor apaga-los,
    // e a constancia continua aditiva.
    function montarImportacao(base, imported, now) {
      const atual = migrateState(base);
      const stamp = typeof now === 'string' && now !== '' ? now : new Date().toISOString();
      const tombstones = tombstonesForImport(atual.cards, imported.cards, stamp);
      return {
        version: STATE_VERSION,
        progress: imported.progress,
        cards: imported.cards,
        deleted: mergeDeleted(imported.deleted, tombstones),
        themes: mergeThemes(atual.themes, imported.themes),
        daily: mergeDaily(atual.daily, imported.daily),
        explicacoes: mergeExplicacoes(atual.explicacoes, imported.explicacoes),
        semanas: mergeSemanas(atual.semanas, imported.semanas),
        last: null,
      };
    }

    // ---------------- armazenamento ----------------

    function loadState() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            ...migrateState(parsed),
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
            last: null,
          };
        }
      } catch (e) { /* sem v2, tenta o formato antigo */ }
      for (const key of LEGACY_KEYS) {
        try {
          const legacy = window.localStorage.getItem(key);
          if (!legacy) continue;
          const parsed = JSON.parse(legacy);
          return {
            ...migrateState(parsed),
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
            last: null,
          };
        } catch (e) { /* tenta a proxima chave antiga */ }
      }
      return emptyState();
    }

    function saveState(state, at) {
      try {
        const mirror = { ...state, updatedAt: at || new Date().toISOString() };
        window.localStorage.setItem(STORE_KEY, JSON.stringify(mirror));
        return true;
      } catch (e) {
        // Sem armazenamento, o painel segue em memoria e avisa na tela.
        return false;
      }
    }

    // O que vai para o disco: sem o desfazer, que e so da sessao.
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
        last: null,
      };
    }

    // ---------------- fusao entre aparelhos ----------------
    //
    // O computador e o celular abrem o mesmo host, mas cada um tem a sua copia
    // local. A fusao escolhe, cartao por cartao, o registro mais recente. Assim
    // responder cartoes diferentes nos dois aparelhos nao apaga um ao outro.

    function compareRecords(a, b) {
      for (const key of ['at', 'nextDue']) {
        const left = typeof a[key] === 'string' ? a[key] : '';
        const right = typeof b[key] === 'string' ? b[key] : '';
        if (left !== right) return left < right ? -1 : 1;
      }
      for (const key of ['stage', 'hits', 'misses', 'streak']) {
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
      for (const key of ['ultimaCausa', 'answeredOn']) {
        const left = typeof a[key] === 'string' ? a[key] : '';
        const right = typeof b[key] === 'string' ? b[key] : '';
        if (left !== right) return left < right ? -1 : 1;
      }
      return 0;
    }

    function cardKey(card) {
      return [card.id, card.numero, card.materia, card.tema, card.tag || '', card.pergunta, card.resposta,
        card.tipo || '', card.referencia || '', card.origem || '', card.at || '', card.dica || '',
        card.causaOriginal || '', card.dica2 || '', card.variacaoDe || '',
        card.imagem && card.imagem.id ? card.imagem.id : ''].join('\u0001');
    }

    function compareCards(a, b) {
      const left = typeof a.at === 'string' ? a.at : '';
      const right = typeof b.at === 'string' ? b.at : '';
      if (left !== right) return left < right ? -1 : 1;
      const aKey = cardKey(a);
      const bKey = cardKey(b);
      if (aKey === bKey) return 0;
      return aKey < bKey ? -1 : 1;
    }

    // No empate de horario a escolha e deterministica: os dois aparelhos
    // chegam ao mesmo resultado, qualquer que seja a ordem da fusao.
    function mergeProgress(local, remote) {
      const out = {};
      const ids = new Set(Object.keys(local || {}).concat(Object.keys(remote || {})));
      for (const id of ids) {
        if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
        const l = local ? local[id] : undefined;
        const r = remote ? remote[id] : undefined;
        if (!l) {
          if (r) out[id] = normalizeRecord(r);
          continue;
        }
        if (!r) {
          out[id] = normalizeRecord(l);
          continue;
        }
        const left = normalizeRecord(l);
        const right = normalizeRecord(r);
        out[id] = compareRecords(left, right) >= 0 ? left : right;
      }
      return out;
    }

    // Toda dificuldade propria que existe hoje e nao esta no arquivo vira
    // lapide, para nao voltar na proxima sincronizacao.
    function tombstonesForImport(currentCards, importedCards, at) {
      const known = new Set((importedCards || []).map((card) => card.id));
      return (currentCards || [])
        .filter((card) => !known.has(card.id))
        .map((card) => ({ id: card.id, at }));
    }

    function mergeDeleted(local, remote) {
      const map = new Map();
      for (const item of (local || []).concat(remote || [])) {
        if (!item || typeof item.id !== 'string' || item.id === '') continue;
        const at = typeof item.at === 'string' ? item.at : '';
        const previous = map.get(item.id);
        if (previous === undefined || at > previous) map.set(item.id, at);
      }
      return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
    }

    function mergeCards(local, remote, deleted) {
      const map = new Map();
      for (const card of [].concat(local || [], remote || [])) {
        if (!card || typeof card.id !== 'string' || card.id === '') continue;
        const previous = map.get(card.id);
        if (!previous) {
          map.set(card.id, card);
          continue;
        }
        map.set(card.id, compareCards(previous, card) >= 0 ? previous : card);
      }
      const gone = new Map(mergeDeleted([], deleted).map((item) => [item.id, item.at]));
      const out = [];
      for (const card of map.values()) {
        const removedAt = gone.get(card.id);
        if (removedAt !== undefined && !((card.at || '') > removedAt)) continue;
        out.push(card);
      }
      return out;
    }

    function mergeStates(local, remote) {
      // O host normaliza os dois lados antes de fundir. O painel faz o mesmo,
      // para nenhum chamador precisar lembrar da pré-condição.
      const a = migrateState(local);
      const b = migrateState(remote);
      const deleted = mergeDeleted(a.deleted, b.deleted);
      const themeDeleted = mergeThemeDeleted(a.themeDeleted, b.themeDeleted);
      const cards = mergeCards(a.cards, b.cards, deleted);
      const progress = mergeProgress(a.progress, b.progress);
      const apagados = deleted
        .filter((item) => !cards.some((card) => card.id === item.id))
        .map((item) => item.id);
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
        themes: applyThemeTombstones(mergeThemes(a.themes, b.themes), themeDeleted),
        tags: semRestos(mergeTagOverrides(a.tags, b.tags)),
        themeDeleted,
        edits: semRestos(mergeEdits(a.edits, b.edits)),
        ocultos: semRestos(mergeHidden(a.ocultos, b.ocultos)),
        daily: mergeDaily(a.daily, b.daily),
        explicacoes: semRestos(mergeExplicacoes(a.explicacoes, b.explicacoes)),
        semanas: mergeSemanas(a.semanas, b.semanas),
        last: a.last || null,
      };
    }

    // Só o mapa de temas. Serve para o painel distinguir um resultado enviado
    // pelo chat de uma resposta dada em outro aparelho.
    function themeContentKey(themes) {
      const map = normalizeThemes(themes);
      return Object.keys(map)
        .sort()
        .map((key) => key + '=' + JSON.stringify(map[key]))
        .join(';');
    }

    // Compara o conteudo sem depender da ordem das chaves, para saber se vale
    // a pena gravar de novo. Sem isso, dois aparelhos abertos ficariam
    // gravando um por causa do outro para sempre.
    function contentKey(state) {
      // Normaliza como o host, para a chave não depender de o chamador ter
      // migrado antes. Sem isso, o mesmo estado podia gerar chave diferente.
      const value = migrateState(state);
      const progress = value.progress || {};
      const progressKey = Object.keys(progress)
        .sort()
        .map((id) => id + '=' + JSON.stringify(normalizeRecord(progress[id])))
        .join(';');
      const cardsKey = (value.cards || [])
        .slice()
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((card) => cardKey(card))
        .join(';');
      const deletedKey = (value.deleted || [])
        .slice()
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((item) => item.id + '=' + (item.at || ''))
        .join(';');
      const themesKey = themeContentKey(value.themes);
      const tags = normalizeTagOverrides(value.tags);
      const tagsKey = Object.keys(tags)
        .sort()
        .map((cardId) => cardId + '=' + tags[cardId].tag + '@' + tags[cardId].at)
        .join(';');
      const themeDeletedKey = normalizeThemeDeleted(value.themeDeleted)
        .map((item) => item.key + '@' + item.at)
        .join(';');
      const edits = normalizeEdits(value.edits);
      const editsKey = Object.keys(edits)
        .sort()
        .map((id) => id + '=' + JSON.stringify(edits[id]))
        .join(';');
      const ocultos = normalizeHidden(value.ocultos);
      const ocultosKey = Object.keys(ocultos)
        .sort()
        .map((id) => id + '=' + JSON.stringify(ocultos[id]))
        .join(';');
      const daily = normalizeDaily(value.daily);
      const dailyKey = Object.keys(daily)
        .sort()
        .map((day) => day + '=' + daily[day].join(','))
        .join(';');
      const explicacoes = normalizeExplicacoes(value.explicacoes);
      const explicacoesKey = Object.keys(explicacoes)
        .sort()
        .map((id) => id + '=' + JSON.stringify(explicacoes[id]))
        .join(';');
      const semanas = normalizeSemanas(value.semanas);
      const semanasKey = Object.keys(semanas)
        .sort()
        .map((chave) => chave + '=' + JSON.stringify(semanas[chave]))
        .join(';');
      return progressKey + '|' + cardsKey + '|' + deletedKey + '|' + themesKey + '|' + tagsKey
        + '|' + themeDeletedKey + '|' + editsKey + '|' + ocultosKey + '|' + dailyKey
        + '|' + explicacoesKey + '|' + semanasKey;
    }

    // ---------------- tela ----------------

    function RevisaoIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('rect', { x: 3, y: 4, width: 13, height: 16, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M7 4.5 18 4.5 21 7.5 21 20 8 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M7 9h5M7 12.5h5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })
      );
    }

    // Cores pelos nomes reais do tema do DSH. Cada fallback e neutro ou
    // transparente, para nao escurecer o texto quando o tema e escuro.
    const TEXTO = 'var(--dsw-alias-label-primary, inherit)';
    const MUTED = 'var(--dsw-alias-label-tertiary, inherit)';
    const BORDA = '1px solid var(--dsw-alias-border-l2, rgba(127,127,127,0.35))';
    const FUNDO = 'var(--dsw-alias-card-fill, transparent)';
    const FUNDO_SUAVE = 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.12))';
    const AZUL = '#2563eb';

    const FOCO_CSS = '[data-flashcards-panel] button:focus-visible,'
      + '[data-flashcards-panel] input:focus-visible,'
      + '[data-flashcards-panel] textarea:focus-visible,'
      + '[data-flashcards-panel] select:focus-visible,'
      + '[data-flashcards-panel] a:focus-visible{'
      + 'outline:2px solid var(--dsw-alias-state-business-primary,#2563eb);'
      + 'outline-offset:2px;}';

    const estilos = {
      // O painel precisa rolar por conta propria: a coluna do DSH tem
      // overflow escondido, entao sem height e overflow aqui o conteudo que
      // passa do limite inferior da tela fica inalcancavel, principalmente no
      // celular e com o teclado aberto.
      raiz: {
        boxSizing: 'border-box',
        height: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch',
        overscrollBehaviorY: 'contain',
        padding: '18px 20px 28px',
        paddingBottom: 'max(28px, env(safe-area-inset-bottom))',
        // No desktop o painel usa a largura da coluna até 1180 px e centraliza
        // o que sobrar. No celular a coluna é menor, as margens automáticas
        // valem zero e o painel continua encostado nas bordas.
        maxWidth: 1180,
        width: '100%',
        marginLeft: 'auto',
        marginRight: 'auto',
        color: TEXTO,
      },
      caixa: { border: BORDA, borderRadius: '10px', padding: '16px 18px', marginTop: '12px', background: FUNDO },
      titulo: { fontSize: '16px', fontWeight: 600, marginBottom: '6px' },
      subtitulo: { fontSize: '14px', fontWeight: 600, marginBottom: '10px' },
      muted: { color: MUTED, fontSize: '12px' },
      meta: { fontSize: '13px', marginBottom: '10px' },
      pergunta: { fontSize: '14px', lineHeight: 1.5, marginBottom: '12px', whiteSpace: 'pre-wrap' },
      lacuna: {
        display: 'inline-block',
        minWidth: '2.6em',
        padding: '0 8px',
        margin: '0 2px',
        border: '1px dashed ' + MUTED,
        borderRadius: '6px',
        color: MUTED,
        textAlign: 'center',
        fontWeight: 600,
      },
      lacunaCheia: {
        display: 'inline-block',
        padding: '0 6px',
        margin: '0 2px',
        borderRadius: '6px',
        background: 'rgba(37,99,235,0.10)',
      },
      dica: { fontSize: '13px', lineHeight: 1.5, background: FUNDO_SUAVE, borderLeft: '3px solid #f59e0b', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', whiteSpace: 'pre-wrap' },
      resposta: { fontSize: '14px', lineHeight: 1.5, background: FUNDO_SUAVE, borderRadius: '8px', padding: '12px', marginBottom: '12px', whiteSpace: 'pre-wrap' },
      linha: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
      entrada: { width: '100%', boxSizing: 'border-box', fontSize: '13px', padding: '8px 10px', borderRadius: '8px', border: BORDA, background: FUNDO, color: TEXTO },
      tag: {
        display: 'inline-block',
        fontSize: '12px',
        fontWeight: 600,
        color: AZUL,
        background: FUNDO_SUAVE,
        border: '1px solid rgba(37,99,235,0.25)',
        borderRadius: '999px',
        padding: '3px 10px',
        marginBottom: '10px',
      },
      temaLinha: { padding: '9px 0', borderBottom: BORDA },
      barra: { display: 'inline-flex', gap: '3px', flexShrink: 0 },
      celulaCheia: { width: '12px', height: '8px', borderRadius: '2px', background: AZUL, display: 'inline-block' },
      celulaVazia: { width: '12px', height: '8px', borderRadius: '2px', background: 'transparent', border: BORDA, display: 'inline-block' },
      selo: {
        fontSize: '11px',
        fontWeight: 600,
        color: MUTED,
        border: BORDA,
        borderRadius: '999px',
        padding: '1px 8px',
        whiteSpace: 'nowrap',
      },
      link: {
        background: 'none',
        border: 'none',
        padding: 0,
        color: AZUL,
        cursor: 'pointer',
        fontSize: '12px',
        fontWeight: 600,
      },
      avisoCartao: {
        fontSize: '13px',
        lineHeight: 1.5,
        background: 'rgba(245,158,11,0.12)',
        border: '1px solid rgba(245,158,11,0.45)',
        borderLeft: '3px solid #f59e0b',
        borderRadius: '8px',
        padding: '10px 12px',
        marginBottom: '12px',
      },
      motivo: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '10px' },
      chip: {
        cursor: 'pointer',
        borderRadius: '999px',
        padding: '6px 12px',
        fontSize: '12px',
        fontWeight: 600,
        color: TEXTO,
        background: 'transparent',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--dsw-alias-border-l2, rgba(127,127,127,0.35))',
      },
    };

    /** Mostra a imagem do cartão; se o arquivo sumiu, avisa sem quebrar. */
    function ImagemDoCartao(props) {
      const imagem = props && props.imagem ? props.imagem : null;
      const [falhou, setFalhou] = React.useState(false);
      if (!imagem) return null;
      const url = HOST_IMAGE + '/' + imagem.id;
      if (falhou) {
        return h('div', { style: { ...estilos.muted, marginBottom: '10px' } },
          'A imagem deste cartão não está no disco.');
      }
      return h('a', {
        href: url,
        target: '_blank',
        rel: 'noreferrer',
        style: { display: 'block', marginBottom: '12px' },
      }, h('img', {
        src: url,
        alt: imagem.alt || 'Imagem do cartão',
        onError: () => setFalhou(true),
        style: { maxWidth: '100%', maxHeight: '360px', borderRadius: '8px', border: BORDA, display: 'block' },
      }));
    }

    /** Campo de imagem dos formulários, com prévia e remoção. */
    function campoImagem(imagem, enviando, aoEscolher, aoRemover) {
      return h('div', { style: { marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, 'Imagem (opcional)'),
        imagem
          ? h('div', {},
              h('img', {
                src: HOST_IMAGE + '/' + imagem.id,
                alt: imagem.alt || 'Imagem do cartão',
                style: { maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', border: BORDA, display: 'block', marginBottom: '6px' },
              }),
              botaoClaro('Remover imagem', aoRemover))
          : h('div', { style: { ...estilos.linha, alignItems: 'center' } },
              botaoClaro(enviando ? 'Enviando...' : 'Escolher imagem', aoEscolher),
              h('span', { style: estilos.muted }, 'ou cole uma imagem no formulário')));
    }

    // Cor de uma célula da faixa de constância: quatro degraus de azul, com o
    // maior dia da janela no tom mais forte.
    function corDaConstancia(count, maior) {
      // O dia sem revisão precisa ser visto como parte da régua, não como
      // buraco: um cinza um pouco mais forte que o fundo suave resolve.
      if (!count) return 'rgba(127,127,127,0.16)';
      const degrau = maior <= 1 ? 4 : Math.min(4, Math.max(1, Math.ceil((count / maior) * 4)));
      return ['rgba(37,99,235,0.25)', 'rgba(37,99,235,0.45)', 'rgba(37,99,235,0.65)', 'rgba(37,99,235,0.90)'][degrau - 1];
    }

    function botao(label, cor, aoClicar) {
      return h('button', {
        type: 'button',
        onClick: aoClicar,
        style: {
          cursor: 'pointer', border: 'none', borderRadius: '8px', padding: '9px 14px',
          fontSize: '13px', fontWeight: 600, color: '#ffffff', background: cor,
        },
      }, label);
    }

    function botaoClaro(label, aoClicar) {
      return h('button', {
        type: 'button',
        onClick: aoClicar,
        style: {
          cursor: 'pointer', borderRadius: '8px', padding: '8px 12px',
          fontSize: '12px', fontWeight: 600, color: TEXTO, background: 'transparent', border: BORDA,
        },
      }, label);
    }

    function campo(rotulo, valor, aoMudar, exemplo, limite) {
      return h('label', { style: { display: 'block', marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
        h('input', {
          value: valor,
          placeholder: exemplo || '',
          maxLength: limite,
          onChange: (e) => aoMudar(e.target.value),
          style: estilos.entrada,
        })
      );
    }

    function area(rotulo, valor, aoMudar, exemplo, linhas) {
      return h('label', { style: { display: 'block', marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
        h('textarea', {
          value: valor,
          placeholder: exemplo || '',
          rows: linhas || 3,
          onChange: (e) => aoMudar(e.target.value),
          style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
        })
      );
    }

    // Traduz a falha do envio. O 413 não é falha passageira: insistir a cada
    // dez segundos só esconde o problema.
    function pushErrorInfo(response, body) {
      const status = response && typeof response.status === 'number' ? response.status : 0;
      const codigo = body && body.error && typeof body.error.code === 'string' ? body.error.code : '';
      const mensagem = body && body.error && typeof body.error.message === 'string' ? body.error.message : '';
      return {
        status,
        tooLarge: status === 413 || codigo === 'body-too-large',
        message: mensagem || ('http ' + status),
      };
    }

    // Componentes de apresentação do painel. São funções puras, sem hooks: o
    // estado continua em RevisaoPanel e chega aqui por props. Como não têm
    // estado próprio, são chamadas diretamente para manter a árvore de
    // elementos plana, que é a que o teste de renderização percorre.
    function Cabecalho(props) {
      const {
        today, pendentes, naFila, feitasHoje, limiteHoje, simulado,
        saved, localSaveOk, cartoes, hits, misses, onOpenSettings, examName, examDate,
      } = props;
      const faltamProva = diasEntre(today, examDate);
      const rotuloProva = examDate === '' || faltamProva === null
        ? ''
        : faltamProva > 0
          ? ' · faltam ' + plural(faltamProva, 'dia', 'dias') + ' para a prova'
          : faltamProva === 0
            ? ' · a prova é hoje'
            : ' · a prova passou há ' + plural(-faltamProva, 'dia', 'dias');
      const savedLabel = saved === 'disk'
        ? 'salvo no disco'
        : saved === 'local'
          ? (localSaveOk ? 'salvo no navegador' : 'só nesta sessão')
          : 'verificando onde salvar';
      const savedTitle = saved === 'local'
        ? (localSaveOk
          ? 'O progresso está no navegador. Se limpar os dados do site, ele se perde. Use Exportar progresso para guardar.'
          : 'O navegador recusou guardar a cópia local e o disco não respondeu. O progresso desta sessão se perde ao fechar a aba. Use Exportar progresso agora.')
        : 'O progresso fica em um arquivo no computador e sobrevive a limpar o navegador.';
      const resumoFila = simulado
        ? 'simulado em andamento · ' + (simulado.indice + 1) + ' de ' + simulado.itens.length
          + (simulado.fase === 'resumo' ? ' · concluído' : '')
        : (pendentes === 0
          ? (feitasHoje ? 'terminou por hoje · ' + feitasHoje + ' revisadas' : 'terminou por hoje')
          : (naFila > 0
              ? naFila + ' de ' + pendentes + ' pendentes hoje · teto ' + limiteHoje
                + (feitasHoje ? ' · ' + feitasHoje + ' feitas' : '')
              : 'teto de ' + limiteHoje + ' atingido · ' + pendentes + ' para os próximos dias'));

      return h('div', { style: { marginBottom: '4px' } },
        h('div', {
          style: {
            display: 'flex', alignItems: 'center',
            gap: '10px', flexWrap: 'wrap', marginBottom: '4px',
          },
        },
          h('div', { style: { fontSize: '16px', fontWeight: 600 } }, 'Flashcards'),
          h('button', {
            type: 'button',
            title: 'Abrir configurações do plugin',
            'aria-label': 'Abrir configurações do plugin',
            onClick: onOpenSettings,
            style: {
              ...estilos.chip,
              color: MUTED,
              background: FUNDO_SUAVE,
              padding: '5px 10px',
            },
          }, 'Configurações do plugin')),
        h('div', { style: estilos.muted }, 'Revisão de erros do vestibular' + (examName ? ' ' + examName : '') + ' · ' + today
          + ' · ' + resumoFila + rotuloProva),
        h('div', { title: savedTitle, style: { ...estilos.muted, marginTop: '4px' } },
          cartoes + ' cartões · ' + hits + (hits === 1 ? ' acerto' : ' acertos') + ' · ' + misses + (misses === 1 ? ' erro' : ' erros') + ' · ' + savedLabel + ' · v' + VERSION)
      );
    }

    function Constancia(props) {
      const { faixaConstancia, faixaDias, setFaixaDias, today, evolucao } = props;
      const maiorDia = faixaConstancia.dias.reduce((maior, dia) => (dia.count > maior ? dia.count : maior), 0);
      const rotuloSequencia = faixaConstancia.sequencia > 0
        ? 'sequência de ' + faixaConstancia.sequencia + (faixaConstancia.sequencia === 1 ? ' dia' : ' dias')
        : 'sem sequência ativa';
      const resumoConstancia = 'Últimos ' + faixaConstancia.janela + ' dias: '
        + faixaConstancia.total + (faixaConstancia.total === 1 ? ' revisão' : ' revisões') + ', ' + rotuloSequencia + '.';

      return h('div', { style: { marginTop: '10px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
          h('span', { style: { ...estilos.muted, fontWeight: 600 } },
            'Constância · ' + faixaConstancia.total + (faixaConstancia.total === 1 ? ' revisão' : ' revisões')
            + ' em ' + faixaConstancia.janela + ' dias'),
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
            h('span', { style: estilos.muted }, rotuloSequencia),
            h('span', { style: { display: 'inline-flex', gap: '4px' } },
              CONSTANCIA_OPCOES.map((dias) => h('button', {
                key: 'constancia-' + dias,
                type: 'button',
                onClick: () => setFaixaDias(dias),
                'aria-pressed': faixaDias === dias,
                title: 'Mostrar os últimos ' + dias + ' dias',
                style: faixaDias === dias
                  ? { ...estilos.chip, border: '1px solid ' + AZUL, color: AZUL, background: 'rgba(37,99,235,0.10)' }
                  : estilos.chip,
              }, String(dias)))))),
        faixaConstancia.semHistorico
          ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              'As marcas começam na primeira revisão desta versão.')
          : h('div', {
              role: 'img',
              'aria-label': resumoConstancia,
              style: { display: 'flex', gap: '2px', marginTop: '6px' },
            },              faixaConstancia.dias.map((dia) => h('div', {
                key: 'dia-' + dia.date,
                title: fmtDate(dia.date, today) + ': ' + dia.count + (dia.count === 1 ? ' revisão' : ' revisões'),
                style: {
                  flex: '1 1 0',
                  minWidth: '2px',
                  height: '12px',
                  borderRadius: '2px',
                  background: corDaConstancia(dia.count, maiorDia),
                  outline: dia.date === today ? '1px solid ' + AZUL : 'none',
                  outlineOffset: '-1px',
                },
              }))),
        evolucao && evolucao.temAtual
          ? h('div', { style: { ...estilos.muted, marginTop: '5px' } },
              'Esta semana: +' + evolucao.estaSemana.h + (evolucao.estaSemana.h === 1 ? ' acerto' : ' acertos')
              + ', +' + evolucao.estaSemana.m + (evolucao.estaSemana.m === 1 ? ' erro' : ' erros')
              + (evolucao.temAnterior
                ? ' · semana passada: +' + evolucao.semanaAnterior.h + ' e +' + evolucao.semanaAnterior.m
                : ''))
          : null);
    }

    // Rumo à prova: quantos dias faltam, quantos cartões estão pendentes, o
    // ritmo necessário e a carga dos próximos sete dias. Sem data, não aparece.
    function RumoProva(props) {
      const { faltam, carga, pendentes, ritmo, hoje } = props;
      if (faltam === null) return null;
      const maior = carga.reduce((maiorAte, dia) => Math.max(maiorAte, dia.count), 0);
      const titulo = faltam > 0
        ? 'Rumo à prova · faltam ' + plural(faltam, 'dia', 'dias')
        : faltam === 0
          ? 'Rumo à prova · hoje'
          : 'Rumo à prova · a prova passou há ' + plural(-faltam, 'dia', 'dias');
      const resumo = pendentes === 0
        ? 'Nenhum cartão pendente. Dá para usar o dia para uma revisão adiantada ou um simulado.'
        : pendentes + (pendentes === 1 ? ' cartão pendente' : ' cartões pendentes')
          + (ritmo ? ' · ritmo de ' + ritmo + (ritmo === 1 ? ' por dia' : ' por dia') + ' para zerar até lá' : '');

      return h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo }, titulo),
        h('div', { style: estilos.meta }, resumo),
        carga.length > 0 && maior > 0
          ? h('div', { style: { marginTop: '4px' } },
              h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, 'Carga dos próximos 7 dias'),
              h('div', {
                role: 'img',
                'aria-label': 'Carga dos próximos sete dias: '
                  + carga.map((dia) => fmtDate(dia.dia, hoje) + ': ' + dia.count).join(', ') + '.',
                style: { display: 'flex', alignItems: 'flex-end', gap: '6px', height: '46px' },
              },
                carga.map((dia) => h('div', {
                  key: 'carga-' + dia.dia,
                  title: fmtDate(dia.dia, hoje) + ': '
                    + dia.count + (dia.count === 1 ? ' cartão' : ' cartões'),
                  style: { flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: '2px' },
                },
                  h('div', {
                    style: {
                      height: maior > 0 ? Math.max(3, Math.round((dia.count / maior) * 34)) : 3,
                      borderRadius: '3px',
                      background: dia.dia === hoje ? AZUL : 'rgba(37,99,235,0.45)',
                    },
                  }),
                  h('div', { style: { fontSize: '10px', color: MUTED, textAlign: 'center' } },
                    fmtDate(dia.dia, hoje))))))
          : h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              'Nenhuma revisão marcada para os próximos sete dias.'));
    }

    function BlocoResultado(props) {
      const {
        resultado, cards, progress, enviando, today,
        aoRevisarVariacao, aoGerarVariacao, aoDestravar, aoFechar,
      } = props;
      if (!resultado) return null;
      const variacaoDoResultado = variacaoPendenteDe(cards, progress, resultado.card.id);

      return h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo },
          (resultado.ok
            ? 'Acertei.'
            : 'Errei' + (resultado.causa ? ' por ' + CAUSA_SHORT[resultado.causa] : '') + '.')
          + ' Volta em ' + fmtDate(resultado.nextDue, today) + '.'),
        h('div', { style: estilos.meta },
          resultado.card.numero + ' · ' + (resultado.card.tag || defaultTag(resultado.card.materia, resultado.card.tema))),
        variacaoDoResultado
          ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              'Já existe uma variação pendente: ' + variacaoDoResultado.card.numero + '.')
          : null,
        h('div', { style: { ...estilos.linha, marginTop: '10px' } },
          variacaoDoResultado
            ? botaoClaro('Revisar a variação agora', aoRevisarVariacao)
            : botao(enviando === 'variacao' ? 'Abrindo conversa...' : 'Gerar variação inédita', AZUL, aoGerarVariacao),
          !resultado.ok
            ? botaoClaro(enviando === 'destravar' ? 'Abrindo conversa...' : 'Destravar no chat', aoDestravar)
            : null,
          botaoClaro('Fechar', aoFechar)));
    }

    function pilula(rotulo, ativo, aoClicar, chave) {
      return h('button', {
        key: chave,
        type: 'button',
        onClick: aoClicar,
        'aria-pressed': ativo,
        style: ativo
          ? { ...estilos.chip, border: '1px solid ' + AZUL, color: AZUL, background: 'rgba(37,99,235,0.10)' }
          : estilos.chip,
      }, rotulo);
    }

    function DashboardTemas(props) {
      const {
        temas, temasFiltrados, showAllThemes, setShowAllThemes, causasGerais,
        diagnostico, piorMateria, materiasDisponiveis, cartoesPorTema, ocultos,
        progress, current, today, statusFiltro, setStatusFiltro, materiaFiltro,
        setMateriaFiltro, busca, setBusca, filtrosAtivos, limparFiltros,
        editingTheme, setEditingTheme, themeDraft, setThemeDraft, saveThemeName,
        detalheTema, setDetalheTema, mesclando, setMesclando, destinoMescla,
        setDestinoMescla, salvarMescla, mostrarArquivados, setMostrarArquivados,
        editandoCartao, editDraft, setEditDraft, salvarEdicao, abrirEdicao,
        arquivarCartao, revisarAgora, enviandoImagem, escolherImagem,
        removerImagem, colarImagem, evolucao,
      } = props;

      const barra = (nivel) => h('span', {
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': THEME_MAX,
        'aria-valuenow': nivel,
        'aria-label': 'Nível ' + nivel + ' de ' + THEME_MAX,
        style: estilos.barra,
      }, [0, 1, 2, 3, 4].map((indice) => h('span', {
        key: indice,
        'aria-hidden': true,
        style: indice < nivel ? estilos.celulaCheia : estilos.celulaVazia,
      })));

      const seloDoTema = (item) => {
        if (item.level === THEME_MAX) {
          return h('span', { style: { ...estilos.selo, color: '#16a34a', borderColor: '#86efac' } }, 'dominado');
        }
        if (item.level === 0 && item.misses > 0) {
          return h('span', { style: { ...estilos.selo, color: '#b45309', borderColor: '#fcd34d' } }, 'atenção');
        }
        if (item.cards === 0) return h('span', { style: estilos.selo }, 'sem cartão');
        return null;
      };

      const listaCausas = (causas) => {
        const value = toCausas(causas);
        const partes = [];
        for (const key of CAUSAS) {
          if (value[key] === 0) continue;
          partes.push(value[key] + ' ' + (value[key] === 1 ? CAUSA_SHORT[key] : CAUSA_PLURAL[key]));
        }
        return partes.join(' · ');
      };

      const linhaDoTema = (item) => {
        const editando = editingTheme === item.key;
        const motivos = listaCausas(item.causas);
        const doTema = cartoesPorTema.get(item.key) || [];
        const arquivados = doTema.filter((card) => isHidden(ocultos, card.id));
        const visiveis = doTema.filter((card) => !isHidden(ocultos, card.id));
        const detalhando = detalheTema === item.key;
        const mesclandoAqui = mesclando === item.key;

        const linhaDeCartao = (card) => {
          const rec = normalizeRecord(progress[card.id]);
          const oculto = isHidden(ocultos, card.id);
          const naFila = current !== null && current.id === card.id;
          const resumo = card.pergunta.length > 140 ? card.pergunta.slice(0, 140) + '…' : card.pergunta;
          return h('div', { key: card.id, style: { padding: '8px 0', borderTop: BORDA } },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'baseline', flexWrap: 'wrap' } },
              h('div', { style: { fontSize: '12px', fontWeight: 600, color: oculto ? MUTED : TEXTO } },
                card.numero + (oculto ? ' · arquivado' : '') + (naFila ? ' · na fila de hoje' : '')),
              h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                botaoClaro('editar', () => abrirEdicao(card)),
                oculto
                  ? botaoClaro('restaurar', () => arquivarCartao(card.id, false))
                  : botaoClaro('arquivar', () => arquivarCartao(card.id, true)),
                oculto ? null : botaoClaro('revisar agora', revisarAgora))),
            h('div', { style: { ...estilos.muted, marginTop: '3px' } }, resumo),
            h('div', { style: { ...estilos.muted, marginTop: '2px' } },
              (rec.nextDue ? 'volta ' + fmtDate(rec.nextDue, today) : 'sem revisão')
              + ' · ' + rec.hits + (rec.hits === 1 ? ' acerto' : ' acertos')
              + ' · ' + rec.misses + (rec.misses === 1 ? ' erro' : ' erros')
              + (rec.streak >= LEECH_AT ? ' · ' + rec.streak + ' erros seguidos' : '')),
            editandoCartao === card.id && editDraft
              ? h('div', { style: { marginTop: '8px' }, onPaste: (e) => colarImagem(e, 'edicao') },
                  area('Enunciado completo', editDraft.pergunta, (v) => setEditDraft({ ...editDraft, pergunta: v }), 'Situação, dados e o que se pede. Quem reabrir o cartão não terá a prova na mão.', 6),
                  area('A resolução para conferir', editDraft.resposta, (v) => setEditDraft({ ...editDraft, resposta: v }), 'O caminho e o gabarito.'),
                  campo('Dica (opcional)', editDraft.dica, (v) => setEditDraft({ ...editDraft, dica: v }), 'Uma pista curta, sem o gabarito.', 400),
                  campo('Pista 2 (opcional)', editDraft.dica2, (v) => setEditDraft({ ...editDraft, dica2: v }), 'O primeiro passo ou a fórmula.', 400),
                  campoImagem(editDraft.imagem, enviandoImagem === 'edicao', () => escolherImagem('edicao'), () => removerImagem('edicao')),
                  h('div', { style: estilos.linha },
                    botao('Salvar edição', AZUL, () => salvarEdicao(card.id)),
                    botaoClaro('Cancelar', () => { setEditandoCartao(''); setEditDraft(null); })))
              : null);
        };

        return h('div', { key: item.key, style: estilos.temaLinha },
        editando
          ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
              h('input', {
                value: themeDraft,
                maxLength: THEME_MAX_LEN,
                'aria-label': 'Novo nome do tema',
                onChange: (e) => setThemeDraft(e.target.value),
                style: { ...estilos.entrada, flex: '1 1 260px', width: 'auto' },
              }),
              botao('Salvar nome', AZUL, () => saveThemeName(item.key)),
              botaoClaro('Cancelar', () => { setEditingTheme(''); setThemeDraft(''); }))
          : h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
              h('div', { style: { fontSize: '13px', fontWeight: 600 } }, item.label),
              h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
                h('button', {
                  type: 'button',
                  onClick: () => setDetalheTema(detalhando ? '' : item.key),
                  'aria-expanded': detalhando,
                  style: estilos.link,
                }, detalhando ? 'fechar cartões' : 'cartões (' + doTema.length + ')'),
                h('button', {
                  type: 'button',
                  onClick: () => { setEditingTheme(item.key); setThemeDraft(item.label); },
                  style: estilos.link,
                }, 'editar nome'),
                h('button', {
                  type: 'button',
                  onClick: () => { setMesclando(mesclandoAqui ? '' : item.key); setDestinoMescla(''); },
                  style: estilos.link,
                }, 'mesclar'),
                seloDoTema(item))),
        mesclandoAqui
          ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '6px' } },
              h('span', { style: estilos.muted }, 'mesclar em'),
              h('select', {
                value: destinoMescla,
                'aria-label': 'Tema de destino',
                onChange: (e) => setDestinoMescla(e.target.value),
                style: { ...estilos.entrada, width: 'auto', flex: '1 1 200px' },
              },
                h('option', { value: '' }, 'escolha o tema'),
                temas.filter((row) => row.key !== item.key).map((row) => h('option', { key: row.key, value: row.key }, row.label))),
              botao('Mesclar', AZUL, () => salvarMescla(item.key, item.label)),
              botaoClaro('Cancelar', () => { setMesclando(''); setDestinoMescla(''); }))
          : null,
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px', flexWrap: 'wrap' } },
          barra(item.level),
          h('span', { style: estilos.muted }, item.level + ' de ' + THEME_MAX),
          h('span', { style: estilos.muted }, item.hits + (item.hits === 1 ? ' acerto' : ' acertos')),
          h('span', { style: estilos.muted }, item.misses + (item.misses === 1 ? ' erro' : ' erros')),
          h('span', { style: estilos.muted }, item.cards + (item.cards === 1 ? ' cartão' : ' cartões')),
          item.due > 0 ? h('span', { style: { ...estilos.muted, color: AZUL } }, item.due + ' para hoje') : null),
        motivos ? h('div', { style: { ...estilos.muted, marginTop: '3px' } }, 'motivos: ' + motivos) : null,
        evolucao && evolucao.porTemaSemanaPassada && evolucao.porTemaSemanaPassada[item.key]
          ? h('div', { style: { ...estilos.muted, marginTop: '3px' } },
              'semana passada: +' + evolucao.porTemaSemanaPassada[item.key].h + ' acertos, +'
              + evolucao.porTemaSemanaPassada[item.key].m + ' erros')
          : null,
        detalhando
          ? h('div', { style: { marginTop: '6px', paddingLeft: '2px' } },
              doTema.length === 0
                ? h('div', { style: estilos.muted }, 'Este tema ainda não tem cartão.')
                : h('div', {},
                    h('div', { style: { ...estilos.muted, marginTop: '4px' } },
                      visiveis.length + (visiveis.length === 1 ? ' ativo' : ' ativos')
                      + (arquivados.length > 0 ? ' · ' + arquivados.length + (arquivados.length === 1 ? ' arquivado' : ' arquivados') : '')),
                    (mostrarArquivados ? doTema : visiveis).map(linhaDeCartao),
                    arquivados.length > 0
                      ? h('div', { style: { marginTop: '6px' } },
                          botaoClaro(mostrarArquivados ? 'Esconder arquivados' : 'Ver arquivados (' + arquivados.length + ')',
                            () => setMostrarArquivados(!mostrarArquivados)))
                      : null))
          : null);
      };

      const atencao = temas.filter((item) => item.level <= 1 && item.misses > 0).length;
      const resumoTemas = (temas.length === 0
        ? 'nenhum tema ainda'
        : (atencao === 0 ? 'nenhum pedindo atenção' : atencao + ' pedindo atenção'))
        + (piorMateria ? ' · pior: ' + piorMateria.materia + ' ' + Math.round(piorMateria.taxa * 100) + '%' : '');
      const temasVisiveis = showAllThemes ? temasFiltrados : temasFiltrados.slice(0, 8);
      const motivosGerais = listaCausas(causasGerais);

      const blocoDiagnostico = diagnostico.length > 0
        ? h('div', { style: { marginTop: '8px' } },
            h('div', { style: { ...estilos.muted, fontWeight: 600, marginBottom: '4px' } }, 'Diagnóstico por matéria'),
            diagnostico.map((row) => h('button', {
              key: row.materia,
              type: 'button',
              onClick: () => setMateriaFiltro(row.materia),
              title: 'Filtrar os temas de ' + row.materia,
              style: {
                display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
                padding: '4px 0', background: 'none', border: 'none', cursor: 'pointer',
                textAlign: 'left', color: TEXTO,
              },
            },
              h('span', { style: { fontSize: '12px', minWidth: '82px', fontWeight: 600 } }, row.materia),
              h('span', {
                style: {
                  flex: 1, height: '6px', borderRadius: '3px', background: FUNDO_SUAVE,
                  overflow: 'hidden', display: 'inline-block', minWidth: '60px',
                },
              }, row.taxa === null ? null : h('span', {
                style: {
                  display: 'block',
                  width: Math.max(2, Math.round(row.taxa * 100)) + '%',
                  height: '100%',
                  background: row.taxa < 0.5 ? '#dc2626' : row.taxa < 0.75 ? '#f59e0b' : '#16a34a',
                },
              })),
              h('span', { style: { ...estilos.muted, minWidth: '64px', textAlign: 'right' } },
                row.taxa === null ? 'sem dados' : Math.round(row.taxa * 100) + '%'),
              h('span', { style: { ...estilos.muted, minWidth: '54px', textAlign: 'right' } },
                row.erros + (row.erros === 1 ? ' erro' : ' erros')))))
        : null;

      const barraFiltros = h('div', { style: { marginTop: '8px' } },
        h('div', { style: { ...estilos.linha, gap: '6px' } },
          pilula('Todos', statusFiltro === 'todos', () => setStatusFiltro('todos'), 'todos'),
          pilula('Atenção', statusFiltro === 'atencao', () => setStatusFiltro('atencao'), 'atencao'),
          pilula('Vencendo hoje', statusFiltro === 'hoje', () => setStatusFiltro('hoje'), 'hoje'),
          pilula('Dominados', statusFiltro === 'dominados', () => setStatusFiltro('dominados'), 'dominados'),
          // O id interno nasceu como "empacotados"; o rótulo visível é
          // "Empacados". Renomear o id não ganharia nada e mexeria nos testes.
          pilula('Empacados', statusFiltro === 'empacotados', () => setStatusFiltro('empacotados'), 'empacotados')),
        materiasDisponiveis.length > 0
          ? h('div', { style: { ...estilos.linha, gap: '6px', marginTop: '6px' } },
              pilula('Todas as matérias', materiaFiltro === '', () => setMateriaFiltro(''), 'materia-todas'),
              materiasDisponiveis.map(([materia, quantidade]) => pilula(
                materia + ' (' + quantidade + ')',
                materiaFiltro === materia,
                () => setMateriaFiltro(materia),
                'materia-' + materia,
              )))
          : null,
        h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
          h('input', {
            value: busca,
            placeholder: 'Buscar tema, matéria ou pergunta',
            'aria-label': 'Buscar tema',
            onChange: (e) => setBusca(e.target.value),
            style: { ...estilos.entrada, flex: '1 1 240px', width: 'auto' },
          }),
          busca !== '' ? botaoClaro('Limpar busca', () => setBusca('')) : null),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          temasFiltrados.length + ' de ' + temas.length + ' temas'
          + (filtrosAtivos ? ' · filtros ativos' : '')));

      return h('details', { style: { marginTop: '14px' } },
        h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
          'Temas (' + temas.length + ') · ' + resumoTemas),
        motivosGerais
          ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
              'Motivos dos erros: ' + motivosGerais + '. Inclui o diagnóstico das questões cadastradas.')
          : null,
        temas.length === 0
          ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
              'A tag de cada questão aparece aqui depois da primeira revisão ou de um resultado relatado ao agente.')
          : h('div', {},
              blocoDiagnostico,
              barraFiltros,
              temasFiltrados.length === 0
                ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
                    'Nenhum tema com esses filtros. ',
                    botaoClaro('Limpar filtros', limparFiltros))
                : h('div', { style: { marginTop: '4px' } },
                    temasVisiveis.map(linhaDoTema),
                    temasFiltrados.length > 8
                      ? h('div', { style: { marginTop: '8px' } },
                          botaoClaro(showAllThemes ? 'Mostrar menos temas' : 'Ver todos os temas (' + temasFiltrados.length + ')',
                            () => setShowAllThemes(!showAllThemes)))
                      : null)));

    }

    function FilaDoDia(props) {
      const {
        current, pendentes, feitasHoje, limiteHoje, upcoming, today,
        extraToday, setExtraToday, setNotice, adiantarUma, setCaixaSimulado,
        progress, cards, katex, hint, setHint, revealed, setRevealed,
        answer, snooze, startSmallCard, explicacoes, explicacaoRef, zone,
        lacunasVisiveis, setLacunasVisiveis, enviando, aoPedirAjuda,
      } = props;

      let corpo;
      if (!current) {
        if (pendentes > 0) {
          corpo = h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, 'Teto do dia atingido.'),
            h('div', { style: estilos.meta },
              'Foram ' + feitasHoje + ' revisões hoje e o limite é ' + limiteHoje + '. '
              + pendentes + (pendentes === 1 ? ' cartão vencido fica' : ' cartões vencidos ficam')
              + ' para os próximos dias.'),
            h('div', { style: estilos.muted },
              'O excedente não é remarcado: ele continua vencido e entra amanhã, antes dos cartões novos.'),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botaoClaro('Liberar mais ' + EXTRA_STEP + ' hoje', () => {
                setExtraToday(extraToday + EXTRA_STEP);
                setNotice('Mais ' + EXTRA_STEP + ' revisões liberadas para hoje.');
              })));
        } else {
          const proxima = upcoming[0];
          corpo = h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, 'Tudo em dia por hoje.'),
            h('div', { style: estilos.meta },
              proxima ? 'Próxima revisão: ' + fmtDate(proxima.nextDue, today) + ', ' + proxima.card.materia + ' · ' + proxima.card.tema : 'Nenhuma revisão agendada.'),
            h('div', { style: estilos.muted },
              'Dá para puxar a próxima revisão para hoje ou treinar no mini-simulado, sem descer até o rodapé.'),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botaoClaro('Adiantar 1 revisão', () => adiantarUma()),
              botaoClaro('Abrir mini-simulado', () => setCaixaSimulado(true))));
        }
      } else {
        const dica = cardDica(current);
        const dica2 = cardDica2(current);
        const lacunasNaPergunta = quantasLacunas(current.pergunta);
        // Um toque em "Ver dicas" mostra as duas camadas juntas. A escada
        // antiga ("Mais uma pista") escondia a segunda pista justamente na
        // hora de revelar a resposta.
        const dicaVisivel = dica !== '' && (hint >= 1 || revealed);
        const dica2Visivel = dica2 !== '' && (hint >= 1 || revealed);
        const blocoDica = dicaVisivel
          ? h('div', { style: estilos.dica },
              h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
                dica2 !== '' ? 'Pista 1' : 'Dica'),
              h('div', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(dica, katex)))
          : null;
        const blocoDica2 = dica2Visivel
          ? h('div', { style: { ...estilos.dica, borderLeftColor: '#dc2626' } },
              h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
                dica !== '' ? 'Pista 2, mais perto do primeiro passo' : 'Dica, mais perto do primeiro passo'),
              h('div', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(dica2, katex)))
          : null;

        const registro = normalizeRecord(progress[current.id]);
        const cartaoEmpacado = registro.streak >= LEECH_AT;
        const motivoOriginal = normalizeCause(current.causaOriginal);
        const pai = cardPai(cards, current);
        const variantes = variacoesDoCartao(cards, progress, current.id);
        const avisoEmpacado = cartaoEmpacado
          ? h('div', { style: estilos.avisoCartao },
              h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
                'Cartão empacado: ' + registro.streak + ' erros seguidos'),
              h('div', {},
                'Talvez a pergunta esteja pedindo muita coisa de uma vez. Divida em perguntas menores, ou revise o conceito base antes de tentar de novo.'),
              h('div', { style: { marginTop: '8px' } },
                botaoClaro('Criar um cartão menor', () => startSmallCard(current))))
          : null;

        // A explicação da última revisão só aparece depois de revelar, e nunca
        // a de hoje: quem acabou de escrever não precisa reler a própria frase.
        const ultimaExplicacao = normalizeExplicacao(explicacoes ? explicacoes[current.id] : null);
        const quando = ultimaExplicacao && typeof ultimaExplicacao.at === 'string' ? Date.parse(ultimaExplicacao.at) : NaN;
        const diaDaExplicacao = Number.isFinite(quando) ? todayISO(zone, new Date(quando)) : '';
        const explicacaoAnterior = ultimaExplicacao && diaDaExplicacao !== today ? ultimaExplicacao : null;

        const acoes = revealed
          ? h('div', {},
              h('div', { style: estilos.resposta }, ...renderizarTexto(current.resposta, katex)),
              explicacaoAnterior
                ? h('div', { style: estilos.dica },
                    h('div', { style: { fontWeight: 600, marginBottom: '4px' } }, 'Na última vez você escreveu'),
                    h('div', { style: { whiteSpace: 'pre-wrap' } }, explicacaoAnterior.texto))
                : null,
              h('label', { style: { display: 'block', margin: '10px 0 0' } },
                h('div', { style: { ...estilos.muted, marginBottom: '4px' } },
                  'Como eu resolvi (opcional, aparece na próxima revisão)'),
                h('textarea', {
                  ref: explicacaoRef,
                  rows: 2,
                  maxLength: EXPLICACAO_MAX,
                  placeholder: 'Uma frase sobre o caminho que você usou, ou onde travou.',
                  style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
                })),
              h('div', { style: estilos.linha },
                botao('Acertei', '#16a34a', () => answer(true)),
                botaoClaro(enviando === 'ajuda' ? 'Abrindo conversa...' : 'Pedir ajuda', aoPedirAjuda),
                botaoClaro('Adiar para amanhã', snooze)),
              h('div', { style: estilos.motivo },
                h('span', { style: estilos.muted }, 'Errei por:'),
                CAUSAS.map((causa) => h('button', {
                  key: causa,
                  type: 'button',
                  title: CAUSA_TITLES[causa],
                  onClick: () => answer(false, causa),
                  style: estilos.chip,
                }, CAUSA_LABELS[causa]))))
          : h('div', { style: estilos.linha },
              hint < 1 && (dica !== '' || dica2 !== '')
                ? botaoClaro(dica !== '' && dica2 !== '' ? 'Ver dicas' : 'Ver dica', () => setHint(1))
                : null,
              lacunasNaPergunta > 0 && !lacunasVisiveis
                ? botaoClaro('Mostrar ' + (lacunasNaPergunta === 1 ? 'lacuna' : 'lacunas'), () => setLacunasVisiveis(true))
                : null,
              botaoClaro(enviando === 'ajuda' ? 'Abrindo conversa...' : 'Pedir ajuda', aoPedirAjuda),
              botao('Mostrar resposta', AZUL, () => setRevealed(true)),
              botaoClaro('Adiar para amanhã', snooze));

        const marca = current.origem === 'chat' ? ' · enviada por chat' : '';
        const marcaMotivo = motivoOriginal ? ' · motivo original: ' + CAUSA_SHORT[motivoOriginal] : '';
        const marcaVariacao = pai ? ' · variação de ' + pai.numero : '';
        corpo = h('div', { style: estilos.caixa },
          h('div', { style: estilos.meta }, current.materia + ' · ' + current.numero + marca + marcaMotivo + marcaVariacao),
          h('div', { style: estilos.tag }, current.tag || defaultTag(current.materia, current.tema)),
          h(ImagemDoCartao, { imagem: current.imagem }),
          variantes.length > 0
            ? h('div', { style: { ...estilos.muted, marginBottom: '8px' } },
                'variações deste cartão: ' + variantes
                  .map((item) => item.card.numero + (item.rec.answeredOn === null ? ' (pendente)' : ' (respondida)'))
                  .join(', '))
            : null,
          avisoEmpacado,
          h('div', { style: estilos.pergunta }, 'Escreva no papel: ',
            ...trechosDoEnunciado(current.pergunta, katex, lacunasVisiveis || revealed, 'dia')),
          blocoDica,
          blocoDica2,
          acoes);
      }

      return corpo;
    }

    function Formulario(props) {
      const {
        showForm, formRef, draft, setDraft, enviandoImagem, escolherImagem,
        removerImagem, colarImagem, addCard, setShowForm,
      } = props;
      if (!showForm) return null;

      return h('div', { ref: formRef, style: estilos.caixa, onPaste: (e) => colarImagem(e, 'nova') },
        h('div', { style: estilos.subtitulo }, 'Nova dificuldade'),
        campo('Matéria', draft.materia, (v) => setDraft({ ...draft, materia: v }), 'Ex.: Matemática'),
        campo('Tema', draft.tema, (v) => setDraft({ ...draft, tema: v }), 'Ex.: Porcentagem'),
        campo('Tag do tema', draft.tag, (v) => setDraft({ ...draft, tag: v }), 'Ex.: Química orgânica - ligações covalentes', 80),
        area('Enunciado completo', draft.pergunta, (v) => setDraft({ ...draft, pergunta: v }), 'Situação, dados e o que se pede. Quem reabrir o cartão não terá a prova na mão.', 6),
        area('A resolução para conferir', draft.resposta, (v) => setDraft({ ...draft, resposta: v }), 'O caminho e o gabarito.'),
        campo('Dica (opcional)', draft.dica, (v) => setDraft({ ...draft, dica: v }), 'Uma pista curta, sem o gabarito.', 400),
        campo('Pista 2 (opcional)', draft.dica2, (v) => setDraft({ ...draft, dica2: v }), 'O primeiro passo ou a fórmula.', 400),
        campoImagem(draft.imagem, enviandoImagem === 'nova', () => escolherImagem('nova'), () => removerImagem('nova')),
        h('div', { style: estilos.linha },
          botao('Salvar dificuldade', AZUL, addCard),
          botaoClaro('Cancelar', () => setShowForm(false))));
    }

    function MeusCartoes(props) {
      const { cards, progress, removeCard } = props;
      if (!cards.length) return null;

      return h('details', { style: { marginTop: '14px' } },
        h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
          'Dificuldades extras (' + cards.length + ')'),
        cards.map((card) => h('div', {
          key: card.id,
          style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
        },
          h('div', { style: { fontSize: '13px' } },
            card.materia + ' · ' + (card.tag || card.tema),
            h('span', { style: { ...estilos.muted, marginLeft: '8px' } }, card.origem === 'chat' ? 'do chat' : 'manual'),
            isLeech(progress[card.id])
              ? h('span', { style: { ...estilos.muted, marginLeft: '8px', color: '#b45309' } }, 'empacado')
              : null),
          botaoClaro('remover', () => removeCard(card.id)))));
    }

    function Ferramentas(props) {
      const {
        caixaSimulado, setCaixaSimulado, showForm, setShowForm,
        imagemRef, aoEscolherArquivo, last, undo,
      } = props;
      return h('div', { style: { ...estilos.linha, marginTop: '14px' } },
        botaoClaro(caixaSimulado ? 'Fechar simulado' : 'Mini-simulado', () => setCaixaSimulado(!caixaSimulado)),
        botaoClaro(showForm ? 'Fechar formulário' : 'Adicionar dificuldade', () => setShowForm(!showForm)),
        h('input', {
          ref: imagemRef,
          type: 'file',
          accept: 'image/png,image/jpeg,image/webp',
          onChange: aoEscolherArquivo,
          style: { display: 'none' },
        }),
        last ? botaoClaro('Desfazer última resposta', undo) : null
      );
    }

    function Simulado(props) {
      const {
        simulado, cards, caixaSimulado, setCaixaSimulado, simuladoRef, treinoLivre,
        setTreinoLivre, simuladoArea, escolherAreaSimulado, simuladoMateria,
        escolherMateriaSimulado, simuladoStatus, setSimuladoStatus, simuladoQtd,
        setSimuladoQtd, simuladoSegundos, setSimuladoSegundos, areasComErro,
        materiasComErro, iniciarSimulado, fecharSimulado, katex,
        revelarSimulado, pularSimulado, proximaSimulado, marcarSimulado,
        lacunasVisiveis, setLacunasVisiveis,
      } = props;

      // ---------------- mini-simulado na tela ----------------

      // Chips de matéria restritos à área ativa: a combinação impossível
      // (Área Exatas + Matéria História) não chega a ser clicável.
      const materiasDoFiltro = simuladoArea === ''
        ? materiasComErro
        : materiasComErro.filter(([materia]) => areaDaMateria(materia) === simuladoArea);

      const caixaSimuladoView = caixaSimulado
        ? h('div', { ref: simuladoRef, style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, 'Mini-simulado'),
            h('div', { style: estilos.meta },
              treinoLivre
                ? 'Bateria cronometrada com os erros acumulados. No treino livre, as respostas ficam só no resumo, sem mexer na agenda.'
                : 'Bateria cronometrada com os erros acumulados, misturando matérias. As respostas contam como revisão.'),
            areasComErro.length > 0
              ? h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
                  h('span', { style: estilos.muted }, 'Área'),
                  pilula('Todas', simuladoArea === '', () => escolherAreaSimulado(''), 'area-todas'),
                  areasComErro.map((area) => pilula(area, simuladoArea === area, () => escolherAreaSimulado(area), 'area-' + area)))
              : null,
            materiasDoFiltro.length > 0
              ? h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
                  h('span', { style: estilos.muted }, 'Matéria'),
                  pilula('Todas', simuladoMateria === '', () => escolherMateriaSimulado(''), 'materia-sim-todas'),
                  materiasDoFiltro.map(([materia, quantidade]) => pilula(
                    materia + ' (' + quantidade + ')',
                    simuladoMateria === materia,
                    () => escolherMateriaSimulado(materia),
                    'materia-sim-' + materia,
                  )))
              : null,
            h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, 'Foco'),
              pilula('Todos os erros', simuladoStatus === 'todos', () => setSimuladoStatus('todos'), 'foco-todos'),
              pilula('Só atenção', simuladoStatus === 'atencao', () => setSimuladoStatus('atencao'), 'foco-atencao'),
              pilula('Só empacados', simuladoStatus === 'empacotados', () => setSimuladoStatus('empacotados'), 'foco-empacotados')),
            h('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', cursor: 'pointer' } },
              h('input', {
                type: 'checkbox',
                checked: treinoLivre,
                onChange: () => setTreinoLivre(!treinoLivre),
                style: { width: '16px', height: '16px', accentColor: AZUL, cursor: 'pointer' },
              }),
              h('span', { style: { fontSize: '13px', fontWeight: 600 } }, 'Treino livre (não mexe na agenda)')),
            h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, 'Questões'),
              [5, 10, 15].map((quantidade) => pilula(String(quantidade), simuladoQtd === quantidade, () => setSimuladoQtd(quantidade), 'qtd-' + quantidade))),
            h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, 'Tempo por item'),
              [[120, '2 min'], [150, '2,5 min'], [180, '3 min']].map(([segundos, rotulo]) => pilula(
                rotulo,
                simuladoSegundos === segundos,
                () => setSimuladoSegundos(segundos),
                'tempo-' + segundos,
              ))),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botao('Começar', AZUL, iniciarSimulado),
              botaoClaro('Cancelar', () => setCaixaSimulado(false))))
        : null;

      const cardSimulado = simulado && simulado.fase !== 'resumo'
        ? (cards.find((candidato) => candidato.id === simulado.itens[simulado.indice]) || null)
        : null;
      const resumoS = simulado ? resumirSimulado(simulado, cards) : null;

      // Filtros usados na bateria e a marca de treino livre, para o cabeçalho e
      // para o resumo contarem a mesma história.
      const rotuloSimulado = (() => {
        if (!simulado) return '';
        const partes = [];
        const filtros = simulado.filtros || {};
        if (filtros.materia) partes.push(filtros.materia);
        if (filtros.area) partes.push(filtros.area);
        if (filtros.status === 'atencao') partes.push('só atenção');
        if (filtros.status === 'empacotados') partes.push('só empacados');
        if (simulado.livre) partes.push('treino livre');
        return partes.join(' · ');
      })();

      const blocoSimulado = (() => {
        if (!simulado) return null;
        if (simulado.fase === 'resumo') {
          return h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, 'Simulado concluído'),
            rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
            simulado.livre
              ? h('div', { style: { ...estilos.muted, color: '#b45309', fontWeight: 600, marginTop: '4px' } },
                  'Modo treino livre: nada foi gravado na agenda nem no placar do tema.')
              : null,
            h('div', { style: estilos.meta },
              resumoS.acertos + (resumoS.acertos === 1 ? ' acerto' : ' acertos')
              + ' · ' + resumoS.erros + (resumoS.erros === 1 ? ' erro' : ' erros')
              + ' · ' + resumoS.puladas + (resumoS.puladas === 1 ? ' pulada' : ' puladas')
              + (resumoS.naoAlcancadas > 0 ? ' · ' + resumoS.naoAlcancadas + ' não alcançadas' : '')
              + ' · ' + formatarSegundos(resumoS.totalSegundos) + ' no total'
              + ' · média ' + formatarSegundos(resumoS.mediaSegundos) + ' por item'),
            resumoS.porMateria.map((row) => h('div', {
              key: row.materia,
              style: { ...estilos.meta, marginTop: '4px' },
            }, row.materia + ': ' + row.acertos + ' acertos · ' + row.erros + ' erros · ' + row.puladas + ' puladas')),
            h('div', { style: { marginTop: '8px' } },
              resumoS.itens.map((item) => h('div', {
                key: item.cardId,
                style: { ...estilos.muted, marginTop: '3px' },
              }, (item.numero || 'item') + ' · ' + item.materia + ' · '
                + (item.ok === true
                  ? 'acertei'
                  : item.ok === false
                    ? 'errei' + (item.causa ? ' (' + CAUSA_SHORT[item.causa] + ')' : '')
                    : item.pulada ? 'pulei' : 'não alcançada')
                + ' · ' + formatarSegundos(item.segundos)
                + (item.esgotado ? ' · tempo esgotado' : '')))),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botao('Novo simulado', AZUL, iniciarSimulado),
              botaoClaro('Fechar', fecharSimulado)));
        }

        const conteudo = cardSimulado
          ? h('div', {},
              h('div', { style: estilos.meta }, cardSimulado.materia + ' · ' + cardSimulado.numero),
              h('div', { style: estilos.tag }, cardSimulado.tag || defaultTag(cardSimulado.materia, cardSimulado.tema)),
              h(ImagemDoCartao, { imagem: cardSimulado.imagem }),
              h('div', { style: estilos.pergunta },
                ...trechosDoEnunciado(cardSimulado.pergunta, katex, lacunasVisiveis || simulado.fase !== 'pergunta', 'simulado')),
              simulado.fase === 'pergunta'
                ? h('div', { style: estilos.linha },
                    quantasLacunas(cardSimulado.pergunta) > 0 && !lacunasVisiveis
                      ? botaoClaro('Mostrar ' + (quantasLacunas(cardSimulado.pergunta) === 1 ? 'lacuna' : 'lacunas'),
                          () => setLacunasVisiveis(true))
                      : null,
                    botao('Mostrar resposta', AZUL, revelarSimulado),
                    botaoClaro('Pular', pularSimulado))
                : h('div', {},
                    h('div', { style: estilos.resposta }, ...renderizarTexto(cardSimulado.resposta, katex)),
                    simulado.fase === 'marcado'
                      ? h('div', { style: { ...estilos.linha, marginTop: '10px' } },
                          botao(simulado.indice + 1 >= simulado.itens.length ? 'Ver resumo' : 'Próxima questão', AZUL, proximaSimulado))
                      : h('div', { style: estilos.motivo },
                          h('span', { style: estilos.muted }, 'Como foi?'),
                          botao('Acertei', '#16a34a', () => marcarSimulado(true)),
                          CAUSAS.map((causa) => h('button', {
                            key: causa,
                            type: 'button',
                            title: CAUSA_TITLES[causa],
                            onClick: () => marcarSimulado(false, causa),
                            style: estilos.chip,
                          }, CAUSA_LABELS[causa])),
                          botaoClaro('Pular', pularSimulado))))
          : h('div', {},
              h('div', { style: estilos.muted }, 'Este cartão saiu da lista durante o simulado. Pule para seguir.'),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } }, botaoClaro('Pular', pularSimulado)));

        return h('div', { style: estilos.caixa },
          h('div', { style: { ...estilos.meta, display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
            h('span', {}, 'Mini-simulado · ' + (simulado.indice + 1) + ' de ' + simulado.itens.length),
            h('span', {
              style: { fontWeight: 600, color: simulado.restante <= 15 ? '#dc2626' : AZUL },
              'aria-live': 'off',
            }, formatarSegundos(simulado.restante))),
          rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
          conteudo);
      })();

      return { bloco: blocoSimulado, caixa: caixaSimuladoView };
    }

    function Modo(props) {
      const { mode, modeLoaded, dailyLimit, changeLimit } = props;
      // Um teto gravado fora dos chips (pelo comando de linha, por exemplo)
      // ganha um chip próprio, para a tela não parecer sem limite escolhido.
      const opcoes = DAILY_LIMIT_OPTIONS.includes(dailyLimit)
        ? DAILY_LIMIT_OPTIONS
        : DAILY_LIMIT_OPTIONS.concat([dailyLimit]);
      return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
        h('div', { style: { ...estilos.muted } },
          modeLoaded
            ? (mode
                ? 'Envio pelos chats ligado. Ajuste em Configurações do plugin.'
                : 'Envio pelos chats desligado. Ajuste em Configurações do plugin.')
            : 'Verificando o envio pelos chats no servidor...'),
        h('div', { style: { ...estilos.muted, marginTop: '12px', paddingTop: '10px', borderTop: BORDA } },
          'Revisões por dia'),
        h('div', { style: { ...estilos.linha, marginTop: '6px' } },
          opcoes.map((valor) => h('button', {
            key: valor,
            type: 'button',
            onClick: () => changeLimit(valor),
            'aria-pressed': dailyLimit === valor,
            title: 'Mostrar no máximo ' + valor + ' revisões por dia',
            style: dailyLimit === valor
              ? { ...estilos.chip, borderColor: AZUL, color: AZUL, background: 'rgba(37,99,235,0.10)' }
              : estilos.chip,
          }, String(valor)))),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          'O que passar do teto fica para os próximos dias, em vez de virar uma parede de cartões.')
      );
    }

    function Fontes(props) {
      const {
        enabled, loaded, domains, allowRequests,
        draft, setDraft, addDomain, removeDomain, blocked, allowBlockedHost,
        refreshSources, clearBlocked,
      } = props;
      const semLista = enabled && domains.length === 0;
      return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, 'Fontes de consulta'),
          h('span', { style: estilos.selo },
            domains.length + (domains.length === 1 ? ' domínio' : ' domínios'))),
        h('div', { style: { ...estilos.muted, marginTop: '10px' } },
          !loaded
            ? 'Lendo as fontes de consulta no servidor...'
            : enabled
              ? (semLista
                  ? 'A trava está ligada, mas a lista está vazia: o agente não abre nenhuma página nesta pasta até você adicionar um domínio.'
                  : 'A trava está ligada: o agente só abre páginas destes domínios. O resto é bloqueado e aparece abaixo.')
              : 'Desligada: o agente pode abrir qualquer site. A lista abaixo continua guardada.'),
        h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          allowRequests
            ? 'O agente pode pedir a liberação de um site pelo chat, com sua autorização.'
            : 'Só o painel libera domínios: o agente não pode abrir sites fora da lista.'),
        h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          'Ligue, desligue e permita pedidos em Configurações do plugin.'),
        domains.length === 0
          ? h('div', { style: { ...estilos.muted, marginTop: '10px' } }, 'Nenhum domínio na lista.')
          : h('details', { style: { marginTop: '10px' } },
              h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
                'Mostrar domínios'),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                domains.map((domain) => h('span', {
                  key: domain,
                  style: { ...estilos.selo, display: 'inline-flex', alignItems: 'center', gap: '6px' },
                },
                  domain,
                  h('button', {
                    type: 'button',
                    onClick: () => removeDomain(domain),
                    title: 'Remover ' + domain + ' das fontes',
                    style: { ...estilos.link, fontSize: '13px', padding: '0 2px' },
                  }, '×'))))),
        h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
          h('input', {
            value: draft,
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: (event) => { if (event.key === 'Enter') addDomain(); },
            placeholder: 'google.com.br ou https://google.com.br',
            'aria-label': 'Domínio a adicionar',
            style: { ...estilos.entrada, width: 'auto', flex: '1 1 220px', minWidth: 160 },
          }),
          botao('Adicionar', AZUL, addDomain)),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          'Vale para subdomínios: google.com.br libera www.google.com.br. Não use sufixo genérico como br ou com.'),
        blocked.length > 0
          ? h('details', {
              style: { marginTop: '12px', paddingTop: '10px', borderTop: BORDA },
              onToggle: (event) => { if (event && event.target && event.target.open) refreshSources(); },
            },
              h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
                'Tentativas bloqueadas (' + blocked.length + ')'),
              h('div', { style: { ...estilos.muted, marginTop: '6px' } },
                'Domínios que o agente tentou abrir e foram barrados. Libere um se a fonte for boa.'),
              blocked.map((item) => h('div', {
                key: item.host,
                style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '7px 0', borderBottom: BORDA },
              },
                h('div', { style: { fontSize: '13px' } },
                  item.host,
                  h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                    (Number(item.count) || 1) + ((Number(item.count) || 1) === 1 ? ' tentativa' : ' tentativas'))),
                botaoClaro('Liberar', () => allowBlockedHost(item.host)))),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                h('button', { type: 'button', onClick: refreshSources, style: estilos.link }, 'Atualizar'),
                h('button', { type: 'button', onClick: clearBlocked, style: estilos.link }, 'Limpar lista')))
          : null,
      );
    }

    /**
     * Configuracoes do plugin na pagina do bundle, no painel de Plugins.
     *
     * Le e grava pelas mesmas rotas do painel, para a preferencia continuar
     * num arquivo so e valer para as ferramentas do host no mesmo instante.
     * O backup tambem passa pelo host, porque esta tela nao compartilha o
     * estado em memoria do painel.
     */
    function ConfiguracoesDoPlugin(props) {
      // O contexto entra como prop para o seletor de pasta falar com o
      // uiWorkspace sem prender a tela a um servico que pode faltar.
      const appCtx = props && props.ctx ? props.ctx : null;
      const [ajustes, setAjustes] = React.useState({
        submitFromChats: true, sourcesEnabled: true, allowSourceRequests: true,
      });
      const [pasta, setPasta] = React.useState('');
      const [nome, setNome] = React.useState('');
      const [diaProva, setDiaProva] = React.useState('');
      const [loaded, setLoaded] = React.useState(false);
      const [falhou, setFalhou] = React.useState(false);
      const [salvando, setSalvando] = React.useState('');
      const [ocupado, setOcupado] = React.useState('');
      const [aviso, setAviso] = React.useState('');
      const fileRef = React.useRef(null);

      const pastaDe = (settings) => {
        const roots = settings && Array.isArray(settings.workspaceRoots) ? settings.workspaceRoots : [];
        return typeof roots[0] === 'string' ? roots[0] : '';
      };

      const nomeDe = (settings) => (settings && typeof settings.examName === 'string' ? settings.examName : '');

      const dataDe = (settings) => (settings && typeof settings.examDate === 'string' ? settings.examDate : '');

      const aplicarAjustes = (data) => {
        if (!data || !data.settings) return;
        setAjustes((atual) => ({
          submitFromChats: typeof data.settings.submitFromChats === 'boolean'
            ? data.settings.submitFromChats : atual.submitFromChats,
          sourcesEnabled: typeof data.settings.sourcesEnabled === 'boolean'
            ? data.settings.sourcesEnabled : atual.sourcesEnabled,
          allowSourceRequests: typeof data.settings.allowSourceRequests === 'boolean'
            ? data.settings.allowSourceRequests : atual.allowSourceRequests,
        }));
      };

      const carregar = () => {
        if (typeof fetch !== 'function') {
          setLoaded(true);
          setAviso('Este navegador não consegue falar com o servidor. As configurações não podem ser lidas nem gravadas aqui.');
          return;
        }
        setLoaded(false);
        setFalhou(false);
        setAviso('');
        fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then((data) => {
            aplicarAjustes(data);
            setPasta(pastaDe(data.settings));
            setNome(nomeDe(data.settings));
            setDiaProva(dataDe(data.settings));
            setLoaded(true);
          })
          .catch(() => {
            setLoaded(true);
            setFalhou(true);
            setAviso('Não consegui ler as configurações no servidor. Tente de novo.');
          });
      };

      React.useEffect(() => { carregar(); }, []);

      const enviar = (patch, mensagem, aoConcluir) => {
        if (typeof fetch !== 'function') {
          setAviso('Este navegador não consegue falar com o servidor. A configuração não mudou.');
          return;
        }
        setSalvando('ajuste');
        setAviso('');
        fetch(HOST_SETTINGS, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(patch),
        }).then((response) => response.json()
          .catch(() => null)
          .then((data) => {
            if (!response.ok) {
              const motivo = data && data.error && typeof data.error.message === 'string'
                ? data.error.message
                : 'http ' + response.status;
              throw new Error(motivo);
            }
            return data;
          })).then((data) => {
            aplicarAjustes(data);
            if (aoConcluir) aoConcluir(data);
            setAviso(mensagem);
          }).catch((error) => {
            setAviso('Não consegui gravar a configuração.'
              + (error && error.message ? ' ' + error.message : ''));
          }).finally(() => setSalvando(''));
      };

      const salvar = (campo, valor) => {
        const mensagem = campo === 'submitFromChats'
          ? (valor ? 'Envio pelos chats ligado.' : 'Envio pelos chats desligado.')
          : campo === 'sourcesEnabled'
            ? (valor ? 'Trava de fontes ligada.' : 'Trava de fontes desligada.')
            : (valor ? 'Pedido de liberação permitido.' : 'Pedido de liberação desligado.');
        enviar({ [campo]: valor }, mensagem);
      };

      const salvarPasta = () => {
        const caminho = pasta.trim();
        enviar(
          { workspaceRoots: caminho === '' ? [] : [caminho] },
          caminho === '' ? 'Pasta de estudos limpa.' : 'Pasta de estudos salva.',
          (data) => setPasta(pastaDe(data.settings)),
        );
      };

      const salvarNome = () => {
        enviar(
          { examName: nome.trim() },
          'Nome do vestibular salvo.',
          (data) => setNome(nomeDe(data.settings)),
        );
      };

      const salvarDataProva = () => {
        enviar(
          { examDate: diaProva.trim() },
          diaProva.trim() === '' ? 'Data da prova apagada.' : 'Data da prova salva.',
          (data) => setDiaProva(dataDe(data.settings)),
        );
      };

      const escolherPasta = async () => {
        const uiWorkspace = appCtx && typeof appCtx.get === 'function' ? appCtx.get('uiWorkspace') : null;
        if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== 'function') {
          setAviso('Este DSH não oferece o seletor de pastas. Digite o caminho no campo.');
          return;
        }
        try {
          const escolhida = await uiWorkspace.pickDirectory();
          if (typeof escolhida === 'string' && escolhida.trim() !== '') {
            setPasta(escolhida);
            setAviso('Pasta escolhida. Clique em Salvar pasta para aplicar.');
          }
        } catch (error) {
          setAviso('Não consegui abrir o seletor de pastas. Digite o caminho no campo.');
        }
      };

      const exportar = () => {
        if (typeof fetch !== 'function') {
          setAviso('Este navegador não consegue falar com o servidor. O backup não pode ser montado.');
          return;
        }
        setOcupado('exportar');
        setAviso('');
        Promise.all([
          fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } }),
          fetch(HOST_STATE, { headers: { accept: 'application/json' } }),
        ]).then(async ([configResp, stateResp]) => {
          if (!configResp.ok || !stateResp.ok) throw new Error('http');
          const config = await configResp.json();
          const data = await stateResp.json();
          if (!data || !data.state) throw new Error('sem estado');
          const zone = config && config.settings && isValidTimeZone(config.settings.timeZone)
            ? config.settings.timeZone
            : DEFAULT_TIME_ZONE;
          const { today, backup } = montarBackup(data.state, zone);
          const texto = JSON.stringify(backup, null, 2);
          const blob = new Blob([texto], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'flashcards-progresso-' + today + '.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setAviso('Backup baixado.');
        }).catch(() => {
          setAviso('Não consegui baixar o backup agora.');
        }).finally(() => setOcupado(''));
      };

      const exportarCartoes = () => {
        if (typeof fetch !== 'function') {
          setAviso('Este navegador não consegue falar com o servidor. A lista não pode ser montada.');
          return;
        }
        setOcupado('csv');
        setAviso('');
        Promise.all([
          fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } }),
          fetch(HOST_STATE, { headers: { accept: 'application/json' } }),
        ]).then(async ([configResp, stateResp]) => {
          if (!configResp.ok || !stateResp.ok) throw new Error('http');
          const config = await configResp.json();
          const data = await stateResp.json();
          if (!data || !data.state) throw new Error('sem estado');
          const zone = config && config.settings && isValidTimeZone(config.settings.timeZone)
            ? config.settings.timeZone
            : DEFAULT_TIME_ZONE;
          const hoje = todayISO(zone);
          const estado = migrateState(data.state);
          const cards = applyEdits(withTagOverrides(CARDS.concat(estado.cards || []), estado.tags), estado.edits);
          const texto = csvDeCartoes(cards, estado.progress, estado.ocultos);
          const blob = new Blob([texto], { type: 'text/csv;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'flashcards-cartoes-' + hoje + '.csv';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setAviso(plural(cards.length, 'cartão baixado', 'cartões baixados') + ' em CSV.');
        }).catch(() => {
          setAviso('Não consegui baixar a lista agora.');
        }).finally(() => setOcupado(''));
      };

      const importar = (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;
        setOcupado('importar');
        setAviso('');
        file.text().then(async (texto) => {
          const parsed = parseBackup(texto);
          if (!parsed.ok) {
            setAviso(parsed.error);
            return;
          }
          if (!window.confirm('Substituir os cartões e o progresso pelos do arquivo? Cartões criados depois do backup saem da lista.')) return;
          if (typeof fetch !== 'function') {
            setAviso('Este navegador não consegue falar com o servidor. O progresso não foi importado.');
            return;
          }
          let base = null;
          try {
            const response = await fetch(HOST_STATE, { headers: { accept: 'application/json' } });
            if (response.ok) {
              const data = await response.json();
              if (data && data.state) base = data.state;
            }
          } catch (e) {
            // sem leitura fresca, nao arrisca apagar cartao de outro aparelho
          }
          if (!base) {
            setAviso('Não consegui ler o progresso atual antes de importar. Nada mudou.');
            return;
          }
          const proximo = montarImportacao(base, parsed.state, new Date().toISOString());
          const response = await fetch(HOST_STATE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ state: proximo }),
          });
          if (!response.ok) throw new Error('http ' + response.status);
          setAviso('Progresso importado. Abra o painel para ver os cartões.');
        }).catch(() => {
          setAviso('Não consegui importar o arquivo. O progresso não mudou.');
        }).finally(() => setOcupado(''));
      };

      const travado = !loaded || salvando !== '';
      const botoesTravados = travado || ocupado !== '';
      const estiloBotao = {
        cursor: botoesTravados ? 'default' : 'pointer',
        opacity: botoesTravados ? 0.6 : 1,
        borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600,
        color: TEXTO, background: 'transparent', border: BORDA,
      };

      const linha = (campo, titulo, descricao) => h('div', {
        key: campo,
        style: { padding: '12px 0', borderBottom: BORDA },
      },
        h('label', { style: { display: 'flex', alignItems: 'center', gap: '10px', cursor: travado ? 'default' : 'pointer' } },
          h('input', {
            type: 'checkbox',
            checked: Boolean(ajustes[campo]),
            disabled: travado,
            onChange: () => salvar(campo, !ajustes[campo]),
            style: { width: '16px', height: '16px', accentColor: AZUL, cursor: travado ? 'default' : 'pointer' },
          }),
          h('span', { style: { fontSize: '14px', fontWeight: 600 } }, titulo)),
        h('div', { style: { ...estilos.muted, marginTop: '6px', marginLeft: '26px' } }, descricao));

      return h('div', { 'data-flashcards-config': '', style: { marginTop: '2px' } },
        h('div', { style: { fontSize: '15px', fontWeight: 600, marginBottom: '4px' } }, 'Configurações do plugin'),
        h('div', { style: estilos.muted }, 'Valem para o plugin inteiro e são gravadas na hora.'),
        !loaded
          ? h('div', { role: 'status', style: { ...estilos.muted, marginTop: '8px' } },
              'Lendo as configurações no servidor...')
          : null,
        linha('submitFromChats', 'Enviar dificuldades e resultados dos chats',
          ajustes.submitFromChats
            ? 'Ligado. Qualquer conversa nesta pasta pode enviar uma questão errada, um tema difícil ou o resultado de questões resolvidas fora do painel.'
            : 'Desligado. As conversas não enviam nada; o formulário do painel continua funcionando.'),
        linha('sourcesEnabled', 'Consultar só as fontes de estudo',
          ajustes.sourcesEnabled
            ? 'Nas conversas desta pasta, o agente só abre páginas dos domínios da lista do painel. O resto é bloqueado e aparece no registro de tentativas.'
            : 'Desligada: o agente pode abrir qualquer site. A lista do painel continua guardada.'),
        linha('allowSourceRequests', 'Permitir que o agente peça a liberação de um site',
          ajustes.allowSourceRequests
            ? 'Quando uma leitura legítima for bloqueada, o agente pode pedir o domínio pelo chat. O pedido aparece para você autorizar antes de entrar na lista.'
            : 'Só o painel libera domínios. O agente continua sem conseguir abrir sites fora da lista.'),
        h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, 'Pasta de estudos'),
          h('div', { style: { ...estilos.muted, marginTop: '4px' } },
            'As conversas abertas dentro desta pasta recebem as ferramentas de envio, a trava de fontes e ficam agrupadas nela na barra lateral. Os botões "Pedir ajuda", "Gerar variação inédita" e "Destravar no chat" também abrem a conversa nova dentro desta pasta. Conversas já abertas mantêm as ferramentas; a pasta nova vale para as próximas.'),
          h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
            h('input', {
              value: pasta,
              onChange: (event) => setPasta(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Enter') salvarPasta(); },
              placeholder: '/caminho/da/pasta/de/estudos',
              'aria-label': 'Pasta de estudos',
              disabled: travado,
              style: { ...estilos.entrada, width: 'auto', flex: '1 1 320px', minWidth: 200 },
            }),
            h('button', { type: 'button', disabled: botoesTravados, onClick: escolherPasta, style: estiloBotao },
              'Escolher pasta'),
            h('button', { type: 'button', disabled: botoesTravados, onClick: salvarPasta, style: estiloBotao },
              'Salvar pasta')),
          h('div', { style: { ...estilos.muted, marginTop: '6px' } },
            pasta.trim() === ''
              ? 'Sem pasta, nenhuma conversa recebe as ferramentas e as conversas geradas ficam em "Sem pasta". O painel continua funcionando.'
              : 'Deixe o campo vazio e salve para desligar as ferramentas nas próximas conversas.')),
        h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, 'Data da prova'),
          h('div', { style: { ...estilos.muted, marginTop: '4px' } },
            'Com a data, o painel mostra quantos dias faltam e o ritmo de revisões para zerar os pendentes até lá. Deixe vazio para esconder a contagem.'),
          h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
            h('input', {
              type: 'date',
              value: diaProva,
              onChange: (event) => setDiaProva(event.target.value),
              'aria-label': 'Data da prova',
              disabled: travado,
              style: { ...estilos.entrada, width: 'auto', flex: '0 0 auto' },
            }),
            h('button', { type: 'button', disabled: botoesTravados, onClick: salvarDataProva, style: estiloBotao },
              'Salvar data'))),
        h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, 'Nome do vestibular'),
          h('div', { style: { ...estilos.muted, marginTop: '4px' } },
            'Aparece no topo do painel. Deixe vazio para usar só "vestibular".'),
          h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
            h('input', {
              value: nome,
              onChange: (event) => setNome(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Enter') salvarNome(); },
              placeholder: 'Ex.: Fuvest',
              'aria-label': 'Nome do vestibular',
              disabled: travado,
              style: { ...estilos.entrada, width: 'auto', flex: '1 1 320px', minWidth: 200 },
            }),
            h('button', { type: 'button', disabled: botoesTravados, onClick: salvarNome, style: estiloBotao },
              'Salvar nome'))),
        h('div', { style: { marginTop: '16px', paddingTop: '12px', borderTop: BORDA } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, 'Backup do progresso'),
          h('div', { style: { ...estilos.muted, marginTop: '4px' } },
            'Exporta cartões, progresso, temas e constância em um arquivo JSON. Importar substitui os cartões e o progresso do arquivo.'),
          h('div', { style: { ...estilos.linha, marginTop: '10px' } },
            h('button', { type: 'button', disabled: botoesTravados, onClick: exportar, style: estiloBotao },
              ocupado === 'exportar' ? 'Preparando...' : 'Exportar progresso'),
            h('button', { type: 'button', disabled: botoesTravados, onClick: exportarCartoes, style: estiloBotao },
              ocupado === 'csv' ? 'Montando...' : 'Exportar cartões (CSV)'),
            h('button', {
              type: 'button',
              disabled: botoesTravados,
              onClick: () => { if (fileRef.current) fileRef.current.click(); },
              style: estiloBotao,
            }, ocupado === 'importar' ? 'Importando...' : 'Importar'),
            h('input', {
              ref: fileRef,
              type: 'file',
              accept: 'application/json,.json',
              onChange: importar,
              style: { display: 'none' },
            }))),
        aviso
          ? h('div', { role: 'status', 'aria-live': 'polite', style: { ...estilos.muted, marginTop: '10px' } }, aviso)
          : null,
        falhou
          ? h('button', { type: 'button', onClick: carregar, style: { ...estilos.link, marginTop: '8px' } }, 'Tentar de novo')
          : null,
      );
    }

    // Quando o host não responde, o progresso fica só no navegador. Isso
    // precisa ser visto, não só lido no rodapé: uma bateria no celular em
    // modo local não vai para o disco, nem para o backup, nem para o PC.
    function AvisoLocal(props) {
      const { saved, localSaveOk } = props;
      if (saved !== 'local') return null;
      return h('div', {
        role: 'alert',
        style: {
          marginTop: '10px',
          border: '1px solid #f59e0b',
          borderRadius: '10px',
          background: 'rgba(245,158,11,0.12)',
          padding: '10px 12px',
          fontSize: '13px',
          lineHeight: 1.45,
        },
      },
        h('div', { style: { fontWeight: 600, color: '#b45309', marginBottom: '4px' } },
          'O disco não respondeu: o progresso está só neste navegador.'),
        h('div', {},
          localSaveOk
            ? 'Nada está sendo gravado no computador nem no backup automático. O que for respondido aqui só chega ao outro aparelho quando o host voltar. Exporte o progresso se quiser uma cópia agora.'
            : 'Além disso, o navegador recusou guardar a cópia local. O que for respondido agora fica só na memória desta aba e se perde ao fechar. Exporte o progresso imediatamente.'));
    }

    function RevisaoPanel(props) {
      // O contexto do plugin entra como prop para os botões falarem com o chat
      // sem prender o componente a um serviço que pode não estar montado.
      const appCtx = props && props.ctx ? props.ctx : null;
      const [state, setState] = React.useState(loadState);
      const [revealed, setRevealed] = React.useState(false);
      const [hint, setHint] = React.useState(0);
      const [showAllThemes, setShowAllThemes] = React.useState(false);
      const [editingTheme, setEditingTheme] = React.useState('');
      const [themeDraft, setThemeDraft] = React.useState('');
      const [showForm, setShowForm] = React.useState(false);
      const [notice, setNotice] = React.useState('');
      const [draft, setDraft] = React.useState({ materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '', imagem: null });
      const [saved, setSaved] = React.useState('checking');
      const [mode, setMode] = React.useState(true);
      const [modeLoaded, setModeLoaded] = React.useState(false);
      const [dailyLimit, setDailyLimit] = React.useState(DAILY_LIMIT_DEFAULT);
      const [extraToday, setExtraToday] = React.useState(0);
      const [zone, setZone] = React.useState(DEFAULT_TIME_ZONE);
      const [workspaceRoot, setWorkspaceRoot] = React.useState('');
      const [resultado, setResultado] = React.useState(null);
      const [enviando, setEnviando] = React.useState('');
      const [busca, setBusca] = React.useState('');
      const [statusFiltro, setStatusFiltro] = React.useState('todos');
      const [materiaFiltro, setMateriaFiltro] = React.useState('');
      const [mesclando, setMesclando] = React.useState('');
      const [destinoMescla, setDestinoMescla] = React.useState('');
      const [detalheTema, setDetalheTema] = React.useState('');
      const [mostrarArquivados, setMostrarArquivados] = React.useState(false);
      const [editandoCartao, setEditandoCartao] = React.useState('');
      const [editDraft, setEditDraft] = React.useState(null);
      const [today, setToday] = React.useState(() => todayISO(DEFAULT_TIME_ZONE));
      const [katex, setKatex] = React.useState(null);
      const [enviandoImagem, setEnviandoImagem] = React.useState('');
      const [alvoImagem, setAlvoImagem] = React.useState('');
      const [simulado, setSimulado] = React.useState(null);
      const [caixaSimulado, setCaixaSimulado] = React.useState(false);
      const [simuladoQtd, setSimuladoQtd] = React.useState(10);
      const [simuladoSegundos, setSimuladoSegundos] = React.useState(150);
      // Filtros e modo do mini-simulado, e a janela da faixa de constância.
      // Ficam no fim da lista de estados por escolha de leitura: os índices do
      // teste de renderização acompanham o useState pela ordem.
      const [simuladoMateria, setSimuladoMateria] = React.useState('');
      const [simuladoArea, setSimuladoArea] = React.useState('');
      const [simuladoStatus, setSimuladoStatus] = React.useState('todos');
      const [treinoLivre, setTreinoLivre] = React.useState(false);
      const [faixaDias, setFaixaDias] = React.useState(CONSTANCIA_DIAS);
      const [localSaveOk, setLocalSaveOk] = React.useState(true);
      // Fontes de consulta. Ficam depois dos outros estados para os indices do
      // teste de renderizacao que acompanham a ordem do useState nao mudarem.
      const [sourcesEnabled, setSourcesEnabled] = React.useState(true);
      const [allowedDomains, setAllowedDomains] = React.useState([]);
      const [allowSourceRequests, setAllowSourceRequests] = React.useState(true);
      const [sourcesBlocked, setSourcesBlocked] = React.useState([]);
      const [domainDraft, setDomainDraft] = React.useState('');
      const [examName, setExamName] = React.useState('');
      // Lacunas do enunciado: escondidas até o botão do cartão. Fica no fim da
      // lista de estados pelo mesmo motivo dos filtros do simulado.
      const [lacunasVisiveis, setLacunasVisiveis] = React.useState(false);
      const [examDate, setExamDate] = React.useState('');
      // Perguntas futuras: o cartão puxado para hoje e a lista expandida.
      // Ficam no fim da lista de estados para os índices do teste de
      // renderização que acompanham a ordem do useState não mudarem.
      const [focoFuturo, setFocoFuturo] = React.useState('');
      const [mostrarTodasFuturas, setMostrarTodasFuturas] = React.useState(false);
      const stateRef = React.useRef(state);
      const hostRef = React.useRef({ ok: false, savedAt: '' });
      const pushRef = React.useRef({ running: false, dirty: false, blocked: false });
      const formRef = React.useRef(null);
      const imagemRef = React.useRef(null);
      const explicacaoRef = React.useRef(null);
      const raizRef = React.useRef(null);
      const simuladoRef = React.useRef(null);
      const adiantandoRef = React.useRef(false);

      // `cartoesTodos` inclui arquivados e serve ao drill-down; `cards` é a
      // lista que alimenta fila, temas e contadores.
      const cartoesTodos = React.useMemo(
        () => applyEdits(withTagOverrides(CARDS.concat(state.cards || []), state.tags), state.edits),
        [state.cards, state.tags, state.edits],
      );
      const cards = React.useMemo(
        () => cartoesTodos.filter((card) => !isHidden(state.ocultos, card.id)),
        [cartoesTodos, state.ocultos],
      );
      const cartoesPorTema = React.useMemo(() => {
        const map = new Map();
        for (const card of cartoesTodos) {
          const label = card.tag || defaultTag(card.materia, card.tema);
          const key = themeKey(label);
          if (!key) continue;
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(card);
        }
        return map;
      }, [cartoesTodos]);
      // A fila do dia respeita o teto: o que passa dele fica para os próximos
      // dias, em vez de virar uma parede de cartões.
      const limiteHoje = toLimit(dailyLimit) + extraToday;
      const todasVencidas = dueCards(state.progress, cards, today);
      const respondidasHoje = reviewsToday(state.progress, today);
      const due = queueForToday(state.progress, cards, state.themes, today, limiteHoje);
      const upcoming = upcomingList(state.progress, cards, today);
      // A pergunta puxada de "Perguntas futuras" aparece na hora, mesmo que
      // existam cartões mais atrasados na frente dela na fila.
      const foco = focoFuturo ? cards.find((card) => card.id === focoFuturo) || null : null;
      const current = (foco && isDue(state.progress[foco.id], today) ? foco : null) || due[0] || null;
      const temas = React.useMemo(
        () => themeRanking(state.themes, cards, state.progress, today),
        [state.themes, cards, state.progress, today],
      );
      const leeches = React.useMemo(
        () => cards
          .map((card) => ({ card, rec: normalizeRecord(state.progress[card.id]) }))
          .filter((item) => item.rec.streak >= LEECH_AT),
        [cards, state.progress],
      );
      // Variações ainda não respondidas e as que ficaram fora do teto de hoje.
      const variacoesPendentes = React.useMemo(
        () => cards
          .filter((card) => card.variacaoDe && normalizeRecord(state.progress[card.id]).answeredOn === null)
          .map((card) => ({ card, pai: cardPai(cards, card) })),
        [cards, state.progress],
      );
      const idsNaFila = new Set(due.map((card) => card.id));
      const variacoesForaDoTeto = variacoesPendentes.filter((item) => !idsNaFila.has(item.card.id)
        && todasVencidas.some((vencida) => vencida.id === item.card.id));
      const causasGerais = React.useMemo(() => {
        const total = emptyCausas();
        for (const row of temas) {
          for (const key of CAUSAS) total[key] += toCausas(row.causas)[key];
        }
        return total;
      }, [temas]);

      // ---------------- filtros da dashboard ----------------
      const materiasDisponiveis = React.useMemo(() => {
        const contagem = new Map();
        for (const row of temas) {
          for (const materia of row.materias || []) {
            contagem.set(materia, (contagem.get(materia) || 0) + 1);
          }
        }
        return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      }, [temas]);

      const temasEmpacotados = React.useMemo(() => {
        const chaves = new Set();
        for (const item of leeches) {
          chaves.add(themeKey(item.card.tag || defaultTag(item.card.materia, item.card.tema)));
        }
        return chaves;
      }, [leeches]);

      const buscaChave = normalizaBusca(busca);
      const temasFiltrados = React.useMemo(() => temas.filter((row) => {
        if (statusFiltro === 'atencao' && !(row.level <= 1 && row.misses > 0)) return false;
        if (statusFiltro === 'hoje' && row.due === 0) return false;
        if (statusFiltro === 'dominados' && row.level !== THEME_MAX) return false;
        if (statusFiltro === 'empacotados' && !temasEmpacotados.has(row.key)) return false;
        if (materiaFiltro !== '' && !(row.materias || []).includes(materiaFiltro)) return false;
        if (buscaChave !== '') {
          const doTema = cartoesPorTema.get(row.key) || [];
          const casa = normalizaBusca(row.label).includes(buscaChave)
            || (row.materias || []).some((materia) => normalizaBusca(materia).includes(buscaChave))
            || doTema.some((card) => normalizaBusca(card.pergunta).includes(buscaChave));
          if (!casa) return false;
        }
        return true;
      }), [temas, statusFiltro, materiaFiltro, buscaChave, temasEmpacotados, cartoesPorTema]);

      const diagnostico = React.useMemo(
        () => diagnosticoCompleto(state, today),
        [state, today],
      );
      const piorMateria = diagnostico.find((row) => row.taxa !== null) || null;

      // Matérias com cartão errado e as áreas que elas cobrem: são os chips do
      // mini-simulado, para o filtro nunca oferecer uma combinação vazia.
      const materiasComErro = React.useMemo(() => {
        const contagem = new Map();
        for (const card of cards) {
          if (normalizeRecord(state.progress[card.id]).misses <= 0) continue;
          const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
          contagem.set(materia, (contagem.get(materia) || 0) + 1);
        }
        return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      }, [cards, state.progress]);

      const areasComErro = React.useMemo(() => {
        const vistas = new Set();
        for (const [materia] of materiasComErro) {
          const area = areaDaMateria(materia);
          if (area !== '') vistas.add(area);
        }
        return Object.keys(AREAS).concat('Outras').filter((area) => vistas.has(area));
      }, [materiasComErro]);

      // Faixa de constância: volume de cartões revisados por dia e sequência.
      const faixaConstancia = React.useMemo(
        () => constancia(state.daily, today, { janela: faixaDias }),
        [state.daily, today, faixaDias],
      );

      // Retrato semanal do placar dos temas: só existe depois da primeira
      // resposta gravada nesta versão, então pode vir vazio.
      const evolucao = React.useMemo(
        () => evolucaoSemanal(state.semanas, today, state.themes),
        [state.semanas, today, state.themes],
      );

      const filtrosAtivos = statusFiltro !== 'todos' || materiaFiltro !== '' || busca !== '';
      const limparFiltros = () => {
        setStatusFiltro('todos');
        setMateriaFiltro('');
        setBusca('');
      };

      let hits = 0;
      let misses = 0;
      for (const card of cards) {
        const rec = normalizeRecord(state.progress[card.id]);
        hits += rec.hits;
        misses += rec.misses;
      }

      // O KaTeX e embarcado no plugin e carregado uma vez. Sem ele, o texto
      // com $ continua legivel, so nao vira formula.
      React.useEffect(() => {
        let vivo = true;
        carregarKatex().then((motor) => {
          if (vivo && motor) setKatex(motor);
        });
        return () => { vivo = false; };
      }, []);

      // Um segundo por vez enquanto a questao do simulado esta correndo.
      React.useEffect(() => {
        if (!simulado || simulado.fase !== 'pergunta') return undefined;
        const timer = setInterval(() => {
          setSimulado((atual) => ticSimulado(atual) || atual);
        }, 1000);
        return () => clearInterval(timer);
      }, [simulado ? simulado.fase : '', simulado ? simulado.indice : -1]);

      React.useEffect(() => {
        if (simulado && simulado.esgotado && simulado.fase === 'revelado') {
          setNotice('Tempo esgotado. Marque como foi ou pule.');
        }
      }, [simulado ? simulado.esgotado : false, simulado ? simulado.fase : '']);

      // A virada do dia depende do fuso configurado, nao do relogio do
      // navegador. O relogio roda a cada trinta segundos para o painel
      // aberto a noite toda nao ficar preso em ontem.
      React.useEffect(() => {
        const tick = () => setToday(todayISO(zone));
        tick();
        const timer = setInterval(tick, 30000);
        return () => clearInterval(timer);
      }, [zone]);

      // O extra de hoje vale só para o dia. Na virada, o teto volta ao normal.
      React.useEffect(() => {
        setExtraToday(0);
      }, [today]);

      // No celular o formulario nasce abaixo da dobra. Rolar ate ele evita
      // que a pessoa abra e nao veja nada mudar na tela.
      React.useEffect(() => {
        if (!showForm || !formRef.current) return;
        if (typeof formRef.current.scrollIntoView !== 'function') return;
        formRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, [showForm]);

      // A caixa do simulado nasce perto do botao, mas se o painel estiver
      // rolado ela pode ficar escondida. Rolar ate ela evita o "nao faz nada".
      React.useEffect(() => {
        if (!caixaSimulado || !simuladoRef.current) return;
        if (typeof simuladoRef.current.scrollIntoView !== 'function') return;
        simuladoRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, [caixaSimulado]);

      // O aviso do topo some sozinho, para nao virar texto fixo na tela.
      React.useEffect(() => {
        if (!notice) return undefined;
        const timer = setTimeout(() => setNotice(''), 6000);
        return () => clearTimeout(timer);
      }, [notice]);

      const applySettings = (data) => {
        if (!data || !data.settings) return;
        if (typeof data.settings.submitFromChats === 'boolean') setMode(data.settings.submitFromChats);
        if (isValidTimeZone(data.settings.timeZone)) setZone(data.settings.timeZone);
        const limite = Number(data.settings.dailyLimit);
        if (Number.isInteger(limite) && limite >= 1 && limite <= DAILY_LIMIT_MAX) setDailyLimit(limite);
        const pastas = Array.isArray(data.settings.workspaceRoots) ? data.settings.workspaceRoots : [];
        setWorkspaceRoot(typeof pastas[0] === 'string' ? pastas[0] : '');
        if (typeof data.settings.examName === 'string') setExamName(data.settings.examName);
        if (typeof data.settings.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.settings.examDate)) {
          setExamDate(data.settings.examDate);
        } else {
          setExamDate('');
        }
        if (typeof data.settings.sourcesEnabled === 'boolean') setSourcesEnabled(data.settings.sourcesEnabled);
        if (typeof data.settings.allowSourceRequests === 'boolean') setAllowSourceRequests(data.settings.allowSourceRequests);
        if (Array.isArray(data.settings.allowedDomains)) {
          setAllowedDomains(data.settings.allowedDomains.filter((item) => typeof item === 'string' && item.trim() !== ''));
        }
      };

      const refreshSettings = () => {
        if (typeof fetch !== 'function') return;
        fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then((data) => applySettings(data))
          .catch(() => {});
      };

      // Uma gravacao por vez. Cada envio leva o estado inteiro; o servidor
      // funde com o disco e devolve o resultado, que o painel adota. Se uma
      // resposta chegou enquanto a gravacao corria, uma segunda gravacao
      // leva o que faltou.
      const runPush = () => {
        if (typeof fetch !== 'function') {
          setSaved('local');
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
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ state: sent }),
        }).then(async (response) => {
          const body = await response.json().catch(() => null);
          if (!response.ok) {
            const erro = new Error('http ' + response.status);
            erro.info = pushErrorInfo(response, body);
            throw erro;
          }
          return body;
        }).then((data) => {
          hostRef.current.ok = true;
          if (data && typeof data.savedAt === 'string') hostRef.current.savedAt = data.savedAt;
          if (data && data.state) {
            const remote = migrateState(data.state);
            const currentState = stateRef.current;
            const merged = mergeStates(currentState, remote);
            const next = { ...merged, last: currentState.last, updatedAt: new Date().toISOString() };
            if (contentKey(next) !== contentKey(currentState)) {
              stateRef.current = next;
              setState(next);
              setLocalSaveOk(saveState(next));
            }
          }
          setSaved('disk');
          if (contentKey(diskPayload(stateRef.current)) !== contentKey(sent)) {
            pushRef.current.dirty = true;
          }
        }).catch((error) => {
          hostRef.current.ok = false;
          setSaved('local');
          if (error && error.info && error.info.tooLarge) {
            pushRef.current.blocked = true;
            pushRef.current.dirty = false;
            setNotice('O progresso passou do limite de 512 KB do servidor. O disco não recebeu esta gravação. Exporte o progresso e remova cartões ou imagens para voltar a salvar.');
          }
        }).finally(() => {
          pushRef.current.running = false;
          if (pushRef.current.dirty && !pushRef.current.blocked) {
            pushRef.current.dirty = false;
            runPush();
          }
        });
      };

      const commit = (next) => {
        pushRef.current.blocked = false;
        const stamped = { ...next, updatedAt: new Date().toISOString() };
        stateRef.current = stamped;
        setState(stamped);
        setLocalSaveOk(saveState(stamped, stamped.updatedAt));
        runPush();
      };

      // Carga inicial: sempre funde o que esta no navegador com o que esta no
      // disco, sem eleger um vencedor por carimbo de horario. O que existir
      // dos dois lados sobrevive.
      React.useEffect(() => {
        let alive = true;
        if (typeof fetch !== 'function') {
          setSaved('local');
          return undefined;
        }
        fetch(HOST_STATE, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then((data) => {
            if (!alive) return;
            hostRef.current.ok = true;
            setSaved('disk');
            if (!data || !data.state) {
              runPush();
              return;
            }
            const disk = migrateState(data.state);
            hostRef.current.savedAt = typeof data.state.savedAt === 'string' ? data.state.savedAt : '';
            const local = stateRef.current;
            const merged = mergeStates(local, disk);
            const next = { ...merged, last: local.last, updatedAt: new Date().toISOString() };
            if (contentKey(next) !== contentKey(local)) {
              stateRef.current = next;
              setState(next);
              setLocalSaveOk(saveState(next));
            }
            if (contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
              runPush();
            }
          })
          .catch(() => {
            if (!alive) return;
            hostRef.current.ok = false;
            setSaved('local');
          });
        return () => { alive = false; };
      }, []);

      // Le o modo e o fuso que o host guarda. Se o host nao responder, o
      // painel segue mostrando o padrao ligado e o fuso local.
      React.useEffect(() => {
        let alive = true;
        if (typeof fetch !== 'function') {
          setModeLoaded(true);
          return undefined;
        }
        fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then((data) => {
            if (!alive) return;
            applySettings(data);
            setModeLoaded(true);
          })
          .catch(() => {
            if (alive) setModeLoaded(true);
          });
        return () => { alive = false; };
      }, []);

      // As tentativas bloqueadas ficam no host, fora das preferencias: sao um
      // registro do que o agente tentou abrir, nao uma escolha do painel. O
      // painel rele a lista de tempos em tempos, para uma tentativa nova
      // aparecer sem recarregar a pagina.
      React.useEffect(() => {
        refreshSources();
        if (typeof setInterval !== 'function') return undefined;
        const timer = setInterval(refreshSources, 30000);
        return () => clearInterval(timer);
      }, []);

      // Outro aparelho pode responder enquanto este esta aberto. A cada dez
      // segundos, e ao voltar o foco, o painel busca o disco e funde. Uma
      // falha passageira nao desliga mais a sincronizacao: a proxima volta
      // tenta de novo.
      React.useEffect(() => {
        if (typeof fetch !== 'function' || typeof window === 'undefined') return undefined;
        let alive = true;
        let inFlight = false;
        const pull = () => {
          if (!alive || inFlight) return;
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          inFlight = true;
          fetch(HOST_STATE, { headers: { accept: 'application/json' } })
            .then((response) => {
              if (!response.ok) throw new Error('http ' + response.status);
              return response.json();
            })
            .then((data) => {
              if (!alive) return;
              hostRef.current.ok = true;
              setSaved('disk');
              if (!data || !data.state) return;
              const diskAt = typeof data.state.savedAt === 'string' ? data.state.savedAt : '';
              if (diskAt !== '' && diskAt === hostRef.current.savedAt) return;
              hostRef.current.savedAt = diskAt;
              const local = stateRef.current;
              const disk = migrateState(data.state);
              const localIds = new Set((local.cards || []).map((card) => card.id));
              const chegouDoChat = (disk.cards || []).some((card) => !localIds.has(card.id) && card.origem === 'chat');
              const temasAntes = themeContentKey(local.themes);
              const progressoAntes = contentKey({ version: 2, progress: local.progress, cards: [], deleted: [], themes: {} });
              const merged = mergeStates(local, disk);
              const next = { ...merged, last: local.last, updatedAt: new Date().toISOString() };
              if (contentKey(next) !== contentKey(local)) {
                stateRef.current = next;
                setState(next);
                setLocalSaveOk(saveState(next));
                const temaMudou = themeContentKey(next.themes) !== temasAntes;
                const progressoMudou = contentKey({ version: 2, progress: next.progress, cards: [], deleted: [], themes: {} }) !== progressoAntes;
                setNotice(chegouDoChat
                  ? 'Nova dificuldade enviada por uma conversa.'
                  : (temaMudou && !progressoMudou
                    ? 'Progresso de tema atualizado pelo chat.'
                    : 'Atualizado a partir de outro aparelho.'));
              }
              if (!pushRef.current.blocked
                && contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
                runPush();
              }
            })
            .catch(() => {
              if (!alive) return;
              hostRef.current.ok = false;
              setSaved('local');
            })
            .finally(() => { inFlight = false; });
        };
        const timer = setInterval(pull, 10000);
        const onWake = () => {
          pull();
          refreshSettings();
        };
        window.addEventListener('focus', onWake);
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onWake);
        return () => {
          alive = false;
          clearInterval(timer);
          window.removeEventListener('focus', onWake);
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onWake);
        };
      }, []);


      const currentId = current ? current.id : '';
      React.useEffect(() => {
        setRevealed(false);
        setHint(0);
        setLacunasVisiveis(false);
        if (explicacaoRef.current) explicacaoRef.current.value = '';
      }, [currentId]);

      // Se a pergunta em foco sair da lista, for arquivada ou deixar de estar
      // vencida (por uma resposta vinda de outro aparelho), o foco cai.
      React.useEffect(() => {
        if (!focoFuturo) return;
        const cartao = cards.find((card) => card.id === focoFuturo);
        if (!cartao || !isDue(state.progress[focoFuturo], today)) setFocoFuturo('');
      }, [focoFuturo, cards, state.progress, today]);

      const temaDoCartao = (card) => {
        const label = card ? (card.tag || defaultTag(card.materia, card.tema)) : '';
        return temas.find((row) => row.key === themeKey(label)) || null;
      };

      // Atalho para a pagina deste plugin no painel de Plugins do DSH, onde
      // ficam desinstalar e o interruptor. Quando o servico nao existe nesta
      // tela, o aviso diz o caminho manual pela barra lateral.
      const abrirConfiguracoes = () => {
        if (abrirConfiguracoesDoPlugin(appCtx)) return;
        setNotice('Não encontrei o painel de Plugins nesta instalação. Abra Plugins na barra lateral e escolha Flashcards.');
      };

      // Os botões abrem uma conversa com o texto já montado. A mensagem
      // aparece como mensagem da pessoa, então dá para conferir o que foi dito.
      // O "Pedir ajuda" parte do cartão em tela, mesmo antes da resposta.
      const iniciarChat = (tipo, cardAlvo) => {
        const alvo = cardAlvo || (resultado && resultado.card);
        if (!alvo || enviando !== '') return;
        const sessions = appCtx && typeof appCtx.get === 'function' ? appCtx.get('sessions') : null;
        const uiWorkspace = appCtx && typeof appCtx.get === 'function' ? appCtx.get('uiWorkspace') : null;
        const workspaces = appCtx && typeof appCtx.get === 'function' ? appCtx.get('workspaces') : null;
        const tema = temaDoCartao(alvo);
        const tag = alvo.tag || defaultTag(alvo.materia, alvo.tema);
        const texto = tipo === 'variacao'
          ? montarPromptVariacao({ card: alvo, tema })
          : tipo === 'ajuda'
            ? montarPromptAjuda({
              card: alvo,
              tema,
              erros: errosDoTema(cards, state.progress, tag, 3),
              explicacao: state.explicacoes ? state.explicacoes[alvo.id] : null,
            })
            : montarPromptDestravar({
              card: alvo,
              tema,
              motivo: resultado ? resultado.causa : '',
              erros: errosDoTema(cards, state.progress, tag, 3),
              explicacao: state.explicacoes ? state.explicacoes[alvo.id] : null,
            });
        setEnviando(tipo);
        setNotice(tipo === 'variacao'
          ? 'Abrindo uma conversa para gerar a variação...'
          : tipo === 'ajuda'
            ? 'Abrindo uma conversa para explicar a questão...'
            : 'Abrindo uma conversa para destravar a dúvida...');
        abrirConversa({ sessions, uiWorkspace, workspaces, cwd: workspaceRoot, texto })
          .then(() => setNotice(tipo === 'variacao'
            ? 'Conversa aberta. A variação entra no painel quando o agente registrar.'
            : tipo === 'ajuda'
              ? 'Conversa aberta para explicar a questão.'
              : 'Conversa aberta para destravar a dúvida.'))
          .catch((error) => setNotice('Não consegui abrir a conversa: '
            + (error && error.message ? error.message : 'erro desconhecido') + '.'))
          .finally(() => setEnviando(''));
      };

      const answer = (ok, causa) => {
        if (!current) return;
        const base = stateRef.current;
        const motivo = ok ? '' : normalizeCause(causa);
        const escrito = explicacaoRef.current ? explicacaoRef.current.value : '';
        const next = answerState(base, current, ok, today, new Date().toISOString(), motivo, escrito);
        if (explicacaoRef.current) explicacaoRef.current.value = '';
        commit(next);
        const rec = next.progress[current.id];
        setRevealed(false);
        setHint(0);
        setLacunasVisiveis(false);
        setFocoFuturo('');
        setResultado({ card: current, ok, causa: motivo, nextDue: rec.nextDue });
        const volta = ' Volta em ' + fmtDate(rec.nextDue, today) + '.';
        setNotice(ok
          ? 'Acertei.' + volta
          : (motivo ? 'Errei por ' + CAUSA_SHORT[motivo] + '.' + volta : 'Errei, sem motivo marcado.' + volta));
      };

      const snooze = () => {
        if (!current) return;
        commit(snoozeState(stateRef.current, current, today, new Date().toISOString()));
        setRevealed(false);
        setHint(0);
        setLacunasVisiveis(false);
        setFocoFuturo('');
        setNotice('Adiado para amanhã.');
      };

      const undo = () => {
        const base = stateRef.current;
        if (!base.last) return;
        const at = new Date().toISOString();
        const anterior = base.last.previous;
        const progress = { ...base.progress };
        // O carimbo novo é o que faz o desfazer vencer a fusão com o disco.
        progress[base.last.cardId] = anterior ? { ...anterior, at } : registroNeutro(at);
        const cartao = cartoesTodos.find((candidato) => candidato.id === base.last.cardId);
        const key = base.last.themeKey || (cartao ? themeKey(cartao.tag || defaultTag(cartao.materia, cartao.tema)) : '');
        commit({ ...base, progress, themes: undoTheme(base.last.themes, base.themes, key, at), last: null });
        setResultado(null);
        setNotice('Última resposta desfeita.');
      };

      const saveThemeName = (key) => {
        try {
          const next = renameThemeInState(stateRef.current, key, themeDraft, new Date().toISOString());
          commit(next);
          setEditingTheme('');
          setThemeDraft('');
          setNotice('Tema renomeado.');
        } catch (error) {
          const mensagem = error instanceof Error && /ja existe/.test(error.message)
            ? 'Já existe um tema com esse nome.'
            : (error instanceof Error && /informe a tag/.test(error.message)
              ? 'O nome do tema não pode ficar vazio.'
              : 'Não consegui renomear o tema.');
          setNotice(mensagem);
        }
      };

      const abrirEdicao = (card) => {
        if (!card) return;
        setEditandoCartao(card.id);
        setEditDraft({
          pergunta: card.pergunta || '',
          resposta: card.resposta || '',
          dica: cardDica(card),
          dica2: cardDica2(card),
          imagem: normalizeImage(card.imagem),
        });
      };

      const salvarEdicao = (cardId) => {
        if (!editDraft) return;
        const pergunta = editDraft.pergunta.trim();
        const resposta = editDraft.resposta.trim();
        if (pergunta === '' || resposta === '') {
          setNotice('Preencha a pergunta e a resolução do cartão.');
          return;
        }
        const base = stateRef.current;
        const edits = { ...normalizeEdits(base.edits) };
        edits[cardId] = {
          pergunta: pergunta.slice(0, EDIT_LIMITS.pergunta),
          resposta: resposta.slice(0, EDIT_LIMITS.resposta),
          dica: editDraft.dica.trim().slice(0, EDIT_LIMITS.dica),
          dica2: editDraft.dica2.trim().slice(0, EDIT_LIMITS.dica2),
          imagem: editDraft.imagem || null,
          at: new Date().toISOString(),
        };
        commit({ ...base, edits });
        setEditandoCartao('');
        setEditDraft(null);
        setNotice('Cartão editado. O progresso e a agenda continuam iguais.');
      };

      const escolherImagem = (alvo) => {
        setAlvoImagem(alvo);
        if (imagemRef.current) imagemRef.current.click();
      };

      const anexarImagem = (file, alvo) => {
        if (!file) return;
        const onde = alvo || alvoImagem;
        setEnviandoImagem(onde === 'edicao' ? 'edicao' : 'nova');
        comprimirImagem(file)
          .then((dados) => enviarImagem(dados))
          .then((imagem) => {
            if (onde === 'edicao') setEditDraft((atual) => (atual ? { ...atual, imagem } : atual));
            else setDraft((atual) => ({ ...atual, imagem }));
            setNotice('Imagem anexada.');
          })
          .catch((error) => setNotice('Não consegui anexar a imagem: '
            + (error && error.message ? error.message : 'erro desconhecido') + '.'))
          .finally(() => setEnviandoImagem(''));
      };

      const aoEscolherArquivo = (event) => {
        const arquivo = event && event.target && event.target.files ? event.target.files[0] : null;
        if (event && event.target) event.target.value = '';
        if (arquivo) anexarImagem(arquivo, alvoImagem);
      };

      const removerImagem = (alvo) => {
        if (alvo === 'edicao') setEditDraft((atual) => (atual ? { ...atual, imagem: null } : atual));
        else setDraft((atual) => ({ ...atual, imagem: null }));
      };

      const colarImagem = (event, alvo) => {
        const itens = event && event.clipboardData && event.clipboardData.items
          ? [...event.clipboardData.items]
          : [];
        const item = itens.find((candidato) => candidato.kind === 'file' && /^image\//.test(candidato.type));
        if (!item) return;
        const arquivo = item.getAsFile();
        if (!arquivo) return;
        event.preventDefault();
        anexarImagem(arquivo, alvo);
      };

      const arquivarCartao = (cardId, oculto) => {
        const base = stateRef.current;
        commit({ ...base, ocultos: setHidden(base.ocultos, cardId, oculto, new Date().toISOString()) });
        setNotice(oculto ? 'Cartão arquivado. Ele continua no histórico do tema.' : 'Cartão restaurado na fila.');
      };

      const revisarAgora = () => {
        setExtraToday(extraToday + EXTRA_STEP);
        setNotice('Mais ' + EXTRA_STEP + ' revisões liberadas para hoje.');
      };

      // Relê o disco e funde antes de adiantar, para não passar por cima de
      // uma resposta dada em outro aparelho.
      const lerBaseAtualizada = async () => {
        let base = stateRef.current;
        if (typeof fetch === 'function') {
          try {
            const response = await fetch(HOST_STATE, { headers: { accept: 'application/json' } });
            if (response.ok) {
              const data = await response.json();
              if (data && data.state) {
                const disco = migrateState(data.state);
                base = { ...mergeStates(base, disco), last: base.last, updatedAt: new Date().toISOString() };
              }
            }
          } catch (e) {
            // segue com a cópia local
          }
        }
        return base;
      };

      // Puxa uma revisão futura para hoje. Sem `cardId`, usa a próxima; com
      // `cardId`, usa exatamente a pergunta escolhida na lista. O registro
      // muda só em `nextDue` e `at`.
      const adiantarUma = async (cardId = '') => {
        if (adiantandoRef.current) return;
        adiantandoRef.current = true;
        try {
          const base = await lerBaseAtualizada();
          const pedido = typeof cardId === 'string' ? cardId : '';
          const alvo = alvoAdiantavel(
            upcomingList(base.progress, cards, today),
            base.progress,
            today,
            pedido,
            { permitirRespondidaHoje: pedido !== '' },
          );
          if (!alvo) {
            if (pedido !== '') {
              const atual = normalizeRecord(base.progress[pedido]);
              if (atual.answeredOn === today) {
                setNotice('Essa pergunta já foi respondida hoje em outro aparelho.');
              } else if (atual.nextDue && atual.nextDue <= today) {
                setFocoFuturo(pedido);
                setNotice('Essa pergunta já está na fila de hoje.');
              } else {
                setNotice('Essa pergunta não está mais disponível.');
              }
            } else {
              setNotice('Não há revisão futura para adiantar que não tenha sido respondida hoje.');
            }
            return;
          }
          const atual = normalizeRecord(base.progress[alvo.card.id]);
          if (!atual.nextDue || atual.nextDue <= today) {
            setFocoFuturo(alvo.card.id);
            setNotice('Esse cartão já está na fila de hoje.');
            return;
          }
          const respondidas = reviewsToday(base.progress, today);
          const precisaVaga = respondidas >= limiteHoje;
          // Sem vaga no teto do dia, o cartão puxado não apareceria. Libera o
          // que falta, como o botão de liberar mais faz. A função usa o valor
          // mais recente para dois cliques rápidos não descontarem a mesma vaga.
          setExtraToday((atualExtra) => {
            const limite = toLimit(dailyLimit) + atualExtra;
            const faltando = Math.max(0, respondidas - limite + 1);
            return faltando > 0 ? atualExtra + faltando : atualExtra;
          });
          const rec = adiantarRecord(atual, today, new Date().toISOString());
          commit({ ...base, progress: { ...base.progress, [alvo.card.id]: rec } });
          setResultado(null);
          setFocoFuturo(alvo.card.id);
          setRevealed(false);
          setHint(0);
          setLacunasVisiveis(false);
          if (explicacaoRef.current) explicacaoRef.current.value = '';
          setNotice('Puxado para hoje: ' + alvo.card.materia + ' · ' + alvo.card.numero + ' · '
            + (alvo.card.tag || alvo.card.tema) + '.'
            + (precisaVaga ? ' Vaga extra liberada no teto.' : ''));
        } finally {
          adiantandoRef.current = false;
        }
      };

      // Escolher matéria zera a área; escolher área só mantém a matéria se ela
      // pertencer à área. Assim nunca existe combinação impossível na tela.
      const escolherMateriaSimulado = (materia) => {
        setSimuladoMateria(materia);
        if (materia !== '') setSimuladoArea('');
      };

      const escolherAreaSimulado = (area) => {
        setSimuladoArea(area);
        if (area !== '' && simuladoMateria !== '' && areaDaMateria(simuladoMateria) !== area) {
          setSimuladoMateria('');
        }
      };

      const iniciarSimulado = () => {
        const lista = montarSimulado(cards, stateRef.current.progress, {
          quantidade: simuladoQtd,
          semente: Date.now(),
          materia: simuladoMateria,
          area: simuladoArea,
          status: simuladoStatus,
          themes: stateRef.current.themes,
        });
        if (lista.itens.length === 0) {
          setNotice(simuladoMateria === '' && simuladoArea === '' && simuladoStatus === 'todos'
            ? 'Ainda não há cartões com erro para montar o simulado.'
            : 'Nenhum cartão com erro nesse filtro.');
          return;
        }
        const duracao = Number(simuladoSegundos) || 150;
        setSimulado({
          itens: lista.itens,
          indice: 0,
          fase: 'pergunta',
          restante: duracao,
          duracao,
          esgotado: false,
          respostas: [],
          semente: lista.semente,
          filtros: lista.filtros,
          livre: treinoLivre,
        });
        setCaixaSimulado(false);
        setResultado(null);
        setLacunasVisiveis(false);
        if (raizRef.current && typeof raizRef.current.scrollTo === 'function') {
          raizRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
        setNotice(lista.itens.length < lista.pedido
          ? 'A bateria ficou com ' + lista.itens.length + ' questões: só há isso de erros acumulados.'
          : 'Simulado com ' + lista.itens.length + ' questões. Boa prova.');
      };

      const revelarSimulado = () => {
        setSimulado((atual) => (atual && atual.fase === 'pergunta'
          ? { ...atual, fase: 'revelado' }
          : atual));
      };

      const marcarSimulado = (ok, causa) => {
        const atual = simulado;
        if (!atual || atual.fase !== 'revelado') return;
        const cardId = atual.itens[atual.indice];
        const card = cards.find((candidato) => candidato.id === cardId) || null;
        const segundos = segundosUsados(atual);
        const motivo = ok ? '' : normalizeCause(causa);
        // No treino livre nada é gravado: a resposta fica só no resumo da
        // bateria, então agenda, sequência e nível do tema ficam intactos.
        if (card && !atual.livre) {
          commit(answerState(stateRef.current, card, ok, today, new Date().toISOString(), motivo));
        }
        setSimulado({
          ...atual,
          fase: 'marcado',
          respostas: atual.respostas.concat([{
            cardId,
            ok,
            causa: motivo,
            segundos,
            esgotado: !!atual.esgotado,
          }]),
        });
      };

      const pularSimulado = () => {
        const atual = simulado;
        if (!atual || atual.fase === 'marcado' || atual.fase === 'resumo') return;
        const cardId = atual.itens[atual.indice];
        setSimulado({
          ...atual,
          fase: 'marcado',
          respostas: atual.respostas.concat([{
            cardId,
            ok: null,
            causa: '',
            segundos: segundosUsados(atual),
            esgotado: !!atual.esgotado,
          }]),
        });
      };

      const proximaSimulado = () => {
        const atual = simulado;
        if (!atual) return;
        if (atual.indice + 1 >= atual.itens.length) {
          setSimulado({ ...atual, fase: 'resumo' });
          return;
        }
        setLacunasVisiveis(false);
        setSimulado({
          ...atual,
          indice: atual.indice + 1,
          fase: 'pergunta',
          restante: atual.duracao,
          esgotado: false,
        });
      };

      const fecharSimulado = () => {
        setSimulado(null);
        setNotice('Simulado encerrado.');
      };

      const salvarMescla = (fromKey, fromLabel) => {
        if (destinoMescla === '') {
          setNotice('Escolha o tema de destino.');
          return;
        }
        const destino = temas.find((row) => row.key === destinoMescla);
        const alvo = destino ? destino.label : 'o tema escolhido';
        const aviso = 'Juntar "' + fromLabel + '" em "' + alvo + '"?\n\n'
          + 'O nível vira a média ponderada, os acertos e os erros somam, e os cartões passam para o destino. '
          + 'O nome de origem desaparece.';
        if (typeof window !== 'undefined' && typeof window.confirm === 'function' && !window.confirm(aviso)) return;
        try {
          const next = mergeThemesInState(stateRef.current, fromKey, destinoMescla, new Date().toISOString());
          commit(next);
          setMesclando('');
          setDestinoMescla('');
          if (detalheTema === fromKey) setDetalheTema('');
          setNotice('Temas mesclados. O nível, os acertos e os erros foram somados.');
        } catch (error) {
          setNotice(error instanceof Error && /diferente/.test(error.message)
            ? 'Escolha um tema diferente para mesclar.'
            : 'Não consegui mesclar os temas.');
        }
      };

      const changeLimit = (value) => {
        const limite = Number(value);
        if (!Number.isInteger(limite) || limite < 1 || limite > DAILY_LIMIT_MAX) return;
        const anterior = dailyLimit;
        setDailyLimit(limite);
        setNotice('Teto de ' + limite + ' revisões por dia.');
        if (typeof fetch !== 'function') return;
        fetch(HOST_SETTINGS, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dailyLimit: limite }),
        }).then((response) => {
          if (!response.ok) throw new Error('http ' + response.status);
          return response.json();
        }).then((data) => {
          if (data && data.settings) applySettings(data);
        }).catch(() => {
          setDailyLimit(anterior);
          setNotice('Não consegui gravar o teto no servidor. O valor não mudou.');
        });
      };

      // Toda gravacao de fonte passa por aqui: o servidor valida e devolve a
      // lista de verdade, e o painel adota essa resposta em vez de guardar um
      // formato que o host recusou.
      const salvarAjuste = (patch, aoFalhar, aoConcluir) => {
        if (typeof fetch !== 'function') {
          if (aoFalhar) aoFalhar('o servidor não respondeu');
          return;
        }
        fetch(HOST_SETTINGS, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(patch),
        }).then((response) => response.json()
          .catch(() => null)
          .then((data) => {
            if (!response.ok) {
              const motivo = data && data.error && typeof data.error.message === 'string'
                ? data.error.message
                : 'http ' + response.status;
              throw new Error(motivo);
            }
            return data;
          })).then((data) => {
          if (data && data.settings) applySettings(data);
          if (aoConcluir) aoConcluir();
        }).catch((error) => {
          if (aoFalhar) aoFalhar(error && error.message ? error.message : '');
        });
      };

      const refreshSources = () => {
        if (typeof fetch !== 'function') return;
        fetch(HOST_SOURCES, { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then((data) => {
            const lista = data && Array.isArray(data.blocked) ? data.blocked : [];
            setSourcesBlocked(lista.filter((item) => item && typeof item.host === 'string'));
          })
          .catch(() => {});
      };

      const addDomain = () => {
        const texto = domainDraft.trim();
        if (texto === '') {
          setNotice('Digite um domínio para adicionar.');
          return;
        }
        salvarAjuste({ allowedDomains: [...allowedDomains, texto] }, (motivo) => {
          setNotice('Domínio recusado.' + (motivo ? ' ' + motivo : ''));
        }, () => {
          setDomainDraft('');
          setNotice('Domínio adicionado às fontes de consulta.');
        });
      };

      const removeDomain = (domain) => {
        const proxima = allowedDomains.filter((item) => item !== domain);
        salvarAjuste({ allowedDomains: proxima }, (motivo) => {
          setNotice('Não consegui remover o domínio.' + (motivo ? ' ' + motivo : ''));
        }, () => setNotice('Domínio removido das fontes de consulta.'));
      };

      // Liberar uma tentativa bloqueada usa a mesma gravacao da lista; a rota
      // de tentativas esconde o host assim que ele entra na lista.
      const allowBlockedHost = (host) => {
        const proxima = allowedDomains.includes(host) ? allowedDomains : [...allowedDomains, host];
        salvarAjuste({ allowedDomains: proxima }, (motivo) => {
          setNotice('Não consegui liberar o domínio.' + (motivo ? ' ' + motivo : ''));
        }, () => {
          setNotice('Domínio ' + host + ' liberado.');
          refreshSources();
        });
      };

      const clearBlockedList = () => {
        if (typeof fetch !== 'function') return;
        fetch(HOST_SOURCES + '/clear', { method: 'POST' })
          .then((response) => {
            if (!response.ok) throw new Error('http ' + response.status);
            return response.json();
          })
          .then(() => {
            setSourcesBlocked([]);
            setNotice('Lista de tentativas bloqueadas limpa.');
          })
          .catch(() => setNotice('Não consegui limpar a lista de tentativas.'));
      };

      // Sugestão para cartão empacotado: abre o formulário com a matéria e a
      // tag já preenchidas, para a pessoa escrever uma pergunta menor.
      const startSmallCard = (card) => {
        if (!card) return;
        const tag = card.tag || defaultTag(card.materia, card.tema);
        setDraft({ materia: card.materia, tema: card.tema, tag, pergunta: '', resposta: '', dica: '', dica2: '', imagem: null });
        setShowForm(true);
        setNotice('Escreva uma pergunta menor sobre o mesmo tema.');
      };

      const addCard = () => {
        const pergunta = draft.pergunta.trim();
        const resposta = draft.resposta.trim();
        if (!pergunta || !resposta) {
          setNotice('Preencha a pergunta e a resposta da dificuldade nova.');
          return;
        }
        const base = stateRef.current;
        const materia = draft.materia.trim() || 'Geral';
        const tema = draft.tema.trim() || 'Sem tema';
        const at = new Date().toISOString();
        const tag = normalizeTag(draft.tag) || defaultTag(materia, tema);
        const card = {
          id: newId(),
          numero: nextNumero(base.cards, 'Extra'),
          materia,
          tema,
          tag,
          pergunta,
          resposta,
          dica: draft.dica.trim(),
          dica2: draft.dica2.trim(),
          imagem: draft.imagem || null,
          tipo: 'outro',
          referencia: '',
          origem: 'manual',
          at,
        };
        commit({
          ...base,
          cards: base.cards.concat(card),
          themes: applyThemeResult(base.themes, { tag, acertos: 0, erros: 0, at }),
        });
        setDraft({ materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '', imagem: null });
        setShowForm(false);
        setNotice('Dificuldade incluída. Ela já está na fila de hoje.');
      };

      const removeCard = (id) => {
        if (!window.confirm('Remover esta dificuldade e o progresso dela?')) return;
        const base = stateRef.current;
        const progress = { ...base.progress };
        delete progress[id];
        commit({
          ...base,
          cards: base.cards.filter((card) => card.id !== id),
          deleted: (base.deleted || []).concat({ id, at: new Date().toISOString() }),
          progress,
          last: base.last && base.last.cardId === id ? null : base.last,
        });
        setNotice('Dificuldade removida.');
      };

      const pendentes = todasVencidas.length;
      const naFila = due.length;
      const feitasHoje = respondidasHoje;

      // Rumo à prova. A carga dos próximos sete dias conta os vencimentos já
      // gravados; o dia de hoje soma o que está atrasado.
      const quedaProva = (() => {
        const faltam = diasEntre(today, examDate);
        if (examDate === '' || faltam === null) return null;
        const carga = [];
        for (let i = 0; i < 7; i += 1) {
          const dia = addDays(today, i);
          let total = 0;
          for (const card of cards) {
            const rec = normalizeRecord(state.progress[card.id]);
            if (!rec.nextDue) continue;
            if (i === 0 ? rec.nextDue <= dia : rec.nextDue === dia) total += 1;
          }
          carga.push({ dia, count: total });
        }
        const ritmo = faltam > 0 && pendentes > 0 ? Math.ceil(pendentes / faltam) : null;
        return { faltam, carga, pendentes, ritmo, hoje: today };
      })();

      const cabecalho = Cabecalho({
        today, pendentes, naFila, feitasHoje, limiteHoje, simulado,
        saved, localSaveOk, cartoes: cards.length, hits, misses,
        onOpenSettings: abrirConfiguracoes, examName, examDate,
      });

      const aviso = h('div', {
        role: 'status',
        'aria-live': 'polite',
        style: { ...estilos.muted, minHeight: '18px', marginTop: '8px' },
      }, notice);

      const avisoLocal = AvisoLocal({ saved, localSaveOk });

      const faixa = Constancia({ faixaConstancia, faixaDias, setFaixaDias, today, evolucao });

      const modo = Modo({ mode, modeLoaded, dailyLimit, changeLimit });

      const fontes = Fontes({
        enabled: sourcesEnabled, loaded: modeLoaded,
        domains: allowedDomains,
        allowRequests: allowSourceRequests,
        draft: domainDraft, setDraft: setDomainDraft,
        addDomain, removeDomain,
        blocked: sourcesBlocked, allowBlockedHost,
        refreshSources, clearBlocked: clearBlockedList,
      });

      const corpo = FilaDoDia({
        current, pendentes, feitasHoje, limiteHoje, upcoming, today,
        extraToday, setExtraToday, setNotice, adiantarUma, setCaixaSimulado,
        progress: state.progress, cards, katex, hint, setHint, revealed,
        setRevealed, answer, snooze, startSmallCard,
        explicacoes: state.explicacoes, explicacaoRef, zone,
        lacunasVisiveis, setLacunasVisiveis, enviando,
        aoPedirAjuda: () => iniciarChat('ajuda', current),
      });

      // Bloco do resultado: fica na tela depois da resposta, porque é o momento
      // de gerar a variação e de destravar a dúvida no chat.
      const blocoResultado = BlocoResultado({
        resultado, cards, progress: state.progress, enviando, today,
        aoRevisarVariacao: () => {
          setResultado(null);
          setExtraToday(extraToday + EXTRA_STEP);
          setNotice('Mais ' + EXTRA_STEP + ' revisões liberadas para hoje.');
        },
        aoGerarVariacao: () => iniciarChat('variacao'),
        aoDestravar: () => iniciarChat('destravar'),
        aoFechar: () => setResultado(null),
      });

      const blocoVariacoes = variacoesForaDoTeto.length > 0
        ? h('details', { open: true, style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
              'Variações prontas (' + variacoesForaDoTeto.length + ')'),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              'Testam o conceito com outro enunciado e ficaram fora do teto de hoje.'),
            variacoesForaDoTeto.map((item) => h('div', {
              key: item.card.id,
              style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
            },
              h('div', { style: { fontSize: '13px' } },
                item.card.numero + ' · ' + (item.card.tag || item.card.tema),
                h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                  'de ' + (item.pai ? item.pai.numero : 'cartão removido'))),
              botaoClaro('Revisar agora', () => {
                setExtraToday(extraToday + EXTRA_STEP);
                setNotice('Mais ' + EXTRA_STEP + ' revisões liberadas para hoje.');
              }))))
        : null;

      const futurasVisiveis = mostrarTodasFuturas ? upcoming : upcoming.slice(0, 24);
      const proximas = upcoming.length
        ? h('details', { style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
              'Perguntas futuras (' + upcoming.length + ')'),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              'Estas ainda não venceram. "Responder agora" puxa a pergunta para a fila de hoje, inclusive as já respondidas hoje.'),
            futurasVisiveis.map((item) => {
              const rec = normalizeRecord(state.progress[item.card.id]);
              const respondidaHoje = rec.answeredOn === today;
              const dias = diasEntre(today, item.nextDue);
              const quando = Number.isFinite(dias) && dias > 0
                ? fmtDate(item.nextDue, today) + ' (em ' + plural(dias, 'dia', 'dias') + ')'
                : fmtDate(item.nextDue, today);
              return h('div', {
                key: item.card.id,
                style: {
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  gap: '10px', padding: '8px 0', borderBottom: BORDA, flexWrap: 'wrap',
                },
              },
                h('div', { style: { fontSize: '13px' } },
                  quando + ' · ' + item.card.materia + ' · ' + item.card.numero + ' '
                  + (item.card.tag || item.card.tema)),
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                  respondidaHoje
                    ? h('span', { style: { ...estilos.muted, fontSize: '12px' } }, 'respondida hoje')
                    : null,
                  botaoClaro('Responder agora', () => adiantarUma(item.card.id))));
            }),
            upcoming.length > 24
              ? h('div', { style: { marginTop: '8px' } },
                  botaoClaro(
                    mostrarTodasFuturas ? 'Mostrar menos' : 'Ver todas (' + upcoming.length + ')',
                    () => setMostrarTodasFuturas(!mostrarTodasFuturas),
                  ))
              : null)
        : null;

      // ---------------- mini-simulado na tela ----------------
      const simuladoView = Simulado({
        simulado, cards, caixaSimulado, setCaixaSimulado, simuladoRef, treinoLivre,
        setTreinoLivre, simuladoArea, escolherAreaSimulado, simuladoMateria,
        escolherMateriaSimulado, simuladoStatus, setSimuladoStatus, simuladoQtd,
        setSimuladoQtd, simuladoSegundos, setSimuladoSegundos, areasComErro,
        materiasComErro, iniciarSimulado, fecharSimulado, katex,
        revelarSimulado, pularSimulado, proximaSimulado, marcarSimulado,
        lacunasVisiveis, setLacunasVisiveis,
      });

      const blocoEmpacados = leeches.length
        ? h('details', { open: true, style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#b45309' } },
              'Precisam de reescrita (' + leeches.length + ')'),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              'Estes cartões erraram ' + LEECH_AT + ' vezes seguidas ou mais. Divida a pergunta em partes menores, ou revise o conceito base antes de tentar de novo.'),
            leeches.map((item) => {
              const dominante = dominantCause(item.rec);
              return h('div', {
                key: item.card.id,
                style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
              },
                h('div', { style: { fontSize: '13px' } },
                  item.card.materia + ' · ' + item.card.numero + ' ' + (item.card.tag || item.card.tema),
                  h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                    item.rec.streak + (item.rec.streak === 1 ? ' erro seguido' : ' erros seguidos')
                    + (dominante ? ' · ' + CAUSA_SHORT[dominante] : ''))),
                h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                  botaoClaro('criar menor', () => startSmallCard(item.card)),
                  botaoClaro('remover', () => removeCard(item.card.id))));
            }))
        : null;

      const ferramentas = Ferramentas({
        caixaSimulado, setCaixaSimulado, showForm, setShowForm,
        imagemRef, aoEscolherArquivo, last: state.last, undo,
      });

      const formulario = Formulario({
        showForm, formRef, draft, setDraft, enviandoImagem, escolherImagem,
        removerImagem, colarImagem, addCard, setShowForm,
      });

      const meus = MeusCartoes({ cards: state.cards, progress: state.progress, removeCard });

      const blocoTemas = DashboardTemas({
        temas, temasFiltrados, showAllThemes, setShowAllThemes, causasGerais,
        diagnostico, piorMateria, materiasDisponiveis, cartoesPorTema, ocultos: state.ocultos,
        progress: state.progress, current, today, statusFiltro, setStatusFiltro, materiaFiltro,
        setMateriaFiltro, busca, setBusca, filtrosAtivos, limparFiltros,
        editingTheme, setEditingTheme, themeDraft, setThemeDraft, saveThemeName,
        detalheTema, setDetalheTema, mesclando, setMesclando, destinoMescla,
        setDestinoMescla, salvarMescla, mostrarArquivados, setMostrarArquivados,
        editandoCartao, editDraft, setEditDraft, salvarEdicao, abrirEdicao,
        arquivarCartao, revisarAgora, enviandoImagem, escolherImagem,
        removerImagem, colarImagem, evolucao,
      });

      return h('div', { ref: raizRef, 'data-flashcards-panel': '', style: estilos.raiz },
        h('style', null, FOCO_CSS),
        cabecalho,
        avisoLocal,
        aviso,
        faixa,
        simulado ? null : blocoResultado,
        simulado ? simuladoView.bloco : corpo,
        simulado ? null : proximas,
        simulado || !quedaProva ? null : RumoProva(quedaProva),
        modo,
        fontes,
        blocoVariacoes,
        blocoEmpacados,
        blocoTemas,
        ferramentas,
        simuladoView.caixa,
        formulario,
        meus);
    }

    const plugin = {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: 'Flashcards',
        }, RevisaoIcon));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, (props) => h(RevisaoPanel, { ...(props || {}), ctx })));
        // A pagina deste bundle no painel de Plugins ganha a secao de
        // configuracoes. A chave e o nome do pacote, que e o que a pagina
        // usa para decidir se mostra a secao.
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: PACKAGE_NAME,
        }, (props) => h(ConfiguracoesDoPlugin, { ...(props || {}), ctx })));
      },
    };

    Object.defineProperty(plugin, '__test', {
      enumerable: false,
      value: {
        CARDS,
        BASE_IDS,
        VERSION,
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
        toLimit,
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
      },
    });

    return plugin;
  },
});
