// Adapted from beui.dev/sounds/engine, select-sound, reveal-sound, and burst-sound.
// Self-contained Web Audio synthesis with explicit enable/volume gating.

export interface PlayOptions {
  volume?: number;
  pitch?: number;
}

export interface ToneSpec {
  type?: OscillatorType;
  freq: number;
  to?: number;
  glide?: number;
  bend?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface NoiseSpec {
  filter?: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface ClickSpec {
  freq: number;
  q?: number;
  at?: number;
  decay?: number;
  gain: number;
}

export interface Material {
  partials: readonly (readonly [ratio: number, level: number])[];
  damping: number;
}

const MATERIALS = {
  wood: { partials: [[1, 1], [2.76, 0.3], [5.4, 0.08]], damping: 1.3 },
  plastic: { partials: [[1, 1], [2.43, 0.4], [4.86, 0.14]], damping: 0.9 },
  glass: { partials: [[1, 1], [2.32, 0.42], [4.25, 0.2], [6.63, 0.08]], damping: 0.55 },
  metal: { partials: [[1, 1], [2.76, 0.5], [5.4, 0.26], [8.93, 0.1]], damping: 0.4 },
  mallet: { partials: [[1, 1], [3.99, 0.2], [9.14, 0.05]], damping: 0.8 },
  bell: { partials: [[1, 1], [2.0, 0.34], [2.76, 0.2], [5.4, 0.07]], damping: 0.5 },
} satisfies Record<string, Material>;

export interface StrikeSpec {
  freq: number;
  material?: keyof typeof MATERIALS | Material;
  bend?: number;
  at?: number;
  decay: number;
  gain: number;
}

export interface Voice {
  tone(spec: ToneSpec): void;
  noise(spec: NoiseSpec): void;
  click(spec: ClickSpec): void;
  strike(spec: StrikeSpec): void;
}

export interface SoundRecipe {
  name: string;
  duration: number;
  vary?: number;
  room?: number;
  build: (voice: Voice) => void;
}

export interface Sound {
  name: string;
  duration: number;
  play(options?: PlayOptions): void;
}

const MASTER_GAIN = 0.16;
const SILENT = 0.0001;
const SETTLE = 0.015;
const ROOM_LENGTH = 0.3;
const ROOM_GAIN = 6;

let sharedContext: AudioContext | null = null;
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const roomBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const rooms = new WeakMap<AudioNode, ConvolverNode>();

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  sharedContext ??= new Ctor();
  if (sharedContext.state === 'suspended') void sharedContext.resume().catch(() => undefined);
  return sharedContext;
}

function noiseBuffer(context: BaseAudioContext) {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

function roomBuffer(context: BaseAudioContext) {
  let buffer = roomBuffers.get(context);
  if (!buffer) {
    const rate = context.sampleRate;
    const length = Math.ceil(ROOM_LENGTH * rate);
    buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.004 * rate); i < length; i++) {
        const t = i / rate;
        const brightness = 0.7 * Math.exp(-t / 0.08) + 0.08;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.043);
      }
      for (let r = 0; r < 8; r++) {
        const at = Math.floor((0.005 + Math.random() * 0.022) * rate);
        data[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - r * 0.05);
      }
    }
    roomBuffers.set(context, buffer);
  }
  return buffer;
}

function roomFor(context: BaseAudioContext, destination: AudioNode) {
  let room = rooms.get(destination);
  if (!room) {
    room = context.createConvolver();
    room.buffer = roomBuffer(context);
    room.connect(destination);
    rooms.set(destination, room);
  }
  return room;
}

function envelope(param: AudioParam, start: number, attack: number, decay: number, peak: number) {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(Math.max(peak, SILENT), start + attack);
  param.exponentialRampToValueAtTime(SILENT, start + attack + decay);
}

