const BASE = import.meta.env.BASE_URL

export function ImagenPregunta({ imagen, className = '', compacta = false }: {
  imagen: { archivo: string; alt: string; credito: string }
  className?: string
  compacta?: boolean
}) {
  return (
    <figure className={className}>
      <img src={`${BASE}img/${imagen.archivo}`} alt={imagen.alt}
        className={`w-full rounded-2xl object-cover bg-white/5 ${compacta ? 'max-h-44' : 'max-h-[38vh]'}`} />
      <figcaption className="mt-1 text-[11px] leading-tight text-white/50">Imagen: {imagen.credito}</figcaption>
    </figure>
  )
}
