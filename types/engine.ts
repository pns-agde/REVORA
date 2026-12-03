export type EngineCategory =
  | 'Supercars'
  | 'Motos'
  | 'Muscle Cars'
  | 'Sport et Compétition'
  | 'Autres';

export interface EngineSpec {
  id: string;
  name: string;
  category: EngineCategory;
  /** description of the sound identity */
  character: string;
  /** idle speed in rpm */
  idleRpm: number;
  /** redline in rpm */
  maxRpm: number;
  /** how quickly rpm rises per second at full throttle, in percent of range */
  revRate: number;
  /** how quickly rpm falls when the throttle is released, percent per second */
  decelRate: number;
  /** base firing frequency of the engine at idle, Hz — defines the core timbre */
  baseFreq: number;
  /** harmonics richness: 0 = pure fundamental, 1 = very growly */
  harmonics: number;
  /** low frequency body / rumble amount 0..1 */
  rumble: number;
  /** detune/roughness amount 0..1 — uneven firing gives a rougher sound */
  roughness: number;
  /** cylinder count — drives the firing pulse rate (0 = electric, smooth) */
  cylinders: number;
  /** saturation / distortion amount 0..1 — growl vs scream */
  drive: number;
  /** exhaust body resonance in Hz — the timbre's formant */
  formant: number;
  /** turbo whistle amount 0..1 */
  turbo: number;
  /** exhaust crackle/overrun amount 0..1 */
  crackle: number;
  /** number of virtual gears */
  gears: number;
  /** accent color used in the UI */
  color: string;
  /** svg glyph type used for the card image */
  glyph: 'v-engine' | 'inline' | 'rotary' | 'electric' | 'motorbike' | 'formula';
}

export interface EngineSettings {
  engineVolume: number;      // 0..1
  exhaustVolume: number;     // 0..1
  intensity: number;         // 0.5..1.5 master intensity
  aggressiveness: number;    // 0.5..2 — throttle response sharpness
  crackleIntensity: number;  // 0..1
  sensorSensitivity: number; // 0.5..2 — acceleration detection threshold scaling
  gearCount: number;         // override, 0 = use engine default
  autoMode: boolean;         // automatic vs manual shifting
  profile: 'Confort' | 'Sport' | 'Racing' | 'Extrême';
}

export type PhonePosition = 'dashboard' | 'windshield' | 'center-console' | 'door-pocket' | 'holder';

export interface CalibrationData {
  position: PhonePosition;
  /** accelerometer baseline gravity offsets */
  gravityX: number;
  gravityY: number;
  gravityZ: number;
  /** sensitivity multiplier learned from calibration, 1 = neutral */
  gain: number;
}
