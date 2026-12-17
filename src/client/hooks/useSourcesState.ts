import type { Dispatch, SetStateAction } from 'react';
import { getRuntime } from '../runtime.ts';
import type { FonteBloqueada } from '../types.ts';

export interface SourcesPanelState {
  localSaveOk: boolean;
  setLocalSaveOk: Dispatch<SetStateAction<boolean>>;
  sourcesEnabled: boolean;
  setSourcesEnabled: Dispatch<SetStateAction<boolean>>;
  allowedDomains: string[];
  setAllowedDomains: Dispatch<SetStateAction<string[]>>;
  allowSourceRequests: boolean;
  setAllowSourceRequests: Dispatch<SetStateAction<boolean>>;
  sourcesBlocked: FonteBloqueada[];
  setSourcesBlocked: Dispatch<SetStateAction<FonteBloqueada[]>>;
  domainDraft: string;
  setDomainDraft: Dispatch<SetStateAction<string>>;
  examName: string;
  setExamName: Dispatch<SetStateAction<string>>;
}

export function useSourcesState(): SourcesPanelState {
  const { React } = getRuntime();
  const [localSaveOk, setLocalSaveOk] = React.useState(true);
  const [sourcesEnabled, setSourcesEnabled] = React.useState(true);
  const [allowedDomains, setAllowedDomains] = React.useState<string[]>([]);
  const [allowSourceRequests, setAllowSourceRequests] = React.useState(true);
  const [sourcesBlocked, setSourcesBlocked] = React.useState<FonteBloqueada[]>([]);
  const [domainDraft, setDomainDraft] = React.useState('');
  const [examName, setExamName] = React.useState('');
  return {
    localSaveOk, setLocalSaveOk, sourcesEnabled, setSourcesEnabled,
    allowedDomains, setAllowedDomains, allowSourceRequests, setAllowSourceRequests,
    sourcesBlocked, setSourcesBlocked, domainDraft, setDomainDraft, examName, setExamName,
  };
}
