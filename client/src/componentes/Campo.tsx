import type { InputHTMLAttributes } from 'react'

type PropsCampo = InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string
  error?: string | null
}

export function Campo({ etiqueta, error, id, ...props }: PropsCampo) {
  const idCampo = id ?? props.name
  return (
    <label htmlFor={idCampo} className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-300">{etiqueta}</span>
      <input
        id={idCampo}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-slate-950 px-3 py-2.5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:ring-2 ${
          error ? 'border-red-500/70 focus:ring-red-500/30' : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
        }`}
        {...props}
      />
      {error && <span className="mt-1.5 block text-sm text-red-400">{error}</span>}
    </label>
  )
}
