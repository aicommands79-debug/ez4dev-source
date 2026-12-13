export function demoSound() {
  const sampleRate = 44100
  const channel = new Float32Array(sampleRate * 2)
  const notes = [261.63, 329.63, 392, 523.25, 659.25, 523.25, 392, 329.63]
  for (let i = 0; i < channel.length; i++) {
    const t = i / sampleRate
    const phase = t % 0.25
    const wave = 2 * Math.PI * notes[Math.floor(t * 4)] * phase
    const envelope = Math.min(1, phase * 160, (0.25 - phase) * 50) * Math.exp(-phase * 7)
    channel[i] = (Math.sin(wave) + 0.3 * Math.sin(2 * wave)) * envelope * 0.42
  }
  return { channels: [channel], sampleRate, duration: 2000, name: '' }
}

export function peaks({ channels }) {
  const width = Math.min(channels[0].length, 3000)
  const step = channels[0].length / width
  let path = ''
  for (let x = 0; x < width; x++) {
    let min = 0, max = 0
    const from = Math.floor(x * step), to = Math.floor((x + 1) * step)
    for (const channel of channels) {
      for (let i = from; i < to; i++) {
        min = Math.min(min, channel[i])
        max = Math.max(max, channel[i])
      }
    }
    path += 'M' + x + ' ' + Math.round(100 - 98 * max) + 'V' + Math.round(100 - 98 * min)
  }
  return { path, width }
}

export function selectionFrames({ channels, sampleRate, duration }, start, end) {
  const first = Math.round(start * sampleRate / 1000)
  const last = end === duration ? channels[0].length : Math.round(end * sampleRate / 1000)
  return [first, last]
}

export function trimmedWav(sound, start, end) {
  const { channels, sampleRate } = sound
  const [first, last] = selectionFrames(sound, start, end)
  const frameBytes = 2 * channels.length
  const dataLength = (last - first) * frameBytes
  const bytes = new Uint8Array(44 + dataLength)
  const view = new DataView(bytes.buffer)
  const tag = (offset, name) => bytes.set(new TextEncoder().encode(name), offset)
  tag(0, 'RIFF')
  view.setUint32(4, dataLength + 36, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels.length, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * frameBytes, true)
  view.setUint16(32, frameBytes, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, dataLength, true)
  let at = 44
  for (let i = first; i < last; i++) {
    for (let c = 0; c < channels.length; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(at, Math.round(sample * (sample < 0 ? 32768 : 32767)), true)
      at += 2
    }
  }
  return new Blob([bytes], { type: 'audio/wav' })
}
