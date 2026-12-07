import { EngineAudioSynth } from './audio/engineSynth';
import { VirtualEngine } from './engine/virtualEngine';
import { sensorService, type SensorSnapshot } from './sensors/sensorService';
import type { EngineSpec, EngineSettings } from '@/types/engine';

export interface ControllerState {
  rpm: number;
  gear: number;
  throttle: number;
  speedKmh: number;
  running: boolean;
  gearShiftFlash: boolean;
  longAccel: number;
  boost: number;
}

/**
 * The conductor: runs a 30 Hz loop that reads the latest sensor snapshot,
 * feeds the virtual engine model and pushes rpm/throttle to the synth.
 * Only one loop runs whether sensors are available or not (demo mode uses
 * the same model with a synthetic throttle).
 */
export class DriveController {
  private synth = new EngineAudioSynth();
  private model = new VirtualEngine();
  private unsub: (() => void) | null = null;
  private loop: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;
  private sensors: SensorSnapshot = { speedKmh: 0, longAccel: 0, rawMagnitude: 0, hasGps: false, hasAccel: false };
  private spec: EngineSpec | null = null;
  private settings: EngineSettings | null = null;
  private smoothedAccel = 0;
  private running = false;
  private demoMode = false;
  private demoPhase = 0;
  private pedal = 0;
  private uiListener: ((s: ControllerState) => void) | null = null;
  private lastFlash = false;

  setUiListener(l: ((s: ControllerState) => void) | null) {
    this.uiListener = l;
  }

  async start(spec: EngineSpec, settings: EngineSettings, opts?: { demo?: boolean }) {
    this.spec = spec;
    this.settings = settings;
    this.demoMode = !!opts?.demo;
    this.model.reset(spec);
    await this.synth.start(spec, settings);
    this.running = true;

    this.unsub = sensorService.subscribe((s) => {
      this.sensors = s;
    });

    this.lastTick = Date.now();
    this.loop = setInterval(() => this.tick(), 33);
  }

  updateSettings(settings: EngineSettings) {
    this.settings = settings;
  }

  async stop() {
    this.running = false;
    if (this.loop) {
      clearInterval(this.loop);
      this.loop = null;
    }
    this.unsub?.();
    this.unsub = null;
    this.synth.stop();
  }

  setThrottleOverride(v: number) {
    if (this.demoMode) this.demoPhase = v;
  }

  /** Manual pedal (0..1). While held, it overrides sensor estimation. */
  setPedal(v: number) {
    this.pedal = Math.min(1, Math.max(0, v));
  }

  private tick() {
    const spec = this.spec;
    const settings = this.settings;
    if (!spec || !settings || !this.running) return;

    const now = Date.now();
    const dt = Math.min(0.2, Math.max(0.001, (now - this.lastTick) / 1000));
    this.lastTick = now;

    let accel: number;
    let speed = 0;
    let directThrottle: number | undefined;
    if (this.pedal > 0.01) {
      // on-screen pedal: direct throttle demand, no sensor needed
      directThrottle = this.pedal;
      accel = 0;
    } else if (this.demoMode) {
      // synthetic test pattern: idle, rev up, hold, decel, repeat
      this.demoPhase += dt;
      const cycle = this.demoPhase % 12;
      if (cycle < 2) accel = 0;
      else if (cycle < 5.5) accel = 2.2;
      else if (cycle < 7.5) accel = 0.2;
      else if (cycle < 10) accel = -0.8;
      else accel = 0;
      speed = this.sensors.speedKmh;
    } else {
      accel = this.sensors.longAccel;
      speed = this.sensors.speedKmh;
    }

    this.smoothedAccel = VirtualEngine.smoothAccel(this.smoothedAccel, accel, dt);

    const st = this.model.update(spec, settings, this.smoothedAccel, dt, speed, directThrottle);
    const gearShift = st.gearShift && !this.lastFlash;
    this.lastFlash = st.gearShift;

    // gearshift sound: heavier on big lazy engines, snappy on exotics
    if (gearShift) {
      this.synth.playGearShift(spec.rumble > 0.6);
    }

    // blow-off: hard throttle ended quickly on a turbo engine
    if (this.smoothedAccel < -0.4 && st.boost > 0.3) {
      this.synth.blowOff();
    }

    this.synth.update(st.rpm, st.throttle, gearShift, st.boost);

    this.uiListener?.({
      rpm: st.rpm,
      gear: st.gear,
      throttle: st.throttle,
      speedKmh: speed,
      running: this.running,
      gearShiftFlash: gearShift,
      longAccel: this.smoothedAccel,
      boost: st.boost,
    });
  }

  isRunning() {
    return this.running;
  }
}

export const driveController = new DriveController();
