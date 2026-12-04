import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import type { CalibrationData, PhonePosition } from '@/types/engine';

export interface SensorSnapshot {
  speedKmh: number;
  /** longitudinal acceleration in m/s2, positive = speeding up, gravity-removed */
  longAccel: number;
  rawMagnitude: number;
  hasGps: boolean;
  hasAccel: boolean;
}

export interface CalibrationResult {
  cal: CalibrationData | null;
  quality: 'good' | 'fair' | 'failed';
  message: string;
}

type Listener = (s: SensorSnapshot) => void;

/**
 * Fuses GPS speed and accelerometer into one longitudinal acceleration
 * estimate. The accelerometer gives instant response (no GPS lag), GPS
 * speed anchors the long-term average so drift is corrected.
 */
export class SensorService {
  private listeners = new Set<Listener>();
  private accelSub: { remove: () => void } | null = null;
  private gpsSub: Location.LocationSubscription | null = null;
  private lastSpeed = 0;
  private lastSpeedTime = 0;
  private gpsAccel = 0;
  private accelLong = 0;
  private gravity: CalibrationData = { position: 'dashboard', gravityX: 0, gravityY: 0, gravityZ: 0, gain: 1 };
  private snapshot: SensorSnapshot = {
    speedKmh: 0, longAccel: 0, rawMagnitude: 0, hasGps: false, hasAccel: false,
  };
  private lastEmit = 0;
  private emitTimer: ReturnType<typeof setInterval> | null = null;
  private faultTimer: ReturnType<typeof setInterval> | null = null;

  async requestPermissions(): Promise<{ location: boolean; motion: boolean }> {
    const loc = await Location.requestForegroundPermissionsAsync();
    let motion = true;
    try {
      Accelerometer.setUpdateInterval(50);
      motion = true;
    } catch {
      motion = false;
    }
    return { location: loc.granted, motion };
  }

  setCalibration(cal: CalibrationData) {
    this.gravity = cal;
  }

  getCalibration(): CalibrationData {
    return this.gravity;
  }

