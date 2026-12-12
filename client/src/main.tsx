import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import './index.css'
import { RutaInvitado, RutaProtegida } from './componentes/RutaProtegida'
import { ProveedorAuth } from './contexto/AuthContext'
import { Admin } from './paginas/Admin'
import { Compartidos } from './paginas/Compartidos'
import { EnlacePublico } from './paginas/EnlacePublico'
import { Explorador } from './paginas/Explorador'
import { Login } from './paginas/Login'
import { Registro } from './paginas/Registro'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ProveedorAuth>
        <Routes>
          <Route element={<RutaInvitado />}>
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
          </Route>
          <Route element={<RutaProtegida />}>
            <Route path="/" element={<Explorador />} />
            <Route path="/carpeta/:carpetaId" element={<Explorador />} />
            <Route path="/compartidos" element={<Compartidos />} />
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="/e/:token" element={<EnlacePublico />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ProveedorAuth>
    </BrowserRouter>
  </StrictMode>,
)