function voiceFor(context: BaseAudioContext, output: AudioNode, when: number, pitch: number): Voice {
  const ceiling = Math.min(12000, context.sampleRate * 0.45);
  const tone: Voice['tone'] = ({ type = 'sine', freq, to, glide, bend, at = 0, attack = 0.002, decay, gain }) => {
    const start = when + at;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    const base = freq * pitch;
    osc.frequency.setValueAtTime(base * (bend ?? 1), start);
    if (bend !== undefined) osc.frequency.exponentialRampToValueAtTime(base, start + SETTLE);
    if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to * pitch, start + Math.max(glide ?? attack + decay, SETTLE));
    envelope(amp.gain, start, attack, decay, gain);
    osc.connect(amp).connect(output);
    osc.start(start);
    osc.stop(start + attack + decay + 0.02);
  };
  const noise: Voice['noise'] = ({ filter = 'bandpass', freq, to, q = 1, at = 0, attack = 0.002, decay, gain }) => {
    const start = when + at;
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amp = context.createGain();
    source.buffer = noiseBuffer(context);
    shape.type = filter;
    shape.Q.value = q;
    shape.frequency.setValueAtTime(freq * pitch, start);
    if (to !== undefined) shape.frequency.exponentialRampToValueAtTime(to * pitch, start + attack + decay);
    envelope(amp.gain, start, attack, decay, gain);
    source.connect(shape).connect(amp).connect(output);
    source.start(start, Math.random() * 0.5);
    source.stop(start + attack + decay + 0.02);
  };
  return {
    tone,
    noise,
    click({ freq, q = 2, at = 0, decay = 0.005, gain }) {
      noise({ freq: freq * (0.94 + Math.random() * 0.12), q, at, attack: 0.0005, decay, gain });
    },
    strike({ freq, material = 'plastic', bend = 1.01, at = 0, decay, gain }) {
      const { partials, damping } = typeof material === 'string' ? MATERIALS[material] : material;
      for (const [ratio, level] of partials) {
        if (freq * ratio * pitch * bend > ceiling) continue;
        tone({
          freq: freq * ratio * (1 + (Math.random() * 2 - 1) * 0.003),
          bend,
          at,
          attack: 0.001,
          decay: decay / ratio ** damping,
          gain: gain * level,
        });
      }
    },
  };
}

export function defineSound({ name, duration, vary = 0, room = 0.12, build }: SoundRecipe): Sound {
  return {
    name,
    duration,
    play({ volume = 1, pitch = 1 } = {}) {
      if (volume <= 0) return;
      try {
        const context = getContext();
        if (!context) return;
        const spread = vary ? 1 + (Math.random() * 2 - 1) * vary : 1;
        const output = context.createGain();
        output.gain.value = MASTER_GAIN * volume;
        output.connect(context.destination);
        if (room > 0) {
          const send = context.createGain();
          send.gain.value = room * ROOM_GAIN;
          output.connect(send).connect(roomFor(context, context.destination));
        }
        build(voiceFor(context, output, context.currentTime + 0.005, pitch * spread));
      } catch {
        // Sound synthesis must never block or fail opening choreography.
      }
    },
  };
}

export const selectSound = defineSound({
  name: 'Select',
  duration: 0.05,
  room: 0.08,
  build: (v) => {
    v.click({ freq: 4500, q: 2.5, decay: 0.003, gain: 0.45 });
    v.strike({ freq: 1700, material: 'metal', decay: 0.028, gain: 0.3 });
    v.strike({ freq: 520, material: 'wood', bend: 1.15, decay: 0.012, gain: 0.25 });
  },
});

export const pressSound = defineSound({
  name: 'Press',
  duration: 0.1,
  vary: 0.03,
  room: 0.1,
  build: (v) => {
    v.click({ freq: 2800, q: 1.8, decay: 0.005, gain: 0.5 });
    v.click({ freq: 4200, q: 2.5, at: 0.011, decay: 0.003, gain: 0.16 });
    v.strike({ freq: 150, material: 'wood', bend: 1.5, decay: 0.07, gain: 0.75 });
    v.strike({ freq: 1250, material: 'plastic', decay: 0.022, gain: 0.14 });
  },
});

