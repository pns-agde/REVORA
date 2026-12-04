import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import type { CalibrationData, EngineSettings } from '@/types/engine';

const extra = Constants.expoConfig?.extra as Record<string, string> | undefined;
const supabaseUrl = extra?.EXPO_PUBLIC_SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// created lazily: server-side static rendering has no env vars, and the
// client must never crash the render for a missing URL
let _client: SupabaseClient | null = null;
function getClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  if (!_client) {
    _client = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  }
  return _client;
}

const DEFAULT_SETTINGS: EngineSettings = {
  engineVolume: 0.8,
  exhaustVolume: 0.7,
  intensity: 1.0,
  aggressiveness: 1.0,
  crackleIntensity: 0.6,
  sensorSensitivity: 1.0,
  gearCount: 0, // 0 = engine default
  autoMode: true,
  profile: 'Sport',
};

export const PROFILE_PRESETS: Record<EngineSettings['profile'], Partial<EngineSettings>> = {
  Confort: { aggressiveness: 0.6, crackleIntensity: 0.2, intensity: 0.85 },
  Sport: { aggressiveness: 1.0, crackleIntensity: 0.5, intensity: 1.0 },
  Racing: { aggressiveness: 1.4, crackleIntensity: 0.8, intensity: 1.2 },
  'Extrême': { aggressiveness: 1.9, crackleIntensity: 1.0, intensity: 1.45 },
};

export class SettingsStore {
  private settings: EngineSettings = { ...DEFAULT_SETTINGS };
  private favorites: string[] = [];
  private calibration: CalibrationData | null = null;
  private selectedEngine = 'ferrari-v12';
  private ready = false;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;

  async load(): Promise<void> {
    if (this.ready) return;
    try {
      const [s, f, c, e] = await Promise.all([
        AsyncStorage.getItem('ess_settings'),
        AsyncStorage.getItem('ess_favorites'),
        AsyncStorage.getItem('ess_calibration'),
        AsyncStorage.getItem('ess_selected'),
      ]);
      if (s) this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(s) };
      if (f) this.favorites = JSON.parse(f);
      if (c) this.calibration = JSON.parse(c);
      if (e) this.selectedEngine = e;
    } catch {
      // local load failed: keep defaults
    }
    this.ready = true;
    // sync from cloud in background, don't block startup
    this.pull();
  }

  getSettings(): EngineSettings {
    return { ...this.settings };
  }

  updateSettings(patch: Partial<EngineSettings>): EngineSettings {
    this.settings = { ...this.settings, ...patch };
    this.push();
    return this.getSettings();
  }

  applyProfile(profile: EngineSettings['profile']): EngineSettings {
    this.settings = { ...this.settings, ...PROFILE_PRESETS[profile], profile };
    this.push();
    return this.getSettings();
  }

  getFavorites(): string[] {
    return [...this.favorites];
  }

  isFavorite(id: string): boolean {
    return this.favorites.includes(id);
  }

  async toggleFavorite(id: string): Promise<string[]> {
    this.favorites = this.favorites.includes(id)
      ? this.favorites.filter((f) => f !== id)
      : [...this.favorites, id];
    await AsyncStorage.setItem('ess_favorites', JSON.stringify(this.favorites));
    void this.syncFavorites();
    return [...this.favorites];
  }

  getSelectedEngine(): string {
    return this.selectedEngine;
  }

  async selectEngine(id: string): Promise<void> {
    this.selectedEngine = id;
    await AsyncStorage.setItem('ess_selected', id);
  }

  getCalibration(): CalibrationData | null {
    return this.calibration;
  }

  async saveCalibration(cal: CalibrationData): Promise<void> {
    this.calibration = cal;
    await AsyncStorage.setItem('ess_calibration', JSON.stringify(cal));
    void this.push();
  }

  // ---- local write-behind, cloud best-effort sync ----
  private push() {
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      void (async () => {
        try {
          await AsyncStorage.setItem('ess_settings', JSON.stringify(this.settings));
        } catch { /* non fatal */ }
        const client = getClient();
        if (!client) return;
        try {
          await client
            .from('user_settings')
            .upsert({ id: 'local', settings: this.settings, calibration: this.calibration });
        } catch { /* offline: local cache holds the state */ }
      })();
    }, 400);
  }

  private async pull() {
    const client = getClient();
    if (!client) return;
    try {
      const { data, error } = await client
        .from('user_settings')
        .select('settings, calibration')
        .eq('id', 'local')
        .maybeSingle();
      if (error || !data) return;
      if (data.settings) {
        this.settings = { ...DEFAULT_SETTINGS, ...data.settings as EngineSettings };
      }
      if (data.calibration) {
        this.calibration = data.calibration as CalibrationData;
      }
    } catch {
      // offline: local cache holds the state
    }
  }

  private async syncFavorites() {
    const client = getClient();
    if (!client) return;
    try {
      await client
        .from('favorite_engines')
        .upsert({ id: 'local', engine_ids: this.favorites });
    } catch { /* offline */ }
  }
}

export const settingsStore = new SettingsStore();