  async start() {
    this.stop();

    // ---- accelerometer at 20 Hz ----
    try {
      this.accelSub = Accelerometer.addListener((data) => {
        // remove gravity using calibration offsets
        const x = data.x * 9.81 - this.gravity.gravityX;
        const y = data.y * 9.81 - this.gravity.gravityY;
        const z = data.z * 9.81 - this.gravity.gravityZ;
        // the dominant horizontal axis is the longitudinal one — use the
        // strongest signal to stay orientation-agnostic
        const mag = Math.sqrt(x * x + y * y);
        const dominant = Math.abs(x) > Math.abs(y) ? x : y;
        // mix: dominant axis weighted, magnitude caps spikes
        const raw = Math.abs(dominant) > Math.abs(mag) * 0.4 ? dominant : Math.sign(dominant || 1) * mag;
        this.accelLong = raw * this.gravity.gain;
        this.snapshot.rawMagnitude = Math.sqrt(x * x + y * y + z * z);
        this.snapshot.hasAccel = true;
      });
      this.snapshot.hasAccel = true;
    } catch {
      this.snapshot.hasAccel = false;
    }

    // ---- GPS at ~1 Hz with high accuracy ----
    try {
      this.gpsSub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 500, distanceInterval: 1 },
        (pos) => {
          const speedMs = pos.coords.speed != null && pos.coords.speed >= 0
            ? pos.coords.speed
            : 0;
          const now = Date.now();
          if (this.lastSpeedTime > 0) {
            const dt = (now - this.lastSpeedTime) / 1000;
            if (dt > 0.2) {
              this.gpsAccel = (speedMs - this.lastSpeed) / dt;
              this.lastSpeed = speedMs;
              this.lastSpeedTime = now;
            }
          } else {
            this.lastSpeed = speedMs;
            this.lastSpeedTime = now;
          }
          this.snapshot.speedKmh = speedMs * 3.6;
          this.snapshot.hasGps = true;
        }
      );
    } catch {
      this.snapshot.hasGps = false;
    }

    // emit a fused snapshot at 20 Hz
    this.emitTimer = setInterval(() => this.emit(), 50);
  }

  private emit() {
    const now = Date.now();
    const dt = Math.min(0.5, (now - (this.lastEmit || now - 50)) / 1000);
    this.lastEmit = now;

    // fuse: accelerometer dominates short-term, GPS corrects the trend
    const gpsTrend = Number.isFinite(this.gpsAccel) ? this.gpsAccel : 0;
    const fused = this.snapshot.hasAccel
      ? this.accelLong * 0.75 + gpsTrend * 0.25
      : gpsTrend;

    this.snapshot.longAccel = Number.isFinite(fused) ? fused : 0;
    const snap = { ...this.snapshot };
    for (const l of this.listeners) l(snap);
  }

  /**
   * Calibration: samples the accelerometer while the phone is still,
   * measures gravity offsets AND checks the measurement quality.
   * Rejects the result if the phone moved or the sensor is unstable —
   * it never silently saves a bad calibration.
   */
  async calibrate(
    position: PhonePosition,
    onProgress: (pct: number) => void
  ): Promise<CalibrationResult> {
    const samples: { x: number; y: number; z: number }[] = [];
    let sub: { remove: () => void };
    try {
      Accelerometer.setUpdateInterval(50);
      sub = Accelerometer.addListener((d) =>
        samples.push({ x: d.x * 9.81, y: d.y * 9.81, z: d.z * 9.81 })
      );
    } catch {
      return {
        cal: null,
        quality: 'failed',
        message: "L'accéléromètre est indisponible sur cet appareil ou l'autorisation a été refusée.",
      };
    }

    const total = 30; // 3 s at 10 Hz
    let prevMag = 0;
    let movementSum = 0;
    for (let i = 0; i < total; i++) {
      onProgress(i / total);
      await new Promise((r) => setTimeout(r, 100));
      const last = samples[samples.length - 1];
      if (last) {
        const mag = Math.sqrt(last.x * last.x + last.y * last.y + last.z * last.z);
        if (prevMag) movementSum += Math.abs(mag - prevMag);
        prevMag = mag;
      }
    }
    sub.remove();

    if (samples.length < 10) {
      return {
        cal: null,
        quality: 'failed',
        message: "Aucune donnée du capteur de mouvement. Vérifiez les autorisations puis réessayez.",
      };
    }

    const avg = (k: 'x' | 'y' | 'z') =>
      samples.reduce((s, v) => s + v[k], 0) / samples.length;
    const ax = avg('x');
    const ay = avg('y');
    const az = avg('z');
    const sd = (k: 'x' | 'y' | 'z') => {
      const m = avg(k);
      return Math.sqrt(samples.reduce((s, v) => s + (v[k] - m) ** 2, 0) / samples.length);
    };
    const maxSd = Math.max(sd('x'), sd('y'), sd('z'));
    const gravityMag = Math.sqrt(ax * ax + ay * ay + az * az);
    const drift = Math.abs(gravityMag - 9.81);
    const jitter = movementSum / samples.length;

    // phone moved during calibration → the offsets would be wrong
    if (maxSd > 1.2 || jitter > 0.8) {
      return {
        cal: null,
        quality: 'failed',
        message: 'Le téléphone a bougé pendant la mesure. Posez-le bien à plat, ne le touchez pas, puis relancez la calibration.',
      };
    }
    // sensor reports something far from normal gravity → unreliable baseline
    if (drift > 3) {
      return {
        cal: null,
        quality: 'failed',
        message: 'Les valeurs du capteur semblent incohérentes (gravité mesurée à ' + gravityMag.toFixed(1) + ' m/s²). Redémarrez l\'application et réessayez.',
      };
    }

    // gains tuned per position: windshield mounts tilt back, dash lays flat
    const gainByPosition: Record<PhonePosition, number> = {
      dashboard: 1.0,
      windshield: 1.1,
      'center-console': 1.15,
      'door-pocket': 1.1,
      holder: 1.0,
    };
    const cal: CalibrationData = {
      position,
      gravityX: ax,
      gravityY: ay,
      gravityZ: az,
      gain: gainByPosition[position],
    };
    this.gravity = cal;

    const good = drift < 0.6 && maxSd < 0.25;
    return {
      cal,
      quality: good ? 'good' : 'fair',
      message: good
        ? 'Calibration précise : capteur stable, gravité mesurée à ' + gravityMag.toFixed(1) + ' m/s².'
        : 'Calibration enregistrée mais mesure un peu instable. Vous pouvez la refaire pour affiner la détection.',
    };
  }

  stop() {
    this.accelSub?.remove();
    this.accelSub = null;
    this.gpsSub?.remove();
    this.gpsSub = null;
    if (this.emitTimer) {
      clearInterval(this.emitTimer);
      this.emitTimer = null;
    }
    if (this.faultTimer) {
      clearInterval(this.faultTimer);
      this.faultTimer = null;
    }
    this.snapshot = { speedKmh: 0, longAccel: 0, rawMagnitude: 0, hasGps: false, hasAccel: false };
    this.lastSpeedTime = 0;
    this.gpsAccel = 0;
  }

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }
}

export const sensorService = new SensorService();
