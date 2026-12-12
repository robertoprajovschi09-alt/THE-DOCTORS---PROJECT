import s from './Poster.module.css'

// ponytail: afiș generat din gradient + titlu; schimbați cu `src` când avem imagini autorizate
export function Poster({ title, hue, src, className }: { title: string; hue: number; src?: string; className?: string }) {
  if (src) return <img className={`${s.poster} ${className ?? ''}`} src={src} alt={title} />
  return (
    <div
      className={`${s.poster} ${className ?? ''}`}
      style={{ background: `linear-gradient(160deg, hsl(${hue} 80% 55%), hsl(${hue + 50} 70% 18%))` }}
      role="img"
      aria-label={title}
    >
      <span>{title}</span>
    </div>
  )
}
