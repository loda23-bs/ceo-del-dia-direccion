import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'

export function ControlAudio() {
  const [, set] = useState(0)
  useEffect(() => audio.suscribir(() => set((x) => x + 1)), [])
  return (
    <div className="flex items-center gap-2 no-print">
      <button className="btn-chico" onClick={() => { audio.activar(); audio.setMute(!audio.mute) }} aria-label="Silencio">
        {audio.mute ? '🔇' : '🔊'}
      </button>
      <input type="range" min={0} max={1} step={0.05} value={audio.volumen} aria-label="Volumen"
        onChange={(e) => { audio.activar(); audio.setVolumen(Number(e.target.value)) }} className="w-24 accent-fuchsia-400" />
    </div>
  )
}
