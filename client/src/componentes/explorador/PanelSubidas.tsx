export type Subida = {
  id: string
  nombre: string
  progreso: number
  estado: 'subiendo' | 'listo' | 'error'
  error?: string
}

export function PanelSubidas({ subidas, alLimpiar }: { subidas: Subida[]; alLimpiar: () => void }) {
  if (subidas.length === 0) return null
  const terminadas = subidas.every((subida) => subida.estado !== 'subiendo')

  return (
    <div className="fixed right-4 bottom-4 left-4 z-40 rounded-xl border border-slate-800 bg-slate-900 shadow-2xl sm:left-auto sm:w-80">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <span className="text-sm font-medium">{terminadas ? 'Subidas terminadas' : 'Subiendo archivos...'}</span>
        {terminadas && <button onClick={alLimpiar} className="text-sm text-sky-400 hover:text-sky-300">Cerrar</button>}
      </div>
      <ul className="max-h-60 space-y-3 overflow-auto p-4">
        {subidas.map((subida) => (
          <li key={subida.id}>
            <div className="flex justify-between gap-2 text-sm">
              <span className="truncate">{subida.nombre}</span>
              <span className={subida.estado === 'error' ? 'text-red-400' : subida.estado === 'listo' ? 'text-emerald-400' : 'text-slate-400'}>
                {subida.estado === 'error' ? 'Error' : subida.estado === 'listo' ? 'Listo' : `${subida.progreso}%`}
              </span>
            </div>
            {subida.estado === 'error' ? (
              <p className="mt-1 text-xs text-red-400">{subida.error}</p>
            ) : (
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full transition-all ${subida.estado === 'listo' ? 'bg-emerald-500' : 'bg-sky-500'}`} style={{ width: `${subida.progreso}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
