import { avatarUrl, avatarPorId } from '../avatars/avatares'

export function Avatar({ id, size = 48, className = '' }: { id: string | null | undefined; size?: number; className?: string }) {
  return (
    <img src={avatarUrl(id)} alt={avatarPorId(id).nombre} width={size} height={size}
      className={`rounded-full shrink-0 ${className}`} style={{ width: size, height: size }} draggable={false} />
  )
}
