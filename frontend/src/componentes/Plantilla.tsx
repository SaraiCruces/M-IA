import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { AvisoActualizacion } from './AvisoActualizacion'

/** Lo que usa quien viaja. Va siempre a la vista, en la navegación principal. */
const SECCIONES = [
  { a: '/planear', texto: 'Planear' },
  { a: '/estaciones', texto: 'Estaciones' },
  { a: '/reportar', texto: 'Reportar' },
  { a: '/ruta-activa', texto: 'Ruta activa' },
  { a: '/perfil', texto: 'Mi perfil' },
]

/**
 * Páginas para presentar el proyecto (D-29). Van aparte, en el menú "Proyecto": quien planea
 * un viaje no tiene que recorrerlas con el teclado o el lector de pantalla.
 */
const SECCIONES_PROYECTO = [
  { a: '/', texto: 'Inicio' },
  { a: '/ia', texto: 'IA aplicada' },
  { a: '/dashboard', texto: 'Dashboard' },
  { a: '/arquitectura', texto: 'Arquitectura' },
  { a: '/nosotros', texto: 'Sobre nosotros' },
]

const RUTAS_PROYECTO = new Set(SECCIONES_PROYECTO.map((s) => s.a))

const claseEnlace = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded px-3 no-underline ${isActive ? 'bg-white font-semibold text-marca' : 'text-white underline-offset-4 hover:bg-white/10 hover:underline'}`

/**
 * Menú "Proyecto" con el patrón *disclosure* (botón con aria-expanded que muestra una lista de
 * enlaces), no con role="menu": para navegar entre páginas es lo que recomienda la guía de
 * ARIA, y el lector de pantalla los anuncia como enlaces normales.
 */
function MenuProyecto() {
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const activo = RUTAS_PROYECTO.has(pathname)

  // Se cierra al cambiar de página, al pulsar Escape (el foco vuelve al botón) o al tocar fuera.
  const [rutaPrevia, setRutaPrevia] = useState(pathname)
  if (pathname !== rutaPrevia) {
    setRutaPrevia(pathname)
    setAbierto(false)
  }
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [abierto])

  return (
    <div
      ref={contenedor}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && abierto) {
          setAbierto(false)
          boton.current?.focus()
        }
      }}
    >
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        aria-controls="menu-proyecto"
        onClick={() => setAbierto((a) => !a)}
        className={`inline-flex min-h-11 items-center gap-1 rounded px-3 ${activo ? 'bg-white font-semibold text-marca' : 'text-white hover:bg-white/10'}`}
      >
        Proyecto
        <svg viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
      <ul
        id="menu-proyecto"
        hidden={!abierto}
        className="absolute right-0 z-50 mt-1 min-w-52 rounded-lg border border-gray-300 bg-white py-1 text-texto shadow-lg"
      >
        {SECCIONES_PROYECTO.map((s) => (
          <li key={s.a}>
            <NavLink
              to={s.a}
              end
              className={({ isActive }) =>
                `flex min-h-11 items-center px-4 no-underline hover:bg-blue-50 ${isActive ? 'font-semibold text-marca' : ''}`
              }
            >
              {s.texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Estructura común: enlace para saltar al contenido, aviso de versión nueva, encabezado y <main>.
 *
 * En una SPA el navegador no anuncia los cambios de página. Por eso, al cambiar
 * de ruta se mueve el foco a <main>: así el lector de pantalla lee la nueva
 * página y quien navega con teclado o switch no tiene que recorrer el encabezado
 * otra vez.
 */
export function Plantilla() {
  const principal = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const primeraCarga = useRef(true)
  // Las páginas del proyecto (dashboard, diagramas) aprovechan más ancho; las del viaje se
  // quedan en una columna cómoda de leer.
  const ancho = RUTAS_PROYECTO.has(pathname) ? 'max-w-5xl' : 'max-w-3xl'

  useEffect(() => {
    if (primeraCarga.current) {
      primeraCarga.current = false // en la carga inicial el foco queda donde el navegador lo pone
      return
    }
    principal.current?.focus()
  }, [pathname])

  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-3 focus:text-marca"
      >
        Saltar al contenido
      </a>
      <AvisoActualizacion />
      <header className="bg-marca text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
          <Link to="/" className="flex items-center gap-2 py-1 no-underline">
            <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg ring-1 ring-white/40" />
            <span className="leading-tight">
              <span className="block text-xl font-bold">M-IA</span>
              <span className="block text-xs text-blue-100">Rutas accesibles en la CDMX</span>
            </span>
          </Link>
          {/* En celular la navegación principal baja a su propia fila a todo lo ancho (order-3,
              basis-full) y "Proyecto" se queda junto al logo; desde sm, todo en una fila. */}
          <nav aria-label="Principal" className="order-3 basis-full sm:order-none sm:basis-auto sm:flex-1">
            <ul className="flex flex-wrap gap-x-1">
              {SECCIONES.map((s) => (
                <li key={s.a}>
                  <NavLink to={s.a} className={claseEnlace}>
                    {s.texto}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Proyecto" className="ml-auto sm:ml-0">
            <MenuProyecto />
          </nav>
        </div>
      </header>
      <main
        id="contenido"
        ref={principal}
        tabIndex={-1}
        className={`mx-auto ${ancho} px-4 py-8 focus:outline-none`}
      >
        <Outlet />
      </main>
      <footer className="border-t border-gray-300 bg-gray-50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm">
          <nav aria-label="Secundaria">
            <ul className="flex flex-wrap gap-x-4">
              <li>
                <Link to="/reportes" className="inline-flex min-h-11 items-center text-marca underline">
                  Mis reportes
                </Link>
              </li>
              <li>
                <Link to="/moderacion" className="inline-flex min-h-11 items-center text-marca underline">
                  Moderación
                </Link>
              </li>
            </ul>
          </nav>
          <p className="text-texto-suave">
            M-IA · Proyecto académico de cómputo en la nube. Inventario y estados de equipos: datos de demostración.
          </p>
        </div>
      </footer>
    </>
  )
}
