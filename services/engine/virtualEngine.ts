import type { EngineSpec, EngineSettings } from '@/types/engine';

export interface VirtualEngineState {
  rpm: number;
  gear: number;
  throttle: number;     // 0..1 estimated pedal demand
  boost: number;        // 0..1 turbo boost
  launched: boolean;
}

/**
 * Virtual engine model: turns a smoothed acceleration signal into a
 * plausible rpm + gear behavior, independent from the real drivetrain.
 *
 * All transitions are rate-limited (no jumps) — every value moves through
 * continuous physics: rev up with inertia, fall down with engine braking,
 * gear shifts with a momentary rpm drop and a short torque cut.
 */
export class VirtualEngine {
  private state: VirtualEngineState = { rpm: 0, gear: 1, throttle: 0, boost: 0, launched: false };
  private gearShiftTimer = 0;   // seconds remaining in shift cut
  private shiftFlash = 0;       // tells the audio a shift just fired
  private blower = 0;           // boost pressure accumulator
  private wasThrottleHigh = false;

  reset(spec: EngineSpec) {
    this.state = { rpm: spec.idleRpm, gear: 1, throttle: 0, boost: 0, launched: false };
    this.gearShiftTimer = 0;
    this.shiftFlash = 0;
    this.blower = 0;
    this.wasThrottleHigh = false;
  }

  getState(): VirtualEngineState {
    return { ...this.state };
  }

  /**
   * @param rawAccel  longitudinal acceleration estimate in m/s² (positive = speeding up)
   * @param dt        seconds since last update
   */
  update(
    spec: EngineSpec,
    settings: EngineSettings,
    rawAccel: number,
    dt: number,
    speedKmh: number,
    directThrottle?: number
  ): VirtualEngineState & { gearShift: boolean } {
    const d = Math.min(0.1, Math.max(0.001, dt));

    // ---- throttle estimation from acceleration ----
    // deadband removes sensor noise; sensitivity scales the response
    const sens = settings.sensorSensitivity;
    const dead = 0.35 / sens;
    let target = 0;
    if (directThrottle !== undefined) {
      target = Math.min(1, Math.max(0, directThrottle));
    } else if (rawAccel > dead) {
      target = Math.min(1, rawAccel / (2.6 / sens));
    }
    // gentle attack/release so the sound never jumps
    const aggressiveness = settings.aggressiveness;
    const rise = (1.2 + aggressiveness * 3.2) * d;
    const fall = (1.5 + 1.5 / aggressiveness) * d;
    if (target > this.state.throttle) {
      this.state.throttle = Math.min(target, this.state.throttle + rise);
    } else {
      this.state.throttle = Math.max(target, this.state.throttle - fall);
    }
    const throttle = this.state.throttle;

    // ---- boost model (turbo engines) ----
    const wantsBoost = spec.turbo > 0 && throttle > 0.5;
    if (wantsBoost) {
      this.blower = Math.min(1, this.blower + d * 0.55 * throttle);
    } else {
      this.blower = Math.max(0, this.blower - d * (throttle < 0.15 ? 1.6 : 0.5));
    }
    this.state.boost = this.blower * spec.turbo > 0 ? this.blower : 0;

    // blow-off trigger: throttle dropped quickly after being high
    if (this.wasThrottleHigh && throttle < 0.2 && spec.turbo >= 0.3) {
      this.state.boost = 0;
    }
    this.wasThrottleHigh = throttle > 0.6;

    // ---- gear logic ----
    let gearShift = false;
    const gears = settings.gearCount > 0 ? settings.gearCount : spec.gears;
    if (settings.autoMode) {
      if (this.gearShiftTimer <= 0) {
        const upRatio = 0.82 + 0.14 * (1 - throttle); // shift later when pushing hard
        const downRatio = 0.28;
        if (this.state.gear < gears && this.state.rpm > spec.maxRpm * upRatio) {
          this.state.gear += 1;
          this.gearShiftTimer = 0.22 + Math.random() * 0.12;
          gearShift = true;
        } else if (this.state.gear > 1 && this.state.rpm < spec.maxRpm * downRatio && throttle < 0.4) {
          this.state.gear -= 1;
          this.gearShiftTimer = 0.15;
          gearShift = true;
        }
      }
    }

    // ---- rpm physics ----
    const span = spec.maxRpm - spec.idleRpm;
    if (this.gearShiftTimer > 0) {
      // torque cut: rpm falls quickly toward the next gear's range
      this.gearShiftTimer -= d;
      const dropTo = spec.idleRpm + span * (0.45 + 0.25 * (this.state.gear / gears));
      this.state.rpm += (dropTo - this.state.rpm) * Math.min(1, d * 14);
      if (this.gearShiftTimer <= 0) {
        this.shiftFlash = 1;
      }
    } else {
      const revPerSec = (spec.revRate / 100) * span * (0.35 + throttle * 0.65) * (0.6 + aggressiveness * 0.4);
      const decelPerSec = (spec.decelRate / 100) * span;
      if (throttle > 0.02) {
        this.state.rpm += revPerSec * throttle * d;
      } else {
        this.state.rpm -= decelPerSec * d;
      }
      // hard limit
      if (this.state.rpm > spec.maxRpm) this.state.rpm = spec.maxRpm;
      if (this.state.rpm < spec.idleRpm) this.state.rpm = spec.idleRpm;
    }
    if (gearShift) this.shiftFlash = 1;
    const flash = this.shiftFlash;
    this.shiftFlash = 0;

    // electric engine: no gears, rpm = speed-based pitch
    if (spec.idleRpm === 0) {
      const sp = Math.min(1, speedKmh / 130);
      this.state.rpm = spec.maxRpm * (0.08 + sp * 0.85 + throttle * 0.1);
      this.state.gear = 1;
    }

    this.state.launched = throttle > 0.6;
    return { ...this.state, gearShift: flash > 0 };
  }

  /** Longitudinal acceleration estimate in m/s², smoothed. Call with sensor data. */
  static smoothAccel(prev: number, next: number, dt: number): number {
    const k = Math.min(1, dt * 6); // ~160ms time constant
    return prev + (next - prev) * k;
  }
}
