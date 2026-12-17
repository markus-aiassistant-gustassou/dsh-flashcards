import type { ChangeEvent, FormEvent, ReactElement } from 'react';
import { defaultT, type Translator } from '../../i18n.ts';
import { getRuntime } from '../../runtime.ts';
import { BORDA, estilos } from '../../styles.ts';

export interface GeneralTabProps {
  pasta: string;
  setPasta: (value: string) => void;
  nome: string;
  setNome: (value: string) => void;
  diaProva: string;
  setDiaProva: (value: string) => void;
  travado: boolean;
  botoesTravados: boolean;
  salvarPasta: () => void;
  salvarNome: () => void;
  salvarDataProva: () => void;
  escolherPasta: () => unknown;
  t?: Translator;
}

export function GeneralTab(props: GeneralTabProps): ReactElement {
  const { h, primitives } = getRuntime();
  const {
    pasta, setPasta, nome, setNome, diaProva, setDiaProva, travado,
    botoesTravados, salvarPasta, salvarNome, salvarDataProva, escolherPasta,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;

  const campoTexto = (
    id: string,
    label: string,
    hint: string,
    text: string,
    placeholder: string,
    onEdit: (value: string) => void,
    onReset: () => void,
  ): ReactElement => h(primitives.SettingsValueField, {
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
  });

  return h('div', {},
    h('div', { style: estilos.subtitulo }, t('tabGeneral')),
    h('div', { style: { padding: '14px 0', borderBottom: BORDA } },
      h('form', { onSubmit: (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); salvarPasta(); } },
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
          h(primitives.Button, {
            variant: 'outline',
            size: 'sm',
            disabled: botoesTravados,
            onClick: () => { void escolherPasta(); },
          }, t('btnChooseFolder')),
          h(primitives.Button, {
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
        h(primitives.Input, {
          id: 'flashcards-settings-exam-date',
          type: 'date',
          className: 'fc-input',
          value: diaProva,
          'aria-label': t('examDateLabel'),
          disabled: travado,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setDiaProva(event.target.value),
        })),
      h('div', { style: { ...estilos.muted, marginTop: '4px' } }, t('examDateDesc')),
      h('div', { style: { ...estilos.linha, marginTop: '8px' } },
        h(primitives.Button, {
          variant: 'primary',
          size: 'sm',
          disabled: botoesTravados,
          onClick: salvarDataProva,
        }, t('btnSaveDate')))),
    h('div', { style: { padding: '14px 0' } },
      h('form', { onSubmit: (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); salvarNome(); } },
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
          h(primitives.Button, {
            variant: 'primary',
            size: 'sm',
            type: 'submit',
            disabled: botoesTravados,
          }, t('btnSaveName'))))));
}
