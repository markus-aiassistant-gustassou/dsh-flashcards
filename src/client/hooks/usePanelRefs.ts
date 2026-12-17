import type { MutableRefObject, RefObject } from 'react';
import { getRuntime } from '../runtime.ts';
import type { PanelState } from '../types.ts';

export interface PanelRefs {
  stateRef: MutableRefObject<PanelState>;
  hostRef: MutableRefObject<{ ok: boolean; savedAt: string }>;
  pushRef: MutableRefObject<{ running: boolean; dirty: boolean; blocked: boolean }>;
  formRef: RefObject<HTMLDivElement | null>;
  imagemRef: RefObject<HTMLInputElement | null>;
  explicacaoRef: RefObject<HTMLTextAreaElement | null>;
  raizRef: RefObject<HTMLDivElement | null>;
  cartaoRef: RefObject<HTMLDivElement | null>;
  simuladoRef: RefObject<HTMLDivElement | null>;
  adiantandoRef: MutableRefObject<boolean>;
}

export function usePanelRefs(initialState: PanelState): PanelRefs {
  const { React } = getRuntime();
  const stateRef = React.useRef<PanelState>(initialState);
  const hostRef = React.useRef({ ok: false, savedAt: '' });
  const pushRef = React.useRef({ running: false, dirty: false, blocked: false });
  const formRef = React.useRef<HTMLDivElement | null>(null);
  const imagemRef = React.useRef<HTMLInputElement | null>(null);
  const explicacaoRef = React.useRef<HTMLTextAreaElement | null>(null);
  const raizRef = React.useRef<HTMLDivElement | null>(null);
  const cartaoRef = React.useRef<HTMLDivElement | null>(null);
  const simuladoRef = React.useRef<HTMLDivElement | null>(null);
  const adiantandoRef = React.useRef(false);
  return {
    stateRef, hostRef, pushRef, formRef, imagemRef, explicacaoRef,
    raizRef, cartaoRef, simuladoRef, adiantandoRef,
  };
}
