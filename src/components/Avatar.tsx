import { avatarFallback } from '../lib/avatar'

export default function Avatar({
  src,
  name,
  className,
}: {
  src?: string
  name: string
  className?: string
}) {
  const fallback = avatarFallback(name)
  return (
    <img
      src={src || fallback}
      alt={name}
      className={className}
      onError={(event) => {
        if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
      }}
    />
  )
}
