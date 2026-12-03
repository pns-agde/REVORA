import type { EngineSpec } from '@/types/engine';

export interface CurvePoint {
  rpm: number;
  /** engine torque in Nm */
  torqueNm: number;
  /** power in metric horsepower (ch) */
  powerCh: number;
}

export interface PowerCurve {
  points: CurvePoint[];
  peakPowerCh: number;
  peakPowerRpm: number;
  peakTorqueNm: number;
  peakTorqueRpm: number;
}

/**
 * Procedural torque curve derived from the engine identity.
 * Torque rises from ~60% at idle to a peak around 45-60% of the range
 * (position depends on the family), then holds or tapers to the redline.
 * Power = torque * rpm / 9549 (kW), converted to ch.
 */
export function computePowerCurve(spec: EngineSpec): PowerCurve {
  const span = spec.maxRpm - spec.idleRpm;
  const n = Math.min(1, Math.max(0, (spec.idleRpm) / Math.max(1, spec.maxRpm)));
  // torque peak position: small engines & diesels peak early, exotics late
  const peakAt = spec.category === 'Motos' ? 0.55 : spec.maxRpm > 9000 ? 0.72 : 0.48;
  // torque scale: a plausible value for the family
  const baseTorque = 60 + spec.cylinders * 22 * (1 + spec.rumble * 0.5);

  const points: CurvePoint[] = [];
  let peakPowerCh = 0;
  let peakPowerRpm = spec.idleRpm;
  let peakTorqueNm = 0;
  let peakTorqueRpm = spec.idleRpm;

  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const rpm = spec.idleRpm + (span * i) / steps;
    const t = i / steps;
    // asymmetric hill: smooth rise, flatter hold, slight taper at redline
    let shape: number;
    if (t < peakAt) {
      shape = 0.6 + 0.4 * Math.pow(t / peakAt, 1.2);
    } else {
      const decay = (t - peakAt) / (1 - peakAt);
      shape = 1 - 0.25 * Math.pow(decay, 1.6);
    }
    // roughness adds a slightly lumpy curve (uneven firing)
    const lump = 1 + spec.roughness * 0.04 * Math.sin(t * 9);
    const torqueNm = baseTorque * shape * lump;
    const powerCh = (torqueNm * rpm) / 9549 * 1.36;
    points.push({ rpm, torqueNm, powerCh });
    if (powerCh > peakPowerCh) {
      peakPowerCh = powerCh;
      peakPowerRpm = rpm;
    }
    if (torqueNm > peakTorqueNm) {
      peakTorqueNm = torqueNm;
      peakTorqueRpm = rpm;
    }
  }
  void n;
  return { points, peakPowerCh, peakPowerRpm, peakTorqueNm, peakTorqueRpm };
}
