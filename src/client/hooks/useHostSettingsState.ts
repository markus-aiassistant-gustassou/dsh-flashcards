import type { Dispatch, SetStateAction } from 'react';
import { DAILY_LIMIT_DEFAULT, DEFAULT_TIME_ZONE } from '../../shared/logic.ts';
import { getRuntime } from '../runtime.ts';
import type { SavedMode } from '../types.ts';

export interface HostSettingsState {
  saved: SavedMode;
  setSaved: Dispatch<SetStateAction<SavedMode>>;
  mode: boolean;
  setMode: Dispatch<SetStateAction<boolean>>;
  modeLoaded: boolean;
  setModeLoaded: Dispatch<SetStateAction<boolean>>;
  dailyLimit: number;
  setDailyLimit: Dispatch<SetStateAction<number>>;
  extraToday: number;
  setExtraToday: Dispatch<SetStateAction<number>>;
  zone: string;
  setZone: Dispatch<SetStateAction<string>>;
  workspaceRoot: string;
  setWorkspaceRoot: Dispatch<SetStateAction<string>>;
}

export function useHostSettingsState(): HostSettingsState {
  const { React } = getRuntime();
  const [saved, setSaved] = React.useState<SavedMode>('checking');
  const [mode, setMode] = React.useState(true);
  const [modeLoaded, setModeLoaded] = React.useState(false);
  const [dailyLimit, setDailyLimit] = React.useState(DAILY_LIMIT_DEFAULT);
  const [extraToday, setExtraToday] = React.useState(0);
  const [zone, setZone] = React.useState(DEFAULT_TIME_ZONE);
  const [workspaceRoot, setWorkspaceRoot] = React.useState('');
  return {
    saved, setSaved, mode, setMode, modeLoaded, setModeLoaded,
    dailyLimit, setDailyLimit, extraToday, setExtraToday, zone, setZone,
    workspaceRoot, setWorkspaceRoot,
  };
}
