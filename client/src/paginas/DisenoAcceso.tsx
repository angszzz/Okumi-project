import type { ReactNode } from 'react'
import { Logo } from '../componentes/Logo'

export function DisenoAcceso({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.15),_transparent_60%)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo grande />
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl sm:p-8">
          <h1 className="text-xl font-semibold">{titulo}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitulo}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  )
}
