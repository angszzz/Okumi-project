import { IconoNube } from './Iconos'

export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`grid place-items-center rounded-xl bg-sky-500 text-white ${grande ? 'size-11' : 'size-8'}`}>
        <IconoNube className={grande ? 'size-7' : 'size-5'} strokeWidth={2.2} />
      </span>
      <span className={`font-bold tracking-tight ${grande ? 'text-3xl' : 'text-xl'}`}>Okumi</span>
    </div>
  )
}
