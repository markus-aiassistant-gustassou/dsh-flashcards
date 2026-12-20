import type { CSSProperties } from 'react';

export const TEXTO = 'var(--dsw-alias-label-primary, inherit)';
export const MUTED = 'var(--dsw-alias-label-tertiary, inherit)';
export const BORDA = '1px solid var(--dsw-alias-border-l2, rgba(127,127,127,0.35))';
export const FUNDO = 'var(--dsw-alias-card-fill, transparent)';
export const FUNDO_SUAVE = 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.12))';
export const AZUL = 'var(--dsw-alias-state-business-primary)';
export const VERDE = 'var(--dsw-alias-state-success-primary)';
export const AMBAR = 'var(--dsw-alias-state-warn-primary)';
export const AMBAR_TEXTO = 'var(--dsw-alias-state-warn-label)';
export const VERMELHO = 'var(--dsw-alias-state-error-primary)';

export const FOCO_CSS = '[data-flashcards-panel] button:focus-visible,'
  + '[data-flashcards-panel] input:focus-visible,'
  + '[data-flashcards-panel] textarea:focus-visible,'
  + '[data-flashcards-panel] a:focus-visible{'
  + 'outline:2px solid var(--dsw-alias-state-business-primary);'
  + 'outline-offset:2px;}'
  + '[data-flashcards-panel] [data-quadro-rolagem]:focus-visible{'
  + 'outline:2px solid var(--dsw-alias-state-business-primary);'
  + 'outline-offset:2px;}'
  + '[data-flashcards-panel] [data-enunciado-fixo-rolagem]:focus-visible{'
  + 'outline:2px solid var(--dsw-alias-state-business-primary);'
  + 'outline-offset:2px;}'
  + '.fc-input{display:flex;width:100%;box-sizing:border-box;}'
  + '.fc-input>input{width:100%;min-width:0;}'
  + '[data-plugin-settings] button:focus-visible,[data-plugin-settings] input:focus-visible,'
  + '[data-plugin-settings] textarea:focus-visible,[data-plugin-settings] a:focus-visible{'
  + 'outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}';

export const estilos = {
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
  enunciadoFixo: {
    background: 'var(--dsw-alias-bg-layer-1)',
    border: BORDA,
    borderRadius: '10px',
    padding: '12px 14px',
    marginTop: '12px',
    boxSizing: 'border-box',
  },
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
} satisfies Record<string, CSSProperties>;