export const revealSound = defineSound({
  name: 'Reveal',
  duration: 0.22,
  room: 0.2,
  build: (v) => {
    v.click({ freq: 4200, q: 1.8, decay: 0.003, gain: 0.25 });
    v.tone({ freq: 587.3, to: 1174.6, glide: 0.08, attack: 0.01, decay: 0.14, gain: 0.45 });
    v.strike({ freq: 1760, material: 'glass', at: 0.06, decay: 0.14, gain: 0.4 });
  },
});

export const burstSound = defineSound({
  name: 'Burst',
  duration: 0.28,
  room: 0.25,
  build: (v) => {
    for (const [at, freq, gain] of [
      [0.0, 750, 0.4],
      [0.035, 1150, 0.45],
      [0.07, 1650, 0.5],
    ] as const) {
      v.click({ freq: 3500, q: 1.5, at, decay: 0.003, gain: 0.18 });
      v.strike({ freq, material: 'mallet', at, decay: 0.14, gain });
    }
  },
});

export const tunnelCueSound = defineSound({
  name: 'TunnelCue',
  duration: 0.9,
  room: 0.34,
  build: (v) => {
    // Deep stadium sub-swell + hydraulic door unseal air rush.
    v.tone({ type: 'sine', freq: 54, to: 88, glide: 0.72, attack: 0.08, decay: 0.78, gain: 0.52 });
    v.tone({ type: 'triangle', freq: 108, to: 162, glide: 0.68, attack: 0.12, decay: 0.7, gain: 0.24 });
    v.noise({ filter: 'lowpass', freq: 140, to: 520, q: 1.1, attack: 0.08, decay: 0.76, gain: 0.32 });
    v.click({ freq: 1900, q: 1.6, at: 0.04, decay: 0.012, gain: 0.18 });
  },
});

export const tellChimeSound = defineSound({
  name: 'TellChime',
  duration: 0.68,
  room: 0.32,
  build: (v) => {
    // Crisp metallic tell sweep when silver or gold beams cross the tunnel.
    v.noise({ filter: 'bandpass', freq: 720, to: 2100, q: 1.8, attack: 0.02, decay: 0.34, gain: 0.22 });
    v.strike({ freq: 523.25, material: 'bell', at: 0.02, decay: 0.48, gain: 0.34 });
    v.strike({ freq: 783.99, material: 'metal', at: 0.06, decay: 0.52, gain: 0.24 });
    v.strike({ freq: 1046.5, material: 'glass', at: 0.11, decay: 0.44, gain: 0.2 });
  },
});

export const crestLockSound = defineSound({
  name: 'CrestLock',
  duration: 0.38,
  room: 0.24,
  build: (v) => {
    // Heavy obsidian-steel crest lock thump with crisp mechanical detent.
    v.tone({ type: 'sine', freq: 92, to: 44, glide: 0.14, attack: 0.004, decay: 0.28, gain: 0.62 });
    v.strike({ freq: 196, material: 'wood', bend: 1.12, at: 0.005, decay: 0.16, gain: 0.36 });
    v.click({ freq: 2600, q: 2.2, at: 0.012, decay: 0.008, gain: 0.26 });
  },
});

export const walkoutClimaxSound = defineSound({
  name: 'WalkoutClimax',
  duration: 0.95,
  room: 0.38,
  build: (v) => {
    // Stadium flare air-wash + warm harmonic brass-bell swell.
    v.noise({ filter: 'bandpass', freq: 340, to: 1450, q: 0.9, attack: 0.03, decay: 0.55, gain: 0.28 });
    v.tone({ type: 'sine', freq: 130.81, to: 196, glide: 0.22, attack: 0.02, decay: 0.72, gain: 0.4 });
    v.strike({ freq: 392.0, material: 'bell', at: 0.02, decay: 0.68, gain: 0.32 });
    v.strike({ freq: 587.33, material: 'mallet', at: 0.05, decay: 0.64, gain: 0.28 });
    v.strike({ freq: 783.99, material: 'glass', at: 0.09, decay: 0.58, gain: 0.2 });
  },
});
