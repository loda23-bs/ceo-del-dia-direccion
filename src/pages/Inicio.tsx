import { Link } from 'react-router-dom'
import { Encabezado } from '../components/Encabezado'
import { AVATARES, avatarUrl } from '../avatars/avatares'

export default function Inicio() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-8 p-6">
      <div className="flex -space-x-4">
        {AVATARES.slice(0, 6).map((a, i) => (
          <img key={a.id} src={avatarUrl(a.id)} alt={a.nombre} className="w-16 h-16 md:w-20 md:h-20 rounded-full ring-4 ring-[#1e1047] animate-flotar" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      </div>
      <Encabezado />
      <div className="grid gap-4 w-full max-w-md">
        <Link to="/play" className="btn-primario text-2xl min-h-20">📱 Soy alumno: entrar al juego</Link>
        <Link to="/host" className="btn-sec">🎓 Soy profesor: panel de control</Link>
        <Link to="/ranking" className="btn-sec">🏆 Ranking y Salón de la fama</Link>
      </div>
      <p className="text-white/50 text-sm text-center max-w-md">Juego de repaso sobre la Dirección: principios, comunicación, autoridad y mando, liderazgo, decisiones, delegación y supervisión.</p>
    </main>
  )
}
