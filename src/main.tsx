import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import Inicio from './pages/Inicio'
import Host from './pages/Host'
import Play from './pages/Play'
import Ranking from './pages/Ranking'
import ReportePagina from './pages/ReportePagina'
import { configurado } from './lib/supabase'

function SinConfig() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="tarjeta p-6 max-w-lg">
        <h1 className="text-2xl font-black mb-2">Falta conectar Supabase</h1>
        <p>Define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (en <code>.env</code> o en los secrets del repositorio) y vuelve a publicar.</p>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {configurado ? (
      <HashRouter>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/host" element={<Host />} />
          <Route path="/play" element={<Play />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/reporte" element={<ReportePagina />} />
          <Route path="*" element={<Inicio />} />
        </Routes>
      </HashRouter>
    ) : <SinConfig />}
  </StrictMode>,
)
