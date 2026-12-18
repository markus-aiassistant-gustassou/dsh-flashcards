import type { ClipboardEvent, Dispatch, ReactElement, Ref, SetStateAction } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos } from '../styles.ts';
import type { CardDraft } from '../types.ts';
import { EditorDeAlternativas } from './EditorDeAlternativas.ts';
import { area, botao, botaoClaro, campo, campoImagem } from './ui.ts';

export interface FormularioProps {
  showForm: boolean;
  formRef: Ref<HTMLDivElement>;
  draft: CardDraft;
  setDraft: Dispatch<SetStateAction<CardDraft>>;
  enviandoImagem: string;
  escolherImagem: (alvo: string) => void;
  removerImagem: (alvo: string) => void;
  colarImagem: (event: ClipboardEvent<HTMLDivElement>, alvo: string) => void;
  addCard: () => void;
  setShowForm: (value: boolean) => void;
  t?: Translator;
}

export function Formulario(props: FormularioProps): ReactElement | null {
  const { h } = getRuntime();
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
    h(EditorDeAlternativas, {
      alternativas: draft.alternativas,
      correta: draft.correta,
      onChange: (alternativas, correta) => setDraft({ ...draft, alternativas, correta }),
      t,
    }),
    campo(t('formLabelHint'), draft.dica, (v) => setDraft({ ...draft, dica: v }), t('formPlaceholderHint'), 400),
    campo(t('formLabelHint2'), draft.dica2, (v) => setDraft({ ...draft, dica2: v }), t('formPlaceholderHint2'), 400),
    campoImagem(draft.imagem, enviandoImagem === 'nova', () => escolherImagem('nova'), () => removerImagem('nova'), t),
    h('div', { style: estilos.linha },
      botao(t('btnSaveDifficulty'), AZUL, addCard),
      botaoClaro(t('btnCancel'), () => setShowForm(false))));
}
