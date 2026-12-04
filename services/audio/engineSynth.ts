import type { EngineSpec, EngineSettings } from '@/types/engine';

/**
 * Real-time engine sound synthesis built on the Web Audio API.
 * Two independent layers mixed together:
 *  - ENGINE layer: harmonic oscillators tracking RPM, plus a per-cylinder
 *    pulse train (amplitude-modulated) whose rate = firing frequency,
 *    giving each cylinder count a distinct mechanical rhythm.
 *  - EXHAUST layer: formant-filtered noise (resonance body), a crackle
 *    generator (random burst envelope) and a turbo whistle following boost.
 *  - A waveshaper adds saturation: growly for muscle cars, clean for exotics.
 *
 * All parameters are smoothed with setTargetAtTime so no parameter change
 * ever produces an audible click — the sound morphs continuously.
 */
export class EngineAudioSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineBus: GainNode | null = null;
  private exhaustBus: GainNode | null = null;
  private started = false;

  // engine layer nodes
  private oscs: OscillatorNode[] = [];
  private oscGains: GainNode[] = [];
  private engineFilter: BiquadFilterNode | null = null;
  private rumbleOsc: OscillatorNode | null = null;
  private rumbleGain: GainNode | null = null;

  // per-cylinder pulse: an LFO-shaped gain chopping the engine bus
  private pulseLfo: OscillatorNode | null = null;
  private pulseDepth: GainNode | null = null;
  private pulseVca: GainNode | null = null;

  // saturation
  private shaper: WaveShaperNode | null = null;
  private shaperClean: Float32Array<ArrayBuffer> | null = null;
  private shaperHot: Float32Array<ArrayBuffer> | null = null;

  // exhaust layer nodes
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private formantFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private crackleTimer: ReturnType<typeof setInterval> | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  // gearshift: momentary mechanical clunk + pressure release hiss
  private shiftClunkBuffer: AudioBuffer | null = null;
  private shiftHissBuffer: AudioBuffer | null = null;

  // limiter: repeated staccato cuts at redline
  private limiterActive = false;
  private limiterTimer: ReturnType<typeof setInterval> | null = null;

  // idle instability: slow random wobble on the engine bus
  private idleWobble: OscillatorNode | null = null;
  private idleWobbleDepth: GainNode | null = null;

  // induction noise: air being sucked in, follows throttle
  private intakeSource: AudioBufferSourceNode | null = null;
  private intakeFilter: BiquadFilterNode | null = null;
  private intakeGain: GainNode | null = null;

  // spatial depth: exhaust slightly off-center with a slow drift,
  // plus a short dark delay send for cabin ambience
  private exhaustPanner: StereoPannerNode | null = null;
  private intakePanner: StereoPannerNode | null = null;
  private panLfo: OscillatorNode | null = null;
  private panLfoDepth: GainNode | null = null;
  private depthSend: GainNode | null = null;
  private lastThrottle = 0;

  private spec: EngineSpec | null = null;
  private settings: EngineSettings | null = null;
  private throttle = 0;
  private currentRpm = 0;
  private shiftDuck = 0;
  private gearShiftCallback: (() => void) | null = null;

  setOnGearShift(cb: (() => void) | null) {
    this.gearShiftCallback = cb;
  }

  async start(spec: EngineSpec, settings: EngineSettings) {
    this.spec = spec;
    this.settings = settings;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor({ latencyHint: 'interactive' });
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (!this.started) {
      this.buildGraph();
      this.started = true;
    }
    this.applySpec();
  }

  stop() {
    if (this.crackleTimer) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    const ctx = this.ctx;
    if (ctx && this.master) {
      const t = ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(0.0001, t + 0.25);
      setTimeout(() => {
        this.ctx?.suspend();
      }, 300);
      // the graph stays intact so a restart reuses it — rebuilding it
      // stacked a second set of oscillators on the old ones
      this.started = false;
    }
  }

  private makeCurve(drive: number): Float32Array<ArrayBuffer> {
    // soft-clip waveshaper: k = 0 (linear) to k = 60 (heavy growl)
    const n = 1024;
    const curve = new Float32Array(new ArrayBuffer(n * 4));
    const k = drive * 60;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
  }

  private buildGraph() {
    const ctx = this.ctx;
    if (!ctx) return;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    // cabin ambience: a quiet dark echo gives a sense of space without a
    // full reverb (cheap on CPU, works on phones)
    this.depthSend = ctx.createGain();
    this.depthSend.gain.value = 0.14;
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.083;
    const depthLp = ctx.createBiquadFilter();
    depthLp.type = 'lowpass';
    depthLp.frequency.value = 1400;
    const depthFeedback = ctx.createGain();
    depthFeedback.gain.value = 0.25;
    this.master.connect(this.depthSend);
    this.depthSend.connect(delay);
    delay.connect(depthLp);
    depthLp.connect(depthFeedback);
    depthFeedback.connect(delay);
    depthLp.connect(ctx.destination);

    this.engineBus = ctx.createGain();
    this.exhaustBus = ctx.createGain();

    // saturation on the engine path, then tone shaping
    this.shaper = ctx.createWaveShaper();
    this.shaper.curve = this.makeCurve(0.3);
    this.shaper.oversample = '2x';

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 1200;
    this.engineFilter.Q.value = 0.8;

    this.engineBus.connect(this.shaper);
    this.shaper.connect(this.engineFilter);

    // per-cylinder pulse VCA: chops the engine signal at firing frequency
    this.pulseVca = ctx.createGain();
    this.pulseVca.gain.value = 1;
    this.pulseDepth = ctx.createGain();
    this.pulseDepth.gain.value = 0; // depth 0 = constant, set per engine
    this.pulseLfo = ctx.createOscillator();
    this.pulseLfo.type = 'triangle';
    this.pulseLfo.frequency.value = 30;
    this.pulseLfo.connect(this.pulseDepth);
    this.pulseDepth.connect(this.pulseVca.gain);

    this.engineFilter.connect(this.pulseVca);
    this.pulseVca.connect(this.master);
    this.pulseLfo.start();

    // exhaust sits slightly left of center, like a real tailpipe
    this.exhaustPanner = ctx.createStereoPanner();
    this.exhaustPanner.pan.value = -0.18;
    this.exhaustBus.connect(this.exhaustPanner);
    this.exhaustPanner.connect(this.master);

    // ---- ENGINE LAYER oscillators ----
    const detunes = [0, 7, -9, 14, -16];
    for (let i = 0; i < 5; i++) {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'sawtooth' : 'square';
      osc.detune.value = detunes[i];
      const g = ctx.createGain();
      g.gain.value = 0;
      osc.connect(g);
      g.connect(this.engineBus);
      osc.start();
      this.oscs.push(osc);
      this.oscGains.push(g);
    }

    // sub rumble body
    this.rumbleOsc = ctx.createOscillator();
    this.rumbleOsc.type = 'sine';
    this.rumbleOsc.frequency.value = 50;
    this.rumbleGain = ctx.createGain();
    this.rumbleGain.gain.value = 0;
    this.rumbleOsc.connect(this.rumbleGain);
    this.rumbleGain.connect(this.engineBus);
    this.rumbleOsc.start();

    // ---- EXHAUST LAYER ----
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.97 + white * 0.03;
      data[i] = last * 3.2;
    }
    this.noiseSource = ctx.createBufferSource();
    this.noiseSource.buffer = buf;
    this.noiseSource.loop = true;

    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 300;
    this.noiseFilter.Q.value = 0.6;

    // formant: the exhaust pipe's body resonance, unique per engine
    this.formantFilter = ctx.createBiquadFilter();
    this.formantFilter.type = 'peaking';
    this.formantFilter.frequency.value = 220;
    this.formantFilter.Q.value = 2.2;
    this.formantFilter.gain.value = 8;

    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0;
    this.noiseSource.connect(this.noiseFilter);
    this.noiseFilter.connect(this.formantFilter);
    this.formantFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.exhaustBus);
    this.noiseSource.start();

    // turbo whistle
    this.turboOsc = ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.value = 2500;
    this.turboGain = ctx.createGain();
    this.turboGain.gain.value = 0;
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.exhaustBus);
    this.turboOsc.start();

    // intake noise: filtered noise following the throttle
    this.intakeSource = ctx.createBufferSource();
    this.intakeSource.buffer = buf;
    this.intakeSource.loop = true;
    this.intakeFilter = ctx.createBiquadFilter();
    this.intakeFilter.type = 'bandpass';
    this.intakeFilter.frequency.value = 900;
    this.intakeFilter.Q.value = 0.7;
    this.intakeGain = ctx.createGain();
    this.intakeGain.gain.value = 0;
    this.intakeSource.connect(this.intakeFilter);
    this.intakeFilter.connect(this.intakeGain);
    this.intakePanner = ctx.createStereoPanner();
    this.intakePanner.pan.value = 0.22;
    this.intakeGain.connect(this.intakePanner);
    this.intakePanner.connect(this.engineBus);
    this.intakeSource.start();

    // idle wobble: 8-14 Hz slow random-ish amplitude wobble at idle
    this.idleWobble = ctx.createOscillator();
    this.idleWobble.type = 'sine';
    this.idleWobble.frequency.value = 11;
    this.idleWobbleDepth = ctx.createGain();
    this.idleWobbleDepth.gain.value = 0;
    this.idleWobble.connect(this.idleWobbleDepth);
    this.idleWobbleDepth.connect(this.engineBus.gain);
    this.idleWobble.start();

    // slow stereo drift so the sound field never feels static
    this.panLfo = ctx.createOscillator();
    this.panLfo.type = 'sine';
    this.panLfo.frequency.value = 0.07;
    this.panLfoDepth = ctx.createGain();
    this.panLfoDepth.gain.value = 0.08;
    this.panLfo.connect(this.panLfoDepth);
    if (this.exhaustPanner) this.panLfoDepth.connect(this.exhaustPanner.pan);
    if (this.intakePanner) this.panLfoDepth.connect(this.intakePanner.pan);
    this.panLfo.start();

    // pre-render shift sounds
    this.shiftClunkBuffer = this.renderClunk();
    this.shiftHissBuffer = this.renderHiss();

    this.startCrackle();
  }

  /** short low thump — the engagement clunk */
  private renderClunk(): AudioBuffer | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const dur = 0.09;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const p = i / d.length;
      // low sine thump with fast decay + a bit of noise at the start
      const sine = Math.sin(2 * Math.PI * 90 * (i / ctx.sampleRate)) * Math.pow(1 - p, 3);
      const noise = (Math.random() * 2 - 1) * Math.pow(1 - p, 8) * 0.4;
      d[i] = (sine + noise) * 0.9;
    }
    return buf;
  }

  /** pressure-release hiss between shifts (like a quick wastegate) */
  private renderHiss(): AudioBuffer | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const dur = 0.22;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const p = i / d.length;
      const white = Math.random() * 2 - 1;
      last = last * 0.85 + white * 0.15;
      d[i] = last * Math.pow(1 - p, 2.2) * 2.4;
    }
    return buf;
  }

  /** Play the mechanical clunk + hiss of a gear shift. Called on every shift. */
  playGearShift(heavy: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.exhaustBus) return;
    const t = ctx.currentTime;
    const vol = (this.settings?.exhaustVolume ?? 0.7) * (this.settings?.intensity ?? 1);

    if (this.shiftClunkBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.shiftClunkBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = heavy ? 500 : 900;
      const g = ctx.createGain();
      g.gain.value = (heavy ? 0.5 : 0.3) * vol;
      src.connect(lp);
      lp.connect(g);
      g.connect(this.exhaustBus);
      src.start(t);
    }
    if (this.shiftHissBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.shiftHissBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, t);
      bp.frequency.exponentialRampToValueAtTime(1400, t + 0.2);
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.value = (heavy ? 0.35 : 0.2) * vol;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.exhaustBus);
      src.start(t + 0.02);
    }
  }

  private startCrackle() {
    // limiter: hard staccato cuts when the rpm sits on the redline
    this.limiterTimer = setInterval(() => {
      if (!this.ctx || !this.spec) return;
      const nearRedline = this.currentRpm >= this.spec.maxRpm * 0.985;
      const hardLoad = this.throttle > 0.7;
      if (nearRedline && hardLoad && !this.limiterActive) {
        this.limiterActive = true;
        this.fireLimiterCut();
      } else if (!nearRedline) {
        this.limiterActive = false;
      }
    }, 70);

    this.crackleTimer = setInterval(() => {
      if (!this.ctx || !this.spec || !this.settings || !this.exhaustBus) return;
      const intensity = this.spec.crackle * this.settings.crackleIntensity;
      const overrun = this.throttle < 0.25 && this.currentRpm > this.spec.idleRpm * 2;
      const rate = overrun ? 0.9 : intensity * 0.12 * this.throttle;
      if (Math.random() > rate) return;
      this.fireCrackle(overrun ? 1 : 0.6);
    }, 90);
  }

  /** one limiter cut: brief hard mute + intake pop */
  private fireLimiterCut() {
    const ctx = this.ctx;
    const spec = this.spec;
    if (!ctx || !spec || !this.master) return;
    const t = ctx.currentTime;
    const g = this.master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.05, t + 0.015); // hard cut
    g.linearRampToValueAtTime(g.value, t + 0.09); // back — brp-brp
    if (this.intakeGain) {
      // intake pop on the cut
      const pop = ctx.createGain();
      pop.gain.setValueAtTime(spec.turbo > 0.3 ? 0.5 : 0.2, t);
      pop.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      pop.connect(this.exhaustBus!);
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 120;
      osc.connect(pop);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  private fireCrackle(strength: number) {
    const ctx = this.ctx;
    if (!ctx || !this.exhaustBus) return;
    const t = ctx.currentTime;
    const dur = 0.03 + Math.random() * 0.05;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700 + Math.random() * 1800;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.value = strength * 0.35 * (this.settings?.crackleIntensity ?? 0.5) * (this.settings?.exhaustVolume ?? 0.7);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.exhaustBus);
    src.start(t);
  }

  /** Re-tune the synth for a new engine: timbre, pulse rate, drive, formant. */
  private applySpec() {
    const spec = this.spec;
    const ctx = this.ctx;
    if (!spec || !ctx) return;
    const t = ctx.currentTime;

    const base = spec.baseFreq;
    const ratios = [1, 2, 3, 4.02, 5.94];
    const weights = [
      1,
      0.5 + spec.harmonics * 0.3,
      spec.harmonics * 0.5,
      spec.harmonics * 0.3 * (0.5 + spec.roughness),
      spec.harmonics * 0.2 * (0.5 + spec.roughness),
    ];
    const detuneSpread = spec.roughness * 35;
    const detunes = [0, detuneSpread * 0.3, -detuneSpread * 0.4, detuneSpread * 0.7, -detuneSpread];
    for (let i = 0; i < this.oscs.length; i++) {
      const osc = this.oscs[i];
      const g = this.oscGains[i];
      if (!osc || !g) continue;
      osc.frequency.setTargetAtTime(base * ratios[i], t, 0.08);
      osc.detune.setTargetAtTime(detunes[i], t, 0.1);
      g.gain.setTargetAtTime(weights[i] * 0.16, t, 0.08);
      osc.type = i < 2 ? 'sawtooth' : spec.roughness > 0.45 ? 'square' : 'sawtooth';
    }

    if (this.rumbleOsc) this.rumbleOsc.frequency.setTargetAtTime(base / 2, t, 0.1);

    // per-cylinder pulse: firing frequency at idle (4-stroke: half the cylinders fire per rev)
    if (this.pulseLfo && this.pulseDepth) {
      const fireHz = spec.cylinders > 0 ? (spec.cylinders / 2) * (spec.idleRpm / 60) : 0;
      this.pulseLfo.frequency.setTargetAtTime(Math.max(1, fireHz), t, 0.1);
      // depth: how strong the choppiness is — big engines pulse hard at idle
      const depth = spec.cylinders > 0 ? Math.min(0.65, 8 / fireHz) * (0.4 + spec.roughness * 0.6) : 0;
      this.pulseDepth.gain.setTargetAtTime(depth, t, 0.1);
    }

    // saturation: muscle growl vs exotic cleanliness
    if (this.shaper) {
      this.shaper.curve = this.makeCurve(spec.drive);
    }

    // exhaust formant: the pipe's resonant color
    if (this.formantFilter) {
      this.formantFilter.frequency.setTargetAtTime(spec.formant, t, 0.1);
    }

    if (this.turboOsc) {
      this.turboOsc.frequency.setTargetAtTime(2200 + spec.turbo * 1600, t, 0.1);
    }

    if (this.master) {
      const vol = (this.settings?.engineVolume ?? 0.8) * (this.settings?.intensity ?? 1);
      this.master.gain.setTargetAtTime(0.35 * vol, t, 0.1);
    }
    if (this.engineBus && this.exhaustBus) {
      this.engineBus.gain.setTargetAtTime(this.settings?.engineVolume ?? 0.8, t, 0.1);
      this.exhaustBus.gain.setTargetAtTime((this.settings?.exhaustVolume ?? 0.7) * 1.2, t, 0.1);
    }
  }

  update(rpm: number, throttle: number, gearShiftJustHappened: boolean, boost: number) {
    const ctx = this.ctx;
    const spec = this.spec;
    if (!ctx || !spec || !this.started) return;
    const t = ctx.currentTime;
    this.currentRpm = rpm;
    this.throttle = throttle;
    if (gearShiftJustHappened) {
      this.shiftDuck = 1;
      this.gearShiftCallback?.();
    }
    this.shiftDuck = Math.max(0, this.shiftDuck - 0.04);

    const span = Math.max(1, spec.maxRpm - spec.idleRpm);
    const n = Math.min(1, Math.max(0, (rpm - spec.idleRpm) / span));

    // throttle attack transient: a quick press adds a load bump, like
    // real throttle tip-in
    const dThr = Math.max(-1, Math.min(1, throttle - this.lastThrottle));
    this.lastThrottle = throttle;

    const engineFreq = spec.baseFreq * (1 + n * 1.7 + throttle * 0.12);
    const ratios = [1, 2, 3, 4.02, 5.94];
    for (let i = 0; i < this.oscs.length; i++) {
      const osc = this.oscs[i];
      if (osc) osc.frequency.setTargetAtTime(engineFreq * ratios[i], t, 0.03);
    }
    if (this.rumbleOsc) this.rumbleOsc.frequency.setTargetAtTime(engineFreq / 2, t, 0.03);

    // pulse rate tracks rpm live — the cylinder rhythm speeds up as you rev
    if (this.pulseLfo) {
      const fireHz = spec.cylinders > 0 ? (spec.cylinders / 2) * (rpm / 60) : 0;
      if (fireHz > 0) this.pulseLfo.frequency.setTargetAtTime(Math.max(1, fireHz), t, 0.05);
    }

    if (this.engineFilter) {
      const cutoff = 500 + n * 3800 + throttle * 1200;
      this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.05);
    }

    const idle = 0.22;
    const load = idle + throttle * 0.5 + n * 0.3 + Math.max(0, dThr) * 0.3;
    const duck = 1 - this.shiftDuck * 0.55;
    for (let i = 0; i < this.oscGains.length; i++) {
      const g = this.oscGains[i];
      if (!g) continue;
      const w = [1, 0.65, 0.4, 0.28, 0.2][i];
      g.gain.setTargetAtTime(w * load * 0.16 * duck, t, 0.04);
    }
    if (this.rumbleGain) {
      const r = spec.rumble * (0.5 + throttle * 0.5) * 0.3 * duck;
      this.rumbleGain.gain.setTargetAtTime(r, t, 0.05);
    }

    if (this.noiseGain && this.noiseFilter) {
      // overrun: exhaust body gets louder on decel (unburnt fuel burble)
      const overrun = throttle < 0.15 && n > 0.3;
      const base = 0.05 + throttle * 0.3 + n * 0.15 + (overrun ? 0.12 : 0);
      this.noiseGain.gain.setTargetAtTime(base * duck, t, 0.06);
      this.noiseFilter.frequency.setTargetAtTime(220 + n * 900 + throttle * 400, t, 0.06);
    }

    // idle instability: slow wobble only near idle, gone under load
    if (this.idleWobbleDepth) {
      const idleProximity = Math.max(0, 1 - n * 6);
      this.idleWobbleDepth.gain.setTargetAtTime(
        idleProximity * spec.roughness * 0.06 + idleProximity * 0.02, t, 0.1
      );
      this.idleWobble?.frequency.setTargetAtTime(8 + spec.roughness * 8, t, 0.1);
    }

    // induction noise: rises with throttle, brighter with rpm
    if (this.intakeGain && this.intakeFilter) {
      const intake = throttle * (0.1 + spec.harmonics * 0.08);
      this.intakeGain.gain.setTargetAtTime(intake * duck, t, 0.06);
      this.intakeFilter.frequency.setTargetAtTime(700 + n * 1600 + throttle * 500, t, 0.06);
    }

    if (this.turboGain && this.turboOsc) {
      const tb = spec.turbo * boost;
      this.turboGain.gain.setTargetAtTime(tb * 0.06, t, 0.08);
      this.turboOsc.frequency.setTargetAtTime(2200 + spec.turbo * 1600 + boost * 3500, t, 0.08);
    }
  }

  blowOff() {
    const ctx = this.ctx;
    const spec = this.spec;
    if (!ctx || !spec || spec.turbo < 0.3 || !this.exhaustBus) return;
    const t = ctx.currentTime;
    const dur = 0.35;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const p = i / d.length;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - p, 1.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4000, t);
    bp.frequency.exponentialRampToValueAtTime(900, t + dur);
    bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.value = spec.turbo * 0.3 * (this.settings?.exhaustVolume ?? 0.7);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.exhaustBus);
    src.start(t);
  }

  isRunning() {
    return this.started;
  }
}

export const engineSynth = new EngineAudioSynth();
