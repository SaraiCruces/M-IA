// Insignia de línea (F4C-1): círculo con el color oficial del GTFS y el número o letra.
//
// El color nunca es la única señal (WCAG 1.4.1): el número o letra va dentro de la insignia y
// el sistema, con su ícono, al lado. Las insignias son decorativas (aria-hidden): quien las
// usa debe poner el mismo dato en texto, p. ej. "Metro · Línea 2".
import type { LineaResumen } from '../api/cliente'
import { COLOR_SIN_DATO, colorTexto, nombreLinea, numeroLinea } from '../util/lineas'
import { NOMBRE_SISTEMA } from '../util/formato'

/** Silueta simple por sistema: tren (rieles) o autobús. Basta para distinguirlos de un vistazo. */
export function IconoSistema({ sistema, className = 'h-4 w-4' }: { sistema: string; className?: string }) {
  const autobus = sistema === 'METROBUS'
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" fill="currentColor">
      {autobus ? (
        <path d="M3 2.5A1.5 1.5 0 0 1 4.5 1h7A1.5 1.5 0 0 1 13 2.5V12a1 1 0 0 1-1 1v1.5a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5V13H6v1.5a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5V13a1 1 0 0 1-1-1V2.5ZM4.5 3v4h7V3h-7Zm.5 6.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0Zm5 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0Z" />
      ) : (
        <path d="M4.5 1A1.5 1.5 0 0 0 3 2.5v8A1.5 1.5 0 0 0 4.5 12h.3l-1.7 2.6a.5.5 0 0 0 .8.6L5.9 12h4.2l2 3.2a.5.5 0 0 0 .8-.6L11.2 12h.3a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 11.5 1h-7ZM4.5 3h7v3.5h-7V3Zm.5 5.5a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm5 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z" />
      )}
    </svg>
  )
}

type Props = { sistema: string; nombre: string; linea?: LineaResumen }

/** Círculo (o píldora, si el nombre es largo) con el color y el número o letra de la línea. */
export function InsigniaLinea({ sistema, nombre, linea }: Props) {
  const fondo = linea?.color ?? COLOR_SIN_DATO
  return (
    <span
      aria-hidden="true"
      title={`${NOMBRE_SISTEMA[sistema] ?? sistema} · ${nombreLinea(nombre)}`}
      className="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ring-1 ring-black/25"
      style={{ backgroundColor: fondo, color: colorTexto(fondo) }}
    >
      {numeroLinea(nombre)}
    </span>
  )
}
