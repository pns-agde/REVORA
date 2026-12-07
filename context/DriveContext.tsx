import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { driveController, type ControllerState } from '@/services/driveController';
import { settingsStore } from '@/services/storage/settingsStore';
import { sensorService } from '@/services/sensors/sensorService';
import { getEngineById } from '@/constants/engines';
import type { EngineSettings, EngineSpec } from '@/types/engine';

interface DriveContextValue {
  state: ControllerState;
  running: boolean;
  settings: EngineSettings;
  engine: EngineSpec;
  sensorsActive: boolean;
  error: string | null;
  start: (demo?: boolean) => Promise<void>;
  stop: () => Promise<void>;
  updateSettings: (patch: Partial<EngineSettings>) => void;
  selectEngine: (id: string) => Promise<void>;
  audioReady: boolean;
  pedal: number;
  setPedal: (v: number) => void;
}

const DriveContext = createContext<DriveContextValue | null>(null);

export function useDrive(): DriveContextValue {
  const v = useContext(DriveContext);
  if (!v) throw new Error('useDrive outside provider');
  return v;
}

export function DriveContextProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ControllerState>({
    rpm: 0, gear: 1, throttle: 0, speedKmh: 0,
    running: false, gearShiftFlash: false, longAccel: 0, boost: 0,
  });
  const [running, setRunning] = useState(false);
  const [settings, setSettingsState] = useState<EngineSettings | null>(null);
  const [selectedId, setSelectedId] = useState<string>('ferrari-v12');
  const [error, setError] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [pedal, setPedalState] = useState(0);

  useEffect(() => {
    void (async () => {
      await settingsStore.load();
      setSettingsState(settingsStore.getSettings());
      setSelectedId(settingsStore.getSelectedEngine());
      const cal = settingsStore.getCalibration();
      if (cal) sensorService.setCalibration(cal);
    })();
  }, []);

  // keep the controller informed of settings changes
  useEffect(() => {
    if (settings && running) driveController.updateSettings(settings);
  }, [settings, running]);

  useEffect(() => {
    driveController.setUiListener((s) => setState(s));
    return () => driveController.setUiListener(null);
  }, []);

  const engine = useMemo(() => {
    const e = getEngineById(selectedId);
    return e ?? getEngineById('ferrari-v12')!;
  }, [selectedId]);

  const start = async (demo = false) => {
    try {
      setError(null);
      if (!settings) return;
      if (!demo) {
        const perms = await sensorService.requestPermissions();
        if (!perms.location) {
          setError('Accès GPS refusé. Mode démo uniquement, ou autorisez la localisation dans les réglages du téléphone.');
        }
        await sensorService.start();
        const cal = settingsStore.getCalibration();
        if (cal) sensorService.setCalibration(cal);
      }
      await driveController.start(engine, settings, { demo });
      setRunning(true);
      setAudioReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Démarrage impossible');
    }
  };

  const setPedal = (v: number) => {
    setPedalState(v);
    driveController.setPedal(v);
  };

  const stop = async () => {
    await driveController.stop();
    sensorService.stop();
    setPedal(0);
    setRunning(false);
    setState((s) => ({ ...s, running: false, rpm: engine.idleRpm, gear: 1, throttle: 0 }));
  };

  const updateSettings = (patch: Partial<EngineSettings>) => {
    const next = settingsStore.updateSettings(patch);
    setSettingsState(next);
    if (running) driveController.updateSettings(next);
  };

  const selectEngine = async (id: string) => {
    setSelectedId(id);
    await settingsStore.selectEngine(id);
    const e = getEngineById(id);
    if (e && running && settings) {
      await driveController.stop();
      await driveController.start(e, settings);
    }
  };

  if (!settings) {
    return <DriveContext.Provider value={null as unknown as DriveContextValue}>{null}</DriveContext.Provider>;
  }

  return (
    <DriveContext.Provider
      value={{
        state, running, settings, engine, sensorsActive: running,
        error, start, stop, updateSettings, selectEngine, audioReady, pedal, setPedal,
      }}
    >
      {children}
    </DriveContext.Provider>
  );
}
