import { Link } from 'react-router-dom'

export function Encabezado({ chico = false }: { chico?: boolean }) {
  return (
    <Link to="/" className="block text-center select-none">
      <h1 className={`titulo-juego font-black tracking-tight ${chico ? 'text-2xl' : 'text-4xl md:text-6xl'}`}>CEO del Día: Dirección</h1>
      {!chico && <p className="text-violet-200 font-semibold mt-1">Basado en Agustín Reyes Ponce</p>}
    </Link>
  )
}
