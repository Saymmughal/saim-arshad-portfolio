import { useState } from 'react'
import { Star } from 'lucide-react'

export function StarRating({
  value,
  onChange,
}: {
  value: number
  onChange: (rating: number) => void
}) {
  const [hover, setHover] = useState(0)
  const shown = hover || value

  return (
    <div>
      <p className="mb-2 text-sm text-subtle">Rating</p>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= shown
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star === 1 ? '' : 's'}`}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onFocus={() => setHover(star)}
              onBlur={() => setHover(0)}
              onClick={() => onChange(star)}
              className="rounded p-1 text-primary-600 transition hover:scale-110"
            >
              <Star size={26} fill={filled ? 'currentColor' : 'none'} className={filled ? 'text-primary-600' : 'text-subtle'} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="mb-3 flex gap-1 text-primary-600" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          fill={star <= rating ? 'currentColor' : 'none'}
          className={star <= rating ? 'text-primary-600' : 'text-subtle'}
        />
      ))}
    </div>
  )
}
