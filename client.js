window.__ModuleLoader__.load({
  id: '@local/dsh-flashcards',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives/client') || {};
    const {
      Button,
      Tooltip,
      Switch,
      Checkbox,
      Input,
      Menu,
      SegmentedTabs,
      Modal,
      Pill,
      Tag,
      SettingsValueField,
      IconSettingsOutlineRegular,
    } = primitives;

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
    const VERSION = '2.4.2';
    // Escada do acerto. Quem acerta sobe um degrau e volta no intervalo daquele
    // degrau, com um desvio pequeno e deterministico. O primeiro acerto cai em
    // 3 ou 4 dias, que e o que separa o acerto do erro.
    const INTERVALS = [3, 6, 12, 24, 45];
    const MAX_STAGE = INTERVALS.length - 1;
    const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';
    const CAUSAS = ['conceito', 'conta', 'leitura'];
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
    // Dicionarios do plugin. O namespace recebe as quatro locales do DSH
    // (en, pt, es, zh) e todo texto visivel da interface sai daqui.
    const NS = 'dshFlashcards';
    const LOCALE_IDS = ['en', 'pt', 'es', 'zh'];
    const en = {
      panelTitle: 'Flashcards',
      openSettings: 'Open plugin settings',
      settingsUnavailable: "I couldn't find the Plugins page in this installation. Open Plugins in the sidebar and choose Flashcards.",
      examReview: 'Entrance-exam mistake review',
      examInDays: '{days} until the exam',
      examToday: 'the exam is today',
      examPassed: 'the exam was {days} ago',
      dayOne: 'day',
      dayMany: 'days',
      savedDisk: 'saved to disk',
      savedBrowser: 'saved in the browser',
      savedSession: 'this session only',
      savedChecking: 'checking where to save',
      savedTitleDisk: 'Progress is stored in a file on this computer and survives clearing the browser.',
      savedTitleBrowser: 'Progress is in the browser. Clearing site data erases it. Use Export progress to keep a copy.',
      savedTitleSession: "The browser refused the local copy and the disk did not answer. Progress from this session is lost when the tab closes. Use Export progress now.",
      versionLabel: 'v{version}',
      simRunning: 'practice test in progress · {current} of {total}',
      simFinishedSuffix: ' · completed',
      summaryFinished: 'finished for today',
      reviewedOne: '{count} reviewed',
      reviewedMany: '{count} reviewed',
      summaryQueue: '{inQueue} of {pending} due today · limit {limit}',
      doneOne: '{count} done',
      doneMany: '{count} done',
      summaryCap: 'daily limit of {limit} reached · {pending} for the coming days',
      cardOne: '{count} card',
      cardMany: '{count} cards',
      hitOne: '{count} correct',
      hitMany: '{count} correct',
      missOne: '{count} mistake',
      missMany: '{count} mistakes',
      wordCardOne: 'card',
      wordCardMany: 'cards',
      wordHitOne: 'correct',
      wordHitMany: 'correct',
      wordMissOne: 'mistake',
      wordMissMany: 'mistakes',
      sequenceDaysOne: '{count}-day streak',
      sequenceDaysMany: '{count}-day streak',
      noSequence: 'no active streak',
      reviewOne: '{count} review',
      reviewMany: '{count} reviews',
      constanciaAria: 'Last {days} days: {reviews}, {sequence}.',
      constanciaTitle: 'Consistency · {reviews} in {days} days',
      constanciaWindowTitle: 'Show the last {days} days',
      constanciaNoHistory: 'Marks start with the first review in this version.',
      constanciaDayTitle: '{date}: {reviews}',
      evolutionWeek: 'This week: +{hits} {hitWord}, +{misses} {missWord}',
      evolutionLastWeek: ' · last week: +{hits} and +{misses}',
      rumoTitleDays: 'Toward the exam · {days} left',
      rumoTitleToday: 'Toward the exam · today',
      rumoTitlePassed: 'Toward the exam · the exam was {days} ago',
      rumoNoPending: 'No cards pending. You can use the day for an early review or a practice test.',
      rumoPendingOne: '{count} card pending',
      rumoPendingMany: '{count} cards pending',
      rumoPace: ' · pace of {rate} per day to clear them by then',
      rumoLoadTitle: 'Load for the next 7 days',
      rumoLoadAria: 'Load for the next seven days: {list}.',
      dayCardsTitle: '{date}: {count} {cardWord}',
      rumoNone: 'No reviews scheduled for the next seven days.',
      resultCorrect: 'Correct. Comes back on {date}.',
      resultWrongCause: 'Missed it: {cause}. Comes back on {date}.',
      resultWrong: 'Missed it. Comes back on {date}.',
      noticeWrongNoCause: 'Missed it, no reason marked. Comes back on {date}.',
      resultPendingVariation: 'A pending variation already exists: {number}.',
      btnReviewVariationNow: 'Review the variation now',
      btnGenerateVariation: 'Generate a new variation',
      btnOpeningConversation: 'Opening conversation...',
      btnUnlockChat: 'Unlock in chat',
      btnClose: 'Close',
      btnCancel: 'Cancel',
      btnRetry: 'Try again',
      causeConceptLabel: 'Gap',
      causeCountLabel: 'Arithmetic',
      causeReadingLabel: 'Wording',
      causeConceptTitle: "Knowledge gap: I didn't know the concept",
      causeCountTitle: 'Arithmetic or lapse: I knew it but got the math wrong',
      causeReadingTitle: 'Wording: I misunderstood what was asked',
      causeConceptShort: 'gap',
      causeCountShort: 'arithmetic',
      causeReadingShort: 'reading',
      causeConceptPlural: 'gaps',
      causeCountPlural: 'arithmetic errors',
      causeReadingPlural: 'reading errors',
      levelAria: 'Level {level} of {max}',
      sealMastered: 'mastered',
      sealAttention: 'needs attention',
      sealNoCard: 'no cards',
      cardArchivedSuffix: ' · archived',
      cardInQueueSuffix: " · in today's queue",
      btnEdit: 'edit',
      btnRestore: 'restore',
      btnArchive: 'archive',
      btnReviewNow: 'review now',
      btnReviewNowCaps: 'Review now',
      nextReview: 'returns {date}',
      noReview: 'no review scheduled',
      streakSuffix: ' · {count} misses in a row',
      formLabelStatement: 'Full question',
      formPlaceholderStatement: "Situation, data and what is asked. Whoever opens the card later won't have the exam at hand.",
      formLabelResolution: 'The solution to check',
      formPlaceholderResolution: 'The path and the answer.',
      formLabelHint: 'Hint (optional)',
      formPlaceholderHint: 'A short hint, without the answer.',
      formLabelHint2: 'Hint 2 (optional)',
      formPlaceholderHint2: 'The first step or the formula.',
      formLabelSubject: 'Subject',
      formPlaceholderSubject: 'e.g. Mathematics',
      formLabelTopic: 'Topic',
      formPlaceholderTopic: 'e.g. Percentages',
      formLabelTag: 'Topic tag',
      formPlaceholderTag: 'e.g. Organic chemistry - covalent bonds',
      formTitleNew: 'New difficulty',
      btnSaveDifficulty: 'Save difficulty',
      btnSaveEdit: 'Save edit',
      imageOptional: 'Image (optional)',
      imageRemove: 'Remove image',
      imageChoose: 'Choose image',
      imageSending: 'Uploading...',
      imagePasteHint: 'or paste an image into the form',
      imageMissing: "This card's image is missing from disk.",
      imageAltFallback: 'Card image',
      ariaNewThemeName: 'New topic name',
      btnSaveThemeName: 'Save name',
      btnCloseCards: 'close cards',
      btnCardsCount: 'cards ({count})',
      btnEditThemeName: 'rename topic',
      btnMerge: 'merge',
      mergeInto: 'merge into',
      mergeTargetAria: 'Destination topic',
      chooseTheme: 'choose a topic',
      btnMergeAction: 'Merge',
      searchOptions: 'Search options',
      noMatches: 'No options found',
      clearSearch: 'Clear search',
      levelOf: '{level} of {max}',
      dueToday: '{count} due today',
      motivos: 'reasons: {list}',
      lastWeekLine: 'last week: +{hits} correct, +{misses} mistakes',
      themeEmpty: 'This topic has no cards yet.',
      activeOne: '{count} active',
      activeMany: '{count} active',
      archivedOne: '{count} archived',
      archivedMany: '{count} archived',
      btnHideArchived: 'Hide archived',
      btnShowArchived: 'Show archived ({count})',
      themesSummaryEmpty: 'no topics yet',
      themesSummaryNoAttention: 'none needs attention',
      themesSummaryAttention: '{count} needing attention',
      worstMateriaSuffix: ' · worst: {materia} {percent}%',
      diagnosisTitle: 'Diagnosis by subject',
      diagnosisFilterTitle: 'Filter topics for {materia}',
      noData: 'no data',
      filterAll: 'All',
      filterAttention: 'Needs attention',
      filterDueToday: 'Due today',
      filterMastered: 'Mastered',
      filterEmpacotados: 'Stuck',
      filterAllSubjects: 'All subjects',
      searchPlaceholder: 'Search topic, subject or question',
      searchAria: 'Search topic',
      btnClearSearch: 'Clear search',
      themesCount: '{shown} of {total} topics',
      activeFiltersSuffix: ' · filters active',
      themesDetails: 'Topics ({count}) · {summary}',
      causesSummary: "Error reasons: {list}. Includes the diagnosis of questions registered from chat.",
      themesEmpty: "Each question's tag appears here after its first review or a result reported to the agent.",
      noFilteredThemes: 'No topics match these filters.',
      btnClearFilters: 'Clear filters',
      btnShowLessThemes: 'Show fewer topics',
      btnShowAllThemes: 'Show all topics ({count})',
      dailyCapTitle: 'Daily limit reached.',
      dailyCapBodyOne: 'You did {done} reviews today and the limit is {limit}. {pending} overdue card stays for the coming days.',
      dailyCapBodyMany: 'You did {done} reviews today and the limit is {limit}. {pending} overdue cards stay for the coming days.',
      dailyCapNote: 'The overflow is not rescheduled: it stays overdue and enters tomorrow, before new cards.',
      btnReleaseMore: 'Release {step} more today',
      noticeMoreReviews: '{step} more reviews released for today.',
      allDoneTitle: 'All caught up for today.',
      nextReviewLine: 'Next review: {date}, {materia} · {tema}',
      noReviewScheduled: 'No review scheduled.',
      allDoneHint: "You can pull the next review to today or practice with the mini test, without scrolling to the footer.",
      btnAdvanceOne: 'Pull 1 review forward',
      btnOpenMiniTest: 'Open mini test',
      hintLabel1: 'Hint 1',
      hintLabelSingle: 'Hint',
      hintLabel2: 'Hint 2, closer to the first step',
      hintLabel2Single: 'Hint, closer to the first step',
      btnShowHintsPlural: 'Show hints',
      btnShowHintsSingle: 'Show hint',
      leechWarnTitle: 'Stuck card: {count} misses in a row',
      leechWarnBody: 'Maybe the question asks too much at once. Split it into smaller questions, or review the base concept before trying again.',
      btnCreateSmallCard: 'Create a smaller card',
      lastTimeWrote: 'Last time you wrote',
      explanationLabel: 'How I solved it (optional, shown on the next review)',
      explanationPlaceholder: 'One sentence about the path you took, or where you got stuck.',
      btnCorrect: 'Got it right',
      btnAskHelp: 'Ask for help',
      btnSnooze: 'Snooze to tomorrow',
      wrongFor: 'Missed because:',
      btnShowAnswer: 'Show answer',
      btnShowGapOne: 'Show gap',
      btnShowGapMany: 'Show gaps',
      chatBadge: ' · sent from chat',
      originalCauseSuffix: ' · original reason: {cause}',
      variationOf: ' · variation of {number}',
      variationsListPrefix: 'variations of this card: ',
      variationPendingSuffix: ' (pending)',
      variationAnsweredSuffix: ' (answered)',
      writeOnPaper: 'Write it on paper: ',
      btnNewDifficulty: 'Add difficulty',
      btnCloseForm: 'Close form',
      btnMiniTest: 'Mini test',
      btnCloseMiniTest: 'Close mini test',
      btnUndoLast: 'Undo last answer',
      extraCardsTitle: 'Extra difficulties ({count})',
      originChat: 'from chat',
      originManual: 'manual',
      badgeLeech: 'stuck',
      btnRemove: 'remove',
      simTitle: 'Mini test',
      simDescFree: "Timed set built from accumulated errors. In free practice, answers stay only in the summary and don't touch the schedule.",
      simDescNormal: 'Timed set built from accumulated errors, mixing subjects. Answers count as reviews.',
      labelArea: 'Area',
      pillAll: 'All',
      labelSubject: 'Subject',
      labelFocus: 'Focus',
      focusAllErrors: 'All mistakes',
      focusAttention: 'Only needs attention',
      focusStuck: 'Only stuck',
      treinoLivreLabel: "Free practice (doesn't touch the schedule)",
      labelQuestions: 'Questions',
      labelTimePerItem: 'Time per item',
      time2min: '2 min',
      time25min: '2.5 min',
      time3min: '3 min',
      btnStart: 'Start',
      simProgress: 'Mini test · {current} of {total}',
      simFilterAttention: 'only needs attention',
      simFilterStuck: 'only stuck',
      simFilterFree: 'free practice',
      simFinishedTitle: 'Test completed',
      simFreeWarning: 'Free practice mode: nothing was saved to the schedule or the topic score.',
      simSkippedOne: '{count} skipped',
      simSkippedMany: '{count} skipped',
      simNotReached: '{count} not reached',
      simTotalTime: '{time} total',
      simAverageTime: 'average {time} per item',
      simPerSubject: '{materia}: {hits} correct · {misses} mistakes · {skipped} skipped',
      simAnswerCorrect: 'correct',
      simAnswerWrong: 'missed',
      simAnswerWrongCause: 'missed ({cause})',
      simAnswerSkipped: 'skipped',
      simAnswerNotReached: 'not reached',
      simTimeUp: ' · time expired',
      simItemFallback: 'item',
      btnNewSim: 'New test',
      btnShowSummary: 'View summary',
      btnNextQuestion: 'Next question',
      btnSkip: 'Skip',
      simHowWasIt: 'How did it go?',
      simRemovedCard: 'This card left the list during the test. Skip to continue.',
      areaExatas: 'Exact Sciences',
      areaHumanas: 'Humanities',
      areaLinguagens: 'Languages',
      areaBiologicas: 'Biological Sciences',
      areaOutras: 'Other',
      modeOn: 'Chat submission on. Adjust in plugin settings.',
      modeOff: 'Chat submission off. Adjust in plugin settings.',
      modeChecking: 'Checking chat submission on the server...',
      reviewsPerDay: 'Reviews per day',
      dailyLimitTitle: 'Show at most {count} reviews per day',
      dailyLimitNote: 'Anything above the limit stays for the coming days instead of becoming a wall of cards.',
      noticeDailyLimit: 'Daily limit set to {count} reviews.',
      errorDailyLimit: "I couldn't save the limit to the server. The value did not change.",
      sourcesTitle: 'Reference sources',
      domainOne: '{count} domain',
      domainMany: '{count} domains',
      sourcesLoading: 'Reading reference sources from the server...',
      sourcesLockedEmpty: 'The lock is on, but the list is empty: the agent opens no pages in this folder until you add a domain.',
      sourcesLocked: 'The lock is on: the agent only opens pages from these domains. Everything else is blocked and appears below.',
      sourcesOff: 'Off: the agent can open any site. The list below is still saved.',
      sourcesRequestsOn: 'The agent can ask to unlock a site in chat, with your authorization.',
      sourcesRequestsOff: 'Only the panel unlocks domains: the agent cannot open sites outside the list.',
      sourcesConfigNote: 'Turn it on or off and allow requests in plugin settings.',
      sourcesEmpty: 'No domains in the list.',
      showDomains: 'Show domains',
      removeDomainTitle: 'Remove {domain} from sources',
      domainInputPlaceholder: 'google.com.br or https://google.com.br',
      domainInputAria: 'Domain to add',
      btnAdd: 'Add',
      sourcesHint: "Applies to subdomains: google.com.br unlocks www.google.com.br. Don't use a generic suffix such as br or com.",
      blockedTitle: 'Blocked attempts ({count})',
      blockedHint: 'Domains the agent tried to open and were blocked. Unlock one if the source is good.',
      attemptOne: '{count} attempt',
      attemptMany: '{count} attempts',
      btnUnlock: 'Unlock',
      btnRefresh: 'Refresh',
      btnClearList: 'Clear list',
      noticeSourceEmptyInput: 'Type a domain to add.',
      noticeSourceRejected: 'Domain rejected.',
      noticeSourceAdded: 'Domain added to reference sources.',
      noticeSourceRemoveError: "I couldn't remove the domain.",
      noticeSourceRemoved: 'Domain removed from reference sources.',
      noticeSourceUnlockError: "I couldn't unlock the domain.",
      noticeSourceUnlocked: 'Domain {host} unlocked.',
      noticeBlockedCleared: 'Blocked attempts list cleared.',
      noticeBlockedClearError: "I couldn't clear the attempts list.",
      serverNoResponse: 'the server did not respond',
      localModeTitle: "The disk didn't respond: progress is only in this browser.",
      localModeNoSave: 'Nothing is being saved to the computer or automatic backup. What you answer here only reaches the other device when the host returns. Export progress if you want a copy now.',
      localModeNoLocal: "Also, the browser refused to keep the local copy. Answers now stay only in this tab's memory and are lost on close. Export progress immediately.",
      noticeChatVariationOpening: 'Opening a conversation to generate the variation...',
      noticeChatHelpOpening: 'Opening a conversation to explain the question...',
      noticeChatUnlockOpening: 'Opening a conversation to unblock the doubt...',
      noticeChatVariationOpened: 'Conversation opened. The variation enters the panel when the agent registers it.',
      noticeChatHelpOpened: 'Conversation opened to explain the question.',
      noticeChatUnlockOpened: 'Conversation opened to unblock the doubt.',
      noticeChatOpenError: "I couldn't open the conversation: {message}.",
      noticeUnknownError: 'unknown error',
      noticeSnoozed: 'Snoozed to tomorrow.',
      noticeUndone: 'Last answer undone.',
      noticeThemeRenamed: 'Topic renamed.',
      noticeThemeExists: 'A topic with that name already exists.',
      noticeThemeEmpty: 'The topic name cannot be empty.',
      noticeThemeRenameError: "I couldn't rename the topic.",
      noticeEditRequired: "Fill in the card's question and solution.",
      noticeEditSaved: 'Card edited. Progress and schedule stay the same.',
      noticeImageAttached: 'Image attached.',
      noticeImageAttachError: "I couldn't attach the image: {message}.",
      noticeCardArchived: 'Card archived. It stays in the topic history.',
      noticeCardRestored: 'Card restored to the queue.',
      noticeAnsweredToday: 'This question was already answered today on another device.',
      noticeAlreadyInQueue: "This question is already in today's queue.",
      noticeQuestionUnavailable: 'This question is no longer available.',
      noticeNoFutureReview: "There is no future review to pull forward that wasn't answered today.",
      noticeCardAlreadyInQueue: "This card is already in today's queue.",
      noticePulled: 'Pulled to today: {materia} · {numero} · {tag}.',
      noticeExtraSlot: 'Extra slot released in the limit.',
      noticeSimNoErrors: 'There are no cards with mistakes yet to build the test.',
      noticeSimNoFilter: 'No cards with mistakes match this filter.',
      noticeSimStartedFewer: "The set has {count} questions: that's all the accumulated mistakes available.",
      noticeSimStarted: 'Test with {count} questions. Good luck.',
      noticeSimClosed: 'Test closed.',
      noticeTimeUp: "Time's up. Mark how it went or skip.",
      noticeTooLarge: "Progress exceeded the server's 512 KB limit. The disk did not receive this save. Export progress and remove cards or images to resume saving.",
      noticeNewChatCard: 'New difficulty sent from a conversation.',
      noticeThemeProgress: 'Topic progress updated from chat.',
      noticeOtherDevice: 'Updated from another device.',
      noticeMergeNoTarget: 'Choose the destination topic.',
      noticeMergeSame: 'Choose a different topic to merge.',
      noticeMergeError: "I couldn't merge the topics.",
      noticeMerged: 'Topics merged. Level, correct answers and mistakes were combined.',
      noticeSmallCard: 'Write a smaller question on the same topic.',
      noticeAddRequired: 'Fill in the question and answer for the new difficulty.',
      noticeCardAdded: "Difficulty added. It's already in today's queue.",
      noticeCardRemoved: 'Difficulty removed.',
      removeCardTitle: 'Remove difficulty?',
      removeCardBody: 'Remove this difficulty and its progress?',
      btnRemoveConfirm: 'Remove',
      mergeModalTitle: 'Merge topics?',
      mergeModalBody: 'Merge "{from}" into "{to}"?\n\nThe level becomes the weighted average, correct answers and mistakes are added, and cards move to the destination. The source name disappears.',
      importConfirmTitle: 'Replace progress?',
      importConfirmBody: 'Replace cards and progress with the ones from the file? Cards created after the backup leave the list.',
      btnImportConfirm: 'Import',
      settingsTitle: 'Plugin settings',
      settingsSubtitle: 'They apply to the whole plugin and are saved immediately.',
      settingsTabsLabel: 'Settings categories',
      tabGeneral: 'General',
      tabSources: 'Submission and sources',
      tabBackup: 'Backup',
      settingsLoading: 'Reading settings from the server...',
      errorBrowserSettings: "This browser cannot reach the server. Settings can't be read or saved here.",
      errorLoadSettings: "I couldn't read settings from the server. Try again.",
      errorBrowserSave: 'This browser cannot reach the server. The setting did not change.',
      errorSaveSettings: "I couldn't save the setting.",
      noticeSubmitOn: 'Chat submission on.',
      noticeSubmitOff: 'Chat submission off.',
      noticeSourcesOn: 'Source lock on.',
      noticeSourcesOff: 'Source lock off.',
      noticeRequestsOn: 'Unlock requests allowed.',
      noticeRequestsOff: 'Unlock requests off.',
      settingSubmitLabel: 'Send difficulties and results from chats',
      settingSubmitDescOn: 'On. Any conversation in this folder can send a missed question, a difficult topic or the result of questions solved outside the panel.',
      settingSubmitDescOff: 'Off. Conversations send nothing; the panel form keeps working.',
      settingSourcesLabel: 'Use only the study sources',
      settingSourcesDescOn: "In this folder's conversations, the agent only opens pages from domains in the panel list. Everything else is blocked and appears in the attempt log.",
      settingSourcesDescOff: 'Off: the agent can open any site. The panel list is still saved.',
      settingRequestsLabel: 'Allow the agent to request a site unlock',
      settingRequestsDescOn: 'When a legitimate read is blocked, the agent can request the domain in chat. The request appears for you to authorize before it joins the list.',
      settingRequestsDescOff: 'Only the panel unlocks domains. The agent still cannot open sites outside the list.',
      studyFolder: 'Study folder',
      studyFolderDesc: 'Conversations opened in this folder receive the submission tools, the source lock and are grouped under it in the sidebar. The "Ask for help", "Generate a new variation" and "Unlock in chat" buttons also open the new conversation in this folder. Open conversations keep their tools; the new folder applies to future ones.',
      studyFolderPlaceholder: '/path/to/study/folder',
      btnChooseFolder: 'Choose folder',
      btnSaveFolder: 'Save folder',
      studyFolderHelpEmpty: 'Without a folder, no conversation receives the tools and generated conversations go under "No folder". The panel keeps working.',
      studyFolderHelp: 'Leave the field empty and save to turn off the tools for future conversations.',
      noticeFolderCleared: 'Study folder cleared.',
      noticeFolderSaved: 'Study folder saved.',
      noticePickerUnavailable: "This DSH doesn't offer a folder picker. Type the path in the field.",
      noticeFolderPicked: 'Folder chosen. Click Save folder to apply.',
      noticePickerError: "I couldn't open the folder picker. Type the path in the field.",
      examDateLabel: 'Exam date',
      examDateDesc: 'With a date, the panel shows how many days remain and the review pace to clear pending cards by then. Leave it empty to hide the countdown.',
      btnSaveDate: 'Save date',
      noticeDateCleared: 'Exam date cleared.',
      noticeDateSaved: 'Exam date saved.',
      examNameLabel: 'Exam name',
      examNameDesc: 'Shown at the top of the panel. Leave empty to use only "vestibular".',
      examNamePlaceholder: 'e.g. Fuvest',
      btnSaveName: 'Save name',
      noticeNameSaved: 'Exam name saved.',
      backupTitle: 'Progress backup',
      backupDesc: "Exports cards, progress, topics and consistency as a JSON file. Import replaces cards and progress with the file's.",
      btnExportProgress: 'Export progress',
      btnExportCsv: 'Export cards (CSV)',
      btnImport: 'Import',
      btnPreparing: 'Preparing...',
      btnBuilding: 'Building...',
      btnImporting: 'Importing...',
      errorBrowserBackup: "This browser cannot reach the server. The backup can't be built.",
      noticeBackupDownloaded: 'Backup downloaded.',
      noticeBackupError: "I couldn't download the backup now.",
      errorBrowserCsv: "This browser cannot reach the server. The list can't be built.",
      noticeCsvError: "I couldn't download the list now.",
      noticeCsvDownloadedOne: '{count} card downloaded as CSV.',
      noticeCsvDownloadedMany: '{count} cards downloaded as CSV.',
      errorBrowserImport: 'This browser cannot reach the server. Progress was not imported.',
      errorImportRead: "I couldn't read the current progress before importing. Nothing changed.",
      noticeImported: 'Progress imported. Open the panel to see the cards.',
      noticeImportError: "I couldn't import the file. Progress did not change.",
      backupInvalidJson: 'The file is not valid JSON.',
      backupNotBackup: "The file doesn't look like a backup.",
      backupWrongApp: 'This file did not come from dsh-flashcards.',
      backupNoProgress: 'The file has no valid progress block.',
      backupCardsInvalid: 'The card list is invalid.',
      backupDeletedInvalid: 'The removed list is invalid.',
      backupCardIncomplete: 'One of the cards in the file is incomplete.',
      overriddenLabel: 'Overridden',
      resetLabel: 'Reset',
      invalidValue: 'Invalid value',
      chatServiceMissing: "this panel didn't find the conversations service",
      chatNavigatorMissing: "this panel didn't find the conversations navigator",
      chatSendRefused: 'the message send was refused',
      imageChooseType: 'Choose a PNG, JPEG or WebP image.',
      imagePrepareUnsupported: "This browser couldn't prepare the image.",
      imagePrepareFailed: "I couldn't prepare the image.",
      imageReadFailed: "I couldn't read the image.",
      imageInvalid: 'The file is not a valid image.',
      imageUploadFailed: 'image upload failed',
      imageServerMissing: "the server didn't return the image",
      variationsReadyTitle: 'Ready variations ({count})',
      variationsReadyHint: "They test the concept with another wording and stayed out of today's limit.",
      fromCard: 'from {number}',
      cardRemoved: 'removed card',
      futureQuestionsTitle: 'Future questions ({count})',
      futureQuestionsHint: 'These are not due yet. "Answer now" pulls the question into today\'s queue, including ones already answered today.',
      btnAnswerNow: 'Answer now',
      answeredTodayBadge: 'answered today',
      btnShowAllFuture: 'Show all ({count})',
      btnShowLess: 'Show fewer',
      rewriteTitle: 'Need rewriting ({count})',
      rewriteHint: 'These cards missed {count} times in a row or more. Split the question into smaller parts, or review the base concept before trying again.',
      streakErrorOne: '{count} miss in a row',
      streakErrorMany: '{count} misses in a row',
      btnCreateSmall: 'create smaller',
      relativeInDays: 'in {days}',
      promptVariationIntro: 'I want an isomorphic variation of a flashcard, to test whether I mastered the method or just memorized the answer.',
      promptVariationOriginal: 'Original card: {numero} · {tag}',
      promptStatement: 'Statement: {texto}',
      promptQuestion: 'Question: {texto}',
      promptVariationAnswer: 'Solution I checked: {texto}',
      promptVariationInstructions: 'Keep the method, the concept and the difficulty level. Change the numbers, names and context (historical, scientific or everyday), without repeating the original statement.',
      promptVariationRegister: 'After writing, register it in the panel with registrar_dificuldade, variacaoDe: "{id}", with pergunta (the full statement of the new question, with context and data), resposta, dica (the path without giving the answer) and dica2 (the first step or the formula). Do not copy the original solution.',
      promptTopicContext: 'Topic context: level {level} of 5, {hits} correct and {misses} mistakes.',
      promptUnlockIntro: 'I am reviewing in the flashcards panel and missed this card. I want to unblock the concept, not receive the whole answer.',
      promptExpectedAnswer: 'Expected solution: {texto}',
      promptReasonMarked: 'Reason I marked: {motivo}',
      promptReasonNone: "I didn't mark a reason",
      promptMyAttempt: 'What I wrote on my attempt: {texto}',
      promptTopicLine: 'Topic: {label} (level {level} of 5, {hits} correct and {misses} mistakes).',
      promptTopicSimple: 'Topic: {tag}.',
      promptLastErrors: 'My recent mistakes on this topic:',
      promptErrorLine: '- {numero}: {pergunta}{motivo}',
      promptErrorCause: ' (reason: {causa})',
      promptUnlockWithWriting: "I already wrote above what I did. Don't ask for that part again: just ask where my reasoning started to go off track. Then explain only the point I missed, with a small example, and end with a question asking me to redo the step on paper. Don't give the whole solution at once.",
      promptUnlockWithoutWriting: "Start by asking me in one sentence what I answered and where I got stuck. Then explain only the point I missed, with a small example, and end with a question asking me to redo the step on paper. Don't give the whole solution at once.",
      promptHelpIntro: 'I am struggling with this question in the panel and want you to explain the concept calmly, without giving the answer right away.',
      promptHelpExpected: 'Solution I will check: {texto}',
      promptHelpLastAttempt: 'What I wrote on my last attempt: {texto}',
      promptHelpInstructions: 'Start by asking me in one sentence what I already understand and where I got stuck. Then rebuild the reasoning step by step, explaining where each idea or formula comes from, with a small example or a described figure. End with a question asking me to redo the step on paper. Do not give the whole solution before I try again and do not register anything in the panel.',
      sidebarLabel: 'Flashcards',
    };
    const pt = {
      panelTitle: 'Flashcards',
      openSettings: 'Abrir configurações do plugin',
      settingsUnavailable: 'Não encontrei o painel de Plugins nesta instalação. Abra Plugins na barra lateral e escolha Flashcards.',
      examReview: 'Revisão de erros do vestibular',
      examInDays: 'faltam {days} para a prova',
      examToday: 'a prova é hoje',
      examPassed: 'a prova passou há {days}',
      dayOne: 'dia',
      dayMany: 'dias',
      savedDisk: 'salvo no disco',
      savedBrowser: 'salvo no navegador',
      savedSession: 'só nesta sessão',
      savedChecking: 'verificando onde salvar',
      savedTitleDisk: 'O progresso fica em um arquivo no computador e sobrevive a limpar o navegador.',
      savedTitleBrowser: 'O progresso está no navegador. Se limpar os dados do site, ele se perde. Use Exportar progresso para guardar.',
      savedTitleSession: 'O navegador recusou guardar a cópia local e o disco não respondeu. O progresso desta sessão se perde ao fechar a aba. Use Exportar progresso agora.',
      versionLabel: 'v{version}',
      simRunning: 'simulado em andamento · {current} de {total}',
      simFinishedSuffix: ' · concluído',
      summaryFinished: 'terminou por hoje',
      reviewedOne: '{count} revisada',
      reviewedMany: '{count} revisadas',
      summaryQueue: '{inQueue} de {pending} pendentes hoje · teto {limit}',
      doneOne: '{count} feita',
      doneMany: '{count} feitas',
      summaryCap: 'teto de {limit} atingido · {pending} para os próximos dias',
      cardOne: '{count} cartão',
      cardMany: '{count} cartões',
      hitOne: '{count} acerto',
      hitMany: '{count} acertos',
      missOne: '{count} erro',
      missMany: '{count} erros',
      wordCardOne: 'cartão',
      wordCardMany: 'cartões',
      wordHitOne: 'acerto',
      wordHitMany: 'acertos',
      wordMissOne: 'erro',
      wordMissMany: 'erros',
      sequenceDaysOne: 'sequência de {count} dia',
      sequenceDaysMany: 'sequência de {count} dias',
      noSequence: 'sem sequência ativa',
      reviewOne: '{count} revisão',
      reviewMany: '{count} revisões',
      constanciaAria: 'Últimos {days} dias: {reviews}, {sequence}.',
      constanciaTitle: 'Constância · {reviews} em {days} dias',
      constanciaWindowTitle: 'Mostrar os últimos {days} dias',
      constanciaNoHistory: 'As marcas começam na primeira revisão desta versão.',
      constanciaDayTitle: '{date}: {reviews}',
      evolutionWeek: 'Esta semana: +{hits} {hitWord}, +{misses} {missWord}',
      evolutionLastWeek: ' · semana passada: +{hits} e +{misses}',
      rumoTitleDays: 'Rumo à prova · faltam {days}',
      rumoTitleToday: 'Rumo à prova · hoje',
      rumoTitlePassed: 'Rumo à prova · a prova passou há {days}',
      rumoNoPending: 'Nenhum cartão pendente. Dá para usar o dia para uma revisão adiantada ou um simulado.',
      rumoPendingOne: '{count} cartão pendente',
      rumoPendingMany: '{count} cartões pendentes',
      rumoPace: ' · ritmo de {rate} por dia para zerar até lá',
      rumoLoadTitle: 'Carga dos próximos 7 dias',
      rumoLoadAria: 'Carga dos próximos sete dias: {list}.',
      dayCardsTitle: '{date}: {count} {cardWord}',
      rumoNone: 'Nenhuma revisão marcada para os próximos sete dias.',
      resultCorrect: 'Acertei. Volta em {date}.',
      resultWrongCause: 'Errei por {cause}. Volta em {date}.',
      resultWrong: 'Errei. Volta em {date}.',
      noticeWrongNoCause: 'Errei, sem motivo marcado. Volta em {date}.',
      resultPendingVariation: 'Já existe uma variação pendente: {number}.',
      btnReviewVariationNow: 'Revisar a variação agora',
      btnGenerateVariation: 'Gerar variação inédita',
      btnOpeningConversation: 'Abrindo conversa...',
      btnUnlockChat: 'Destravar no chat',
      btnClose: 'Fechar',
      btnCancel: 'Cancelar',
      btnRetry: 'Tentar de novo',
      causeConceptLabel: 'Lacuna',
      causeCountLabel: 'Conta',
      causeReadingLabel: 'Enunciado',
      causeConceptTitle: 'Lacuna teórica: não sabia o conteúdo',
      causeCountTitle: 'Conta ou distração: sabia, mas errei a conta',
      causeReadingTitle: 'Enunciado: entendi errado o que pedia',
      causeConceptShort: 'lacuna',
      causeCountShort: 'conta',
      causeReadingShort: 'leitura',
      causeConceptPlural: 'lacunas',
      causeCountPlural: 'contas',
      causeReadingPlural: 'leituras',
      levelAria: 'Nível {level} de {max}',
      sealMastered: 'dominado',
      sealAttention: 'atenção',
      sealNoCard: 'sem cartão',
      cardArchivedSuffix: ' · arquivado',
      cardInQueueSuffix: ' · na fila de hoje',
      btnEdit: 'editar',
      btnRestore: 'restaurar',
      btnArchive: 'arquivar',
      btnReviewNow: 'revisar agora',
      btnReviewNowCaps: 'Revisar agora',
      nextReview: 'volta {date}',
      noReview: 'sem revisão',
      streakSuffix: ' · {count} erros seguidos',
      formLabelStatement: 'Enunciado completo',
      formPlaceholderStatement: 'Situação, dados e o que se pede. Quem reabrir o cartão não terá a prova na mão.',
      formLabelResolution: 'A resolução para conferir',
      formPlaceholderResolution: 'O caminho e o gabarito.',
      formLabelHint: 'Dica (opcional)',
      formPlaceholderHint: 'Uma pista curta, sem o gabarito.',
      formLabelHint2: 'Pista 2 (opcional)',
      formPlaceholderHint2: 'O primeiro passo ou a fórmula.',
      formLabelSubject: 'Matéria',
      formPlaceholderSubject: 'Ex.: Matemática',
      formLabelTopic: 'Tema',
      formPlaceholderTopic: 'Ex.: Porcentagem',
      formLabelTag: 'Tag do tema',
      formPlaceholderTag: 'Ex.: Química orgânica - ligações covalentes',
      formTitleNew: 'Nova dificuldade',
      btnSaveDifficulty: 'Salvar dificuldade',
      btnSaveEdit: 'Salvar edição',
      imageOptional: 'Imagem (opcional)',
      imageRemove: 'Remover imagem',
      imageChoose: 'Escolher imagem',
      imageSending: 'Enviando...',
      imagePasteHint: 'ou cole uma imagem no formulário',
      imageMissing: 'A imagem deste cartão não está no disco.',
      imageAltFallback: 'Imagem do cartão',
      ariaNewThemeName: 'Novo nome do tema',
      btnSaveThemeName: 'Salvar nome',
      btnCloseCards: 'fechar cartões',
      btnCardsCount: 'cartões ({count})',
      btnEditThemeName: 'editar nome',
      btnMerge: 'mesclar',
      mergeInto: 'mesclar em',
      mergeTargetAria: 'Tema de destino',
      chooseTheme: 'escolha o tema',
      btnMergeAction: 'Mesclar',
      searchOptions: 'Buscar opções',
      noMatches: 'Nenhuma opção encontrada',
      clearSearch: 'Limpar busca',
      levelOf: '{level} de {max}',
      dueToday: '{count} para hoje',
      motivos: 'motivos: {list}',
      lastWeekLine: 'semana passada: +{hits} acertos, +{misses} erros',
      themeEmpty: 'Este tema ainda não tem cartão.',
      activeOne: '{count} ativo',
      activeMany: '{count} ativos',
      archivedOne: '{count} arquivado',
      archivedMany: '{count} arquivados',
      btnHideArchived: 'Esconder arquivados',
      btnShowArchived: 'Ver arquivados ({count})',
      themesSummaryEmpty: 'nenhum tema ainda',
      themesSummaryNoAttention: 'nenhum pedindo atenção',
      themesSummaryAttention: '{count} pedindo atenção',
      worstMateriaSuffix: ' · pior: {materia} {percent}%',
      diagnosisTitle: 'Diagnóstico por matéria',
      diagnosisFilterTitle: 'Filtrar os temas de {materia}',
      noData: 'sem dados',
      filterAll: 'Todos',
      filterAttention: 'Atenção',
      filterDueToday: 'Vencendo hoje',
      filterMastered: 'Dominados',
      filterEmpacotados: 'Empacados',
      filterAllSubjects: 'Todas as matérias',
      searchPlaceholder: 'Buscar tema, matéria ou pergunta',
      searchAria: 'Buscar tema',
      btnClearSearch: 'Limpar busca',
      themesCount: '{shown} de {total} temas',
      activeFiltersSuffix: ' · filtros ativos',
      themesDetails: 'Temas ({count}) · {summary}',
      causesSummary: 'Motivos dos erros: {list}. Inclui o diagnóstico das questões cadastradas.',
      themesEmpty: 'A tag de cada questão aparece aqui depois da primeira revisão ou de um resultado relatado ao agente.',
      noFilteredThemes: 'Nenhum tema com esses filtros.',
      btnClearFilters: 'Limpar filtros',
      btnShowLessThemes: 'Mostrar menos temas',
      btnShowAllThemes: 'Ver todos os temas ({count})',
      dailyCapTitle: 'Teto do dia atingido.',
      dailyCapBodyOne: 'Foram {done} revisões hoje e o limite é {limit}. {pending} cartão vencido fica para os próximos dias.',
      dailyCapBodyMany: 'Foram {done} revisões hoje e o limite é {limit}. {pending} cartões vencidos ficam para os próximos dias.',
      dailyCapNote: 'O excedente não é remarcado: ele continua vencido e entra amanhã, antes dos cartões novos.',
      btnReleaseMore: 'Liberar mais {step} hoje',
      noticeMoreReviews: 'Mais {step} revisões liberadas para hoje.',
      allDoneTitle: 'Tudo em dia por hoje.',
      nextReviewLine: 'Próxima revisão: {date}, {materia} · {tema}',
      noReviewScheduled: 'Nenhuma revisão agendada.',
      allDoneHint: 'Dá para puxar a próxima revisão para hoje ou treinar no mini-simulado, sem descer até o rodapé.',
      btnAdvanceOne: 'Adiantar 1 revisão',
      btnOpenMiniTest: 'Abrir mini-simulado',
      hintLabel1: 'Pista 1',
      hintLabelSingle: 'Dica',
      hintLabel2: 'Pista 2, mais perto do primeiro passo',
      hintLabel2Single: 'Dica, mais perto do primeiro passo',
      btnShowHintsPlural: 'Ver dicas',
      btnShowHintsSingle: 'Ver dica',
      leechWarnTitle: 'Cartão empacado: {count} erros seguidos',
      leechWarnBody: 'Talvez a pergunta esteja pedindo muita coisa de uma vez. Divida em perguntas menores, ou revise o conceito base antes de tentar de novo.',
      btnCreateSmallCard: 'Criar um cartão menor',
      lastTimeWrote: 'Na última vez você escreveu',
      explanationLabel: 'Como eu resolvi (opcional, aparece na próxima revisão)',
      explanationPlaceholder: 'Uma frase sobre o caminho que você usou, ou onde travou.',
      btnCorrect: 'Acertei',
      btnAskHelp: 'Pedir ajuda',
      btnSnooze: 'Adiar para amanhã',
      wrongFor: 'Errei por:',
      btnShowAnswer: 'Mostrar resposta',
      btnShowGapOne: 'Mostrar lacuna',
      btnShowGapMany: 'Mostrar lacunas',
      chatBadge: ' · enviada por chat',
      originalCauseSuffix: ' · motivo original: {cause}',
      variationOf: ' · variação de {number}',
      variationsListPrefix: 'variações deste cartão: ',
      variationPendingSuffix: ' (pendente)',
      variationAnsweredSuffix: ' (respondida)',
      writeOnPaper: 'Escreva no papel: ',
      btnNewDifficulty: 'Adicionar dificuldade',
      btnCloseForm: 'Fechar formulário',
      btnMiniTest: 'Mini-simulado',
      btnCloseMiniTest: 'Fechar simulado',
      btnUndoLast: 'Desfazer última resposta',
      extraCardsTitle: 'Dificuldades extras ({count})',
      originChat: 'do chat',
      originManual: 'manual',
      badgeLeech: 'empacado',
      btnRemove: 'remover',
      simTitle: 'Mini-simulado',
      simDescFree: 'Bateria cronometrada com os erros acumulados. No treino livre, as respostas ficam só no resumo, sem mexer na agenda.',
      simDescNormal: 'Bateria cronometrada com os erros acumulados, misturando matérias. As respostas contam como revisão.',
      labelArea: 'Área',
      pillAll: 'Todas',
      labelSubject: 'Matéria',
      labelFocus: 'Foco',
      focusAllErrors: 'Todos os erros',
      focusAttention: 'Só atenção',
      focusStuck: 'Só empacados',
      treinoLivreLabel: 'Treino livre (não mexe na agenda)',
      labelQuestions: 'Questões',
      labelTimePerItem: 'Tempo por item',
      time2min: '2 min',
      time25min: '2,5 min',
      time3min: '3 min',
      btnStart: 'Começar',
      simProgress: 'Mini-simulado · {current} de {total}',
      simFilterAttention: 'só atenção',
      simFilterStuck: 'só empacados',
      simFilterFree: 'treino livre',
      simFinishedTitle: 'Simulado concluído',
      simFreeWarning: 'Modo treino livre: nada foi gravado na agenda nem no placar do tema.',
      simSkippedOne: '{count} pulada',
      simSkippedMany: '{count} puladas',
      simNotReached: '{count} não alcançadas',
      simTotalTime: '{time} no total',
      simAverageTime: 'média {time} por item',
      simPerSubject: '{materia}: {hits} acertos · {misses} erros · {skipped} puladas',
      simAnswerCorrect: 'acertei',
      simAnswerWrong: 'errei',
      simAnswerWrongCause: 'errei ({cause})',
      simAnswerSkipped: 'pulei',
      simAnswerNotReached: 'não alcançada',
      simTimeUp: ' · tempo esgotado',
      simItemFallback: 'item',
      btnNewSim: 'Novo simulado',
      btnShowSummary: 'Ver resumo',
      btnNextQuestion: 'Próxima questão',
      btnSkip: 'Pular',
      simHowWasIt: 'Como foi?',
      simRemovedCard: 'Este cartão saiu da lista durante o simulado. Pule para seguir.',
      areaExatas: 'Exatas',
      areaHumanas: 'Humanas',
      areaLinguagens: 'Linguagens',
      areaBiologicas: 'Biológicas',
      areaOutras: 'Outras',
      modeOn: 'Envio pelos chats ligado. Ajuste em Configurações do plugin.',
      modeOff: 'Envio pelos chats desligado. Ajuste em Configurações do plugin.',
      modeChecking: 'Verificando o envio pelos chats no servidor...',
      reviewsPerDay: 'Revisões por dia',
      dailyLimitTitle: 'Mostrar no máximo {count} revisões por dia',
      dailyLimitNote: 'O que passar do teto fica para os próximos dias, em vez de virar uma parede de cartões.',
      noticeDailyLimit: 'Teto de {count} revisões por dia.',
      errorDailyLimit: 'Não consegui gravar o teto no servidor. O valor não mudou.',
      sourcesTitle: 'Fontes de consulta',
      domainOne: '{count} domínio',
      domainMany: '{count} domínios',
      sourcesLoading: 'Lendo as fontes de consulta no servidor...',
      sourcesLockedEmpty: 'A trava está ligada, mas a lista está vazia: o agente não abre nenhuma página nesta pasta até você adicionar um domínio.',
      sourcesLocked: 'A trava está ligada: o agente só abre páginas destes domínios. O resto é bloqueado e aparece abaixo.',
      sourcesOff: 'Desligada: o agente pode abrir qualquer site. A lista abaixo continua guardada.',
      sourcesRequestsOn: 'O agente pode pedir a liberação de um site pelo chat, com sua autorização.',
      sourcesRequestsOff: 'Só o painel libera domínios: o agente não pode abrir sites fora da lista.',
      sourcesConfigNote: 'Ligue, desligue e permita pedidos em Configurações do plugin.',
      sourcesEmpty: 'Nenhum domínio na lista.',
      showDomains: 'Mostrar domínios',
      removeDomainTitle: 'Remover {domain} das fontes',
      domainInputPlaceholder: 'google.com.br ou https://google.com.br',
      domainInputAria: 'Domínio a adicionar',
      btnAdd: 'Adicionar',
      sourcesHint: 'Vale para subdomínios: google.com.br libera www.google.com.br. Não use sufixo genérico como br ou com.',
      blockedTitle: 'Tentativas bloqueadas ({count})',
      blockedHint: 'Domínios que o agente tentou abrir e foram barrados. Libere um se a fonte for boa.',
      attemptOne: '{count} tentativa',
      attemptMany: '{count} tentativas',
      btnUnlock: 'Liberar',
      btnRefresh: 'Atualizar',
      btnClearList: 'Limpar lista',
      noticeSourceEmptyInput: 'Digite um domínio para adicionar.',
      noticeSourceRejected: 'Domínio recusado.',
      noticeSourceAdded: 'Domínio adicionado às fontes de consulta.',
      noticeSourceRemoveError: 'Não consegui remover o domínio.',
      noticeSourceRemoved: 'Domínio removido das fontes de consulta.',
      noticeSourceUnlockError: 'Não consegui liberar o domínio.',
      noticeSourceUnlocked: 'Domínio {host} liberado.',
      noticeBlockedCleared: 'Lista de tentativas bloqueadas limpa.',
      noticeBlockedClearError: 'Não consegui limpar a lista de tentativas.',
      serverNoResponse: 'o servidor não respondeu',
      localModeTitle: 'O disco não respondeu: o progresso está só neste navegador.',
      localModeNoSave: 'Nada está sendo gravado no computador nem no backup automático. O que for respondido aqui só chega ao outro aparelho quando o host voltar. Exporte o progresso se quiser uma cópia agora.',
      localModeNoLocal: 'Além disso, o navegador recusou guardar a cópia local. O que for respondido agora fica só na memória desta aba e se perde ao fechar. Exporte o progresso imediatamente.',
      noticeChatVariationOpening: 'Abrindo uma conversa para gerar a variação...',
      noticeChatHelpOpening: 'Abrindo uma conversa para explicar a questão...',
      noticeChatUnlockOpening: 'Abrindo uma conversa para destravar a dúvida...',
      noticeChatVariationOpened: 'Conversa aberta. A variação entra no painel quando o agente registrar.',
      noticeChatHelpOpened: 'Conversa aberta para explicar a questão.',
      noticeChatUnlockOpened: 'Conversa aberta para destravar a dúvida.',
      noticeChatOpenError: 'Não consegui abrir a conversa: {message}.',
      noticeUnknownError: 'erro desconhecido',
      noticeSnoozed: 'Adiado para amanhã.',
      noticeUndone: 'Última resposta desfeita.',
      noticeThemeRenamed: 'Tema renomeado.',
      noticeThemeExists: 'Já existe um tema com esse nome.',
      noticeThemeEmpty: 'O nome do tema não pode ficar vazio.',
      noticeThemeRenameError: 'Não consegui renomear o tema.',
      noticeEditRequired: 'Preencha a pergunta e a resolução do cartão.',
      noticeEditSaved: 'Cartão editado. O progresso e a agenda continuam iguais.',
      noticeImageAttached: 'Imagem anexada.',
      noticeImageAttachError: 'Não consegui anexar a imagem: {message}.',
      noticeCardArchived: 'Cartão arquivado. Ele continua no histórico do tema.',
      noticeCardRestored: 'Cartão restaurado na fila.',
      noticeAnsweredToday: 'Essa pergunta já foi respondida hoje em outro aparelho.',
      noticeAlreadyInQueue: 'Essa pergunta já está na fila de hoje.',
      noticeQuestionUnavailable: 'Essa pergunta não está mais disponível.',
      noticeNoFutureReview: 'Não há revisão futura para adiantar que não tenha sido respondida hoje.',
      noticeCardAlreadyInQueue: 'Esse cartão já está na fila de hoje.',
      noticePulled: 'Puxado para hoje: {materia} · {numero} · {tag}.',
      noticeExtraSlot: 'Vaga extra liberada no teto.',
      noticeSimNoErrors: 'Ainda não há cartões com erro para montar o simulado.',
      noticeSimNoFilter: 'Nenhum cartão com erro nesse filtro.',
      noticeSimStartedFewer: 'A bateria ficou com {count} questões: só há isso de erros acumulados.',
      noticeSimStarted: 'Simulado com {count} questões. Boa prova.',
      noticeSimClosed: 'Simulado encerrado.',
      noticeTimeUp: 'Tempo esgotado. Marque como foi ou pule.',
      noticeTooLarge: 'O progresso passou do limite de 512 KB do servidor. O disco não recebeu esta gravação. Exporte o progresso e remova cartões ou imagens para voltar a salvar.',
      noticeNewChatCard: 'Nova dificuldade enviada por uma conversa.',
      noticeThemeProgress: 'Progresso de tema atualizado pelo chat.',
      noticeOtherDevice: 'Atualizado a partir de outro aparelho.',
      noticeMergeNoTarget: 'Escolha o tema de destino.',
      noticeMergeSame: 'Escolha um tema diferente para mesclar.',
      noticeMergeError: 'Não consegui mesclar os temas.',
      noticeMerged: 'Temas mesclados. O nível, os acertos e os erros foram somados.',
      noticeSmallCard: 'Escreva uma pergunta menor sobre o mesmo tema.',
      noticeAddRequired: 'Preencha a pergunta e a resposta da dificuldade nova.',
      noticeCardAdded: 'Dificuldade incluída. Ela já está na fila de hoje.',
      noticeCardRemoved: 'Dificuldade removida.',
      removeCardTitle: 'Remover dificuldade?',
      removeCardBody: 'Remover esta dificuldade e o progresso dela?',
      btnRemoveConfirm: 'Remover',
      mergeModalTitle: 'Mesclar temas?',
      mergeModalBody: 'Juntar "{from}" em "{to}"?\n\nO nível vira a média ponderada, os acertos e os erros somam, e os cartões passam para o destino. O nome de origem desaparece.',
      importConfirmTitle: 'Substituir o progresso?',
      importConfirmBody: 'Substituir os cartões e o progresso pelos do arquivo? Cartões criados depois do backup saem da lista.',
      btnImportConfirm: 'Importar',
      settingsTitle: 'Configurações do plugin',
      settingsSubtitle: 'Valem para o plugin inteiro e são gravadas na hora.',
      settingsTabsLabel: 'Categorias de configuração',
      tabGeneral: 'Geral',
      tabSources: 'Envio e fontes',
      tabBackup: 'Backup',
      settingsLoading: 'Lendo as configurações no servidor...',
      errorBrowserSettings: 'Este navegador não consegue falar com o servidor. As configurações não podem ser lidas nem gravadas aqui.',
      errorLoadSettings: 'Não consegui ler as configurações no servidor. Tente de novo.',
      errorBrowserSave: 'Este navegador não consegue falar com o servidor. A configuração não mudou.',
      errorSaveSettings: 'Não consegui gravar a configuração.',
      noticeSubmitOn: 'Envio pelos chats ligado.',
      noticeSubmitOff: 'Envio pelos chats desligado.',
      noticeSourcesOn: 'Trava de fontes ligada.',
      noticeSourcesOff: 'Trava de fontes desligada.',
      noticeRequestsOn: 'Pedido de liberação permitido.',
      noticeRequestsOff: 'Pedido de liberação desligado.',
      settingSubmitLabel: 'Enviar dificuldades e resultados dos chats',
      settingSubmitDescOn: 'Ligado. Qualquer conversa nesta pasta pode enviar uma questão errada, um tema difícil ou o resultado de questões resolvidas fora do painel.',
      settingSubmitDescOff: 'Desligado. As conversas não enviam nada; o formulário do painel continua funcionando.',
      settingSourcesLabel: 'Consultar só as fontes de estudo',
      settingSourcesDescOn: 'Nas conversas desta pasta, o agente só abre páginas dos domínios da lista do painel. O resto é bloqueado e aparece no registro de tentativas.',
      settingSourcesDescOff: 'Desligada: o agente pode abrir qualquer site. A lista do painel continua guardada.',
      settingRequestsLabel: 'Permitir que o agente peça a liberação de um site',
      settingRequestsDescOn: 'Quando uma leitura legítima for bloqueada, o agente pode pedir o domínio pelo chat. O pedido aparece para você autorizar antes de entrar na lista.',
      settingRequestsDescOff: 'Só o painel libera domínios. O agente continua sem conseguir abrir sites fora da lista.',
      studyFolder: 'Pasta de estudos',
      studyFolderDesc: 'As conversas abertas dentro desta pasta recebem as ferramentas de envio, a trava de fontes e ficam agrupadas nela na barra lateral. Os botões "Pedir ajuda", "Gerar variação inédita" e "Destravar no chat" também abrem a conversa nova dentro desta pasta. Conversas já abertas mantêm as ferramentas; a pasta nova vale para as próximas.',
      studyFolderPlaceholder: '/caminho/da/pasta/de/estudos',
      btnChooseFolder: 'Escolher pasta',
      btnSaveFolder: 'Salvar pasta',
      studyFolderHelpEmpty: 'Sem pasta, nenhuma conversa recebe as ferramentas e as conversas geradas ficam em "Sem pasta". O painel continua funcionando.',
      studyFolderHelp: 'Deixe o campo vazio e salve para desligar as ferramentas nas próximas conversas.',
      noticeFolderCleared: 'Pasta de estudos limpa.',
      noticeFolderSaved: 'Pasta de estudos salva.',
      noticePickerUnavailable: 'Este DSH não oferece o seletor de pastas. Digite o caminho no campo.',
      noticeFolderPicked: 'Pasta escolhida. Clique em Salvar pasta para aplicar.',
      noticePickerError: 'Não consegui abrir o seletor de pastas. Digite o caminho no campo.',
      examDateLabel: 'Data da prova',
      examDateDesc: 'Com a data, o painel mostra quantos dias faltam e o ritmo de revisões para zerar os pendentes até lá. Deixe vazio para esconder a contagem.',
      btnSaveDate: 'Salvar data',
      noticeDateCleared: 'Data da prova apagada.',
      noticeDateSaved: 'Data da prova salva.',
      examNameLabel: 'Nome do vestibular',
      examNameDesc: 'Aparece no topo do painel. Deixe vazio para usar só "vestibular".',
      examNamePlaceholder: 'Ex.: Fuvest',
      btnSaveName: 'Salvar nome',
      noticeNameSaved: 'Nome do vestibular salvo.',
      backupTitle: 'Backup do progresso',
      backupDesc: 'Exporta cartões, progresso, temas e constância em um arquivo JSON. Importar substitui os cartões e o progresso do arquivo.',
      btnExportProgress: 'Exportar progresso',
      btnExportCsv: 'Exportar cartões (CSV)',
      btnImport: 'Importar',
      btnPreparing: 'Preparando...',
      btnBuilding: 'Montando...',
      btnImporting: 'Importando...',
      errorBrowserBackup: 'Este navegador não consegue falar com o servidor. O backup não pode ser montado.',
      noticeBackupDownloaded: 'Backup baixado.',
      noticeBackupError: 'Não consegui baixar o backup agora.',
      errorBrowserCsv: 'Este navegador não consegue falar com o servidor. A lista não pode ser montada.',
      noticeCsvError: 'Não consegui baixar a lista agora.',
      noticeCsvDownloadedOne: '{count} cartão baixado em CSV.',
      noticeCsvDownloadedMany: '{count} cartões baixados em CSV.',
      errorBrowserImport: 'Este navegador não consegue falar com o servidor. O progresso não foi importado.',
      errorImportRead: 'Não consegui ler o progresso atual antes de importar. Nada mudou.',
      noticeImported: 'Progresso importado. Abra o painel para ver os cartões.',
      noticeImportError: 'Não consegui importar o arquivo. O progresso não mudou.',
      backupInvalidJson: 'O arquivo não é um JSON válido.',
      backupNotBackup: 'O arquivo não parece um backup.',
      backupWrongApp: 'Este arquivo não veio do dsh-flashcards.',
      backupNoProgress: 'O arquivo não tem um bloco de progresso válido.',
      backupCardsInvalid: 'A lista de cartões está inválida.',
      backupDeletedInvalid: 'A lista de removidos está inválida.',
      backupCardIncomplete: 'Um dos cartões do arquivo está incompleto.',
      overriddenLabel: 'Sobrescrito',
      resetLabel: 'Redefinir',
      invalidValue: 'Valor inválido',
      chatServiceMissing: 'este painel não encontrou o serviço de conversas',
      chatNavigatorMissing: 'este painel não encontrou o navegador de conversas',
      chatSendRefused: 'o envio da mensagem foi recusado',
      imageChooseType: 'Escolha uma imagem PNG, JPEG ou WebP.',
      imagePrepareUnsupported: 'Este navegador não conseguiu preparar a imagem.',
      imagePrepareFailed: 'Não consegui preparar a imagem.',
      imageReadFailed: 'Não consegui ler a imagem.',
      imageInvalid: 'O arquivo não é uma imagem válida.',
      imageUploadFailed: 'o envio da imagem falhou',
      imageServerMissing: 'o servidor não devolveu a imagem',
      variationsReadyTitle: 'Variações prontas ({count})',
      variationsReadyHint: 'Testam o conceito com outro enunciado e ficaram fora do teto de hoje.',
      fromCard: 'de {number}',
      cardRemoved: 'cartão removido',
      futureQuestionsTitle: 'Perguntas futuras ({count})',
      futureQuestionsHint: 'Estas ainda não venceram. "Responder agora" puxa a pergunta para a fila de hoje, inclusive as já respondidas hoje.',
      btnAnswerNow: 'Responder agora',
      answeredTodayBadge: 'respondida hoje',
      btnShowAllFuture: 'Ver todas ({count})',
      btnShowLess: 'Mostrar menos',
      rewriteTitle: 'Precisam de reescrita ({count})',
      rewriteHint: 'Estes cartões erraram {count} vezes seguidas ou mais. Divida a pergunta em partes menores, ou revise o conceito base antes de tentar de novo.',
      streakErrorOne: '{count} erro seguido',
      streakErrorMany: '{count} erros seguidos',
      btnCreateSmall: 'criar menor',
      relativeInDays: 'em {days}',
      promptVariationIntro: 'Quero uma variação isomorfa de um cartão do painel, para testar se eu dominei o método ou decorei o gabarito.',
      promptVariationOriginal: 'Cartão original: {numero} · {tag}',
      promptStatement: 'Enunciado: {texto}',
      promptQuestion: 'Questão: {texto}',
      promptVariationAnswer: 'Resolução que eu conferi: {texto}',
      promptVariationInstructions: 'Mantenha o método, o conceito e o nível de dificuldade. Mude os números, os nomes e o contexto (histórico, científico ou do cotidiano), sem repetir o enunciado original.',
      promptVariationRegister: 'Depois de escrever, registre no painel com registrar_dificuldade, variacaoDe: "{id}", com pergunta (o enunciado completo da nova questão, com contexto e dados), resposta, dica (o caminho sem entregar a resposta) e dica2 (o primeiro passo ou a fórmula). Não copie a resolução do original.',
      promptTopicContext: 'Contexto do tema: nível {level} de 5, {hits} acertos e {misses} erros.',
      promptUnlockIntro: 'Estou revisando no painel de flashcards e errei este cartão. Quero destravar a dúvida no conceito, não receber a resposta inteira.',
      promptExpectedAnswer: 'Resolução esperada: {texto}',
      promptReasonMarked: 'Motivo que eu marquei: {motivo}',
      promptReasonNone: 'não marquei o motivo',
      promptMyAttempt: 'O que eu escrevi na tentativa: {texto}',
      promptTopicLine: 'Tema: {label} (nível {level} de 5, {hits} acertos e {misses} erros).',
      promptTopicSimple: 'Tema: {tag}.',
      promptLastErrors: 'Meus últimos erros neste tema:',
      promptErrorLine: '- {numero}: {pergunta}{motivo}',
      promptErrorCause: ' (motivo: {causa})',
      promptUnlockWithWriting: 'Já contei o que escrevi acima. Não peça de novo essa parte: pergunte só onde o raciocínio começou a sair do caminho. Depois explique só o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa de uma vez.',
      promptUnlockWithoutWriting: 'Comece me perguntando, em uma frase, o que eu respondi e onde travei. Depois explique só o ponto que me faltou, com um exemplo pequeno, e termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa de uma vez.',
      promptHelpIntro: 'Estou com dificuldade nesta questão do painel e quero que você me explique o conceito com calma, sem entregar a resposta de primeira.',
      promptHelpExpected: 'Resolução que eu vou conferir: {texto}',
      promptHelpLastAttempt: 'O que eu escrevi na última tentativa: {texto}',
      promptHelpInstructions: 'Comece me perguntando, em uma frase, o que eu já entendi e onde travei. Depois reconstrua o raciocínio passo a passo, explicando de onde vem cada ideia ou fórmula, com um exemplo pequeno ou uma figura descrita. Termine com uma pergunta para eu refazer o passo no papel. Não entregue a resolução completa antes de eu tentar de novo e não registre nada no painel.',
      sidebarLabel: 'Flashcards',
    };
    const es = {
      panelTitle: 'Flashcards',
      openSettings: 'Abrir ajustes del plugin',
      settingsUnavailable: 'No encontré el panel de Plugins en esta instalación. Abre Plugins en la barra lateral y elige Flashcards.',
      examReview: 'Repaso de errores del examen de ingreso',
      examInDays: 'faltan {days} para la prueba',
      examToday: 'la prueba es hoy',
      examPassed: 'la prueba pasó hace {days}',
      dayOne: 'día',
      dayMany: 'días',
      savedDisk: 'guardado en disco',
      savedBrowser: 'guardado en el navegador',
      savedSession: 'solo en esta sesión',
      savedChecking: 'comprobando dónde guardar',
      savedTitleDisk: 'El progreso se guarda en un archivo en la computadora y sobrevive al limpiar el navegador.',
      savedTitleBrowser: 'El progreso está en el navegador. Si borras los datos del sitio, se pierde. Usa Exportar progreso para guardarlo.',
      savedTitleSession: 'El navegador rechazó guardar la copia local y el disco no respondió. El progreso de esta sesión se pierde al cerrar la pestaña. Usa Exportar progreso ahora.',
      versionLabel: 'v{version}',
      simRunning: 'simulacro en curso · {current} de {total}',
      simFinishedSuffix: ' · completado',
      summaryFinished: 'terminado por hoy',
      reviewedOne: '{count} repasada',
      reviewedMany: '{count} repasadas',
      summaryQueue: '{inQueue} de {pending} pendientes hoy · límite {limit}',
      doneOne: '{count} hecha',
      doneMany: '{count} hechas',
      summaryCap: 'límite de {limit} alcanzado · {pending} para los próximos días',
      cardOne: '{count} tarjeta',
      cardMany: '{count} tarjetas',
      hitOne: '{count} acierto',
      hitMany: '{count} aciertos',
      missOne: '{count} error',
      missMany: '{count} errores',
      wordCardOne: 'tarjeta',
      wordCardMany: 'tarjetas',
      wordHitOne: 'acierto',
      wordHitMany: 'aciertos',
      wordMissOne: 'error',
      wordMissMany: 'errores',
      sequenceDaysOne: 'racha de {count} día',
      sequenceDaysMany: 'racha de {count} días',
      noSequence: 'sin racha activa',
      reviewOne: '{count} repaso',
      reviewMany: '{count} repasos',
      constanciaAria: 'Últimos {days} días: {reviews}, {sequence}.',
      constanciaTitle: 'Constancia · {reviews} en {days} días',
      constanciaWindowTitle: 'Mostrar los últimos {days} días',
      constanciaNoHistory: 'Las marcas empiezan en el primer repaso de esta versión.',
      constanciaDayTitle: '{date}: {reviews}',
      evolutionWeek: 'Esta semana: +{hits} {hitWord}, +{misses} {missWord}',
      evolutionLastWeek: ' · semana pasada: +{hits} y +{misses}',
      rumoTitleDays: 'Rumbo a la prueba · faltan {days}',
      rumoTitleToday: 'Rumbo a la prueba · hoy',
      rumoTitlePassed: 'Rumbo a la prueba · la prueba pasó hace {days}',
      rumoNoPending: 'Ninguna tarjeta pendiente. Puedes aprovechar el día para un repaso adelantado o un simulacro.',
      rumoPendingOne: '{count} tarjeta pendiente',
      rumoPendingMany: '{count} tarjetas pendientes',
      rumoPace: ' · ritmo de {rate} por día para vaciarlas hasta entonces',
      rumoLoadTitle: 'Carga de los próximos 7 días',
      rumoLoadAria: 'Carga de los próximos siete días: {list}.',
      dayCardsTitle: '{date}: {count} {cardWord}',
      rumoNone: 'Ningún repaso programado para los próximos siete días.',
      resultCorrect: 'Acerté. Vuelve el {date}.',
      resultWrongCause: 'Fallé por {cause}. Vuelve el {date}.',
      resultWrong: 'Fallé. Vuelve el {date}.',
      noticeWrongNoCause: 'Fallé, sin motivo marcado. Vuelve el {date}.',
      resultPendingVariation: 'Ya existe una variación pendiente: {number}.',
      btnReviewVariationNow: 'Repasar la variación ahora',
      btnGenerateVariation: 'Generar variación inédita',
      btnOpeningConversation: 'Abriendo conversación...',
      btnUnlockChat: 'Desbloquear en el chat',
      btnClose: 'Cerrar',
      btnCancel: 'Cancelar',
      btnRetry: 'Intentar de nuevo',
      causeConceptLabel: 'Laguna',
      causeCountLabel: 'Cálculo',
      causeReadingLabel: 'Enunciado',
      causeConceptTitle: 'Laguna teórica: no sabía el contenido',
      causeCountTitle: 'Cálculo o distracción: sabía, pero fallé el cálculo',
      causeReadingTitle: 'Enunciado: entendí mal lo que pedía',
      causeConceptShort: 'laguna',
      causeCountShort: 'cálculo',
      causeReadingShort: 'lectura',
      causeConceptPlural: 'lagunas',
      causeCountPlural: 'cálculos',
      causeReadingPlural: 'lecturas',
      levelAria: 'Nivel {level} de {max}',
      sealMastered: 'dominado',
      sealAttention: 'atención',
      sealNoCard: 'sin tarjetas',
      cardArchivedSuffix: ' · archivada',
      cardInQueueSuffix: ' · en la cola de hoy',
      btnEdit: 'editar',
      btnRestore: 'restaurar',
      btnArchive: 'archivar',
      btnReviewNow: 'repasar ahora',
      btnReviewNowCaps: 'Repasar ahora',
      nextReview: 'vuelve {date}',
      noReview: 'sin repaso',
      streakSuffix: ' · {count} errores seguidos',
      formLabelStatement: 'Enunciado completo',
      formPlaceholderStatement: 'Situación, datos y lo que se pide. Quien reabra la tarjeta no tendrá la prueba a mano.',
      formLabelResolution: 'La resolución para comprobar',
      formPlaceholderResolution: 'El camino y la respuesta.',
      formLabelHint: 'Pista (opcional)',
      formPlaceholderHint: 'Una pista corta, sin la respuesta.',
      formLabelHint2: 'Pista 2 (opcional)',
      formPlaceholderHint2: 'El primer paso o la fórmula.',
      formLabelSubject: 'Materia',
      formPlaceholderSubject: 'Ej.: Matemática',
      formLabelTopic: 'Tema',
      formPlaceholderTopic: 'Ej.: Porcentaje',
      formLabelTag: 'Etiqueta del tema',
      formPlaceholderTag: 'Ej.: Química orgánica - enlaces covalentes',
      formTitleNew: 'Nueva dificultad',
      btnSaveDifficulty: 'Guardar dificultad',
      btnSaveEdit: 'Guardar edición',
      imageOptional: 'Imagen (opcional)',
      imageRemove: 'Quitar imagen',
      imageChoose: 'Elegir imagen',
      imageSending: 'Enviando...',
      imagePasteHint: 'o pega una imagen en el formulario',
      imageMissing: 'La imagen de esta tarjeta no está en el disco.',
      imageAltFallback: 'Imagen de la tarjeta',
      ariaNewThemeName: 'Nuevo nombre del tema',
      btnSaveThemeName: 'Guardar nombre',
      btnCloseCards: 'cerrar tarjetas',
      btnCardsCount: 'tarjetas ({count})',
      btnEditThemeName: 'editar nombre',
      btnMerge: 'fusionar',
      mergeInto: 'fusionar en',
      mergeTargetAria: 'Tema de destino',
      chooseTheme: 'elige el tema',
      btnMergeAction: 'Fusionar',
      searchOptions: 'Buscar opciones',
      noMatches: 'Ninguna opción encontrada',
      clearSearch: 'Limpiar búsqueda',
      levelOf: '{level} de {max}',
      dueToday: '{count} para hoy',
      motivos: 'motivos: {list}',
      lastWeekLine: 'semana pasada: +{hits} aciertos, +{misses} errores',
      themeEmpty: 'Este tema aún no tiene tarjetas.',
      activeOne: '{count} activa',
      activeMany: '{count} activas',
      archivedOne: '{count} archivada',
      archivedMany: '{count} archivadas',
      btnHideArchived: 'Ocultar archivadas',
      btnShowArchived: 'Ver archivadas ({count})',
      themesSummaryEmpty: 'ningún tema aún',
      themesSummaryNoAttention: 'ninguno pide atención',
      themesSummaryAttention: '{count} pidiendo atención',
      worstMateriaSuffix: ' · peor: {materia} {percent}%',
      diagnosisTitle: 'Diagnóstico por materia',
      diagnosisFilterTitle: 'Filtrar los temas de {materia}',
      noData: 'sin datos',
      filterAll: 'Todos',
      filterAttention: 'Atención',
      filterDueToday: 'Vencen hoy',
      filterMastered: 'Dominados',
      filterEmpacotados: 'Atascados',
      filterAllSubjects: 'Todas las materias',
      searchPlaceholder: 'Buscar tema, materia o pregunta',
      searchAria: 'Buscar tema',
      btnClearSearch: 'Limpiar búsqueda',
      themesCount: '{shown} de {total} temas',
      activeFiltersSuffix: ' · filtros activos',
      themesDetails: 'Temas ({count}) · {summary}',
      causesSummary: 'Motivos de error: {list}. Incluye el diagnóstico de las preguntas registradas.',
      themesEmpty: 'La etiqueta de cada pregunta aparece aquí tras el primer repaso o un resultado relatado al agente.',
      noFilteredThemes: 'Ningún tema con estos filtros.',
      btnClearFilters: 'Limpiar filtros',
      btnShowLessThemes: 'Mostrar menos temas',
      btnShowAllThemes: 'Ver todos los temas ({count})',
      dailyCapTitle: 'Límite diario alcanzado.',
      dailyCapBodyOne: 'Se hicieron {done} repasos hoy y el límite es {limit}. {pending} tarjeta vencida queda para los próximos días.',
      dailyCapBodyMany: 'Se hicieron {done} repasos hoy y el límite es {limit}. {pending} tarjetas vencidas quedan para los próximos días.',
      dailyCapNote: 'El excedente no se reprograma: sigue vencido y entra mañana, antes de las tarjetas nuevas.',
      btnReleaseMore: 'Liberar {step} más hoy',
      noticeMoreReviews: '{step} repasos más liberados para hoy.',
      allDoneTitle: 'Todo al día por hoy.',
      nextReviewLine: 'Próximo repaso: {date}, {materia} · {tema}',
      noReviewScheduled: 'Ningún repaso programado.',
      allDoneHint: 'Puedes traer el próximo repaso a hoy o entrenar con el mini simulacro, sin bajar hasta el pie.',
      btnAdvanceOne: 'Adelantar 1 repaso',
      btnOpenMiniTest: 'Abrir mini simulacro',
      hintLabel1: 'Pista 1',
      hintLabelSingle: 'Pista',
      hintLabel2: 'Pista 2, más cerca del primer paso',
      hintLabel2Single: 'Pista, más cerca del primer paso',
      btnShowHintsPlural: 'Ver pistas',
      btnShowHintsSingle: 'Ver pista',
      leechWarnTitle: 'Tarjeta atascada: {count} errores seguidos',
      leechWarnBody: 'Quizá la pregunta pida demasiado de una vez. Divídela en preguntas más pequeñas o repasa el concepto base antes de intentar de nuevo.',
      btnCreateSmallCard: 'Crear una tarjeta más pequeña',
      lastTimeWrote: 'La última vez escribiste',
      explanationLabel: 'Cómo lo resolví (opcional, aparece en el próximo repaso)',
      explanationPlaceholder: 'Una frase sobre el camino que seguiste o dónde te atascaste.',
      btnCorrect: 'Acerté',
      btnAskHelp: 'Pedir ayuda',
      btnSnooze: 'Posponer hasta mañana',
      wrongFor: 'Fallé por:',
      btnShowAnswer: 'Mostrar respuesta',
      btnShowGapOne: 'Mostrar laguna',
      btnShowGapMany: 'Mostrar lagunas',
      chatBadge: ' · enviada por chat',
      originalCauseSuffix: ' · motivo original: {cause}',
      variationOf: ' · variación de {number}',
      variationsListPrefix: 'variaciones de esta tarjeta: ',
      variationPendingSuffix: ' (pendiente)',
      variationAnsweredSuffix: ' (respondida)',
      writeOnPaper: 'Escribe en papel: ',
      btnNewDifficulty: 'Añadir dificultad',
      btnCloseForm: 'Cerrar formulario',
      btnMiniTest: 'Mini simulacro',
      btnCloseMiniTest: 'Cerrar simulacro',
      btnUndoLast: 'Deshacer última respuesta',
      extraCardsTitle: 'Dificultades extra ({count})',
      originChat: 'del chat',
      originManual: 'manual',
      badgeLeech: 'atascado',
      btnRemove: 'quitar',
      simTitle: 'Mini simulacro',
      simDescFree: 'Batería cronometrada con los errores acumulados. En práctica libre, las respuestas solo quedan en el resumen, sin tocar la agenda.',
      simDescNormal: 'Batería cronometrada con los errores acumulados, mezclando materias. Las respuestas cuentan como repaso.',
      labelArea: 'Área',
      pillAll: 'Todas',
      labelSubject: 'Materia',
      labelFocus: 'Enfoque',
      focusAllErrors: 'Todos los errores',
      focusAttention: 'Solo atención',
      focusStuck: 'Solo atascados',
      treinoLivreLabel: 'Práctica libre (no toca la agenda)',
      labelQuestions: 'Preguntas',
      labelTimePerItem: 'Tiempo por ítem',
      time2min: '2 min',
      time25min: '2,5 min',
      time3min: '3 min',
      btnStart: 'Empezar',
      simProgress: 'Mini simulacro · {current} de {total}',
      simFilterAttention: 'solo atención',
      simFilterStuck: 'solo atascados',
      simFilterFree: 'práctica libre',
      simFinishedTitle: 'Simulacro completado',
      simFreeWarning: 'Modo práctica libre: no se guardó nada en la agenda ni en el marcador del tema.',
      simSkippedOne: '{count} omitida',
      simSkippedMany: '{count} omitidas',
      simNotReached: '{count} no alcanzadas',
      simTotalTime: '{time} en total',
      simAverageTime: 'media {time} por ítem',
      simPerSubject: '{materia}: {hits} aciertos · {misses} errores · {skipped} omitidas',
      simAnswerCorrect: 'acerté',
      simAnswerWrong: 'fallé',
      simAnswerWrongCause: 'fallé ({cause})',
      simAnswerSkipped: 'omití',
      simAnswerNotReached: 'no alcanzada',
      simTimeUp: ' · tiempo agotado',
      simItemFallback: 'ítem',
      btnNewSim: 'Nuevo simulacro',
      btnShowSummary: 'Ver resumen',
      btnNextQuestion: 'Siguiente pregunta',
      btnSkip: 'Saltar',
      simHowWasIt: '¿Cómo te fue?',
      simRemovedCard: 'Esta tarjeta salió de la lista durante el simulacro. Salta para seguir.',
      areaExatas: 'Exactas',
      areaHumanas: 'Humanidades',
      areaLinguagens: 'Lenguajes',
      areaBiologicas: 'Biológicas',
      areaOutras: 'Otras',
      modeOn: 'Envío por chats activado. Ajusta en Ajustes del plugin.',
      modeOff: 'Envío por chats desactivado. Ajusta en Ajustes del plugin.',
      modeChecking: 'Comprobando el envío por chats en el servidor...',
      reviewsPerDay: 'Repasos por día',
      dailyLimitTitle: 'Mostrar como máximo {count} repasos por día',
      dailyLimitNote: 'Lo que exceda el límite queda para los próximos días, en vez de volverse una pared de tarjetas.',
      noticeDailyLimit: 'Límite de {count} repasos por día.',
      errorDailyLimit: 'No pude guardar el límite en el servidor. El valor no cambió.',
      sourcesTitle: 'Fuentes de consulta',
      domainOne: '{count} dominio',
      domainMany: '{count} dominios',
      sourcesLoading: 'Leyendo las fuentes de consulta del servidor...',
      sourcesLockedEmpty: 'El bloqueo está activo, pero la lista está vacía: el agente no abre ninguna página en esta carpeta hasta que añadas un dominio.',
      sourcesLocked: 'El bloqueo está activo: el agente solo abre páginas de estos dominios. El resto se bloquea y aparece abajo.',
      sourcesOff: 'Desactivada: el agente puede abrir cualquier sitio. La lista de abajo sigue guardada.',
      sourcesRequestsOn: 'El agente puede pedir desbloquear un sitio por el chat, con tu autorización.',
      sourcesRequestsOff: 'Solo el panel libera dominios: el agente no puede abrir sitios fuera de la lista.',
      sourcesConfigNote: 'Actívalo, desactívalo y permite solicitudes en Ajustes del plugin.',
      sourcesEmpty: 'Ningún dominio en la lista.',
      showDomains: 'Mostrar dominios',
      removeDomainTitle: 'Quitar {domain} de las fuentes',
      domainInputPlaceholder: 'google.com.br o https://google.com.br',
      domainInputAria: 'Dominio a añadir',
      btnAdd: 'Añadir',
      sourcesHint: 'Vale para subdominios: google.com.br libera www.google.com.br. No uses sufijos genéricos como br o com.',
      blockedTitle: 'Intentos bloqueados ({count})',
      blockedHint: 'Dominios que el agente intentó abrir y fueron bloqueados. Libera uno si la fuente es buena.',
      attemptOne: '{count} intento',
      attemptMany: '{count} intentos',
      btnUnlock: 'Liberar',
      btnRefresh: 'Actualizar',
      btnClearList: 'Limpiar lista',
      noticeSourceEmptyInput: 'Escribe un dominio para añadir.',
      noticeSourceRejected: 'Dominio rechazado.',
      noticeSourceAdded: 'Dominio añadido a las fuentes de consulta.',
      noticeSourceRemoveError: 'No pude quitar el dominio.',
      noticeSourceRemoved: 'Dominio quitado de las fuentes de consulta.',
      noticeSourceUnlockError: 'No pude liberar el dominio.',
      noticeSourceUnlocked: 'Dominio {host} liberado.',
      noticeBlockedCleared: 'Lista de intentos bloqueados limpiada.',
      noticeBlockedClearError: 'No pude limpiar la lista de intentos.',
      serverNoResponse: 'el servidor no respondió',
      localModeTitle: 'El disco no respondió: el progreso está solo en este navegador.',
      localModeNoSave: 'No se está guardando nada en la computadora ni en el respaldo automático. Lo que respondas aquí solo llegará al otro dispositivo cuando vuelva el host. Exporta el progreso si quieres una copia ahora.',
      localModeNoLocal: 'Además, el navegador rechazó guardar la copia local. Lo que respondas ahora queda solo en la memoria de esta pestaña y se pierde al cerrar. Exporta el progreso de inmediato.',
      noticeChatVariationOpening: 'Abriendo una conversación para generar la variación...',
      noticeChatHelpOpening: 'Abriendo una conversación para explicar la pregunta...',
      noticeChatUnlockOpening: 'Abriendo una conversación para desbloquear la duda...',
      noticeChatVariationOpened: 'Conversación abierta. La variación entra en el panel cuando el agente la registre.',
      noticeChatHelpOpened: 'Conversación abierta para explicar la pregunta.',
      noticeChatUnlockOpened: 'Conversación abierta para desbloquear la duda.',
      noticeChatOpenError: 'No pude abrir la conversación: {message}.',
      noticeUnknownError: 'error desconocido',
      noticeSnoozed: 'Pospuesto hasta mañana.',
      noticeUndone: 'Última respuesta deshecha.',
      noticeThemeRenamed: 'Tema renombrado.',
      noticeThemeExists: 'Ya existe un tema con ese nombre.',
      noticeThemeEmpty: 'El nombre del tema no puede quedar vacío.',
      noticeThemeRenameError: 'No pude renombrar el tema.',
      noticeEditRequired: 'Completa la pregunta y la resolución de la tarjeta.',
      noticeEditSaved: 'Tarjeta editada. El progreso y la agenda siguen iguales.',
      noticeImageAttached: 'Imagen adjunta.',
      noticeImageAttachError: 'No pude adjuntar la imagen: {message}.',
      noticeCardArchived: 'Tarjeta archivada. Sigue en el historial del tema.',
      noticeCardRestored: 'Tarjeta restaurada en la cola.',
      noticeAnsweredToday: 'Esta pregunta ya se respondió hoy en otro dispositivo.',
      noticeAlreadyInQueue: 'Esta pregunta ya está en la cola de hoy.',
      noticeQuestionUnavailable: 'Esta pregunta ya no está disponible.',
      noticeNoFutureReview: 'No hay repaso futuro que adelantar que no se haya respondido hoy.',
      noticeCardAlreadyInQueue: 'Esta tarjeta ya está en la cola de hoy.',
      noticePulled: 'Traído a hoy: {materia} · {numero} · {tag}.',
      noticeExtraSlot: 'Cupo extra liberado en el límite.',
      noticeSimNoErrors: 'Aún no hay tarjetas con error para montar el simulacro.',
      noticeSimNoFilter: 'Ninguna tarjeta con error coincide con este filtro.',
      noticeSimStartedFewer: 'La batería quedó con {count} preguntas: solo hay eso de errores acumulados.',
      noticeSimStarted: 'Simulacro con {count} preguntas. Buena suerte.',
      noticeSimClosed: 'Simulacro cerrado.',
      noticeTimeUp: 'Tiempo agotado. Marca cómo te fue o salta.',
      noticeTooLarge: 'El progreso superó el límite de 512 KB del servidor. El disco no recibió esta grabación. Exporta el progreso y quita tarjetas o imágenes para volver a guardar.',
      noticeNewChatCard: 'Nueva dificultad enviada desde una conversación.',
      noticeThemeProgress: 'Progreso de tema actualizado por el chat.',
      noticeOtherDevice: 'Actualizado desde otro dispositivo.',
      noticeMergeNoTarget: 'Elige el tema de destino.',
      noticeMergeSame: 'Elige un tema diferente para fusionar.',
      noticeMergeError: 'No pude fusionar los temas.',
      noticeMerged: 'Temas fusionados. El nivel, los aciertos y los errores se sumaron.',
      noticeSmallCard: 'Escribe una pregunta más pequeña sobre el mismo tema.',
      noticeAddRequired: 'Completa la pregunta y la respuesta de la nueva dificultad.',
      noticeCardAdded: 'Dificultad añadida. Ya está en la cola de hoy.',
      noticeCardRemoved: 'Dificultad quitada.',
      removeCardTitle: '¿Quitar dificultad?',
      removeCardBody: '¿Quitar esta dificultad y su progreso?',
      btnRemoveConfirm: 'Quitar',
      mergeModalTitle: '¿Fusionar temas?',
      mergeModalBody: '¿Unir "{from}" en "{to}"?\n\nEl nivel pasa a ser la media ponderada, los aciertos y errores se suman, y las tarjetas pasan al destino. El nombre de origen desaparece.',
      importConfirmTitle: '¿Reemplazar el progreso?',
      importConfirmBody: '¿Reemplazar las tarjetas y el progreso por los del archivo? Las tarjetas creadas después del respaldo salen de la lista.',
      btnImportConfirm: 'Importar',
      settingsTitle: 'Ajustes del plugin',
      settingsSubtitle: 'Valen para todo el plugin y se guardan al instante.',
      settingsTabsLabel: 'Categorías de ajustes',
      tabGeneral: 'General',
      tabSources: 'Envío y fuentes',
      tabBackup: 'Respaldo',
      settingsLoading: 'Leyendo los ajustes del servidor...',
      errorBrowserSettings: 'Este navegador no puede comunicarse con el servidor. Los ajustes no se pueden leer ni guardar aquí.',
      errorLoadSettings: 'No pude leer los ajustes del servidor. Inténtalo de nuevo.',
      errorBrowserSave: 'Este navegador no puede comunicarse con el servidor. El ajuste no cambió.',
      errorSaveSettings: 'No pude guardar el ajuste.',
      noticeSubmitOn: 'Envío por chats activado.',
      noticeSubmitOff: 'Envío por chats desactivado.',
      noticeSourcesOn: 'Bloqueo de fuentes activado.',
      noticeSourcesOff: 'Bloqueo de fuentes desactivado.',
      noticeRequestsOn: 'Solicitud de liberación permitida.',
      noticeRequestsOff: 'Solicitud de liberación desactivada.',
      settingSubmitLabel: 'Enviar dificultades y resultados de los chats',
      settingSubmitDescOn: 'Activado. Cualquier conversación en esta carpeta puede enviar una pregunta fallada, un tema difícil o el resultado de preguntas resueltas fuera del panel.',
      settingSubmitDescOff: 'Desactivado. Las conversaciones no envían nada; el formulario del panel sigue funcionando.',
      settingSourcesLabel: 'Consultar solo las fuentes de estudio',
      settingSourcesDescOn: 'En las conversaciones de esta carpeta, el agente solo abre páginas de los dominios de la lista del panel. El resto se bloquea y aparece en el registro de intentos.',
      settingSourcesDescOff: 'Desactivada: el agente puede abrir cualquier sitio. La lista del panel sigue guardada.',
      settingRequestsLabel: 'Permitir que el agente pida la liberación de un sitio',
      settingRequestsDescOn: 'Cuando una lectura legítima se bloquee, el agente puede pedir el dominio por el chat. La solicitud aparece para que la autorices antes de entrar en la lista.',
      settingRequestsDescOff: 'Solo el panel libera dominios. El agente sigue sin poder abrir sitios fuera de la lista.',
      studyFolder: 'Carpeta de estudio',
      studyFolderDesc: 'Las conversaciones abiertas en esta carpeta reciben las herramientas de envío, el bloqueo de fuentes y se agrupan en ella en la barra lateral. Los botones "Pedir ayuda", "Generar variación inédita" y "Desbloquear en el chat" también abren la conversación nueva en esta carpeta. Las conversaciones ya abiertas mantienen las herramientas; la carpeta nueva vale para las próximas.',
      studyFolderPlaceholder: '/ruta/de/la/carpeta/de/estudio',
      btnChooseFolder: 'Elegir carpeta',
      btnSaveFolder: 'Guardar carpeta',
      studyFolderHelpEmpty: 'Sin carpeta, ninguna conversación recibe las herramientas y las conversaciones generadas quedan en "Sin carpeta". El panel sigue funcionando.',
      studyFolderHelp: 'Deja el campo vacío y guarda para desactivar las herramientas en las próximas conversaciones.',
      noticeFolderCleared: 'Carpeta de estudio limpiada.',
      noticeFolderSaved: 'Carpeta de estudio guardada.',
      noticePickerUnavailable: 'Este DSH no ofrece selector de carpetas. Escribe la ruta en el campo.',
      noticeFolderPicked: 'Carpeta elegida. Haz clic en Guardar carpeta para aplicarla.',
      noticePickerError: 'No pude abrir el selector de carpetas. Escribe la ruta en el campo.',
      examDateLabel: 'Fecha de la prueba',
      examDateDesc: 'Con la fecha, el panel muestra cuántos días faltan y el ritmo de repasos para vaciar los pendientes hasta entonces. Déjala vacía para ocultar la cuenta.',
      btnSaveDate: 'Guardar fecha',
      noticeDateCleared: 'Fecha de la prueba borrada.',
      noticeDateSaved: 'Fecha de la prueba guardada.',
      examNameLabel: 'Nombre del examen',
      examNameDesc: 'Aparece en la parte superior del panel. Déjalo vacío para usar solo "vestibular".',
      examNamePlaceholder: 'Ej.: Fuvest',
      btnSaveName: 'Guardar nombre',
      noticeNameSaved: 'Nombre del examen guardado.',
      backupTitle: 'Respaldo del progreso',
      backupDesc: 'Exporta tarjetas, progreso, temas y constancia en un archivo JSON. Importar reemplaza las tarjetas y el progreso del archivo.',
      btnExportProgress: 'Exportar progreso',
      btnExportCsv: 'Exportar tarjetas (CSV)',
      btnImport: 'Importar',
      btnPreparing: 'Preparando...',
      btnBuilding: 'Armando...',
      btnImporting: 'Importando...',
      errorBrowserBackup: 'Este navegador no puede comunicarse con el servidor. El respaldo no se puede armar.',
      noticeBackupDownloaded: 'Respaldo descargado.',
      noticeBackupError: 'No pude descargar el respaldo ahora.',
      errorBrowserCsv: 'Este navegador no puede comunicarse con el servidor. La lista no se puede armar.',
      noticeCsvError: 'No pude descargar la lista ahora.',
      noticeCsvDownloadedOne: '{count} tarjeta descargada en CSV.',
      noticeCsvDownloadedMany: '{count} tarjetas descargadas en CSV.',
      errorBrowserImport: 'Este navegador no puede comunicarse con el servidor. El progreso no se importó.',
      errorImportRead: 'No pude leer el progreso actual antes de importar. Nada cambió.',
      noticeImported: 'Progreso importado. Abre el panel para ver las tarjetas.',
      noticeImportError: 'No pude importar el archivo. El progreso no cambió.',
      backupInvalidJson: 'El archivo no es un JSON válido.',
      backupNotBackup: 'El archivo no parece un respaldo.',
      backupWrongApp: 'Este archivo no proviene de dsh-flashcards.',
      backupNoProgress: 'El archivo no tiene un bloque de progreso válido.',
      backupCardsInvalid: 'La lista de tarjetas es inválida.',
      backupDeletedInvalid: 'La lista de eliminados es inválida.',
      backupCardIncomplete: 'Una de las tarjetas del archivo está incompleta.',
      overriddenLabel: 'Sobrescrito',
      resetLabel: 'Restablecer',
      invalidValue: 'Valor inválido',
      chatServiceMissing: 'este panel no encontró el servicio de conversaciones',
      chatNavigatorMissing: 'este panel no encontró el navegador de conversaciones',
      chatSendRefused: 'el envío del mensaje fue rechazado',
      imageChooseType: 'Elige una imagen PNG, JPEG o WebP.',
      imagePrepareUnsupported: 'Este navegador no pudo preparar la imagen.',
      imagePrepareFailed: 'No pude preparar la imagen.',
      imageReadFailed: 'No pude leer la imagen.',
      imageInvalid: 'El archivo no es una imagen válida.',
      imageUploadFailed: 'el envío de la imagen falló',
      imageServerMissing: 'el servidor no devolvió la imagen',
      variationsReadyTitle: 'Variaciones listas ({count})',
      variationsReadyHint: 'Prueban el concepto con otro enunciado y quedaron fuera del límite de hoy.',
      fromCard: 'de {number}',
      cardRemoved: 'tarjeta eliminada',
      futureQuestionsTitle: 'Preguntas futuras ({count})',
      futureQuestionsHint: 'Estas aún no vencieron. "Responder ahora" lleva la pregunta a la cola de hoy, incluso las ya respondidas hoy.',
      btnAnswerNow: 'Responder ahora',
      answeredTodayBadge: 'respondida hoy',
      btnShowAllFuture: 'Ver todas ({count})',
      btnShowLess: 'Mostrar menos',
      rewriteTitle: 'Necesitan reescritura ({count})',
      rewriteHint: 'Estas tarjetas fallaron {count} veces seguidas o más. Divide la pregunta en partes más pequeñas o repasa el concepto base antes de intentar de nuevo.',
      streakErrorOne: '{count} error seguido',
      streakErrorMany: '{count} errores seguidos',
      btnCreateSmall: 'crear menor',
      relativeInDays: 'en {days}',
      promptVariationIntro: 'Quiero una variación isomorfa de una tarjeta del panel, para comprobar si dominé el método o memoricé la respuesta.',
      promptVariationOriginal: 'Tarjeta original: {numero} · {tag}',
      promptStatement: 'Enunciado: {texto}',
      promptQuestion: 'Pregunta: {texto}',
      promptVariationAnswer: 'Resolución que comprobé: {texto}',
      promptVariationInstructions: 'Mantén el método, el concepto y el nivel de dificultad. Cambia los números, los nombres y el contexto (histórico, científico o cotidiano), sin repetir el enunciado original.',
      promptVariationRegister: 'Después de escribir, regístrala en el panel con registrar_dificuldade, variacaoDe: "{id}", con pergunta (el enunciado completo de la nueva pregunta, con contexto y datos), resposta, dica (el camino sin dar la respuesta) y dica2 (el primer paso o la fórmula). No copies la resolución del original.',
      promptTopicContext: 'Contexto del tema: nivel {level} de 5, {hits} aciertos y {misses} errores.',
      promptUnlockIntro: 'Estoy repasando en el panel de flashcards y fallé esta tarjeta. Quiero desbloquear la duda en el concepto, no recibir la respuesta completa.',
      promptExpectedAnswer: 'Resolución esperada: {texto}',
      promptReasonMarked: 'Motivo que marqué: {motivo}',
      promptReasonNone: 'no marqué el motivo',
      promptMyAttempt: 'Lo que escribí en el intento: {texto}',
      promptTopicLine: 'Tema: {label} (nivel {level} de 5, {hits} aciertos y {misses} errores).',
      promptTopicSimple: 'Tema: {tag}.',
      promptLastErrors: 'Mis últimos errores en este tema:',
      promptErrorLine: '- {numero}: {pergunta}{motivo}',
      promptErrorCause: ' (motivo: {causa})',
      promptUnlockWithWriting: 'Ya conté lo que escribí arriba. No pidas otra vez esa parte: pregunta solo dónde el razonamiento empezó a desviarse. Después explica solo el punto que me faltó, con un ejemplo pequeño, y termina con una pregunta para que rehaga el paso en papel. No des la resolución completa de una vez.',
      promptUnlockWithoutWriting: 'Empieza preguntándome en una frase qué respondí y dónde me até. Después explica solo el punto que me faltó, con un ejemplo pequeño, y termina con una pregunta para que rehaga el paso en papel. No des la resolución completa de una vez.',
      promptHelpIntro: 'Tengo dificultad con esta pregunta del panel y quiero que me expliques el concepto con calma, sin dar la respuesta de inmediato.',
      promptHelpExpected: 'Resolución que voy a comprobar: {texto}',
      promptHelpLastAttempt: 'Lo que escribí en el último intento: {texto}',
      promptHelpInstructions: 'Empieza preguntándome en una frase qué ya entendí y dónde me até. Después reconstruye el razonamiento paso a paso, explicando de dónde viene cada idea o fórmula, con un ejemplo pequeño o una figura descrita. Termina con una pregunta para que rehaga el paso en papel. No des la resolución completa antes de que yo lo intente de nuevo y no registres nada en el panel.',
      sidebarLabel: 'Flashcards',
    };
    const zh = {
      panelTitle: '闪卡',
      openSettings: '打开插件设置',
      settingsUnavailable: '在此安装中找不到插件页面。请在侧边栏打开“插件”并选择“闪卡”。',
      examReview: '入学考试错题复习',
      examInDays: '距离考试还有{days}',
      examToday: '考试就在今天',
      examPassed: '考试已过去{days}',
      dayOne: '天',
      dayMany: '天',
      savedDisk: '已保存到磁盘',
      savedBrowser: '已保存到浏览器',
      savedSession: '仅本次会话',
      savedChecking: '正在检查保存位置',
      savedTitleDisk: '进度保存在电脑上的文件中，清除浏览器数据后仍会保留。',
      savedTitleBrowser: '进度保存在浏览器中。清除网站数据后会丢失。请使用“导出进度”保存一份。',
      savedTitleSession: '浏览器拒绝保存本地副本，磁盘也未响应。关闭标签页后本次会话的进度会丢失。请立即使用“导出进度”。',
      versionLabel: 'v{version}',
      simRunning: '模拟考试进行中 · 第{current}题，共{total}题',
      simFinishedSuffix: ' · 已完成',
      summaryFinished: '今天已完成',
      reviewedOne: '已复习{count}张',
      reviewedMany: '已复习{count}张',
      summaryQueue: '今日待复习{inQueue}/{pending} · 上限{limit}',
      doneOne: '已完成{count}张',
      doneMany: '已完成{count}张',
      summaryCap: '已达每日上限{limit} · {pending}张留待以后',
      cardOne: '{count}张卡片',
      cardMany: '{count}张卡片',
      hitOne: '{count}次答对',
      hitMany: '{count}次答对',
      missOne: '{count}次答错',
      missMany: '{count}次答错',
      wordCardOne: '张卡片',
      wordCardMany: '张卡片',
      wordHitOne: '次答对',
      wordHitMany: '次答对',
      wordMissOne: '次答错',
      wordMissMany: '次答错',
      sequenceDaysOne: '连续{count}天',
      sequenceDaysMany: '连续{count}天',
      noSequence: '暂无连续记录',
      reviewOne: '{count}次复习',
      reviewMany: '{count}次复习',
      constanciaAria: '最近{days}天：{reviews}，{sequence}。',
      constanciaTitle: '坚持记录 · 近{days}天{reviews}',
      constanciaWindowTitle: '显示最近{days}天',
      constanciaNoHistory: '标记从本版本的第一次复习开始。',
      constanciaDayTitle: '{date}：{reviews}',
      evolutionWeek: '本周：+{hits} {hitWord}，+{misses} {missWord}',
      evolutionLastWeek: ' · 上周：+{hits}和+{misses}',
      rumoTitleDays: '冲刺考试 · 还有{days}',
      rumoTitleToday: '冲刺考试 · 今天',
      rumoTitlePassed: '冲刺考试 · 考试已过去{days}',
      rumoNoPending: '没有待复习的卡片。可以用今天提前复习或做一次模拟考试。',
      rumoPendingOne: '待复习{count}张卡片',
      rumoPendingMany: '待复习{count}张卡片',
      rumoPace: ' · 每天{rate}张即可在考前清空',
      rumoLoadTitle: '未来7天的复习量',
      rumoLoadAria: '未来七天复习量：{list}。',
      dayCardsTitle: '{date}：{count}{cardWord}',
      rumoNone: '未来七天没有安排复习。',
      resultCorrect: '答对了。下次复习：{date}。',
      resultWrongCause: '答错原因：{cause}。下次复习：{date}。',
      resultWrong: '答错了。下次复习：{date}。',
      noticeWrongNoCause: '答错了，未标记原因。下次复习：{date}。',
      resultPendingVariation: '已有待完成的变式：{number}。',
      btnReviewVariationNow: '立即复习变式',
      btnGenerateVariation: '生成新变式',
      btnOpeningConversation: '正在打开对话…',
      btnUnlockChat: '在对话中答疑',
      btnClose: '关闭',
      btnCancel: '取消',
      btnRetry: '重试',
      causeConceptLabel: '知识缺口',
      causeCountLabel: '计算失误',
      causeReadingLabel: '审题失误',
      causeConceptTitle: '知识缺口：不掌握该内容',
      causeCountTitle: '计算或分心：会做但算错',
      causeReadingTitle: '审题：理解错了题目要求',
      causeConceptShort: '知识缺口',
      causeCountShort: '计算',
      causeReadingShort: '审题',
      causeConceptPlural: '知识缺口',
      causeCountPlural: '计算失误',
      causeReadingPlural: '审题失误',
      levelAria: '等级{level}/{max}',
      sealMastered: '已掌握',
      sealAttention: '需关注',
      sealNoCard: '无卡片',
      cardArchivedSuffix: ' · 已归档',
      cardInQueueSuffix: ' · 在今日队列',
      btnEdit: '编辑',
      btnRestore: '恢复',
      btnArchive: '归档',
      btnReviewNow: '立即复习',
      btnReviewNowCaps: '立即复习',
      nextReview: '下次 {date}',
      noReview: '未安排复习',
      streakSuffix: ' · 连续答错{count}次',
      formLabelStatement: '完整题目',
      formPlaceholderStatement: '情境、数据和所求。之后打开卡片的人不会手边有试卷。',
      formLabelResolution: '待核对的解析',
      formPlaceholderResolution: '思路和答案。',
      formLabelHint: '提示（可选）',
      formPlaceholderHint: '简短的提示，不给出答案。',
      formLabelHint2: '提示2（可选）',
      formPlaceholderHint2: '第一步或公式。',
      formLabelSubject: '科目',
      formPlaceholderSubject: '例：数学',
      formLabelTopic: '主题',
      formPlaceholderTopic: '例：百分比',
      formLabelTag: '主题标签',
      formPlaceholderTag: '例：有机化学 - 共价键',
      formTitleNew: '新增错题',
      btnSaveDifficulty: '保存错题',
      btnSaveEdit: '保存修改',
      imageOptional: '图片（可选）',
      imageRemove: '移除图片',
      imageChoose: '选择图片',
      imageSending: '正在上传…',
      imagePasteHint: '或在表单中粘贴图片',
      imageMissing: '磁盘上找不到这张卡片的图片。',
      imageAltFallback: '卡片图片',
      ariaNewThemeName: '主题新名称',
      btnSaveThemeName: '保存名称',
      btnCloseCards: '收起卡片',
      btnCardsCount: '卡片（{count}）',
      btnEditThemeName: '重命名主题',
      btnMerge: '合并',
      mergeInto: '合并到',
      mergeTargetAria: '目标主题',
      chooseTheme: '选择主题',
      btnMergeAction: '合并',
      searchOptions: '搜索选项',
      noMatches: '没有匹配的选项',
      clearSearch: '清除搜索',
      levelOf: '{level}/{max}',
      dueToday: '今日到期{count}张',
      motivos: '原因：{list}',
      lastWeekLine: '上周：+{hits}次答对，+{misses}次答错',
      themeEmpty: '该主题还没有卡片。',
      activeOne: '{count}张启用',
      activeMany: '{count}张启用',
      archivedOne: '{count}张已归档',
      archivedMany: '{count}张已归档',
      btnHideArchived: '隐藏已归档',
      btnShowArchived: '查看已归档（{count}）',
      themesSummaryEmpty: '还没有主题',
      themesSummaryNoAttention: '没有需关注的主题',
      themesSummaryAttention: '{count}个主题需关注',
      worstMateriaSuffix: ' · 最弱：{materia} {percent}%',
      diagnosisTitle: '按科目诊断',
      diagnosisFilterTitle: '筛选{materia}主题',
      noData: '暂无数据',
      filterAll: '全部',
      filterAttention: '需关注',
      filterDueToday: '今日到期',
      filterMastered: '已掌握',
      filterEmpacotados: '卡壳',
      filterAllSubjects: '所有科目',
      searchPlaceholder: '搜索主题、科目或题目',
      searchAria: '搜索主题',
      btnClearSearch: '清除搜索',
      themesCount: '{shown}/{total}个主题',
      activeFiltersSuffix: ' · 已筛选',
      themesDetails: '主题（{count}）· {summary}',
      causesSummary: '错误原因：{list}。包含通过对话登记的题目诊断。',
      themesEmpty: '每道题的标签会在首次复习或向代理报告结果后显示在这里。',
      noFilteredThemes: '没有符合这些筛选条件的主题。',
      btnClearFilters: '清除筛选',
      btnShowLessThemes: '收起主题',
      btnShowAllThemes: '查看全部主题（{count}）',
      dailyCapTitle: '已达每日上限。',
      dailyCapBodyOne: '今天已复习{done}次，上限为{limit}。{pending}张逾期卡片留到以后。',
      dailyCapBodyMany: '今天已复习{done}次，上限为{limit}。{pending}张逾期卡片留到以后。',
      dailyCapNote: '超出部分不会改期：它们仍算逾期，明天会排在新卡片之前。',
      btnReleaseMore: '今天再释放{step}次',
      noticeMoreReviews: '今天额外释放{step}次复习。',
      allDoneTitle: '今天全部完成。',
      nextReviewLine: '下次复习：{date}，{materia} · {tema}',
      noReviewScheduled: '没有安排的复习。',
      allDoneHint: '可以把下次复习提前到今天，或直接做小测验，无需滚动到底部。',
      btnAdvanceOne: '提前1次复习',
      btnOpenMiniTest: '打开小测验',
      hintLabel1: '提示1',
      hintLabelSingle: '提示',
      hintLabel2: '提示2，更接近第一步',
      hintLabel2Single: '提示，更接近第一步',
      btnShowHintsPlural: '查看提示',
      btnShowHintsSingle: '查看提示',
      leechWarnTitle: '卡壳卡片：连续答错{count}次',
      leechWarnBody: '可能这道题一次问得太多。把它拆成更小的问题，或先复习基础概念再试。',
      btnCreateSmallCard: '创建更小的卡片',
      lastTimeWrote: '上次你写道',
      explanationLabel: '我的解题过程（可选，下次复习时显示）',
      explanationPlaceholder: '用一句话写下你的思路，或卡住的地方。',
      btnCorrect: '答对了',
      btnAskHelp: '请求帮助',
      btnSnooze: '推迟到明天',
      wrongFor: '答错原因：',
      btnShowAnswer: '显示答案',
      btnShowGapOne: '显示填空',
      btnShowGapMany: '显示填空',
      chatBadge: ' · 来自对话',
      originalCauseSuffix: ' · 原始原因：{cause}',
      variationOf: ' · {number}的变式',
      variationsListPrefix: '这张卡片的变式：',
      variationPendingSuffix: '（待完成）',
      variationAnsweredSuffix: '（已作答）',
      writeOnPaper: '在纸上写出：',
      btnNewDifficulty: '添加错题',
      btnCloseForm: '关闭表单',
      btnMiniTest: '小测验',
      btnCloseMiniTest: '关闭小测验',
      btnUndoLast: '撤销上次作答',
      extraCardsTitle: '额外错题（{count}）',
      originChat: '来自对话',
      originManual: '手动',
      badgeLeech: '卡壳',
      btnRemove: '移除',
      simTitle: '小测验',
      simDescFree: '用累计错题组成的限时练习。自由练习模式下，答案只留在总结中，不影响复习计划。',
      simDescNormal: '用累计错题组成的限时练习，混合多个科目。作答计入复习。',
      labelArea: '领域',
      pillAll: '全部',
      labelSubject: '科目',
      labelFocus: '重点',
      focusAllErrors: '所有错题',
      focusAttention: '仅需关注',
      focusStuck: '仅卡壳',
      treinoLivreLabel: '自由练习（不影响复习计划）',
      labelQuestions: '题目数量',
      labelTimePerItem: '每题时间',
      time2min: '2分钟',
      time25min: '2.5分钟',
      time3min: '3分钟',
      btnStart: '开始',
      simProgress: '小测验 · 第{current}/{total}题',
      simFilterAttention: '仅需关注',
      simFilterStuck: '仅卡壳',
      simFilterFree: '自由练习',
      simFinishedTitle: '测验完成',
      simFreeWarning: '自由练习模式：未写入复习计划和主题得分。',
      simSkippedOne: '跳过{count}题',
      simSkippedMany: '跳过{count}题',
      simNotReached: '未答{count}题',
      simTotalTime: '总计{time}',
      simAverageTime: '平均每题{time}',
      simPerSubject: '{materia}：答对{hits} · 答错{misses} · 跳过{skipped}',
      simAnswerCorrect: '答对',
      simAnswerWrong: '答错',
      simAnswerWrongCause: '答错（{cause}）',
      simAnswerSkipped: '跳过',
      simAnswerNotReached: '未答',
      simTimeUp: ' · 时间到',
      simItemFallback: '题目',
      btnNewSim: '新测验',
      btnShowSummary: '查看总结',
      btnNextQuestion: '下一题',
      btnSkip: '跳过',
      simHowWasIt: '结果如何？',
      simRemovedCard: '这张卡片在测验期间已从列表移除。跳过以继续。',
      areaExatas: '理科',
      areaHumanas: '文科',
      areaLinguagens: '语言',
      areaBiologicas: '生物',
      areaOutras: '其他',
      modeOn: '对话提交已开启。可在插件设置中调整。',
      modeOff: '对话提交已关闭。可在插件设置中调整。',
      modeChecking: '正在检查服务器上的对话提交设置…',
      reviewsPerDay: '每天复习上限',
      dailyLimitTitle: '每天最多显示{count}次复习',
      dailyLimitNote: '超出上限的内容会留到以后，而不会变成一堵卡片墙。',
      noticeDailyLimit: '每日上限设为{count}次复习。',
      errorDailyLimit: '无法将上限保存到服务器，数值未更改。',
      sourcesTitle: '参考来源',
      domainOne: '{count}个域名',
      domainMany: '{count}个域名',
      sourcesLoading: '正在从服务器读取参考来源…',
      sourcesLockedEmpty: '来源限制已开启，但列表为空：在你添加域名之前，代理不会在此文件夹中打开任何页面。',
      sourcesLocked: '来源限制已开启：代理只能打开这些域名下的页面。其余会被拦截并显示在下方。',
      sourcesOff: '已关闭：代理可以打开任何网站。下方列表仍会保存。',
      sourcesRequestsOn: '代理可在对话中请求解锁网站，经你授权后放行。',
      sourcesRequestsOff: '只有面板可以解除域名限制：代理无法打开列表之外的网站。',
      sourcesConfigNote: '可在插件设置中开启、关闭并允许请求。',
      sourcesEmpty: '列表中没有域名。',
      showDomains: '显示域名',
      removeDomainTitle: '从来源中移除{domain}',
      domainInputPlaceholder: 'google.com.br 或 https://google.com.br',
      domainInputAria: '要添加的域名',
      btnAdd: '添加',
      sourcesHint: '对子域名同样生效：google.com.br 会放行 www.google.com.br。不要使用 br 或 com 这类通用后缀。',
      blockedTitle: '被拦截的尝试（{count}）',
      blockedHint: '代理尝试打开但被拦截的域名。如果来源合适，可以将其放行。',
      attemptOne: '{count}次尝试',
      attemptMany: '{count}次尝试',
      btnUnlock: '放行',
      btnRefresh: '刷新',
      btnClearList: '清空列表',
      noticeSourceEmptyInput: '请输入要添加的域名。',
      noticeSourceRejected: '域名被拒绝。',
      noticeSourceAdded: '已将域名添加到参考来源。',
      noticeSourceRemoveError: '无法移除域名。',
      noticeSourceRemoved: '已从参考来源移除域名。',
      noticeSourceUnlockError: '无法放行该域名。',
      noticeSourceUnlocked: '已放行域名{host}。',
      noticeBlockedCleared: '已清空被拦截的尝试列表。',
      noticeBlockedClearError: '无法清空尝试列表。',
      serverNoResponse: '服务器未响应',
      localModeTitle: '磁盘未响应：进度仅保存在此浏览器中。',
      localModeNoSave: '不会保存到电脑，也不会自动备份。这里作答的内容要等主机恢复后才会同步到其他设备。如需副本，请立即导出进度。',
      localModeNoLocal: '此外，浏览器拒绝保存本地副本。现在作答只保存在此标签页内存中，关闭即丢失。请立即导出进度。',
      noticeChatVariationOpening: '正在打开对话以生成变式…',
      noticeChatHelpOpening: '正在打开对话以讲解题目…',
      noticeChatUnlockOpening: '正在打开对话以解答疑问…',
      noticeChatVariationOpened: '对话已打开。代理登记后，变式会进入面板。',
      noticeChatHelpOpened: '已打开对话讲解题目。',
      noticeChatUnlockOpened: '已打开对话解答疑问。',
      noticeChatOpenError: '无法打开对话：{message}。',
      noticeUnknownError: '未知错误',
      noticeSnoozed: '已推迟到明天。',
      noticeUndone: '已撤销上次作答。',
      noticeThemeRenamed: '主题已重命名。',
      noticeThemeExists: '已存在同名主题。',
      noticeThemeEmpty: '主题名称不能为空。',
      noticeThemeRenameError: '无法重命名主题。',
      noticeEditRequired: '请填写卡片的问题和解析。',
      noticeEditSaved: '卡片已编辑。进度和复习安排保持不变。',
      noticeImageAttached: '图片已添加。',
      noticeImageAttachError: '无法添加图片：{message}。',
      noticeCardArchived: '卡片已归档，仍保留在主题历史中。',
      noticeCardRestored: '卡片已恢复到队列。',
      noticeAnsweredToday: '这道题今天已在另一台设备上作答。',
      noticeAlreadyInQueue: '这道题已在今日队列中。',
      noticeQuestionUnavailable: '这道题已不可用。',
      noticeNoFutureReview: '没有今天未作答的可提前复习题目。',
      noticeCardAlreadyInQueue: '这张卡片已在今日队列中。',
      noticePulled: '已提前到今天：{materia} · {numero} · {tag}。',
      noticeExtraSlot: '已在上限中额外释放一个名额。',
      noticeSimNoErrors: '还没有答错过的卡片可用来生成测验。',
      noticeSimNoFilter: '该筛选条件下没有答错过的卡片。',
      noticeSimStartedFewer: '本次练习共{count}题：累计错题只有这么多。',
      noticeSimStarted: '测验共{count}题，祝顺利。',
      noticeSimClosed: '测验已结束。',
      noticeTimeUp: '时间到。请标记结果或跳过。',
      noticeTooLarge: '进度超过服务器的 512 KB 上限，本次保存未写入磁盘。请导出进度并移除卡片或图片以恢复保存。',
      noticeNewChatCard: '对话发来了一道新错题。',
      noticeThemeProgress: '对话更新了主题进度。',
      noticeOtherDevice: '已从另一台设备更新。',
      noticeMergeNoTarget: '请选择目标主题。',
      noticeMergeSame: '请选择另一个主题进行合并。',
      noticeMergeError: '无法合并主题。',
      noticeMerged: '主题已合并。等级、答对和答错次数已累加。',
      noticeSmallCard: '请就同一主题写一道更小的题目。',
      noticeAddRequired: '请填写新错题的问题和答案。',
      noticeCardAdded: '错题已添加，已在今日队列中。',
      noticeCardRemoved: '错题已移除。',
      removeCardTitle: '移除错题？',
      removeCardBody: '移除此错题及其进度？',
      btnRemoveConfirm: '移除',
      mergeModalTitle: '合并主题？',
      mergeModalBody: '将“{from}”合并到“{to}”？\n\n等级取加权平均，答对和答错次数相加，卡片移到目标主题。原主题名称会消失。',
      importConfirmTitle: '替换进度？',
      importConfirmBody: '用文件中的卡片和进度替换当前内容？备份之后创建的卡片会移出列表。',
      btnImportConfirm: '导入',
      settingsTitle: '插件设置',
      settingsSubtitle: '适用于整个插件，修改后立即保存。',
      settingsTabsLabel: '设置分类',
      tabGeneral: '常规',
      tabSources: '提交与来源',
      tabBackup: '备份',
      settingsLoading: '正在从服务器读取设置…',
      errorBrowserSettings: '此浏览器无法连接服务器，无法在此读取或保存设置。',
      errorLoadSettings: '无法从服务器读取设置，请重试。',
      errorBrowserSave: '此浏览器无法连接服务器，设置未更改。',
      errorSaveSettings: '无法保存设置。',
      noticeSubmitOn: '对话提交已开启。',
      noticeSubmitOff: '对话提交已关闭。',
      noticeSourcesOn: '来源限制已开启。',
      noticeSourcesOff: '来源限制已关闭。',
      noticeRequestsOn: '已允许解锁请求。',
      noticeRequestsOff: '已关闭解锁请求。',
      settingSubmitLabel: '从对话发送错题和结果',
      settingSubmitDescOn: '已开启。此文件夹中的任何对话都可以发送答错的题目、困难主题或在面板外做题的结果。',
      settingSubmitDescOff: '已关闭。对话不会发送任何内容；面板表单仍可正常使用。',
      settingSourcesLabel: '仅从学习来源查询',
      settingSourcesDescOn: '在此文件夹的对话中，代理只能打开面板列表中域名的页面。其余会被拦截并出现在尝试记录中。',
      settingSourcesDescOff: '已关闭：代理可以打开任何网站。面板列表仍会保存。',
      settingRequestsLabel: '允许代理请求解锁网站',
      settingRequestsDescOn: '当合法的读取被拦截时，代理可以在对话中请求该域名。请求会显示出来，由你授权后才会加入列表。',
      settingRequestsDescOff: '只有面板可以解除域名限制。代理仍无法打开列表之外的网站。',
      studyFolder: '学习文件夹',
      studyFolderDesc: '在此文件夹中打开的对话会获得提交工具和来源限制，并在侧边栏中归入该文件夹。“请求帮助”、“生成新变式”和“在对话中答疑”按钮也会在此文件夹中打开新对话。已打开的对话保留原有工具；新文件夹适用于之后打开的对话。',
      studyFolderPlaceholder: '/学习文件夹路径',
      btnChooseFolder: '选择文件夹',
      btnSaveFolder: '保存文件夹',
      studyFolderHelpEmpty: '未设置文件夹时，任何对话都不会获得这些工具，生成的对话会归入“无文件夹”。面板仍可正常使用。',
      studyFolderHelp: '将字段留空并保存，可关闭之后对话中的工具。',
      noticeFolderCleared: '已清除学习文件夹。',
      noticeFolderSaved: '学习文件夹已保存。',
      noticePickerUnavailable: '此 DSH 没有文件夹选择器。请在字段中输入路径。',
      noticeFolderPicked: '已选择文件夹。点击“保存文件夹”以应用。',
      noticePickerError: '无法打开文件夹选择器。请在字段中输入路径。',
      examDateLabel: '考试日期',
      examDateDesc: '设置日期后，面板会显示距离考试的天数以及清空待复习卡片所需的速度。留空则隐藏倒计时。',
      btnSaveDate: '保存日期',
      noticeDateCleared: '考试日期已清除。',
      noticeDateSaved: '考试日期已保存。',
      examNameLabel: '考试名称',
      examNameDesc: '显示在面板顶部。留空则只显示“vestibular”。',
      examNamePlaceholder: '例：Fuvest',
      btnSaveName: '保存名称',
      noticeNameSaved: '考试名称已保存。',
      backupTitle: '进度备份',
      backupDesc: '将卡片、进度、主题和坚持记录导出为 JSON 文件。导入会用文件中的卡片和进度替换当前内容。',
      btnExportProgress: '导出进度',
      btnExportCsv: '导出卡片（CSV）',
      btnImport: '导入',
      btnPreparing: '正在准备…',
      btnBuilding: '正在生成…',
      btnImporting: '正在导入…',
      errorBrowserBackup: '此浏览器无法连接服务器，无法生成备份。',
      noticeBackupDownloaded: '备份已下载。',
      noticeBackupError: '现在无法下载备份。',
      errorBrowserCsv: '此浏览器无法连接服务器，无法生成列表。',
      noticeCsvError: '现在无法下载列表。',
      noticeCsvDownloadedOne: '已下载{count}张卡片为 CSV。',
      noticeCsvDownloadedMany: '已下载{count}张卡片为 CSV。',
      errorBrowserImport: '此浏览器无法连接服务器，进度未导入。',
      errorImportRead: '导入前无法读取当前进度，内容未更改。',
      noticeImported: '进度已导入。打开面板查看卡片。',
      noticeImportError: '无法导入文件，进度未更改。',
      backupInvalidJson: '文件不是有效的 JSON。',
      backupNotBackup: '文件看起来不是备份。',
      backupWrongApp: '此文件不是来自 dsh-flashcards。',
      backupNoProgress: '文件缺少有效的进度块。',
      backupCardsInvalid: '卡片列表无效。',
      backupDeletedInvalid: '已移除列表无效。',
      backupCardIncomplete: '文件中有一张卡片不完整。',
      overriddenLabel: '已覆盖',
      resetLabel: '重置',
      invalidValue: '无效值',
      chatServiceMissing: '此面板未找到对话服务',
      chatNavigatorMissing: '此面板未找到对话导航器',
      chatSendRefused: '消息发送被拒绝',
      imageChooseType: '请选择 PNG、JPEG 或 WebP 图片。',
      imagePrepareUnsupported: '此浏览器无法处理该图片。',
      imagePrepareFailed: '无法处理该图片。',
      imageReadFailed: '无法读取图片。',
      imageInvalid: '文件不是有效图片。',
      imageUploadFailed: '图片上传失败',
      imageServerMissing: '服务器未返回图片',
      variationsReadyTitle: '待复习变式（{count}）',
      variationsReadyHint: '它们用另一个题目情境检验概念，今天因上限未排入。',
      fromCard: '来自 {number}',
      cardRemoved: '已移除的卡片',
      futureQuestionsTitle: '未来题目（{count}）',
      futureQuestionsHint: '这些题目尚未到期。“立即作答”会把题目提前加入今日队列，包括今天已作答的题目。',
      btnAnswerNow: '立即作答',
      answeredTodayBadge: '今日已作答',
      btnShowAllFuture: '查看全部（{count}）',
      btnShowLess: '收起',
      rewriteTitle: '需要改写（{count}）',
      rewriteHint: '这些卡片连续答错 {count} 次或更多。把题目拆成更小的部分，或先复习基础概念再试。',
      streakErrorOne: '连续答错{count}次',
      streakErrorMany: '连续答错{count}次',
      btnCreateSmall: '创建更小',
      relativeInDays: '{days}后',
      promptVariationIntro: '我想要一张面板闪卡的等价变式，用来检验我是掌握了方法还是只记住了答案。',
      promptVariationOriginal: '原卡片：{numero} · {tag}',
      promptStatement: '题目：{texto}',
      promptQuestion: '题目：{texto}',
      promptVariationAnswer: '我核对过的解析：{texto}',
      promptVariationInstructions: '保持方法、概念和难度不变。改变数字、名称和情境（历史、科学或日常），不要重复原题目的陈述。',
      promptVariationRegister: '写完后，用 registrar_dificuldade 登记到面板，variacaoDe: "{id}"，包含 pergunta（新题的完整题干，含情境和数据）、resposta、dica（不给出答案的提示思路）和 dica2（第一步或公式）。不要照抄原解析。',
      promptTopicContext: '主题背景：等级 {level}/5，答对 {hits} 次，答错 {misses} 次。',
      promptUnlockIntro: '我在闪卡面板复习时答错了这张卡片。我想弄懂概念，而不是直接得到完整答案。',
      promptExpectedAnswer: '预期解析：{texto}',
      promptReasonMarked: '我标记的原因：{motivo}',
      promptReasonNone: '未标记原因',
      promptMyAttempt: '我这次尝试写的内容：{texto}',
      promptTopicLine: '主题：{label}（等级 {level}/5，答对 {hits} 次，答错 {misses} 次）。',
      promptTopicSimple: '主题：{tag}。',
      promptLastErrors: '我最近在这个主题上的错误：',
      promptErrorLine: '- {numero}: {pergunta}{motivo}',
      promptErrorCause: '（原因：{causa}）',
      promptUnlockWithWriting: '我已经在上面写了我的过程。不要再问这一部分：只需问我思路从哪里开始偏离。然后只讲我遗漏的那个点，举一个小例子，最后用一个问题让我在纸上重做那一步。不要一次给出完整解析。',
      promptUnlockWithoutWriting: '先用一句话问我答了什么、卡在哪里。然后只讲我遗漏的那个点，举一个小例子，最后用一个问题让我在纸上重做那一步。不要一次给出完整解析。',
      promptHelpIntro: '这道面板里的题目我不太会，希望你先慢慢讲清楚概念，不要一上来就给答案。',
      promptHelpExpected: '我将核对的解析：{texto}',
      promptHelpLastAttempt: '我上次尝试写的内容：{texto}',
      promptHelpInstructions: '先用一句话问我已经理解了什么、卡在哪里。然后逐步重建推理过程，解释每个想法或公式从哪里来，可以举一个小例子或描述一幅图。最后用一个问题让我在纸上重做那一步。在我再次尝试之前不要给出完整解析，也不要在面板里登记任何内容。',
      sidebarLabel: '闪卡',
    };
    const DICTIONARIES = { en, pt, es, zh };

    function interpolate(template, vars) {
      return String(template === undefined || template === null ? '' : template)
        .replace(/\{(\w+)\}/g, (match, name) => (
          vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
        ));
    }

    function makeTranslator(dictionary, fallback) {
      return (key, vars) => {
        const value = dictionary[key] !== undefined
          ? dictionary[key]
          : (fallback && fallback[key] !== undefined ? fallback[key] : key);
        return interpolate(value, vars);
      };
    }

    // Tradução de reserva para chamadas puras de lógica e testes fora do slot.
    const defaultT = makeTranslator(pt, en);

    const CAUSA_I18N = {
      conceito: {
        label: 'causeConceptLabel',
        title: 'causeConceptTitle',
        short: 'causeConceptShort',
        plural: 'causeConceptPlural',
      },
      conta: {
        label: 'causeCountLabel',
        title: 'causeCountTitle',
        short: 'causeCountShort',
        plural: 'causeCountPlural',
      },
      leitura: {
        label: 'causeReadingLabel',
        title: 'causeReadingTitle',
        short: 'causeReadingShort',
        plural: 'causeReadingPlural',
      },
    };

    function causaTexto(t, causa, parte) {
      const entrada = CAUSA_I18N[causa];
      return entrada && entrada[parte] ? t(entrada[parte]) : '';
    }

    const AREA_I18N = {
      Exatas: 'areaExatas',
      Humanas: 'areaHumanas',
      Linguagens: 'areaLinguagens',
      Biológicas: 'areaBiologicas',
      Outras: 'areaOutras',
    };

    function areaTexto(t, area) {
      return t(AREA_I18N[area] || 'areaOutras');
    }

    function contar(t, quantidade, chaveUm, chaveMuitos) {
      return t(quantidade === 1 ? chaveUm : chaveMuitos, { count: quantidade });
    }

    function palavra(t, quantidade, chaveUm, chaveMuitos) {
      return t(quantidade === 1 ? chaveUm : chaveMuitos);
    }

    // Selector unico pesquisavel, adaptado do asset da skill para o factory
    // lazy-CJS. A busca ignora acento e caixa e o Menu nativo cuida do teclado.
    function filterOptions(options, query) {
      const needle = String(query ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase();
      if (needle === '') return options;
      return options.filter((option) => String(option.label ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase()
        .includes(needle));
    }

    function createSearchableSelect({ React: R, Menu: M }) {
      const c = R.createElement;
      function SearchableSelect({
        label, value, options, onChange, placeholder, searchLabel, emptyMessage,
        clearLabel, disabled = false, portal = false,
      }) {
        const [open, setOpen] = R.useState(false);
        const [query, setQuery] = R.useState('');
        const selected = options.find((option) => option.value === value);
        const visible = filterOptions(options, query);
        const items = visible.map((option) => ({
          id: String(option.value),
          label: option.label,
          disabled: option.disabled === true,
        }));
        function close() {
          setOpen(false);
          setQuery('');
        }
        const anchor = c(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            disabled,
            onClick: () => {
              if (open) close();
              else {
                setQuery('');
                setOpen(true);
              }
            },
            style: searchableTriggerStyle,
          },
          selected === undefined ? placeholder : selected.label,
        );
        return c(
          'div',
          { style: searchableFieldStyle, 'data-searchable-select': true },
          c('span', { style: searchableLabelStyle }, label),
          c(M, {
            open,
            anchor,
            items,
            selectedId: selected === undefined ? undefined : String(selected.value),
            onSelect: (id) => {
              const next = options.find((option) => String(option.value) === id);
              if (next !== undefined) onChange(next.value);
              close();
            },
            onClose: close,
            search: {
              label: searchLabel,
              value: query,
              onChange: setQuery,
              clearLabel,
              emptyMessage,
            },
            maxVisibleRows: 10,
            portal,
            align: 'start',
            side: 'bottom',
          }),
        );
      }
      return SearchableSelect;
    }

    const searchableFieldStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
    const searchableLabelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
    const searchableTriggerStyle = {
      minWidth: 160,
      width: '100%',
      minHeight: 32,
      padding: '6px 10px',
      textAlign: 'left',
      color: 'var(--dsw-alias-label-primary)',
      background: 'var(--dsw-alias-bg-layer-1)',
      border: '1px solid var(--dsw-alias-border-l4)',
      borderRadius: 'var(--dsw-radius-md)',
      cursor: 'pointer',
    };

    // Multi-select pesquisavel local (asset da skill), disponivel para campos
    // com varios valores de uma lista; a selecao fica visivel por Checkbox.
    function createSearchableMultiSelect({ React: R, Input: I, Checkbox: Cb }) {
      const c = R.createElement;
      function SearchableMultiSelect({
        label, values, options, onChange, summary, placeholder, searchLabel,
        emptyMessage, clearLabel, disabled = false,
      }) {
        const [open, setOpen] = R.useState(false);
        const [query, setQuery] = R.useState('');
        const rootRef = R.useRef(null);
        const inputRef = R.useRef(null);
        const selectedSet = new Set(values);
        const selectedOptions = options.filter((option) => selectedSet.has(option.value));
        const visible = filterOptions(options, query);
        function close() {
          setOpen(false);
          setQuery('');
        }
        R.useEffect(() => {
          if (!open) return undefined;
          function onPointerDown(event) {
            if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
              close();
            }
          }
          function onKeyDown(event) {
            if (event.key === 'Escape') close();
          }
          document.addEventListener('pointerdown', onPointerDown);
          document.addEventListener('keydown', onKeyDown);
          inputRef.current?.focus();
          return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
          };
        }, [open]);
        function toggle(optionValue) {
          const next = selectedSet.has(optionValue)
            ? values.filter((item) => item !== optionValue)
            : [...values, optionValue];
          onChange(next);
        }
        const trigger = c(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-haspopup': 'true',
            'aria-expanded': open,
            disabled,
            onClick: () => {
              if (open) close();
              else setOpen(true);
            },
            style: searchableTriggerStyle,
          },
          selectedOptions.length === 0 ? placeholder : summary(selectedOptions),
        );
        const panel = open
          ? c(
            'div',
            { role: 'group', 'aria-label': label, style: multiPanelStyle },
            c(I, {
              ref: inputRef,
              value: query,
              onChange: (event) => setQuery(event.target.value),
              placeholder: searchLabel,
              'aria-label': searchLabel,
            }),
            visible.length === 0
              ? c('p', { role: 'status', style: multiEmptyStyle }, emptyMessage)
              : c(
                'div',
                { style: multiOptionsStyle },
                visible.map((option) => c(Cb, {
                  key: String(option.value),
                  label: option.label,
                  checked: selectedSet.has(option.value),
                  disabled: option.disabled === true,
                  onChange: () => toggle(option.value),
                })),
              ),
            c(
              'div',
              { style: multiFooterStyle },
              c(
                'button',
                {
                  type: 'button',
                  disabled: values.length === 0,
                  onClick: () => onChange([]),
                  style: multiClearStyle,
                },
                clearLabel,
              ),
            ),
          )
          : null;
        return c(
          'div',
          { ref: rootRef, style: { position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 }, 'data-searchable-multi-select': true },
          c('span', { style: searchableLabelStyle }, label),
          trigger,
          panel,
        );
      }
      return SearchableMultiSelect;
    }

    const multiPanelStyle = {
      position: 'absolute',
      top: 'calc(100% + 4px)',
      left: 0,
      zIndex: 100,
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      width: 'min(360px, calc(100vw - 24px))',
      maxHeight: 320,
      overflow: 'auto',
      padding: 8,
      background: 'var(--dsw-alias-bg-layer-3)',
      border: '1px solid var(--dsw-alias-border-l2)',
      borderRadius: 'var(--dsw-radius-md)',
      boxShadow: 'var(--dsw-elevation-prominent)',
    };
    const multiOptionsStyle = { display: 'flex', flexDirection: 'column', gap: 6, padding: '2px 0' };
    const multiEmptyStyle = { margin: 0, padding: '8px 2px', color: 'var(--dsw-alias-label-tertiary)', fontSize: 12.5 };
    const multiFooterStyle = { display: 'flex', justifyContent: 'flex-end', paddingTop: 2 };
    const multiClearStyle = {
      border: 0,
      background: 'transparent',
      color: 'var(--dsw-alias-state-business-primary)',
      cursor: 'pointer',
      fontSize: 12.5,
    };

    const SearchableSelect = createSearchableSelect({ React, Menu });
    const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox });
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

    function montarPromptVariacao({ card, tema, t = defaultT }) {
      const tag = card.tag || defaultTag(card.materia, card.tema);
      const linhas = [
        t('promptVariationIntro'),
        '',
        t('promptVariationOriginal', { numero: card.numero, tag }),
        t('promptStatement', { texto: card.pergunta }),
        t('promptVariationAnswer', { texto: card.resposta }),
        '',
        t('promptVariationInstructions'),
        '',
        t('promptVariationRegister', { id: card.id }),
      ];
      if (tema) {
        linhas.push('', t('promptTopicContext', {
          level: tema.level,
          hits: tema.hits,
          misses: tema.misses,
        }));
      }
      return linhas.join('\n');
    }

    function montarPromptDestravar({ card, tema, motivo, erros, explicacao, t = defaultT }) {
      const linhas = [
        t('promptUnlockIntro'),
        '',
        t('promptQuestion', { texto: card.pergunta }),
        t('promptExpectedAnswer', { texto: card.resposta }),
        t('promptReasonMarked', {
          motivo: causaTexto(t, motivo, 'title') || t('promptReasonNone'),
        }),
      ];
      const escrito = normalizeExplicacao(explicacao);
      if (escrito) {
        linhas.push(t('promptMyAttempt', { texto: escrito.texto }));
      }
      if (tema) {
        linhas.push(t('promptTopicLine', {
          label: tema.label,
          level: tema.level,
          hits: tema.hits,
          misses: tema.misses,
        }));
      }
      if (Array.isArray(erros) && erros.length > 0) {
        linhas.push(t('promptLastErrors'));
        for (const item of erros) {
          const causa = item.rec.ultimaCausa
            ? t('promptErrorCause', { causa: causaTexto(t, item.rec.ultimaCausa, 'short') })
            : '';
          linhas.push(t('promptErrorLine', {
            numero: item.card.numero,
            pergunta: item.card.pergunta,
            motivo: causa,
          }));
        }
      }
      linhas.push(
        '',
        escrito ? t('promptUnlockWithWriting') : t('promptUnlockWithoutWriting'),
      );
      return linhas.join('\n');
    }

    function montarPromptAjuda({ card, tema, erros, explicacao, t = defaultT }) {
      const tag = card.tag || defaultTag(card.materia, card.tema);
      const linhas = [
        t('promptHelpIntro'),
        '',
        t('promptQuestion', { texto: card.pergunta }),
        t('promptHelpExpected', { texto: card.resposta }),
      ];
      if (tema) {
        linhas.push(t('promptTopicLine', {
          label: tema.label,
          level: tema.level,
          hits: tema.hits,
          misses: tema.misses,
        }));
      } else {
        linhas.push(t('promptTopicSimple', { tag }));
      }
      if (Array.isArray(erros) && erros.length > 0) {
        linhas.push(t('promptLastErrors'));
        for (const item of erros) {
          const causa = item.rec.ultimaCausa
            ? t('promptErrorCause', { causa: causaTexto(t, item.rec.ultimaCausa, 'short') })
            : '';
          linhas.push(t('promptErrorLine', {
            numero: item.card.numero,
            pergunta: item.card.pergunta,
            motivo: causa,
          }));
        }
      }
      const escrito = normalizeExplicacao(explicacao);
      if (escrito) {
        linhas.push(t('promptHelpLastAttempt', { texto: escrito.texto }));
      }
      linhas.push('', t('promptHelpInstructions'));
      return linhas.join('\n');
    }

    /**
     * Cria a conversa, manda o texto como mensagem da pessoa e abre a Conversa.
     * A referencia e liberada sempre, inclusive quando o envio falha.
     */
    async function abrirConversa({ sessions, uiWorkspace, workspaces, cwd, texto, t = defaultT }) {
      if (!sessions || typeof sessions.create !== 'function') {
        throw new Error(t('chatServiceMissing'));
      }
      if (!uiWorkspace || typeof uiWorkspace.openSession !== 'function') {
        throw new Error(t('chatNavigatorMissing'));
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
          throw new Error(detalhe || t('chatSendRefused'));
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
    function openPluginSettings(ctx, packageName, options = {}) {
      try {
        const navigation = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined;
        if (navigation === undefined || navigation === null || typeof navigation.openBundle !== 'function') return false;
        const result = navigation.openBundle(packageName);
        if (result === false) return false;
        const documentRef = options.document ?? (typeof document === 'undefined' ? undefined : document);
        const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3000;
        scrollToPluginSettings(documentRef, timeoutMs);
        return true;
      } catch {
        return false;
      }
    }

    function scrollToPluginSettings(documentRef, timeoutMs) {
      if (documentRef === undefined || documentRef === null) return;
      const started = Date.now();
      const step = () => {
        const element = documentRef.querySelector('[data-plugin-settings]');
        if (element !== null) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        if (Date.now() - started < timeoutMs) setTimeout(step, 150);
      };
      setTimeout(step, 200);
    }

    // Rola o painel ate o topo do cartao da pergunta. Sem cartao (fim da fila
    // ou teto atingido), sobe a rolagem do painel ate o comeco.
    function rolarParaTopoDoCartao(cartao, raiz) {
      if (cartao && typeof cartao.scrollIntoView === 'function') {
        cartao.scrollIntoView({ block: 'start', behavior: 'smooth' });
        return true;
      }
      if (raiz && typeof raiz.scrollTo === 'function') {
        raiz.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      return false;
    }

    function abrirConfiguracoesDoPlugin(ctx) {
      return openPluginSettings(ctx, PACKAGE_NAME);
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
    function comprimirImagem(file, t = defaultT) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
          reject(new Error(t('imageChooseType')));
          return;
        }
        if (typeof document === 'undefined' || typeof Image === 'undefined') {
          reject(new Error(t('imagePrepareUnsupported')));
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
            reject(new Error(t('imagePrepareUnsupported')));
            return;
          }
          ctx.drawImage(imagem, 0, 0, largura, altura);
          URL.revokeObjectURL(url);
          const tipo = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error(t('imagePrepareFailed')));
              return;
            }
            const leitor = new FileReader();
            leitor.onload = () => resolve({
              data: String(leitor.result).replace(/^data:[^;]+;base64,/, ''),
              mediaType: blob.type,
              width: largura,
              height: altura,
            });
            leitor.onerror = () => reject(new Error(t('imageReadFailed')));
            leitor.readAsDataURL(blob);
          }, tipo, 0.9);
        };
        imagem.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error(t('imageInvalid')));
        };
        imagem.src = url;
      });
    }

    /** Envia a imagem e devolve os metadados que o cartão guarda. */
    async function enviarImagem(dados, t = defaultT) {
      const resposta = await fetch(HOST_IMAGE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: dados.data }),
      });
      const corpo = await resposta.json().catch(() => null);
      if (!resposta.ok) {
        const detalhe = corpo && corpo.error && corpo.error.message;
        throw new Error(detalhe || t('imageUploadFailed'));
      }
      if (!corpo || !corpo.image || typeof corpo.image.id !== 'string') {
        throw new Error(t('imageServerMissing'));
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

    function parseBackup(text, t = defaultT) {
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return { ok: false, error: t('backupInvalidJson') };
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { ok: false, error: t('backupNotBackup') };
      }
      if (data.app !== APP_ID && !LEGACY_APP_IDS.includes(data.app)) {
        return { ok: false, error: t('backupWrongApp') };
      }
      if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
        return { ok: false, error: t('backupNoProgress') };
      }
      if (data.cards !== undefined && !Array.isArray(data.cards)) {
        return { ok: false, error: t('backupCardsInvalid') };
      }
      if (data.deleted !== undefined && !Array.isArray(data.deleted)) {
        return { ok: false, error: t('backupDeletedInvalid') };
      }
      const rawCards = data.cards || [];
      for (const card of rawCards) {
        if (!isRealCard(card)) return { ok: false, error: t('backupCardIncomplete') };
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
    const AZUL = 'var(--dsw-alias-state-business-primary)';
    const VERDE = 'var(--dsw-alias-state-success-primary)';
    const AMBAR = 'var(--dsw-alias-state-warn-primary)';
    const AMBAR_TEXTO = 'var(--dsw-alias-state-warn-label)';
    const VERMELHO = 'var(--dsw-alias-state-error-primary)';

    const FOCO_CSS = '[data-flashcards-panel] button:focus-visible,'
      + '[data-flashcards-panel] input:focus-visible,'
      + '[data-flashcards-panel] textarea:focus-visible,'
      + '[data-flashcards-panel] a:focus-visible{'
      + 'outline:2px solid var(--dsw-alias-state-business-primary);'
      + 'outline-offset:2px;}'
      + '.fc-input{display:flex;width:100%;box-sizing:border-box;}'
      + '.fc-input>input{width:100%;min-width:0;}'
      + '[data-plugin-settings] button:focus-visible,[data-plugin-settings] input:focus-visible,'
      + '[data-plugin-settings] textarea:focus-visible,[data-plugin-settings] a:focus-visible{'
      + 'outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}';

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
        background: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)',
      },
      dica: { fontSize: '13px', lineHeight: 1.5, background: FUNDO_SUAVE, borderLeft: '3px solid var(--dsw-alias-state-warn-primary)', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', whiteSpace: 'pre-wrap' },
      resposta: { fontSize: '14px', lineHeight: 1.5, background: FUNDO_SUAVE, borderRadius: '8px', padding: '12px', marginBottom: '12px', whiteSpace: 'pre-wrap' },
      linha: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
      entrada: { width: '100%', boxSizing: 'border-box', fontSize: '13px', padding: '8px 10px', borderRadius: '8px', border: BORDA, background: 'var(--dsw-alias-bg-layer-1)', color: TEXTO },
      tag: {
        display: 'inline-block',
        fontSize: '12px',
        fontWeight: 600,
        color: AZUL,
        background: FUNDO_SUAVE,
        border: '1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent)',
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
        background: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent)',
        borderLeft: '3px solid var(--dsw-alias-state-warn-primary)',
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
      const t = props && typeof props.t === 'function' ? props.t : defaultT;
      const [falhou, setFalhou] = React.useState(false);
      if (!imagem) return null;
      const url = HOST_IMAGE + '/' + imagem.id;
      if (falhou) {
        return h('div', { style: { ...estilos.muted, marginBottom: '10px' } },
          t('imageMissing'));
      }
      return h('a', {
        href: url,
        target: '_blank',
        rel: 'noreferrer',
        style: { display: 'block', marginBottom: '12px' },
      }, h('img', {
        src: url,
        alt: imagem.alt || t('imageAltFallback'),
        onError: () => setFalhou(true),
        style: { maxWidth: '100%', maxHeight: '360px', borderRadius: '8px', border: BORDA, display: 'block' },
      }));
    }

    /** Campo de imagem dos formulários, com prévia e remoção. */
    function campoImagem(imagem, enviando, aoEscolher, aoRemover, t = defaultT) {
      return h('div', { style: { marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, t('imageOptional')),
        imagem
          ? h('div', {},
              h('img', {
                src: HOST_IMAGE + '/' + imagem.id,
                alt: imagem.alt || t('imageAltFallback'),
                style: { maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', border: BORDA, display: 'block', marginBottom: '6px' },
              }),
              botaoClaro(t('imageRemove'), aoRemover))
          : h('div', { style: { ...estilos.linha, alignItems: 'center' } },
              botaoClaro(enviando ? t('imageSending') : t('imageChoose'), aoEscolher),
              h('span', { style: estilos.muted }, t('imagePasteHint'))));
    }

    // Cor de uma célula da faixa de constância: quatro degraus de azul, com o
    // maior dia da janela no tom mais forte.
    function corDaConstancia(count, maior) {
      // O dia sem revisão precisa ser visto como parte da régua, não como
      // buraco: um cinza um pouco mais forte que o fundo suave resolve.
      if (!count) return 'var(--dsw-alias-bg-layer-2)';
      const degrau = maior <= 1 ? 4 : Math.min(4, Math.max(1, Math.ceil((count / maior) * 4)));
      return [
        'color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent)',
        'color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)',
        'color-mix(in srgb, var(--dsw-alias-state-business-primary) 65%, transparent)',
        'color-mix(in srgb, var(--dsw-alias-state-business-primary) 90%, transparent)',
      ][degrau - 1];
    }

    function botao(label, cor, aoClicar) {
      return h(Button, {
        variant: 'primary',
        onClick: aoClicar,
      }, label);
    }

    function botaoClaro(label, aoClicar) {
      return h(Button, {
        variant: 'outline',
        size: 'sm',
        onClick: aoClicar,
      }, label);
    }

    function campo(rotulo, valor, aoMudar, exemplo, limite) {
      return h('label', { style: { display: 'block', marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
        h(Input, {
          className: 'fc-input',
          'aria-label': rotulo,
          value: valor,
          placeholder: exemplo || '',
          maxLength: limite,
          onChange: (e) => aoMudar(e.target.value),
        })
      );
    }

    function area(rotulo, valor, aoMudar, exemplo, linhas) {
      return h('label', { style: { display: 'block', marginBottom: '10px' } },
        h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
        h('textarea', {
          'aria-label': rotulo,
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
        onSettingsUnavailable,
      } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      const faltamProva = diasEntre(today, examDate);
      const rotuloProva = examDate === '' || faltamProva === null
        ? ''
        : faltamProva > 0
          ? ' · ' + t('examInDays', { days: plural(faltamProva, t('dayOne'), t('dayMany')) })
          : faltamProva === 0
            ? ' · ' + t('examToday')
            : ' · ' + t('examPassed', { days: plural(-faltamProva, t('dayOne'), t('dayMany')) });
      const savedLabel = saved === 'disk'
        ? t('savedDisk')
        : saved === 'local'
          ? (localSaveOk ? t('savedBrowser') : t('savedSession'))
          : t('savedChecking');
      const savedTitle = saved === 'local'
        ? (localSaveOk
          ? t('savedTitleBrowser')
          : t('savedTitleSession'))
        : t('savedTitleDisk');
      const resumoFila = simulado
        ? t('simRunning', { current: simulado.indice + 1, total: simulado.itens.length })
          + (simulado.fase === 'resumo' ? t('simFinishedSuffix') : '')
        : (pendentes === 0
          ? t('summaryFinished') + (feitasHoje ? ' · ' + contar(t, feitasHoje, 'reviewedOne', 'reviewedMany') : '')
          : (naFila > 0
              ? t('summaryQueue', { inQueue: naFila, pending: pendentes, limit: limiteHoje })
                + (feitasHoje ? ' · ' + contar(t, feitasHoje, 'doneOne', 'doneMany') : '')
              : t('summaryCap', { limit: limiteHoje, pending: pendentes })));

      return h('div', { style: { marginBottom: '4px' } },
        h('div', {
          style: {
            display: 'flex', alignItems: 'flex-start',
            justifyContent: 'space-between', gap: '12px', marginBottom: '4px',
          },
        },
          h('div', { style: { fontSize: '16px', fontWeight: 600 } }, t('panelTitle')),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            h(Tooltip, { label: t('openSettings'), side: 'bottom' },
              h(Button, {
                variant: 'ghost',
                size: 'sm',
                'aria-label': t('openSettings'),
                'data-plugin-settings-shortcut': true,
                icon: h(IconSettingsOutlineRegular, { size: 18 }),
                onClick: () => {
                  if (typeof onOpenSettings !== 'function' || onOpenSettings() === false) {
                    if (typeof onSettingsUnavailable === 'function') onSettingsUnavailable();
                  }
                },
              })))),
        h('div', { style: estilos.muted }, t('examReview') + (examName ? ' ' + examName : '') + ' · ' + today
          + ' · ' + resumoFila + rotuloProva),
        h('div', { title: savedTitle, style: { ...estilos.muted, marginTop: '4px' } },
          contar(t, cartoes, 'cardOne', 'cardMany') + ' · '
          + contar(t, hits, 'hitOne', 'hitMany') + ' · '
          + contar(t, misses, 'missOne', 'missMany') + ' · ' + savedLabel + ' · '
          + t('versionLabel', { version: VERSION }))
      );
    }

    function Constancia(props) {
      const { faixaConstancia, faixaDias, setFaixaDias, today, evolucao } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      const maiorDia = faixaConstancia.dias.reduce((maior, dia) => (dia.count > maior ? dia.count : maior), 0);
      const rotuloSequencia = faixaConstancia.sequencia > 0
        ? contar(t, faixaConstancia.sequencia, 'sequenceDaysOne', 'sequenceDaysMany')
        : t('noSequence');
      const resumoConstancia = t('constanciaAria', {
        days: faixaConstancia.janela,
        reviews: contar(t, faixaConstancia.total, 'reviewOne', 'reviewMany'),
        sequence: rotuloSequencia,
      });

      return h('div', { style: { marginTop: '10px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
          h('span', { style: { ...estilos.muted, fontWeight: 600 } },
            t('constanciaTitle', {
              reviews: contar(t, faixaConstancia.total, 'reviewOne', 'reviewMany'),
              days: faixaConstancia.janela,
            })),
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
            h('span', { style: estilos.muted }, rotuloSequencia),
            h('span', { style: { display: 'inline-flex', gap: '4px' } },
              CONSTANCIA_OPCOES.map((dias) => h(Pill, {
                key: 'constancia-' + dias,
                onClick: () => setFaixaDias(dias),
                active: faixaDias === dias,
                'aria-pressed': faixaDias === dias,
                title: t('constanciaWindowTitle', { days: dias }),
              }, String(dias)))))),
        faixaConstancia.semHistorico
          ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              t('constanciaNoHistory'))
          : h('div', {
              role: 'img',
              'aria-label': resumoConstancia,
              style: { display: 'flex', gap: '2px', marginTop: '6px' },
            }, faixaConstancia.dias.map((dia) => h('div', {
                key: 'dia-' + dia.date,
                title: t('constanciaDayTitle', {
                  date: fmtDate(dia.date, today),
                  reviews: contar(t, dia.count, 'reviewOne', 'reviewMany'),
                }),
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
              t('evolutionWeek', {
                hits: evolucao.estaSemana.h,
                hitWord: palavra(t, evolucao.estaSemana.h, 'wordHitOne', 'wordHitMany'),
                misses: evolucao.estaSemana.m,
                missWord: palavra(t, evolucao.estaSemana.m, 'wordMissOne', 'wordMissMany'),
              })
              + (evolucao.temAnterior
                ? t('evolutionLastWeek', { hits: evolucao.semanaAnterior.h, misses: evolucao.semanaAnterior.m })
                : ''))
          : null);
    }

    // Rumo à prova: quantos dias faltam, quantos cartões estão pendentes, o
    // ritmo necessário e a carga dos próximos sete dias. Sem data, não aparece.
    function RumoProva(props) {
      const { faltam, carga, pendentes, ritmo, hoje } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      if (faltam === null) return null;
      const maior = carga.reduce((maiorAte, dia) => Math.max(maiorAte, dia.count), 0);
      const titulo = faltam > 0
        ? t('rumoTitleDays', { days: plural(faltam, t('dayOne'), t('dayMany')) })
        : faltam === 0
          ? t('rumoTitleToday')
          : t('rumoTitlePassed', { days: plural(-faltam, t('dayOne'), t('dayMany')) });
      const resumo = pendentes === 0
        ? t('rumoNoPending')
        : contar(t, pendentes, 'rumoPendingOne', 'rumoPendingMany')
          + (ritmo ? t('rumoPace', { rate: ritmo }) : '');

      return h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo }, titulo),
        h('div', { style: estilos.meta }, resumo),
        carga.length > 0 && maior > 0
          ? h('div', { style: { marginTop: '4px' } },
              h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, t('rumoLoadTitle')),
              h('div', {
                role: 'img',
                'aria-label': t('rumoLoadAria', {
                  list: carga.map((dia) => fmtDate(dia.dia, hoje) + ': ' + dia.count).join(', '),
                }),
                style: { display: 'flex', alignItems: 'flex-end', gap: '6px', height: '46px' },
              },
                carga.map((dia) => h('div', {
                  key: 'carga-' + dia.dia,
                  title: t('dayCardsTitle', {
                    date: fmtDate(dia.dia, hoje),
                    count: dia.count,
                    cardWord: palavra(t, dia.count, 'wordCardOne', 'wordCardMany'),
                  }),
                  style: { flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: '2px' },
                },
                  h('div', {
                    style: {
                      height: maior > 0 ? Math.max(3, Math.round((dia.count / maior) * 34)) : 3,
                      borderRadius: '3px',
                      background: dia.dia === hoje ? AZUL : 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)',
                    },
                  }),
                  h('div', { style: { fontSize: '10px', color: MUTED, textAlign: 'center' } },
                    fmtDate(dia.dia, hoje))))))
          : h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              t('rumoNone')));
    }

    function BlocoResultado(props) {
      const {
        resultado, cards, progress, enviando, today,
        aoRevisarVariacao, aoGerarVariacao, aoDestravar, aoFechar,
      } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      if (!resultado) return null;
      const variacaoDoResultado = variacaoPendenteDe(cards, progress, resultado.card.id);
      const titulo = resultado.ok
        ? t('resultCorrect', { date: fmtDate(resultado.nextDue, today) })
        : resultado.causa
          ? t('resultWrongCause', {
            cause: causaTexto(t, resultado.causa, 'short'),
            date: fmtDate(resultado.nextDue, today),
          })
          : t('resultWrong', { date: fmtDate(resultado.nextDue, today) });

      return h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo }, titulo),
        h('div', { style: estilos.meta },
          resultado.card.numero + ' · ' + (resultado.card.tag || defaultTag(resultado.card.materia, resultado.card.tema))),
        variacaoDoResultado
          ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
              t('resultPendingVariation', { number: variacaoDoResultado.card.numero }))
          : null,
        h('div', { style: { ...estilos.linha, marginTop: '10px' } },
          variacaoDoResultado
            ? botaoClaro(t('btnReviewVariationNow'), aoRevisarVariacao)
            : botao(enviando === 'variacao' ? t('btnOpeningConversation') : t('btnGenerateVariation'), AZUL, aoGerarVariacao),
          !resultado.ok
            ? botaoClaro(enviando === 'destravar' ? t('btnOpeningConversation') : t('btnUnlockChat'), aoDestravar)
            : null,
          botaoClaro(t('btnClose'), aoFechar)));
    }

    function pilula(rotulo, ativo, aoClicar, chave) {
      return h(Pill, {
        key: chave,
        onClick: aoClicar,
        active: ativo,
        'aria-pressed': ativo,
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
      const t = typeof props.t === 'function' ? props.t : defaultT;

      const barra = (nivel) => h('span', {
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': THEME_MAX,
        'aria-valuenow': nivel,
        'aria-label': t('levelAria', { level: nivel, max: THEME_MAX }),
        style: estilos.barra,
      }, [0, 1, 2, 3, 4].map((indice) => h('span', {
        key: indice,
        'aria-hidden': true,
        style: indice < nivel ? estilos.celulaCheia : estilos.celulaVazia,
      })));

      const seloDoTema = (item) => {
        if (item.level === THEME_MAX) {
          return h(Tag, { tone: 'success' }, t('sealMastered'));
        }
        if (item.level === 0 && item.misses > 0) {
          return h(Tag, { tone: 'warning' }, t('sealAttention'));
        }
        if (item.cards === 0) return h(Tag, { tone: 'neutral' }, t('sealNoCard'));
        return null;
      };

      const listaCausas = (causas) => {
        const value = toCausas(causas);
        const partes = [];
        for (const key of CAUSAS) {
          if (value[key] === 0) continue;
          partes.push(value[key] + ' ' + causaTexto(t, key, value[key] === 1 ? 'short' : 'plural'));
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
                card.numero + (oculto ? t('cardArchivedSuffix') : '') + (naFila ? t('cardInQueueSuffix') : '')),
              h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                botaoClaro(t('btnEdit'), () => abrirEdicao(card)),
                oculto
                  ? botaoClaro(t('btnRestore'), () => arquivarCartao(card.id, false))
                  : botaoClaro(t('btnArchive'), () => arquivarCartao(card.id, true)),
                oculto ? null : botaoClaro(t('btnReviewNow'), revisarAgora))),
            h('div', { style: { ...estilos.muted, marginTop: '3px' } }, resumo),
            h('div', { style: { ...estilos.muted, marginTop: '2px' } },
              (rec.nextDue ? t('nextReview', { date: fmtDate(rec.nextDue, today) }) : t('noReview'))
              + ' · ' + contar(t, rec.hits, 'hitOne', 'hitMany')
              + ' · ' + contar(t, rec.misses, 'missOne', 'missMany')
              + (rec.streak >= LEECH_AT ? t('streakSuffix', { count: rec.streak }) : '')),
            editandoCartao === card.id && editDraft
              ? h('div', { style: { marginTop: '8px' }, onPaste: (e) => colarImagem(e, 'edicao') },
                  area(t('formLabelStatement'), editDraft.pergunta, (v) => setEditDraft({ ...editDraft, pergunta: v }), t('formPlaceholderStatement'), 6),
                  area(t('formLabelResolution'), editDraft.resposta, (v) => setEditDraft({ ...editDraft, resposta: v }), t('formPlaceholderResolution')),
                  campo(t('formLabelHint'), editDraft.dica, (v) => setEditDraft({ ...editDraft, dica: v }), t('formPlaceholderHint'), 400),
                  campo(t('formLabelHint2'), editDraft.dica2, (v) => setEditDraft({ ...editDraft, dica2: v }), t('formPlaceholderHint2'), 400),
                  campoImagem(editDraft.imagem, enviandoImagem === 'edicao', () => escolherImagem('edicao'), () => removerImagem('edicao'), t),
                  h('div', { style: estilos.linha },
                    botao(t('btnSaveEdit'), AZUL, () => salvarEdicao(card.id)),
                    botaoClaro(t('btnCancel'), () => { setEditandoCartao(''); setEditDraft(null); })))
              : null);
        };

        return h('div', { key: item.key, style: estilos.temaLinha },
        editando
          ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
              h('div', { style: { flex: '1 1 260px' } },
                h(Input, {
                  className: 'fc-input',
                  value: themeDraft,
                  maxLength: THEME_MAX_LEN,
                  'aria-label': t('ariaNewThemeName'),
                  onChange: (e) => setThemeDraft(e.target.value),
                })),
              botao(t('btnSaveThemeName'), AZUL, () => saveThemeName(item.key)),
              botaoClaro(t('btnCancel'), () => { setEditingTheme(''); setThemeDraft(''); }))
          : h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
              h('div', { style: { fontSize: '13px', fontWeight: 600 } }, item.label),
              h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => setDetalheTema(detalhando ? '' : item.key),
                  'aria-expanded': detalhando,
                }, detalhando ? t('btnCloseCards') : t('btnCardsCount', { count: doTema.length })),
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => { setEditingTheme(item.key); setThemeDraft(item.label); },
                }, t('btnEditThemeName')),
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => { setMesclando(mesclandoAqui ? '' : item.key); setDestinoMescla(''); },
                }, t('btnMerge')),
                seloDoTema(item))),
        mesclandoAqui
          ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '6px' } },
              h('div', { style: { flex: '1 1 220px', minWidth: 200 } }, h(SearchableSelect, {
                label: t('mergeInto'),
                value: destinoMescla,
                options: temas.filter((row) => row.key !== item.key)
                  .map((row) => ({ value: row.key, label: row.label })),
                onChange: (value) => setDestinoMescla(value),
                placeholder: t('chooseTheme'),
                searchLabel: t('searchOptions'),
                emptyMessage: t('noMatches'),
                clearLabel: t('clearSearch'),
              })),
              botao(t('btnMergeAction'), AZUL, () => salvarMescla(item.key, item.label)),
              botaoClaro(t('btnCancel'), () => { setMesclando(''); setDestinoMescla(''); }))
          : null,
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px', flexWrap: 'wrap' } },
          barra(item.level),
          h('span', { style: estilos.muted }, t('levelOf', { level: item.level, max: THEME_MAX })),
          h('span', { style: estilos.muted }, contar(t, item.hits, 'hitOne', 'hitMany')),
          h('span', { style: estilos.muted }, contar(t, item.misses, 'missOne', 'missMany')),
          h('span', { style: estilos.muted }, contar(t, item.cards, 'cardOne', 'cardMany')),
          item.due > 0 ? h('span', { style: { ...estilos.muted, color: AZUL } }, t('dueToday', { count: item.due })) : null),
        motivos ? h('div', { style: { ...estilos.muted, marginTop: '3px' } }, t('motivos', { list: motivos })) : null,
        evolucao && evolucao.porTemaSemanaPassada && evolucao.porTemaSemanaPassada[item.key]
          ? h('div', { style: { ...estilos.muted, marginTop: '3px' } },
              t('lastWeekLine', {
                hits: evolucao.porTemaSemanaPassada[item.key].h,
                misses: evolucao.porTemaSemanaPassada[item.key].m,
              }))
          : null,
        detalhando
          ? h('div', { style: { marginTop: '6px', paddingLeft: '2px' } },
              doTema.length === 0
                ? h('div', { style: estilos.muted }, t('themeEmpty'))
                : h('div', {},
                    h('div', { style: { ...estilos.muted, marginTop: '4px' } },
                      contar(t, visiveis.length, 'activeOne', 'activeMany')
                      + (arquivados.length > 0 ? ' · ' + contar(t, arquivados.length, 'archivedOne', 'archivedMany') : '')),
                    (mostrarArquivados ? doTema : visiveis).map(linhaDeCartao),
                    arquivados.length > 0
                      ? h('div', { style: { marginTop: '6px' } },
                          botaoClaro(mostrarArquivados ? t('btnHideArchived') : t('btnShowArchived', { count: arquivados.length }),
                            () => setMostrarArquivados(!mostrarArquivados)))
                      : null))
          : null);
      };

      const atencao = temas.filter((item) => item.level <= 1 && item.misses > 0).length;
      const resumoTemas = (temas.length === 0
        ? t('themesSummaryEmpty')
        : (atencao === 0 ? t('themesSummaryNoAttention') : t('themesSummaryAttention', { count: atencao })))
        + (piorMateria ? t('worstMateriaSuffix', {
          materia: piorMateria.materia,
          percent: Math.round(piorMateria.taxa * 100),
        }) : '');
      const temasVisiveis = showAllThemes ? temasFiltrados : temasFiltrados.slice(0, 8);
      const motivosGerais = listaCausas(causasGerais);

      const blocoDiagnostico = diagnostico.length > 0
        ? h('div', { style: { marginTop: '8px' } },
            h('div', { style: { ...estilos.muted, fontWeight: 600, marginBottom: '4px' } }, t('diagnosisTitle')),
            diagnostico.map((row) => h(Button, {
              key: row.materia,
              variant: 'ghost',
              onClick: () => setMateriaFiltro(row.materia),
              title: t('diagnosisFilterTitle', { materia: row.materia }),
              style: {
                display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
                height: 'auto', padding: '4px 0', justifyContent: 'flex-start',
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
                  background: row.taxa < 0.5 ? VERMELHO : row.taxa < 0.75 ? AMBAR : VERDE,
                },
              })),
              h('span', { style: { ...estilos.muted, minWidth: '64px', textAlign: 'right' } },
                row.taxa === null ? t('noData') : Math.round(row.taxa * 100) + '%'),
              h('span', { style: { ...estilos.muted, minWidth: '54px', textAlign: 'right' } },
                contar(t, row.erros, 'missOne', 'missMany')))))
        : null;

      const barraFiltros = h('div', { style: { marginTop: '8px' } },
        h('div', { style: { ...estilos.linha, gap: '6px' } },
          pilula(t('filterAll'), statusFiltro === 'todos', () => setStatusFiltro('todos'), 'todos'),
          pilula(t('filterAttention'), statusFiltro === 'atencao', () => setStatusFiltro('atencao'), 'atencao'),
          pilula(t('filterDueToday'), statusFiltro === 'hoje', () => setStatusFiltro('hoje'), 'hoje'),
          pilula(t('filterMastered'), statusFiltro === 'dominados', () => setStatusFiltro('dominados'), 'dominados'),
          // O id interno nasceu como "empacotados"; o rótulo visível é
          // "Empacados". Renomear o id não ganharia nada e mexeria nos testes.
          pilula(t('filterEmpacotados'), statusFiltro === 'empacotados', () => setStatusFiltro('empacotados'), 'empacotados')),
        materiasDisponiveis.length > 0
          ? h('div', { style: { ...estilos.linha, gap: '6px', marginTop: '6px' } },
              pilula(t('filterAllSubjects'), materiaFiltro === '', () => setMateriaFiltro(''), 'materia-todas'),
              materiasDisponiveis.map(([materia, quantidade]) => pilula(
                materia + ' (' + quantidade + ')',
                materiaFiltro === materia,
                () => setMateriaFiltro(materia),
                'materia-' + materia,
              )))
          : null,
        h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
          h('div', { style: { flex: '1 1 240px', minWidth: 180 } },
            h(Input, {
              className: 'fc-input',
              value: busca,
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchAria'),
              onChange: (e) => setBusca(e.target.value),
            })),
          busca !== '' ? botaoClaro(t('btnClearSearch'), () => setBusca('')) : null),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          t('themesCount', { shown: temasFiltrados.length, total: temas.length })
          + (filtrosAtivos ? t('activeFiltersSuffix') : '')));

      return h('details', { style: { marginTop: '14px' } },
        h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
          t('themesDetails', { count: temas.length, summary: resumoTemas })),
        motivosGerais
          ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
              t('causesSummary', { list: motivosGerais }))
          : null,
        temas.length === 0
          ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
              t('themesEmpty'))
          : h('div', {},
              blocoDiagnostico,
              barraFiltros,
              temasFiltrados.length === 0
                ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
                    t('noFilteredThemes') + ' ',
                    botaoClaro(t('btnClearFilters'), limparFiltros))
                : h('div', { style: { marginTop: '4px' } },
                    temasVisiveis.map(linhaDoTema),
                    temasFiltrados.length > 8
                      ? h('div', { style: { marginTop: '8px' } },
                          botaoClaro(showAllThemes ? t('btnShowLessThemes') : t('btnShowAllThemes', { count: temasFiltrados.length }),
                            () => setShowAllThemes(!showAllThemes)))
                      : null)));

    }

    function FilaDoDia(props) {
      const {
        current, pendentes, feitasHoje, limiteHoje, upcoming, today,
        extraToday, setExtraToday, setNotice, adiantarUma, setCaixaSimulado,
        progress, cards, katex, hint, setHint, revealed, setRevealed,
        answer, snooze, startSmallCard, explicacoes, explicacaoRef, cartaoRef, zone,
        lacunasVisiveis, setLacunasVisiveis, enviando, aoPedirAjuda,
      } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;

      let corpo;
      if (!current) {
        if (pendentes > 0) {
          corpo = h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, t('dailyCapTitle')),
            h('div', { style: estilos.meta },
              t(pendentes === 1 ? 'dailyCapBodyOne' : 'dailyCapBodyMany', {
                done: feitasHoje,
                limit: limiteHoje,
                pending: pendentes,
              })),
            h('div', { style: estilos.muted },
              t('dailyCapNote')),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botaoClaro(t('btnReleaseMore', { step: EXTRA_STEP }), () => {
                setExtraToday(extraToday + EXTRA_STEP);
                setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
              })));
        } else {
          const proxima = upcoming[0];
          corpo = h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, t('allDoneTitle')),
            h('div', { style: estilos.meta },
              proxima ? t('nextReviewLine', {
                date: fmtDate(proxima.nextDue, today),
                materia: proxima.card.materia,
                tema: proxima.card.tema,
              }) : t('noReviewScheduled')),
            h('div', { style: estilos.muted },
              t('allDoneHint')),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botaoClaro(t('btnAdvanceOne'), () => adiantarUma()),
              botaoClaro(t('btnOpenMiniTest'), () => setCaixaSimulado(true))));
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
                dica2 !== '' ? t('hintLabel1') : t('hintLabelSingle')),
              h('div', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(dica, katex)))
          : null;
        const blocoDica2 = dica2Visivel
          ? h('div', { style: { ...estilos.dica, borderLeftColor: VERMELHO } },
              h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
                dica !== '' ? t('hintLabel2') : t('hintLabel2Single')),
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
                t('leechWarnTitle', { count: registro.streak })),
              h('div', {},
                t('leechWarnBody')),
              h('div', { style: { marginTop: '8px' } },
                botaoClaro(t('btnCreateSmallCard'), () => startSmallCard(current))))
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
                    h('div', { style: { fontWeight: 600, marginBottom: '4px' } }, t('lastTimeWrote')),
                    h('div', { style: { whiteSpace: 'pre-wrap' } }, explicacaoAnterior.texto))
                : null,
              h('label', { style: { display: 'block', margin: '10px 0 0' } },
                h('div', { style: { ...estilos.muted, marginBottom: '4px' } },
                  t('explanationLabel')),
                h('textarea', {
                  ref: explicacaoRef,
                  'aria-label': t('explanationLabel'),
                  rows: 2,
                  maxLength: EXPLICACAO_MAX,
                  placeholder: t('explanationPlaceholder'),
                  style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
                })),
              h('div', { style: estilos.linha },
                botao(t('btnCorrect'), VERDE, () => answer(true)),
                botaoClaro(enviando === 'ajuda' ? t('btnOpeningConversation') : t('btnAskHelp'), aoPedirAjuda),
                botaoClaro(t('btnSnooze'), snooze)),
              h('div', { style: estilos.motivo },
                h('span', { style: estilos.muted }, t('wrongFor')),
                CAUSAS.map((causa) => h(Button, {
                  key: causa,
                  variant: 'outline',
                  size: 'sm',
                  title: causaTexto(t, causa, 'title'),
                  onClick: () => answer(false, causa),
                }, causaTexto(t, causa, 'label')))))
          : h('div', { style: estilos.linha },
              hint < 1 && (dica !== '' || dica2 !== '')
                ? botaoClaro(dica !== '' && dica2 !== '' ? t('btnShowHintsPlural') : t('btnShowHintsSingle'), () => setHint(1))
                : null,
              lacunasNaPergunta > 0 && !lacunasVisiveis
                ? botaoClaro(lacunasNaPergunta === 1 ? t('btnShowGapOne') : t('btnShowGapMany'), () => setLacunasVisiveis(true))
                : null,
              botaoClaro(enviando === 'ajuda' ? t('btnOpeningConversation') : t('btnAskHelp'), aoPedirAjuda),
              botao(t('btnShowAnswer'), AZUL, () => setRevealed(true)),
              botaoClaro(t('btnSnooze'), snooze));

        const marca = current.origem === 'chat' ? t('chatBadge') : '';
        const marcaMotivo = motivoOriginal ? t('originalCauseSuffix', { cause: causaTexto(t, motivoOriginal, 'short') }) : '';
        const marcaVariacao = pai ? t('variationOf', { number: pai.numero }) : '';
        corpo = h('div', { ref: cartaoRef, style: estilos.caixa },
          h('div', { style: estilos.meta }, current.materia + ' · ' + current.numero + marca + marcaMotivo + marcaVariacao),
          h('div', { style: estilos.tag }, current.tag || defaultTag(current.materia, current.tema)),
          h(ImagemDoCartao, { imagem: current.imagem, t }),
          variantes.length > 0
            ? h('div', { style: { ...estilos.muted, marginBottom: '8px' } },
                t('variationsListPrefix') + variantes
                  .map((item) => item.card.numero + (item.rec.answeredOn === null
                    ? t('variationPendingSuffix')
                    : t('variationAnsweredSuffix')))
                  .join(', '))
            : null,
          avisoEmpacado,
          h('div', { style: estilos.pergunta }, t('writeOnPaper'),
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
      const t = typeof props.t === 'function' ? props.t : defaultT;
      if (!showForm) return null;

      return h('div', { ref: formRef, style: estilos.caixa, onPaste: (e) => colarImagem(e, 'nova') },
        h('div', { style: estilos.subtitulo }, t('formTitleNew')),
        campo(t('formLabelSubject'), draft.materia, (v) => setDraft({ ...draft, materia: v }), t('formPlaceholderSubject')),
        campo(t('formLabelTopic'), draft.tema, (v) => setDraft({ ...draft, tema: v }), t('formPlaceholderTopic')),
        campo(t('formLabelTag'), draft.tag, (v) => setDraft({ ...draft, tag: v }), t('formPlaceholderTag'), 80),
        area(t('formLabelStatement'), draft.pergunta, (v) => setDraft({ ...draft, pergunta: v }), t('formPlaceholderStatement'), 6),
        area(t('formLabelResolution'), draft.resposta, (v) => setDraft({ ...draft, resposta: v }), t('formPlaceholderResolution')),
        campo(t('formLabelHint'), draft.dica, (v) => setDraft({ ...draft, dica: v }), t('formPlaceholderHint'), 400),
        campo(t('formLabelHint2'), draft.dica2, (v) => setDraft({ ...draft, dica2: v }), t('formPlaceholderHint2'), 400),
        campoImagem(draft.imagem, enviandoImagem === 'nova', () => escolherImagem('nova'), () => removerImagem('nova'), t),
        h('div', { style: estilos.linha },
          botao(t('btnSaveDifficulty'), AZUL, addCard),
          botaoClaro(t('btnCancel'), () => setShowForm(false))));
    }

    function MeusCartoes(props) {
      const { cards, progress, removeCard } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      if (!cards.length) return null;

      return h('details', { style: { marginTop: '14px' } },
        h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
          t('extraCardsTitle', { count: cards.length })),
        cards.map((card) => h('div', {
          key: card.id,
          style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
        },
          h('div', { style: { fontSize: '13px' } },
            card.materia + ' · ' + (card.tag || card.tema),
            h('span', { style: { ...estilos.muted, marginLeft: '8px' } }, card.origem === 'chat' ? t('originChat') : t('originManual')),
            isLeech(progress[card.id])
              ? h('span', { style: { ...estilos.muted, marginLeft: '8px', color: AMBAR_TEXTO } }, t('badgeLeech'))
              : null),
          botaoClaro(t('btnRemove'), () => removeCard(card.id)))));
    }

    function Ferramentas(props) {
      const {
        caixaSimulado, setCaixaSimulado, showForm, setShowForm,
        imagemRef, aoEscolherArquivo, last, undo,
      } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      return h('div', { style: { ...estilos.linha, marginTop: '14px' } },
        botaoClaro(caixaSimulado ? t('btnCloseMiniTest') : t('btnMiniTest'), () => setCaixaSimulado(!caixaSimulado)),
        botaoClaro(showForm ? t('btnCloseForm') : t('btnNewDifficulty'), () => setShowForm(!showForm)),
        h('input', {
          ref: imagemRef,
          type: 'file',
          accept: 'image/png,image/jpeg,image/webp',
          onChange: aoEscolherArquivo,
          style: { display: 'none' },
        }),
        last ? botaoClaro(t('btnUndoLast'), undo) : null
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
      const t = typeof props.t === 'function' ? props.t : defaultT;

      // ---------------- mini-simulado na tela ----------------

      // Chips de matéria restritos à área ativa: a combinação impossível
      // (Área Exatas + Matéria História) não chega a ser clicável.
      const materiasDoFiltro = simuladoArea === ''
        ? materiasComErro
        : materiasComErro.filter(([materia]) => areaDaMateria(materia) === simuladoArea);

      const caixaSimuladoView = caixaSimulado
        ? h('div', { ref: simuladoRef, style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, t('simTitle')),
            h('div', { style: estilos.meta },
              treinoLivre
                ? t('simDescFree')
                : t('simDescNormal')),
            areasComErro.length > 0
              ? h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
                  h('span', { style: estilos.muted }, t('labelArea')),
                  pilula(t('pillAll'), simuladoArea === '', () => escolherAreaSimulado(''), 'area-todas'),
                  areasComErro.map((area) => pilula(
                    areaTexto(t, area),
                    simuladoArea === area,
                    () => escolherAreaSimulado(area),
                    'area-' + area,
                  )))
              : null,
            materiasDoFiltro.length > 0
              ? h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
                  h('span', { style: estilos.muted }, t('labelSubject')),
                  pilula(t('pillAll'), simuladoMateria === '', () => escolherMateriaSimulado(''), 'materia-sim-todas'),
                  materiasDoFiltro.map(([materia, quantidade]) => pilula(
                    materia + ' (' + quantidade + ')',
                    simuladoMateria === materia,
                    () => escolherMateriaSimulado(materia),
                    'materia-sim-' + materia,
                  )))
              : null,
            h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, t('labelFocus')),
              pilula(t('focusAllErrors'), simuladoStatus === 'todos', () => setSimuladoStatus('todos'), 'foco-todos'),
              pilula(t('focusAttention'), simuladoStatus === 'atencao', () => setSimuladoStatus('atencao'), 'foco-atencao'),
              pilula(t('focusStuck'), simuladoStatus === 'empacotados', () => setSimuladoStatus('empacotados'), 'foco-empacotados')),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '10px' } },
              h('span', { style: { fontSize: '13px', fontWeight: 600 } }, t('treinoLivreLabel')),
              h(Switch, {
                checked: treinoLivre,
                onChange: (next) => setTreinoLivre(next),
                label: t('treinoLivreLabel'),
              })),
            h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, t('labelQuestions')),
              [5, 10, 15].map((quantidade) => pilula(String(quantidade), simuladoQtd === quantidade, () => setSimuladoQtd(quantidade), 'qtd-' + quantidade))),
            h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
              h('span', { style: estilos.muted }, t('labelTimePerItem')),
              [[120, t('time2min')], [150, t('time25min')], [180, t('time3min')]].map(([segundos, rotulo]) => pilula(
                rotulo,
                simuladoSegundos === segundos,
                () => setSimuladoSegundos(segundos),
                'tempo-' + segundos,
              ))),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botao(t('btnStart'), AZUL, iniciarSimulado),
              botaoClaro(t('btnCancel'), () => setCaixaSimulado(false))))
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
        if (filtros.area) partes.push(areaTexto(t, filtros.area));
        if (filtros.status === 'atencao') partes.push(t('simFilterAttention'));
        if (filtros.status === 'empacotados') partes.push(t('simFilterStuck'));
        if (simulado.livre) partes.push(t('simFilterFree'));
        return partes.join(' · ');
      })();

      const blocoSimulado = (() => {
        if (!simulado) return null;
        if (simulado.fase === 'resumo') {
          return h('div', { style: estilos.caixa },
            h('div', { style: estilos.subtitulo }, t('simFinishedTitle')),
            rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
            simulado.livre
              ? h('div', { style: { ...estilos.muted, color: AMBAR_TEXTO, fontWeight: 600, marginTop: '4px' } },
                  t('simFreeWarning'))
              : null,
            h('div', { style: estilos.meta },
              contar(t, resumoS.acertos, 'hitOne', 'hitMany')
              + ' · ' + contar(t, resumoS.erros, 'missOne', 'missMany')
              + ' · ' + contar(t, resumoS.puladas, 'simSkippedOne', 'simSkippedMany')
              + (resumoS.naoAlcancadas > 0 ? ' · ' + t('simNotReached', { count: resumoS.naoAlcancadas }) : '')
              + ' · ' + t('simTotalTime', { time: formatarSegundos(resumoS.totalSegundos) })
              + ' · ' + t('simAverageTime', { time: formatarSegundos(resumoS.mediaSegundos) })),
            resumoS.porMateria.map((row) => h('div', {
              key: row.materia,
              style: { ...estilos.meta, marginTop: '4px' },
            }, t('simPerSubject', {
              materia: row.materia,
              hits: row.acertos,
              misses: row.erros,
              skipped: row.puladas,
            }))),
            h('div', { style: { marginTop: '8px' } },
              resumoS.itens.map((item) => h('div', {
                key: item.cardId,
                style: { ...estilos.muted, marginTop: '3px' },
              }, (item.numero || t('simItemFallback')) + ' · ' + item.materia + ' · '
                + (item.ok === true
                  ? t('simAnswerCorrect')
                  : item.ok === false
                    ? (item.causa
                      ? t('simAnswerWrongCause', { cause: causaTexto(t, item.causa, 'short') })
                      : t('simAnswerWrong'))
                    : item.pulada ? t('simAnswerSkipped') : t('simAnswerNotReached'))
                + ' · ' + formatarSegundos(item.segundos)
                + (item.esgotado ? t('simTimeUp') : '')))),
            h('div', { style: { ...estilos.linha, marginTop: '10px' } },
              botao(t('btnNewSim'), AZUL, iniciarSimulado),
              botaoClaro(t('btnClose'), fecharSimulado)));
        }

        const conteudo = cardSimulado
          ? h('div', {},
              h('div', { style: estilos.meta }, cardSimulado.materia + ' · ' + cardSimulado.numero),
              h('div', { style: estilos.tag }, cardSimulado.tag || defaultTag(cardSimulado.materia, cardSimulado.tema)),
              h(ImagemDoCartao, { imagem: cardSimulado.imagem, t }),
              h('div', { style: estilos.pergunta },
                ...trechosDoEnunciado(cardSimulado.pergunta, katex, lacunasVisiveis || simulado.fase !== 'pergunta', 'simulado')),
              simulado.fase === 'pergunta'
                ? h('div', { style: estilos.linha },
                    quantasLacunas(cardSimulado.pergunta) > 0 && !lacunasVisiveis
                      ? botaoClaro(quantasLacunas(cardSimulado.pergunta) === 1 ? t('btnShowGapOne') : t('btnShowGapMany'),
                          () => setLacunasVisiveis(true))
                      : null,
                    botao(t('btnShowAnswer'), AZUL, revelarSimulado),
                    botaoClaro(t('btnSkip'), pularSimulado))
                : h('div', {},
                    h('div', { style: estilos.resposta }, ...renderizarTexto(cardSimulado.resposta, katex)),
                    simulado.fase === 'marcado'
                      ? h('div', { style: { ...estilos.linha, marginTop: '10px' } },
                          botao(simulado.indice + 1 >= simulado.itens.length ? t('btnShowSummary') : t('btnNextQuestion'), AZUL, proximaSimulado))
                      : h('div', { style: estilos.motivo },
                          h('span', { style: estilos.muted }, t('simHowWasIt')),
                          botao(t('btnCorrect'), VERDE, () => marcarSimulado(true)),
                          CAUSAS.map((causa) => h(Button, {
                            key: causa,
                            variant: 'outline',
                            size: 'sm',
                            title: causaTexto(t, causa, 'title'),
                            onClick: () => marcarSimulado(false, causa),
                          }, causaTexto(t, causa, 'label'))),
                          botaoClaro(t('btnSkip'), pularSimulado))))
          : h('div', {},
              h('div', { style: estilos.muted }, t('simRemovedCard')),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } }, botaoClaro(t('btnSkip'), pularSimulado)));

        return h('div', { style: estilos.caixa },
          h('div', { style: { ...estilos.meta, display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
            h('span', {}, t('simProgress', { current: simulado.indice + 1, total: simulado.itens.length })),
            h('span', {
              style: { fontWeight: 600, color: simulado.restante <= 15 ? VERMELHO : AZUL },
              'aria-live': 'off',
            }, formatarSegundos(simulado.restante))),
          rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
          conteudo);
      })();

      return { bloco: blocoSimulado, caixa: caixaSimuladoView };
    }

    function Modo(props) {
      const { mode, modeLoaded, dailyLimit, changeLimit } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      // Um teto gravado fora dos chips (pelo comando de linha, por exemplo)
      // ganha um chip próprio, para a tela não parecer sem limite escolhido.
      const opcoes = DAILY_LIMIT_OPTIONS.includes(dailyLimit)
        ? DAILY_LIMIT_OPTIONS
        : DAILY_LIMIT_OPTIONS.concat([dailyLimit]);
      return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
        h('div', { style: { ...estilos.muted } },
          modeLoaded
            ? (mode ? t('modeOn') : t('modeOff'))
            : t('modeChecking')),
        h('div', { style: { ...estilos.muted, marginTop: '12px', paddingTop: '10px', borderTop: BORDA } },
          t('reviewsPerDay')),
        h('div', { style: { ...estilos.linha, marginTop: '6px' } },
          opcoes.map((valor) => h(Pill, {
            key: valor,
            onClick: () => changeLimit(valor),
            active: dailyLimit === valor,
            'aria-pressed': dailyLimit === valor,
            title: t('dailyLimitTitle', { count: valor }),
          }, String(valor)))),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          t('dailyLimitNote'))
      );
    }

    function Fontes(props) {
      const {
        enabled, loaded, domains, allowRequests,
        draft, setDraft, addDomain, removeDomain, blocked, allowBlockedHost,
        refreshSources, clearBlocked,
      } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      const semLista = enabled && domains.length === 0;
      return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, t('sourcesTitle')),
          h(Tag, { tone: 'outline' }, contar(t, domains.length, 'domainOne', 'domainMany'))),
        h('div', { style: { ...estilos.muted, marginTop: '10px' } },
          !loaded
            ? t('sourcesLoading')
            : enabled
              ? (semLista
                  ? t('sourcesLockedEmpty')
                  : t('sourcesLocked'))
              : t('sourcesOff')),
        h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          allowRequests ? t('sourcesRequestsOn') : t('sourcesRequestsOff')),
        h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          t('sourcesConfigNote')),
        domains.length === 0
          ? h('div', { style: { ...estilos.muted, marginTop: '10px' } }, t('sourcesEmpty'))
          : h('details', { style: { marginTop: '10px' } },
              h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
                t('showDomains')),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                domains.map((domain) => h('span', {
                  key: domain,
                  style: { display: 'inline-flex', alignItems: 'center', gap: '6px', border: BORDA, borderRadius: '999px', padding: '2px 4px 2px 10px', fontSize: '12px', color: MUTED },
                },
                  domain,
                  h(Tooltip, { label: t('removeDomainTitle', { domain }), side: 'top' },
                    h(Button, {
                      variant: 'ghost',
                      size: 'sm',
                      'aria-label': t('removeDomainTitle', { domain }),
                      onClick: () => removeDomain(domain),
                    }, '×')))))),
        h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
          h('div', { style: { flex: '1 1 220px', minWidth: 160 } },
            h(Input, {
              className: 'fc-input',
              value: draft,
              onChange: (event) => setDraft(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Enter') addDomain(); },
              placeholder: t('domainInputPlaceholder'),
              'aria-label': t('domainInputAria'),
            })),
          botao(t('btnAdd'), AZUL, addDomain)),
        h('div', { style: { ...estilos.muted, marginTop: '6px' } },
          t('sourcesHint')),
        blocked.length > 0
          ? h('details', {
              style: { marginTop: '12px', paddingTop: '10px', borderTop: BORDA },
              onToggle: (event) => { if (event && event.target && event.target.open) refreshSources(); },
            },
              h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
                t('blockedTitle', { count: blocked.length })),
              h('div', { style: { ...estilos.muted, marginTop: '6px' } },
                t('blockedHint')),
              blocked.map((item) => h('div', {
                key: item.host,
                style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '7px 0', borderBottom: BORDA },
              },
                h('div', { style: { fontSize: '13px' } },
                  item.host,
                  h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                    contar(t, Number(item.count) || 1, 'attemptOne', 'attemptMany'))),
                botaoClaro(t('btnUnlock'), () => allowBlockedHost(item.host)))),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                h(Button, { variant: 'ghost', size: 'sm', onClick: refreshSources }, t('btnRefresh')),
                h(Button, { variant: 'ghost', size: 'sm', onClick: clearBlocked }, t('btnClearList'))))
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
      const t = typeof props.t === 'function' ? props.t : defaultT;
      const [aba, setAba] = React.useState('general');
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
      const [arquivoPendente, setArquivoPendente] = React.useState(null);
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
          setAviso(t('errorBrowserSettings'));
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
            setAviso(t('errorLoadSettings'));
          });
      };

      React.useEffect(() => { carregar(); }, []);

      const enviar = (patch, mensagem, aoConcluir) => {
        if (typeof fetch !== 'function') {
          setAviso(t('errorBrowserSave'));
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
            setAviso(t('errorSaveSettings')
              + (error && error.message ? ' ' + error.message : ''));
          }).finally(() => setSalvando(''));
      };

      const salvar = (campo, valor) => {
        const mensagem = campo === 'submitFromChats'
          ? t(valor ? 'noticeSubmitOn' : 'noticeSubmitOff')
          : campo === 'sourcesEnabled'
            ? t(valor ? 'noticeSourcesOn' : 'noticeSourcesOff')
            : t(valor ? 'noticeRequestsOn' : 'noticeRequestsOff');
        enviar({ [campo]: valor }, mensagem);
      };

      const salvarPasta = () => {
        const caminho = pasta.trim();
        enviar(
          { workspaceRoots: caminho === '' ? [] : [caminho] },
          caminho === '' ? t('noticeFolderCleared') : t('noticeFolderSaved'),
          (data) => setPasta(pastaDe(data.settings)),
        );
      };

      const salvarNome = () => {
        enviar(
          { examName: nome.trim() },
          t('noticeNameSaved'),
          (data) => setNome(nomeDe(data.settings)),
        );
      };

      const salvarDataProva = () => {
        enviar(
          { examDate: diaProva.trim() },
          diaProva.trim() === '' ? t('noticeDateCleared') : t('noticeDateSaved'),
          (data) => setDiaProva(dataDe(data.settings)),
        );
      };

      const escolherPasta = async () => {
        const uiWorkspace = appCtx && typeof appCtx.get === 'function' ? appCtx.get('uiWorkspace') : null;
        if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== 'function') {
          setAviso(t('noticePickerUnavailable'));
          return;
        }
        try {
          const escolhida = await uiWorkspace.pickDirectory();
          if (typeof escolhida === 'string' && escolhida.trim() !== '') {
            setPasta(escolhida);
            setAviso(t('noticeFolderPicked'));
          }
        } catch (error) {
          setAviso(t('noticePickerError'));
        }
      };

      const exportar = () => {
        if (typeof fetch !== 'function') {
          setAviso(t('errorBrowserBackup'));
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
          setAviso(t('noticeBackupDownloaded'));
        }).catch(() => {
          setAviso(t('noticeBackupError'));
        }).finally(() => setOcupado(''));
      };

      const exportarCartoes = () => {
        if (typeof fetch !== 'function') {
          setAviso(t('errorBrowserCsv'));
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
          setAviso(contar(t, cards.length, 'noticeCsvDownloadedOne', 'noticeCsvDownloadedMany'));
        }).catch(() => {
          setAviso(t('noticeCsvError'));
        }).finally(() => setOcupado(''));
      };

      const importar = (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;
        setOcupado('importar');
        setAviso('');
        file.text().then((texto) => {
          const parsed = parseBackup(texto, t);
          if (!parsed.ok) {
            setAviso(parsed.error);
            return;
          }
          setArquivoPendente(parsed.state);
        }).catch(() => {
          setAviso(t('noticeImportError'));
        }).finally(() => setOcupado(''));
      };

      const confirmarImportacao = async () => {
        const pendente = arquivoPendente;
        setArquivoPendente(null);
        if (!pendente) return;
        if (typeof fetch !== 'function') {
          setAviso(t('errorBrowserImport'));
          return;
        }
        setOcupado('importar');
        setAviso('');
        try {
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
            setAviso(t('errorImportRead'));
            return;
          }
          const proximo = montarImportacao(base, pendente, new Date().toISOString());
          const response = await fetch(HOST_STATE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ state: proximo }),
          });
          if (!response.ok) throw new Error('http ' + response.status);
          setAviso(t('noticeImported'));
        } catch {
          setAviso(t('noticeImportError'));
        } finally {
          setOcupado('');
        }
      };

      const travado = !loaded || salvando !== '';
      const botoesTravados = travado || ocupado !== '';
      const tabs = [
        {
          value: 'general',
          label: t('tabGeneral'),
          id: 'flashcards-settings-tab-general',
          panelId: 'flashcards-settings-panel-general',
        },
        {
          value: 'sources',
          label: t('tabSources'),
          id: 'flashcards-settings-tab-sources',
          panelId: 'flashcards-settings-panel-sources',
        },
        {
          value: 'backup',
          label: t('tabBackup'),
          id: 'flashcards-settings-tab-backup',
          panelId: 'flashcards-settings-panel-backup',
        },
      ];
      const tabAtiva = tabs.find((item) => item.value === aba) || tabs[0];

      const linhaAjuste = (campo, titulo, descricao, comBorda = false) => h('div', {
        key: campo,
        style: { padding: '12px 0', borderBottom: comBorda ? BORDA : 'none' },
      },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, titulo),
          h(Switch, {
            checked: Boolean(ajustes[campo]),
            disabled: travado,
            label: titulo,
            title: descricao,
            onChange: (next) => salvar(campo, next),
          }),
          h('div', { style: { ...estilos.muted } }, descricao)));

      const campoTexto = (id, label, hint, text, placeholder, onEdit, onReset, extra) => h(SettingsValueField, {
        id,
        label,
        hint,
        text,
        overridden: false,
        invalid: false,
        overriddenLabel: t('overriddenLabel'),
        resetLabel: t('resetLabel'),
        invalidLabel: t('invalidValue'),
        disabled: travado,
        placeholder,
        onEdit,
        onReset,
        ...(extra || {}),
      });

      let painel = null;
      if (tabAtiva.value === 'general') {
        painel = h('div', {},
          h('div', { style: estilos.subtitulo }, t('tabGeneral')),
          h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
            h('form', { onSubmit: (event) => { event.preventDefault(); salvarPasta(); } },
              campoTexto(
                'flashcards-settings-folder',
                t('studyFolder'),
                pasta.trim() === '' ? t('studyFolderHelpEmpty') : t('studyFolderHelp'),
                pasta,
                t('studyFolderPlaceholder'),
                setPasta,
                () => setPasta(''),
              ),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                h(Button, {
                  variant: 'outline',
                  size: 'sm',
                  disabled: botoesTravados,
                  onClick: escolherPasta,
                }, t('btnChooseFolder')),
                h(Button, {
                  variant: 'primary',
                  size: 'sm',
                  type: 'submit',
                  disabled: botoesTravados,
                }, t('btnSaveFolder'))),
              h('div', { style: { ...estilos.muted, marginTop: '6px' } }, t('studyFolderDesc')))),
          h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
            h('label', {
              htmlFor: 'flashcards-settings-exam-date',
              style: { display: 'block', fontSize: '14px', fontWeight: 600 },
            }, t('examDateLabel')),
            h('div', { style: { marginTop: '6px', maxWidth: 220 } },
              h(Input, {
                id: 'flashcards-settings-exam-date',
                type: 'date',
                className: 'fc-input',
                value: diaProva,
                'aria-label': t('examDateLabel'),
                disabled: travado,
                onChange: (event) => setDiaProva(event.target.value),
              })),
            h('div', { style: { ...estilos.muted, marginTop: '4px' } }, t('examDateDesc')),
            h('div', { style: { ...estilos.linha, marginTop: '8px' } },
              h(Button, {
                variant: 'primary',
                size: 'sm',
                disabled: botoesTravados,
                onClick: salvarDataProva,
              }, t('btnSaveDate')))),
          h('div', { style: { padding: '14px 0' } },
            h('form', { onSubmit: (event) => { event.preventDefault(); salvarNome(); } },
              campoTexto(
                'flashcards-settings-exam-name',
                t('examNameLabel'),
                t('examNameDesc'),
                nome,
                t('examNamePlaceholder'),
                setNome,
                () => setNome(''),
              ),
              h('div', { style: { ...estilos.linha, marginTop: '8px' } },
                h(Button, {
                  variant: 'primary',
                  size: 'sm',
                  type: 'submit',
                  disabled: botoesTravados,
                }, t('btnSaveName'))))));
      } else if (tabAtiva.value === 'sources') {
        painel = h('div', {},
          h('div', { style: estilos.subtitulo }, t('tabSources')),
          linhaAjuste('submitFromChats', t('settingSubmitLabel'),
            ajustes.submitFromChats ? t('settingSubmitDescOn') : t('settingSubmitDescOff'), true),
          linhaAjuste('sourcesEnabled', t('settingSourcesLabel'),
            ajustes.sourcesEnabled ? t('settingSourcesDescOn') : t('settingSourcesDescOff'), true),
          linhaAjuste('allowSourceRequests', t('settingRequestsLabel'),
            ajustes.allowSourceRequests ? t('settingRequestsDescOn') : t('settingRequestsDescOff'), false));
      } else {
        painel = h('div', {},
          h('div', { style: estilos.subtitulo }, t('tabBackup')),
          h('div', { style: { fontSize: '14px', fontWeight: 600 } }, t('backupTitle')),
          h('div', { style: { ...estilos.muted, marginTop: '4px' } }, t('backupDesc')),
          h('div', { style: { ...estilos.linha, marginTop: '10px' } },
            h(Button, {
              variant: 'outline',
              size: 'sm',
              disabled: botoesTravados,
              onClick: exportar,
            }, ocupado === 'exportar' ? t('btnPreparing') : t('btnExportProgress')),
            h(Button, {
              variant: 'outline',
              size: 'sm',
              disabled: botoesTravados,
              onClick: exportarCartoes,
            }, ocupado === 'csv' ? t('btnBuilding') : t('btnExportCsv')),
            h(Button, {
              variant: 'outline',
              size: 'sm',
              disabled: botoesTravados,
              onClick: () => { if (fileRef.current) fileRef.current.click(); },
            }, ocupado === 'importar' ? t('btnImporting') : t('btnImport')),
            h('input', {
              ref: fileRef,
              type: 'file',
              accept: 'application/json,.json',
              onChange: importar,
              style: { display: 'none' },
            })));
      }

      return h('div', {
        'data-plugin-settings': '',
        'data-flashcards-config': '',
        style: { marginTop: '2px', color: TEXTO },
      },
        h('style', null, FOCO_CSS),
        h('div', { style: { fontSize: '15px', fontWeight: 600, marginBottom: '4px' } }, t('settingsTitle')),
        h('div', { style: estilos.muted }, t('settingsSubtitle')),
        !loaded
          ? h('div', { role: 'status', style: { ...estilos.muted, marginTop: '8px' } },
              t('settingsLoading'))
          : null,
        h('div', { style: { marginTop: '12px' } },
          h(SegmentedTabs, {
            items: tabs,
            value: tabAtiva.value,
            onChange: setAba,
            label: t('settingsTabsLabel'),
            size: 'sm',
          })),
        h('div', {
          role: 'tabpanel',
          id: tabAtiva.panelId,
          'aria-labelledby': tabAtiva.id,
          style: { marginTop: '4px' },
        }, painel),
        aviso
          ? h('div', { role: 'status', 'aria-live': 'polite', style: { ...estilos.muted, marginTop: '10px' } }, aviso)
          : null,
        falhou
          ? h('div', { style: { marginTop: '8px' } },
              h(Button, { variant: 'ghost', size: 'sm', onClick: carregar }, t('btnRetry')))
          : null,
        h(Modal, {
          open: arquivoPendente !== null,
          onClose: () => setArquivoPendente(null),
          title: t('importConfirmTitle'),
          closeLabel: t('btnClose'),
          footer: h('div', { style: { ...estilos.linha, justifyContent: 'flex-end' } },
            h(Button, { variant: 'outline', size: 'sm', onClick: () => setArquivoPendente(null) }, t('btnCancel')),
            h(Button, { variant: 'primary', size: 'sm', onClick: confirmarImportacao }, t('btnImportConfirm'))),
        }, h('p', { style: { margin: 0 } }, t('importConfirmBody'))),
      );
    }

    // Quando o host não responde, o progresso fica só no navegador. Isso
    // precisa ser visto, não só lido no rodapé: uma bateria no celular em
    // modo local não vai para o disco, nem para o backup, nem para o PC.
    function AvisoLocal(props) {
      const { saved, localSaveOk } = props;
      const t = typeof props.t === 'function' ? props.t : defaultT;
      if (saved !== 'local') return null;
      return h('div', {
        role: 'alert',
        style: {
          marginTop: '10px',
          border: '1px solid var(--dsw-alias-state-warn-primary)',
          borderRadius: '10px',
          background: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)',
          padding: '10px 12px',
          fontSize: '13px',
          lineHeight: 1.45,
        },
      },
        h('div', { style: { fontWeight: 600, color: AMBAR_TEXTO, marginBottom: '4px' } },
          t('localModeTitle')),
        h('div', {},
          localSaveOk
            ? t('localModeNoSave')
            : t('localModeNoLocal')));
    }

    function RevisaoPanel(props) {
      // O contexto do plugin entra como prop para os botões falarem com o chat
      // sem prender o componente a um serviço que pode não estar montado.
      const appCtx = props && props.ctx ? props.ctx : null;
      const t = typeof props.t === 'function' ? props.t : defaultT;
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
      const [confirmRemove, setConfirmRemove] = React.useState('');
      const [mergeConfirm, setMergeConfirm] = React.useState(null);
      const stateRef = React.useRef(state);
      const hostRef = React.useRef({ ok: false, savedAt: '' });
      const pushRef = React.useRef({ running: false, dirty: false, blocked: false });
      const formRef = React.useRef(null);
      const imagemRef = React.useRef(null);
      const explicacaoRef = React.useRef(null);
      const raizRef = React.useRef(null);
      const cartaoRef = React.useRef(null);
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
          setNotice(t('noticeTimeUp'));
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

      // Depois de responder, o cartao seguinte nasce acima do ponto onde os
      // botoes estavam. Subir ate o topo do cartao evita que a leitura comece
      // pelo meio do enunciado; sem pergunta seguinte, o painel volta ao topo.
      React.useEffect(() => {
        if (!resultado) return;
        rolarParaTopoDoCartao(cartaoRef.current, raizRef.current);
      }, [resultado]);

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
            setNotice(t('noticeTooLarge'));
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
                  ? t('noticeNewChatCard')
                  : (temaMudou && !progressoMudou
                    ? t('noticeThemeProgress')
                    : t('noticeOtherDevice')));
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
      const abrirConfiguracoes = () => openPluginSettings(appCtx, PACKAGE_NAME);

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
          ? montarPromptVariacao({ card: alvo, tema, t })
          : tipo === 'ajuda'
            ? montarPromptAjuda({
              card: alvo,
              tema,
              erros: errosDoTema(cards, state.progress, tag, 3),
              explicacao: state.explicacoes ? state.explicacoes[alvo.id] : null,
              t,
            })
            : montarPromptDestravar({
              card: alvo,
              tema,
              motivo: resultado ? resultado.causa : '',
              erros: errosDoTema(cards, state.progress, tag, 3),
              explicacao: state.explicacoes ? state.explicacoes[alvo.id] : null,
              t,
            });
        setEnviando(tipo);
        setNotice(tipo === 'variacao'
          ? t('noticeChatVariationOpening')
          : tipo === 'ajuda'
            ? t('noticeChatHelpOpening')
            : t('noticeChatUnlockOpening'));
        abrirConversa({ sessions, uiWorkspace, workspaces, cwd: workspaceRoot, texto, t })
          .then(() => setNotice(tipo === 'variacao'
            ? t('noticeChatVariationOpened')
            : tipo === 'ajuda'
              ? t('noticeChatHelpOpened')
              : t('noticeChatUnlockOpened')))
          .catch((error) => setNotice(t('noticeChatOpenError', {
            message: error && error.message ? error.message : t('noticeUnknownError'),
          })))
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
        setNotice(ok
          ? t('resultCorrect', { date: fmtDate(rec.nextDue, today) })
          : (motivo
            ? t('resultWrongCause', { cause: causaTexto(t, motivo, 'short'), date: fmtDate(rec.nextDue, today) })
            : t('noticeWrongNoCause', { date: fmtDate(rec.nextDue, today) })));
      };

      const snooze = () => {
        if (!current) return;
        commit(snoozeState(stateRef.current, current, today, new Date().toISOString()));
        setRevealed(false);
        setHint(0);
        setLacunasVisiveis(false);
        setFocoFuturo('');
        setNotice(t('noticeSnoozed'));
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
        setNotice(t('noticeUndone'));
      };

      const saveThemeName = (key) => {
        try {
          const next = renameThemeInState(stateRef.current, key, themeDraft, new Date().toISOString());
          commit(next);
          setEditingTheme('');
          setThemeDraft('');
          setNotice(t('noticeThemeRenamed'));
        } catch (error) {
          const mensagem = error instanceof Error && /ja existe/.test(error.message)
            ? t('noticeThemeExists')
            : (error instanceof Error && /informe a tag/.test(error.message)
              ? t('noticeThemeEmpty')
              : t('noticeThemeRenameError'));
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
          setNotice(t('noticeEditRequired'));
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
        setNotice(t('noticeEditSaved'));
      };

      const escolherImagem = (alvo) => {
        setAlvoImagem(alvo);
        if (imagemRef.current) imagemRef.current.click();
      };

      const anexarImagem = (file, alvo) => {
        if (!file) return;
        const onde = alvo || alvoImagem;
        setEnviandoImagem(onde === 'edicao' ? 'edicao' : 'nova');
        comprimirImagem(file, t)
          .then((dados) => enviarImagem(dados, t))
          .then((imagem) => {
            if (onde === 'edicao') setEditDraft((atual) => (atual ? { ...atual, imagem } : atual));
            else setDraft((atual) => ({ ...atual, imagem }));
            setNotice(t('noticeImageAttached'));
          })
          .catch((error) => setNotice(t('noticeImageAttachError', {
            message: error && error.message ? error.message : t('noticeUnknownError'),
          })))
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
        setNotice(oculto ? t('noticeCardArchived') : t('noticeCardRestored'));
      };

      const revisarAgora = () => {
        setExtraToday(extraToday + EXTRA_STEP);
        setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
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
                setNotice(t('noticeAnsweredToday'));
              } else if (atual.nextDue && atual.nextDue <= today) {
                setFocoFuturo(pedido);
                setNotice(t('noticeAlreadyInQueue'));
              } else {
                setNotice(t('noticeQuestionUnavailable'));
              }
            } else {
              setNotice(t('noticeNoFutureReview'));
            }
            return;
          }
          const atual = normalizeRecord(base.progress[alvo.card.id]);
          if (!atual.nextDue || atual.nextDue <= today) {
            setFocoFuturo(alvo.card.id);
            setNotice(t('noticeCardAlreadyInQueue'));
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
          setNotice(t('noticePulled', {
            materia: alvo.card.materia,
            numero: alvo.card.numero,
            tag: alvo.card.tag || alvo.card.tema,
          }) + (precisaVaga ? ' ' + t('noticeExtraSlot') : ''));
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
            ? t('noticeSimNoErrors')
            : t('noticeSimNoFilter'));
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
          ? t('noticeSimStartedFewer', { count: lista.itens.length })
          : t('noticeSimStarted', { count: lista.itens.length }));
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
        setNotice(t('noticeSimClosed'));
      };

      const salvarMescla = (fromKey, fromLabel) => {
        if (destinoMescla === '') {
          setNotice(t('noticeMergeNoTarget'));
          return;
        }
        const destino = temas.find((row) => row.key === destinoMescla);
        const alvo = destino ? destino.label : t('chooseTheme');
        setMergeConfirm({ fromKey, fromLabel, intoKey: destinoMescla, intoLabel: alvo });
      };

      const confirmarMescla = () => {
        if (!mergeConfirm) return;
        const { fromKey, fromLabel, intoKey } = mergeConfirm;
        setMergeConfirm(null);
        try {
          const next = mergeThemesInState(stateRef.current, fromKey, intoKey, new Date().toISOString());
          commit(next);
          setMesclando('');
          setDestinoMescla('');
          if (detalheTema === fromKey) setDetalheTema('');
          setNotice(t('noticeMerged'));
        } catch (error) {
          setNotice(error instanceof Error && /diferente/.test(error.message)
            ? t('noticeMergeSame')
            : t('noticeMergeError'));
        }
      };

      const changeLimit = (value) => {
        const limite = Number(value);
        if (!Number.isInteger(limite) || limite < 1 || limite > DAILY_LIMIT_MAX) return;
        const anterior = dailyLimit;
        setDailyLimit(limite);
        setNotice(t('noticeDailyLimit', { count: limite }));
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
          setNotice(t('errorDailyLimit'));
        });
      };

      // Toda gravacao de fonte passa por aqui: o servidor valida e devolve a
      // lista de verdade, e o painel adota essa resposta em vez de guardar um
      // formato que o host recusou.
      const salvarAjuste = (patch, aoFalhar, aoConcluir) => {
        if (typeof fetch !== 'function') {
          if (aoFalhar) aoFalhar(t('serverNoResponse'));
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
          setNotice(t('noticeSourceEmptyInput'));
          return;
        }
        salvarAjuste({ allowedDomains: [...allowedDomains, texto] }, (motivo) => {
          setNotice(t('noticeSourceRejected') + (motivo ? ' ' + motivo : ''));
        }, () => {
          setDomainDraft('');
          setNotice(t('noticeSourceAdded'));
        });
      };

      const removeDomain = (domain) => {
        const proxima = allowedDomains.filter((item) => item !== domain);
        salvarAjuste({ allowedDomains: proxima }, (motivo) => {
          setNotice(t('noticeSourceRemoveError') + (motivo ? ' ' + motivo : ''));
        }, () => setNotice(t('noticeSourceRemoved')));
      };

      // Liberar uma tentativa bloqueada usa a mesma gravacao da lista; a rota
      // de tentativas esconde o host assim que ele entra na lista.
      const allowBlockedHost = (host) => {
        const proxima = allowedDomains.includes(host) ? allowedDomains : [...allowedDomains, host];
        salvarAjuste({ allowedDomains: proxima }, (motivo) => {
          setNotice(t('noticeSourceUnlockError') + (motivo ? ' ' + motivo : ''));
        }, () => {
          setNotice(t('noticeSourceUnlocked', { host }));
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
            setNotice(t('noticeBlockedCleared'));
          })
          .catch(() => setNotice(t('noticeBlockedClearError')));
      };

      // Sugestão para cartão empacotado: abre o formulário com a matéria e a
      // tag já preenchidas, para a pessoa escrever uma pergunta menor.
      const startSmallCard = (card) => {
        if (!card) return;
        const tag = card.tag || defaultTag(card.materia, card.tema);
        setDraft({ materia: card.materia, tema: card.tema, tag, pergunta: '', resposta: '', dica: '', dica2: '', imagem: null });
        setShowForm(true);
        setNotice(t('noticeSmallCard'));
      };

      const addCard = () => {
        const pergunta = draft.pergunta.trim();
        const resposta = draft.resposta.trim();
        if (!pergunta || !resposta) {
          setNotice(t('noticeAddRequired'));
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
        setNotice(t('noticeCardAdded'));
      };

      const confirmarRemoveCard = () => {
        const id = confirmRemove;
        setConfirmRemove('');
        if (!id) return;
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
        setNotice(t('noticeCardRemoved'));
      };

      const pedirRemoveCard = (id) => setConfirmRemove(id);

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
        onOpenSettings: abrirConfiguracoes,
        onSettingsUnavailable: () => setNotice(t('settingsUnavailable')),
        examName, examDate, t,
      });

      const aviso = h('div', {
        role: 'status',
        'aria-live': 'polite',
        style: { ...estilos.muted, minHeight: '18px', marginTop: '8px' },
      }, notice);

      const avisoLocal = AvisoLocal({ saved, localSaveOk, t });

      const faixa = Constancia({ faixaConstancia, faixaDias, setFaixaDias, today, evolucao, t });

      const modo = Modo({ mode, modeLoaded, dailyLimit, changeLimit, t });

      const fontes = Fontes({
        enabled: sourcesEnabled, loaded: modeLoaded,
        domains: allowedDomains,
        allowRequests: allowSourceRequests,
        draft: domainDraft, setDraft: setDomainDraft,
        addDomain, removeDomain,
        blocked: sourcesBlocked, allowBlockedHost,
        refreshSources, clearBlocked: clearBlockedList,
        t,
      });

      const corpo = FilaDoDia({
        current, pendentes, feitasHoje, limiteHoje, upcoming, today,
        extraToday, setExtraToday, setNotice, adiantarUma, setCaixaSimulado,
        progress: state.progress, cards, katex, hint, setHint, revealed,
        setRevealed, answer, snooze, startSmallCard,
        explicacoes: state.explicacoes, explicacaoRef, cartaoRef, zone,
        lacunasVisiveis, setLacunasVisiveis, enviando,
        aoPedirAjuda: () => iniciarChat('ajuda', current),
        t,
      });

      // Bloco do resultado: fica na tela depois da resposta, porque é o momento
      // de gerar a variação e de destravar a dúvida no chat.
      const blocoResultado = BlocoResultado({
        resultado, cards, progress: state.progress, enviando, today,
        aoRevisarVariacao: () => {
          setResultado(null);
          setExtraToday(extraToday + EXTRA_STEP);
          setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
        },
        aoGerarVariacao: () => iniciarChat('variacao'),
        aoDestravar: () => iniciarChat('destravar'),
        aoFechar: () => setResultado(null),
        t,
      });

      const blocoVariacoes = variacoesForaDoTeto.length > 0
        ? h('details', { open: true, style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
              t('variationsReadyTitle', { count: variacoesForaDoTeto.length })),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              t('variationsReadyHint')),
            variacoesForaDoTeto.map((item) => h('div', {
              key: item.card.id,
              style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
            },
              h('div', { style: { fontSize: '13px' } },
                item.card.numero + ' · ' + (item.card.tag || item.card.tema),
                h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                  t('fromCard', { number: item.pai ? item.pai.numero : t('cardRemoved') }))),
              botaoClaro(t('btnReviewNowCaps'), () => {
                setExtraToday(extraToday + EXTRA_STEP);
                setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
              }))))
        : null;

      const futurasVisiveis = mostrarTodasFuturas ? upcoming : upcoming.slice(0, 24);
      const proximas = upcoming.length
        ? h('details', { style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
              t('futureQuestionsTitle', { count: upcoming.length })),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              t('futureQuestionsHint')),
            futurasVisiveis.map((item) => {
              const rec = normalizeRecord(state.progress[item.card.id]);
              const respondidaHoje = rec.answeredOn === today;
              const dias = diasEntre(today, item.nextDue);
              const quando = Number.isFinite(dias) && dias > 0
                ? fmtDate(item.nextDue, today) + ' (' + t('relativeInDays', {
                  days: plural(dias, t('dayOne'), t('dayMany')),
                }) + ')'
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
                    ? h('span', { style: { ...estilos.muted, fontSize: '12px' } }, t('answeredTodayBadge'))
                    : null,
                  botaoClaro(t('btnAnswerNow'), () => adiantarUma(item.card.id))));
            }),
            upcoming.length > 24
                ? h('div', { style: { marginTop: '8px' } },
                  botaoClaro(
                    mostrarTodasFuturas ? t('btnShowLess') : t('btnShowAllFuture', { count: upcoming.length }),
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
        t,
      });

      const blocoEmpacados = leeches.length
        ? h('details', { open: true, style: { marginTop: '14px' } },
            h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AMBAR_TEXTO } },
              t('rewriteTitle', { count: leeches.length })),
            h('div', { style: { ...estilos.muted, marginTop: '6px' } },
              t('rewriteHint', { count: LEECH_AT })),
            leeches.map((item) => {
              const dominante = dominantCause(item.rec);
              return h('div', {
                key: item.card.id,
                style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
              },
                h('div', { style: { fontSize: '13px' } },
                  item.card.materia + ' · ' + item.card.numero + ' ' + (item.card.tag || item.card.tema),
                  h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                    contar(t, item.rec.streak, 'streakErrorOne', 'streakErrorMany')
                    + (dominante ? ' · ' + causaTexto(t, dominante, 'short') : ''))),
                h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                  botaoClaro(t('btnCreateSmall'), () => startSmallCard(item.card)),
                  botaoClaro(t('btnRemove'), () => pedirRemoveCard(item.card.id))));
            }))
        : null;

      const ferramentas = Ferramentas({
        caixaSimulado, setCaixaSimulado, showForm, setShowForm,
        imagemRef, aoEscolherArquivo, last: state.last, undo,
        t,
      });

      const formulario = Formulario({
        showForm, formRef, draft, setDraft, enviandoImagem, escolherImagem,
        removerImagem, colarImagem, addCard, setShowForm,
        t,
      });

      const meus = MeusCartoes({ cards: state.cards, progress: state.progress, removeCard: pedirRemoveCard, t });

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
        t,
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
        simulado || !quedaProva ? null : RumoProva({ ...quedaProva, t }),
        modo,
        fontes,
        blocoVariacoes,
        blocoEmpacados,
        blocoTemas,
        ferramentas,
        simuladoView.caixa,
        formulario,
        meus,
        h(Modal, {
          open: confirmRemove !== '',
          onClose: () => setConfirmRemove(''),
          title: t('removeCardTitle'),
          closeLabel: t('btnClose'),
          tone: 'warning',
          footer: h('div', { style: { ...estilos.linha, justifyContent: 'flex-end' } },
            h(Button, { variant: 'outline', size: 'sm', onClick: () => setConfirmRemove('') }, t('btnCancel')),
            h(Button, { variant: 'primary', size: 'sm', onClick: confirmarRemoveCard }, t('btnRemoveConfirm'))),
        }, h('p', { style: { margin: 0 } }, t('removeCardBody'))),
        h(Modal, {
          open: mergeConfirm !== null,
          onClose: () => setMergeConfirm(null),
          title: t('mergeModalTitle'),
          closeLabel: t('btnClose'),
          tone: 'warning',
          footer: h('div', { style: { ...estilos.linha, justifyContent: 'flex-end' } },
            h(Button, { variant: 'outline', size: 'sm', onClick: () => setMergeConfirm(null) }, t('btnCancel')),
            h(Button, { variant: 'primary', size: 'sm', onClick: confirmarMescla }, t('btnMergeAction'))),
        }, h('p', { style: { margin: 0, whiteSpace: 'pre-wrap' } }, mergeConfirm
          ? t('mergeModalBody', { from: mergeConfirm.fromLabel, to: mergeConfirm.intoLabel })
          : '')));
    }

    const plugin = {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale && typeof ctx.locale.bind === 'function' ? ctx.locale.bind(NS) : defaultT;
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          const registrar = () => ctx.locale.register(NS, { en, pt, es, zh });
          if (typeof ctx.effect === 'function') ctx.effect(registrar, '@local/dsh-flashcards: dictionaries');
          else registrar();
        }
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          locale: NS,
          label: () => t('panelTitle'),
        }, RevisaoIcon));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, (props) => h(RevisaoPanel, { ...(props || {}), ctx })));
        // A pagina deste bundle no painel de Plugins ganha a secao de
        // configuracoes. A chave e o nome do pacote, que e o que a pagina
        // usa para decidir se mostra a secao.
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: PACKAGE_NAME,
          locale: NS,
        }, (props) => h(ConfiguracoesDoPlugin, { ...(props || {}), ctx })));
      },
    };

    Object.defineProperty(plugin, '__test', {
      enumerable: false,
      value: {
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
        rolarParaTopoDoCartao,
      },
    });

    return plugin;
  },
});
