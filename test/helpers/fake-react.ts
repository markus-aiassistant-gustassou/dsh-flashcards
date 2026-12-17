/** React falso mínimo: expande componentes aninhados e guarda hooks por componente. */

export interface FakeElement {
  type: string;
  props: Record<string, unknown>;
  children: unknown[];
}

export type FakeComponent = (props: Record<string, unknown>) => unknown;

export interface FakeReactApi {
  createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => unknown;
  useState: (initial: unknown) => [unknown, (next: unknown) => void];
  useMemo: (factory: () => unknown, deps?: unknown) => unknown;
  useEffect: (effect: () => unknown, deps?: unknown) => void;
  useRef: (initial: unknown) => { current: unknown };
}

export interface FakeReactHarness {
  React: FakeReactApi;
  render<T>(fn: () => T, values?: Record<number, unknown>): T;
}

interface HookFrame {
  hooks: unknown[];
  index: number;
}

export function isFakeElement(value: unknown): value is FakeElement {
  return typeof value === 'object' && value !== null && 'type' in value && 'props' in value;
}

export function createFakeReact(): FakeReactHarness {
  let values: Record<number, unknown> = {};
  let stateIndex = 0;
  let frames: HookFrame[] = [];
  let defaultFrame: HookFrame = { hooks: [], index: 0 };

  function currentFrame(): HookFrame {
    const top = frames[frames.length - 1];
    return top ?? defaultFrame;
  }

  function createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): unknown {
    if (typeof type === 'function') {
      const frame: HookFrame = { hooks: [], index: 0 };
      frames.push(frame);
      try {
        const nextProps: Record<string, unknown> = { ...(props || {}) };
        if (children.length === 1) nextProps.children = children[0];
        else if (children.length > 1) nextProps.children = children;
        return (type as FakeComponent)(nextProps);
      } finally {
        frames.pop();
      }
    }
    return {
      type: typeof type === 'string' ? type : String(type),
      props: props || {},
      children,
    } satisfies FakeElement;
  }

  function useState(initial: unknown): [unknown, (next: unknown) => void] {
    const frame = currentFrame();
    const localIndex = frame.index;
    frame.index += 1;
    const globalIndex = stateIndex;
    stateIndex += 1;
    if (Object.prototype.hasOwnProperty.call(values, globalIndex)) {
      frame.hooks[localIndex] = values[globalIndex];
    } else if (!(localIndex in frame.hooks)) {
      frame.hooks[localIndex] = typeof initial === 'function'
        ? (initial as () => unknown)()
        : initial;
    }
    const setter = (next: unknown): void => {
      const previous = frame.hooks[localIndex];
      frame.hooks[localIndex] = typeof next === 'function'
        ? (next as (old: unknown) => unknown)(previous)
        : next;
    };
    return [frame.hooks[localIndex], setter];
  }

  function useMemo(factory: () => unknown, _deps?: unknown): unknown {
    const frame = currentFrame();
    frame.index += 1;
    return factory();
  }

  function useEffect(_effect: () => unknown, _deps?: unknown): void {
    const frame = currentFrame();
    frame.index += 1;
  }

  function useRef(initial: unknown): { current: unknown } {
    const frame = currentFrame();
    const localIndex = frame.index;
    frame.index += 1;
    if (!(localIndex in frame.hooks)) frame.hooks[localIndex] = { current: initial };
    return frame.hooks[localIndex] as { current: unknown };
  }

  const React: FakeReactApi = { createElement, useState, useMemo, useEffect, useRef };

  return {
    React,
    render<T>(fn: () => T, overrideValues: Record<number, unknown> = {}): T {
      values = overrideValues;
      stateIndex = 0;
      frames = [];
      defaultFrame = { hooks: [], index: 0 };
      return fn();
    },
  };
}
