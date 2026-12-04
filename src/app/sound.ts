import type { Tier } from "@/edge/tiers"

// 8-bit sound effects synthesized with the Web Audio API: square and triangle
// waves with short envelopes, like an old console. No audio files to load or license.
type Wave = OscillatorType

interface Note {
  frequency: number
  at: number // seconds from now
  duration: number
  wave?: Wave
  volume?: number
}

const MASTER_VOLUME = 0.18
const ATTACK_S = 0.005

let context: AudioContext | null = null

// Browsers only allow audio after a user gesture, so the context is created on first use
// (every sound here follows a click or key press).
function audio(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null
  context ??= new AudioContext()
  if (context.state === "suspended") void context.resume()
  return context
}

function play(notes: Note[]) {
  const ctx = audio()
  if (!ctx) return
  const start = ctx.currentTime

  for (const {
    frequency,
    at,
    duration,
    wave = "square",
    volume = 1,
  } of notes) {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = wave
    oscillator.frequency.value = frequency
    const t = start + at
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(MASTER_VOLUME * volume, t + ATTACK_S)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start(t)
    oscillator.stop(t + duration + 0.02)
  }
}

// Notes (Hz) of a C major pentatonic run, so any arpeggio sounds pleasant.
const C5 = 523.25
const D5 = 587.33
const E5 = 659.25
const G5 = 783.99
const A5 = 880
const C6 = 1046.5
const E6 = 1318.51
const G6 = 1567.98

const arpeggio = (frequencies: number[], step: number, wave: Wave = "square") =>
  frequencies.map((frequency, i) => ({
    frequency,
    at: i * step,
    duration: step * 1.6,
    wave,
  }))

export const sounds = {
  start: () => play(arpeggio([C5, E5, G5, C6], 0.06)),
  submit: () => play([{ frequency: A5, at: 0, duration: 0.07, volume: 0.6 }]),
  wrong: () =>
    play([
      { frequency: 196, at: 0, duration: 0.09, wave: "sawtooth", volume: 0.7 },
      {
        frequency: 147,
        at: 0.09,
        duration: 0.14,
        wave: "sawtooth",
        volume: 0.7,
      },
    ]),
  tick: () =>
    play([
      { frequency: 1200, at: 0, duration: 0.03, wave: "triangle", volume: 0.5 },
    ]),
  suggestion: () =>
    play([
      { frequency: E6, at: 0, duration: 0.05, wave: "triangle", volume: 0.4 },
    ]),

  reveal(tier: Tier) {
    const runs: Record<Tier, Note[]> = {
      none: arpeggio([G5, E5, C5], 0.09, "triangle"),
      common: arpeggio([C5, E5], 0.08, "triangle"),
      uncommon: arpeggio([C5, E5, G5], 0.07),
      rare: arpeggio([C5, E5, G5, C6, E6], 0.06),
      legendary: [
        ...arpeggio([C5, E5, G5, C6, E6, G6], 0.055),
        { frequency: C6, at: 0.36, duration: 0.5, volume: 0.8 },
        {
          frequency: G6,
          at: 0.36,
          duration: 0.5,
          wave: "triangle",
          volume: 0.6,
        },
      ],
    }
    play(runs[tier])
  },

  finish: () =>
    play([
      ...arpeggio([C5, D5, E5, G5, A5, C6], 0.07),
      { frequency: C6, at: 0.45, duration: 0.6, volume: 0.8 },
      { frequency: E6, at: 0.45, duration: 0.6, wave: "triangle", volume: 0.6 },
    ]),
}
