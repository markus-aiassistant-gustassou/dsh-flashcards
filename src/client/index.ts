import { initializeRuntime } from './runtime.ts';
import { createPlugin } from './plugin.ts';

window.__ModuleLoader__.load({
  id: '@local/dsh-flashcards',
  factory(requireModule) {
    initializeRuntime(requireModule);
    return createPlugin();
  },
});
