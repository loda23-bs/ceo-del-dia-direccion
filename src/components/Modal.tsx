import type { ReactNode } from 'react'

export function Modal({ abierto, onCerrar, titulo, children, ancho = 'max-w-3xl' }: {
  abierto: boolean; onCerrar: () => void; titulo?: string; children: ReactNode; ancho?: string
}) {
  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-3 overflow-y-auto" onClick={onCerrar}>
      <div className={`tarjeta bg-[#1c1240]/95 w-full ${ancho} p-5 md:p-7 animate-entrar my-6`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 mb-4">
          {titulo && <h2 className="text-2xl font-black">{titulo}</h2>}
          <button className="btn-chico ml-auto no-print" onClick={onCerrar} aria-label="Cerrar">✕ Cerrar</button>
        </div>
        {children}
      </div>
    </div>
  )
}
