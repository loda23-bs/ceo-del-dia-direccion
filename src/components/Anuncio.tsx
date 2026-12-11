import { useEffect } from 'react'
import { Avatar } from './Avatar'
import { confeti } from '../lib/confeti'
import { audio } from '../lib/audio'
import { pts } from '../lib/formato'

/** Animación especial con corona y confeti (CEO de la Semana, del Mes, Campeón de la Liga). */
export function Anuncio({ titulo, nombre, avatar, detalle, onCerrar }: {
  titulo: string; nombre: string; avatar?: string; detalle?: string; onCerrar: () => void
}) {
  useEffect(() => { confeti(true); audio.ceo() }, [])
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur flex items-center justify-center p-6" onClick={onCerrar}>
      <div className="text-center animate-entrar">
        <div className="text-8xl animate-flotar">👑</div>
        <div className="text-2xl md:text-4xl font-black text-yellow-300 mt-2">{titulo}</div>
        {avatar && <Avatar id={avatar} size={180} className="mx-auto mt-6 ring-8 ring-yellow-300/70 animate-latir" />}
        <div className="text-4xl md:text-6xl font-black mt-6">{nombre}</div>
        {detalle && <div className="text-xl text-violet-200 mt-2">{detalle}</div>}
        <button className="btn-sec mt-8" onClick={onCerrar}>Continuar</button>
      </div>
    </div>
  )
}
export const ptsTexto = (n: number) => `${pts(n)} puntos`
