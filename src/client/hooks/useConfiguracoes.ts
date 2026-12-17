import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react';
import { DEFAULT_TIME_ZONE, isValidTimeZone, todayISO } from '../../shared/logic.ts';
import { HOST_SETTINGS, HOST_STATE } from '../constants.ts';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import type { PanelState } from '../types.ts';
import { montarBackup, montarImportacao, parseBackup, csvDeCartoes } from '../lib/backup.ts';
import { CARDS } from '../lib/cards.ts';
import { migrateState } from '../lib/state.ts';
import { applyEdits } from '../../shared/overrides.ts';
import { withTagOverrides } from '../../shared/themes.ts';

export interface ConfiguracoesAjustes {
  submitFromChats: boolean;
  sourcesEnabled: boolean;
  allowSourceRequests: boolean;
}

export interface UseConfiguracoesOptions {
  appCtx: unknown;
  t?: Translator;
}

export interface UseConfiguracoesResult {
  aba: string;
  setAba: Dispatch<SetStateAction<string>>;
  ajustes: ConfiguracoesAjustes;
  setAjustes: Dispatch<SetStateAction<ConfiguracoesAjustes>>;
  pasta: string;
  setPasta: Dispatch<SetStateAction<string>>;
  nome: string;
  setNome: Dispatch<SetStateAction<string>>;
  diaProva: string;
  setDiaProva: Dispatch<SetStateAction<string>>;
  loaded: boolean;
  falhou: boolean;
  salvando: string;
  ocupado: string;
  aviso: string;
  arquivoPendente: PanelState | null;
  setArquivoPendente: Dispatch<SetStateAction<PanelState | null>>;
  fileRef: RefObject<HTMLInputElement | null>;
  carregar: () => void;
  salvar: (campo: keyof ConfiguracoesAjustes, valor: boolean) => void;
  salvarPasta: () => void;
  salvarNome: () => void;
  salvarDataProva: () => void;
  escolherPasta: () => Promise<void>;
  exportar: () => Promise<void>;
  exportarCartoes: () => Promise<void>;
  importar: (event: ChangeEvent<HTMLInputElement>) => void;
  confirmarImportacao: () => Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function settingsOf(data: unknown): unknown {
  return isRecord(data) ? data.settings : undefined;
}

function pastaDe(settings: unknown): string {
  if (!isRecord(settings) || !Array.isArray(settings.workspaceRoots)) return '';
  const roots = settings.workspaceRoots;
  return typeof roots[0] === 'string' ? roots[0] : '';
}

function nomeDe(settings: unknown): string {
  return isRecord(settings) && typeof settings.examName === 'string' ? settings.examName : '';
}

function dataDe(settings: unknown): string {
  return isRecord(settings) && typeof settings.examDate === 'string' ? settings.examDate : '';
}

function errorMessage(error: unknown): string {
  return isRecord(error) && typeof error.message === 'string' ? error.message : '';
}

export function useConfiguracoes({ appCtx, t = defaultT }: UseConfiguracoesOptions): UseConfiguracoesResult {
  const { React } = getRuntime();
  const [aba, setAba] = React.useState('general');
  const [ajustes, setAjustes] = React.useState<ConfiguracoesAjustes>({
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
  const [arquivoPendente, setArquivoPendente] = React.useState<PanelState | null>(null);
  const fileRef = React.useRef<HTMLInputElement | null>(null);
  const aliveRef = React.useRef({ alive: true });
  const loadSeqRef = React.useRef(0);

  const aplicarAjustes = (data: unknown): void => {
    const settings = settingsOf(data);
    if (!isRecord(settings)) return;
    setAjustes((atual) => ({
      submitFromChats: typeof settings.submitFromChats === 'boolean'
        ? settings.submitFromChats : atual.submitFromChats,
      sourcesEnabled: typeof settings.sourcesEnabled === 'boolean'
        ? settings.sourcesEnabled : atual.sourcesEnabled,
      allowSourceRequests: typeof settings.allowSourceRequests === 'boolean'
        ? settings.allowSourceRequests : atual.allowSourceRequests,
    }));
  };

  const carregar = (): void => {
    if (typeof fetch !== 'function') {
      setLoaded(true);
      setAviso(t('errorBrowserSettings'));
      return;
    }
    const seq = loadSeqRef.current + 1;
    loadSeqRef.current = seq;
    const atual = (): boolean => aliveRef.current.alive && loadSeqRef.current === seq;
    setLoaded(false);
    setFalhou(false);
    setAviso('');
    fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!atual()) return;
        aplicarAjustes(data);
        const settings = settingsOf(data);
        setPasta(pastaDe(settings));
        setNome(nomeDe(settings));
        setDiaProva(dataDe(settings));
        setLoaded(true);
      })
      .catch(() => {
        if (!atual()) return;
        setLoaded(true);
        setFalhou(true);
        setAviso(t('errorLoadSettings'));
      });
  };

