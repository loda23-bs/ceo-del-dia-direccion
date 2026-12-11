// Música y efectos originales generados con Web Audio API (sin canciones con derechos).
// - musicaPregunta(): ritmo constante durante la pregunta.
// - urgencia(true): en los últimos 5 s sube el tempo y el volumen (+ tic-tac con tic()).
// - efectos: revelar(), podio(), ceo(), tiempoFuera(), entra().
import { guardar, leer, K } from './storage'

type Modo = 'apagado' | 'sala' | 'pregunta'

class Musica {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private modo: Modo = 'apagado'
  private urgente = false
  private paso = 0
  private siguiente = 0
  private timer: number | null = null
  private cfg = leer(K.audio, { mute: false, volumen: 0.7 })
  private oyentes = new Set<() => void>()

  get mute() { return this.cfg.mute }
  get volumen() { return this.cfg.volumen }

  suscribir(f: () => void) { this.oyentes.add(f); return () => { this.oyentes.delete(f) } }
  private avisar() { this.oyentes.forEach((f) => f()); guardar(K.audio, this.cfg) }

  /** Debe llamarse desde un clic (política de autoplay de los navegadores). */
  activar() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
      this.musicGain = this.ctx.createGain()
      this.musicGain.connect(this.master)
      this.aplicarVolumen()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    if (this.timer == null) this.timer = window.setInterval(() => this.programar(), 25)
  }

  setMute(m: boolean) { this.cfg.mute = m; this.aplicarVolumen(); this.avisar() }
  setVolumen(v: number) { this.cfg.volumen = v; this.aplicarVolumen(); this.avisar() }
  private aplicarVolumen() {
    if (!this.master || !this.ctx) return
    this.master.gain.setTargetAtTime(this.cfg.mute ? 0 : this.cfg.volumen, this.ctx.currentTime, 0.05)
  }

  musica(m: Modo) {
    if (m === this.modo) return
    this.modo = m
    this.urgente = false
    if (this.ctx) { this.siguiente = this.ctx.currentTime + 0.05; this.paso = 0 }
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(m === 'apagado' ? 0 : 0.55, this.ctx.currentTime, 0.1)
  }

  urgencia(u: boolean) {
    if (u === this.urgente) return
    this.urgente = u
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(u ? 0.95 : 0.55, this.ctx.currentTime, 0.2)
  }

  // ---------------- secuenciador ----------------
  private programar() {
    if (!this.ctx || this.modo === 'apagado') return
    const bpm = this.modo === 'sala' ? 100 : this.urgente ? 156 : 118
    const dur16 = 60 / bpm / 4
    while (this.siguiente < this.ctx.currentTime + 0.12) {
      this.tocarPaso(this.paso, this.siguiente, dur16)
      this.siguiente += dur16
      this.paso = (this.paso + 1) % 64
    }
  }

  private tocarPaso(p: number, t: number, d: number) {
    const s = p % 16
    const compas = Math.floor(p / 16) // 4 compases
    // progresión original: Am – F – C – G (en Hz de bajo)
    const bajos = [110, 87.31, 130.81, 98]
    const acordes = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]]
    const raiz = bajos[compas]
    if (this.modo === 'sala') {
      if (s % 4 === 0) this.bajo(raiz, t, d * 3)
      if (s === 0 || s === 8) this.acorde(acordes[compas], t, d * 6, 0.05)
      if (s % 2 === 1) this.hat(t, 0.025)
      return
    }
    // pregunta
    if (s % 4 === 0) this.bombo(t)
    if (s === 4 || s === 12) this.caja(t)
    if (s % 2 === 0) this.bajo(s % 4 === 0 ? raiz : raiz * 2, t, d * 1.6)
    this.hat(t, s % 2 ? 0.03 : 0.05)
    if (s === 0 || s === 6 || s === 10) this.acorde(acordes[compas], t, d * 2, this.urgente ? 0.07 : 0.045)
    if (this.urgente && s % 2 === 1) this.pluck(acordes[compas][(s >> 1) % 3] * 2, t, d)
  }

  // ---------------- instrumentos ----------------
  private env(g: GainNode, t: number, a: number, peak: number, dec: number) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec)
  }
  private osc(tipo: OscillatorType, f: number, t: number, a: number, peak: number, dec: number, destino?: AudioNode) {
    const ctx = this.ctx!
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = tipo; o.frequency.setValueAtTime(f, t)
    this.env(g, t, a, peak, dec)
    o.connect(g); g.connect(destino ?? this.musicGain!)
    o.start(t); o.stop(t + a + dec + 0.05)
    return o
  }
  private bajo(f: number, t: number, d: number) { this.osc('sawtooth', f / 2, t, 0.01, 0.12, d) }
  private acorde(fs: number[], t: number, d: number, v: number) { fs.forEach((f) => this.osc('triangle', f, t, 0.02, v, d)) }
  private pluck(f: number, t: number, d: number) { this.osc('square', f, t, 0.005, 0.03, d) }
  private bombo(t: number) {
    const o = this.osc('sine', 150, t, 0.002, 0.5, 0.25)
    o.frequency.exponentialRampToValueAtTime(40, t + 0.2)
  }
  private ruido(t: number, dur: number, v: number, hp: number, destino?: AudioNode) {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(); src.buffer = buf
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp
    const g = ctx.createGain(); this.env(g, t, 0.001, v, dur)
    src.connect(f); f.connect(g); g.connect(destino ?? this.musicGain!)
    src.start(t); src.stop(t + dur + 0.02)
  }
  private hat(t: number, v: number) { this.ruido(t, 0.04, v, 7000) }
  private caja(t: number) { this.ruido(t, 0.15, 0.18, 1500) }

  // ---------------- efectos ----------------
  private ok() { return this.ctx && this.master }
  tic() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    this.osc('square', 1500, t, 0.001, 0.12, 0.05, this.master!)
    this.osc('square', 1000, t + 0.25, 0.001, 0.08, 0.05, this.master!)
  }
  tiempoFuera() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    ;[523.25, 392, 261.63].forEach((f, i) => this.osc('sawtooth', f, t + i * 0.12, 0.01, 0.12, 0.3, this.master!))
  }
  revelar() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    ;[392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.osc('triangle', f, t + i * 0.07, 0.01, 0.2, 0.5, this.master!))
  }
  entra() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    this.osc('sine', 880, t, 0.005, 0.12, 0.12, this.master!)
    this.osc('sine', 1318.5, t + 0.07, 0.005, 0.1, 0.15, this.master!)
  }
  podio() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    const notas = [261.63, 329.63, 392, 523.25, 392, 523.25, 659.25]
    notas.forEach((f, i) => this.osc('sawtooth', f, t + i * 0.13, 0.01, 0.13, 0.35, this.master!))
    ;[523.25, 659.25, 783.99].forEach((f) => this.osc('triangle', f, t + notas.length * 0.13, 0.02, 0.18, 1.6, this.master!))
  }
  ceo() {
    if (!this.ok()) return
    const t = this.ctx!.currentTime
    for (let i = 0; i < 6; i++) this.ruido(t + i * 0.08, 0.1, 0.25, 600, this.master!) // redoble
    const fan = [392, 392, 392, 523.25, 659.25, 783.99, 1046.5]
    fan.forEach((f, i) => this.osc('sawtooth', f, t + 0.6 + i * 0.15, 0.01, 0.16, 0.4, this.master!))
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => this.osc('triangle', f, t + 0.6 + fan.length * 0.15, 0.03, 0.2, 2.5, this.master!))
  }
}

export const audio = new Musica()
