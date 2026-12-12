export const sampleRate = 44100

export const presets = {
  jump: { wave: 'square', pitch: 330, duration: 320, volume: 55 },
  laser: { wave: 'saw', pitch: 1280, duration: 380, volume: 60 },
  coin: { wave: 'square', pitch: 990, duration: 440, volume: 45 },
  explosion: { wave: 'noise', pitch: 560, duration: 720, volume: 80 },
}

// One repeatable source of 8-bit samples for the display, player and WAV.
export function synthesize(preset, { wave, pitch, duration, volume }) {
  const samples = new Uint8Array(Math.round(sampleRate * duration / 1000))
  let phase = 0
  let seed = 37
  let noise = 0
  const attack = sampleRate * 0.002
  const release = sampleRate * 0.008

  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length
    let tone, envelope
    switch (preset) {
      case 'jump':
        tone = 0.72 + 1.65 * t ** 1.4
        envelope = (1 - t ** 2) * (0.88 + 0.12 * Math.cos(10 * Math.PI * t))
        break
      case 'laser':
        tone = 2 ** (-4.5 * t)
        envelope = (1 - t) ** 1.2
        break
      case 'coin':
        tone = t < 0.22 ? 1 : 1.5
        envelope = t < 0.22 ? 1 - t * 2.5 : Math.exp(-4 * (t - 0.22))
        break
      case 'explosion':
        tone = 0.08 + 0.92 * Math.exp(-5 * t)
        envelope = Math.exp(-4.2 * t)
        break
    }

    const step = pitch * tone / sampleRate
    phase = (phase + step) % 1
    let value
    if (wave === 'noise') {
      // Seeded white noise, low-pass filtered at the current pitch.
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const white = seed / 2147483648 - 1
      noise += (white - noise) * (1 - Math.exp(-step * 12))
      value = Math.tanh(noise * 3)
    } else if (wave === 'square') {
      value = phase < 0.5 ? 1 : -1
    } else if (wave === 'saw') {
      value = phase * 2 - 1
    } else {
      value = Math.abs(phase * 4 - 2) - 1
    }
    const fade = Math.min(1, i / attack, (samples.length - i - 1) / release)
    samples[i] = 128 + Math.round(value * envelope * fade * volume * 1.27)
  }
  return samples
}

export function wavFile(samples) {
  // RIFF chunks are word-aligned. The data length excludes the pad byte.
  const padded = samples.length + samples.length % 2
  const bytes = new Uint8Array(44 + padded)
  const view = new DataView(bytes.buffer)
  const write = (offset, text) => bytes.set(new TextEncoder().encode(text), offset)
  write(0, 'RIFF')
  view.setUint32(4, bytes.length - 8, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // Mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  write(36, 'data')
  view.setUint32(40, samples.length, true)
  bytes.set(samples, 44)
  return new Blob([bytes], { type: 'audio/wav' })
}