  React.useEffect(() => {
    aliveRef.current.alive = true;
    carregar();
    return () => { aliveRef.current.alive = false; };
  }, []);

  const enviar = (patch: Record<string, unknown>, mensagem: string, aoConcluir?: (data: unknown) => void): void => {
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
      .then((data: unknown) => {
        if (!response.ok) {
          const erro = isRecord(data) && isRecord(data.error) ? data.error : null;
          const motivo = erro && typeof erro.message === 'string'
            ? erro.message
            : 'http ' + response.status;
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
        setAviso(t('errorSaveSettings')
          + (errorMessage(error) ? ' ' + errorMessage(error) : ''));
      }).finally(() => {
        if (aliveRef.current.alive) setSalvando('');
      });
  };

  const salvar = (campo: keyof ConfiguracoesAjustes, valor: boolean): void => {
    const mensagem = campo === 'submitFromChats'
      ? t(valor ? 'noticeSubmitOn' : 'noticeSubmitOff')
      : campo === 'sourcesEnabled'
        ? t(valor ? 'noticeSourcesOn' : 'noticeSourcesOff')
        : t(valor ? 'noticeRequestsOn' : 'noticeRequestsOff');
    enviar({ [campo]: valor }, mensagem);
  };

  const salvarPasta = (): void => {
    const caminho = pasta.trim();
    enviar(
      { workspaceRoots: caminho === '' ? [] : [caminho] },
      caminho === '' ? t('noticeFolderCleared') : t('noticeFolderSaved'),
      (data) => setPasta(pastaDe(settingsOf(data))),
    );
  };

  const salvarNome = (): void => {
    enviar(
      { examName: nome.trim() },
      t('noticeNameSaved'),
      (data) => setNome(nomeDe(settingsOf(data))),
    );
  };

  const salvarDataProva = (): void => {
    enviar(
      { examDate: diaProva.trim() },
      diaProva.trim() === '' ? t('noticeDateCleared') : t('noticeDateSaved'),
      (data) => setDiaProva(dataDe(settingsOf(data))),
    );
  };

  const escolherPasta = async (): Promise<void> => {
    const uiWorkspace = isRecord(appCtx) && typeof appCtx.get === 'function'
      ? appCtx.get.call(appCtx, 'uiWorkspace')
      : null;
    if (!isRecord(uiWorkspace) || typeof uiWorkspace.pickDirectory !== 'function') {
      setAviso(t('noticePickerUnavailable'));
      return;
    }
    try {
      const pick = uiWorkspace.pickDirectory;
      const escolhida: unknown = await pick.call(uiWorkspace);
      if (typeof escolhida === 'string' && escolhida.trim() !== '') {
        setPasta(escolhida);
        setAviso(t('noticeFolderPicked'));
      }
    } catch (error) {
      setAviso(t('noticePickerError'));
    }
  };

  const buscarConfigEEstado = async (): Promise<{ zone: string; state: unknown }> => {
    const [configResp, stateResp] = await Promise.all([
      fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } }),
      fetch(HOST_STATE, { headers: { accept: 'application/json' } }),
    ]);
    if (!configResp.ok || !stateResp.ok) throw new Error('http');
    const configData: unknown = await configResp.json();
    const stateData: unknown = await stateResp.json();
    if (!isRecord(stateData) || !stateData.state) throw new Error('sem estado');
    const settings = settingsOf(configData);
    const zone = isRecord(settings) && isValidTimeZone(settings.timeZone)
      ? settings.timeZone
      : DEFAULT_TIME_ZONE;
    return { zone, state: stateData.state };
  };

  const baixarArquivo = (texto: string, tipo: string, nomeArquivo: string): void => {
    const blob = new Blob([texto], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportar = async (): Promise<void> => {
    if (typeof fetch !== 'function') {
      setAviso(t('errorBrowserBackup'));
      return;
    }
    setOcupado('exportar');
    setAviso('');
    try {
      const { zone, state } = await buscarConfigEEstado();
      if (!aliveRef.current.alive) return;
      const { today, backup } = montarBackup(state, zone);
      baixarArquivo(JSON.stringify(backup, null, 2), 'application/json', 'flashcards-progresso-' + today + '.json');
      setAviso(t('noticeBackupDownloaded'));
    } catch (error) {
      if (aliveRef.current.alive) setAviso(t('noticeBackupError'));
    } finally {
      if (aliveRef.current.alive) setOcupado('');
    }
  };

  const exportarCartoes = async (): Promise<void> => {
    if (typeof fetch !== 'function') {
      setAviso(t('errorBrowserCsv'));
      return;
    }
    setOcupado('csv');
    setAviso('');
    try {
      const { zone, state } = await buscarConfigEEstado();
      if (!aliveRef.current.alive) return;
      const hoje = todayISO(zone);
      const estado = migrateState(state);
      const cards = applyEdits(withTagOverrides(CARDS.concat(estado.cards || []), estado.tags), estado.edits);
      const texto = csvDeCartoes(cards, estado.progress, estado.ocultos);
      baixarArquivo(texto, 'text/csv;charset=utf-8', 'flashcards-cartoes-' + hoje + '.csv');
      setAviso(contar(t, cards.length, 'noticeCsvDownloadedOne', 'noticeCsvDownloadedMany'));
    } catch (error) {
      if (aliveRef.current.alive) setAviso(t('noticeCsvError'));
    } finally {
      if (aliveRef.current.alive) setOcupado('');
    }
  };

  const importar = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = event.target.files;
    const file = files && files[0] ? files[0] : null;
    event.target.value = '';
    if (!file) return;
    setOcupado('importar');
    setAviso('');
    file.text().then((texto) => {
      if (!aliveRef.current.alive) return;
      const parsed = parseBackup(texto, t);
      if (!parsed.ok) {
        setAviso(parsed.error);
        return;
      }
      setArquivoPendente(parsed.state);
    }).catch(() => {
      if (aliveRef.current.alive) setAviso(t('noticeImportError'));
    }).finally(() => {
      if (aliveRef.current.alive) setOcupado('');
    });
  };

  const confirmarImportacao = async (): Promise<void> => {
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
      let base: unknown = null;
      try {
        const response = await fetch(HOST_STATE, { headers: { accept: 'application/json' } });
        if (response.ok) {
          const data: unknown = await response.json();
          if (isRecord(data) && data.state) base = data.state;
        }
      } catch (e) {
        // sem leitura fresca, nao arrisca apagar cartao de outro aparelho
      }
      if (!base) {
        if (aliveRef.current.alive) setAviso(t('errorImportRead'));
        return;
      }
      const proximo = montarImportacao(base, pendente, new Date().toISOString());
      const response = await fetch(HOST_STATE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ state: proximo }),
      });
      if (!response.ok) throw new Error('http ' + response.status);
      if (aliveRef.current.alive) setAviso(t('noticeImported'));
    } catch {
      if (aliveRef.current.alive) setAviso(t('noticeImportError'));
    } finally {
      if (aliveRef.current.alive) setOcupado('');
    }
  };

  return {
    aba, setAba, ajustes, setAjustes, pasta, setPasta, nome, setNome, diaProva, setDiaProva,
    loaded, falhou, salvando, ocupado, aviso, arquivoPendente, setArquivoPendente, fileRef,
    carregar, salvar, salvarPasta, salvarNome, salvarDataProva, escolherPasta,
    exportar, exportarCartoes, importar, confirmarImportacao,
  };
}
