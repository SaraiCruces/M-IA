import { Route, Routes } from 'react-router'
import { Plantilla } from './componentes/Plantilla'
import { Arquitectura } from './paginas/Arquitectura'
import { Dashboard } from './paginas/Dashboard'
import { DetalleRuta } from './paginas/DetalleRuta'
import { Estaciones } from './paginas/Estaciones'
import { IaAplicada } from './paginas/IaAplicada'
import { Inicio } from './paginas/Inicio'
import { MisReportes, SeguimientoReporte } from './paginas/MisReportes'
import { Moderacion } from './paginas/Moderacion'
import { NoEncontrada } from './paginas/NoEncontrada'
import { Perfil } from './paginas/Perfil'
import { Planear } from './paginas/Planear'
import { Reportar } from './paginas/Reportar'
import { Resultados } from './paginas/Resultados'
import { RutaActiva } from './paginas/RutaActiva'
import { SobreNosotros } from './paginas/SobreNosotros'

export default function App() {
  return (
    <Routes>
      <Route element={<Plantilla />}>
        {/* D-29: la raíz presenta el proyecto; la planeación vive en /planear. */}
        <Route index element={<Inicio />} />
        <Route path="planear" element={<Planear />} />
        <Route path="ia" element={<IaAplicada />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="arquitectura" element={<Arquitectura />} />
        <Route path="nosotros" element={<SobreNosotros />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="resultados" element={<Resultados />} />
        <Route path="ruta/:orden" element={<DetalleRuta />} />
        <Route path="ruta-activa" element={<RutaActiva />} />
        <Route path="estaciones" element={<Estaciones />} />
        <Route path="reportar" element={<Reportar />} />
        <Route path="reportes" element={<MisReportes />} />
        <Route path="reportes/:id" element={<SeguimientoReporte />} />
        <Route path="moderacion" element={<Moderacion />} />
        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  )
}
