declare const __PACKAGE_VERSION__: string;

interface DshModuleDefinition {
  id: string;
  factory(requireModule: (specifier: string) => unknown): unknown;
}

interface Window {
  __ModuleLoader__: {
    load(definition: DshModuleDefinition): void;
  };
  katex?: {
    renderToString(expression: string, options?: Record<string, unknown>): string;
  };
}
