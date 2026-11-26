// Dashboard (F4C-6), versión MAQUETA: datos ilustrativos fijos, no lee la base (D-29). Se
// conectará al historial sintético (F7-1) y a BigQuery después de la Fase 6.
//
// Gráficas de una sola serie con el color de la marca: no llevan leyenda (el título dice qué
// se grafica). Cada barra lleva su valor en la punta y un tooltip al pasar el cursor, y cada
// gráfica tiene su tabla equivalente, así que nada depende sólo de ver la barra.
import { useId, useState } from 'react'

type Dato = { etiqueta: string; valor: number }

/** " %" con espacio de no separación: en celular "96 %" no se parte en dos renglones. */
const ESPACIO_PORCENTAJE = ' %'

// ---------------------------------------------------------------- datos ilustrativos (MAQUETA)
const INDICADORES = [
  { etiqueta: 'Equipos monitoreados', valor: '899', nota: 'inventario de demostración' },
  { etiqueta: 'Disponibilidad hoy', valor: '93 %', nota: 'equipos operativos' },
  { etiqueta: 'Reportes en 7 días', valor: '148', nota: '61 % validados' },
  { etiqueta: 'Estaciones con alguna falla', valor: '37', nota: 'de 456' },
]
const TOP_ESTACIONES: Dato[] = [
  { etiqueta: 'Pino Suárez', valor: 14 },
  { etiqueta: 'Pantitlán', valor: 12 },
  { etiqueta: 'Tacubaya', valor: 11 },
  { etiqueta: 'Zócalo', valor: 9 },
  { etiqueta: 'Centro Médico', valor: 8 },
]
const POR_DIA: Dato[] = [
  { etiqueta: 'Lun', valor: 18 },
  { etiqueta: 'Mar', valor: 15 },
  { etiqueta: 'Mié', valor: 16 },
  { etiqueta: 'Jue', valor: 17 },
  { etiqueta: 'Vie', valor: 22 },
  { etiqueta: 'Sáb', valor: 11 },
  { etiqueta: 'Dom', valor: 8 },
]
const DIA_COMPLETO: Record<string, string> = {
  Lun: 'lunes', Mar: 'martes', Mié: 'miércoles', Jue: 'jueves', Vie: 'viernes', Sáb: 'sábado', Dom: 'domingo',
}
const POR_SISTEMA: Dato[] = [
  { etiqueta: 'Metro', valor: 89 },
  { etiqueta: 'Metrobús', valor: 96 },
  { etiqueta: 'Tren Ligero', valor: 94 },
  { etiqueta: 'Tren Suburbano', valor: 98 },
  { etiqueta: 'Tren El Insurgente', valor: 99 },
]

// ---------------------------------------------------------------- piezas de gráfica

/** Tarjeta con título, la gráfica y su tabla equivalente plegada. */
function Grafica({ titulo, subtitulo, datos, columna, unidad, children }: {
  titulo: string
  subtitulo: string
  datos: Dato[]
  columna: string
  unidad: string
  children: React.ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 id={id} className="text-lg font-semibold">
        {titulo}
      </h2>
      <p className="text-sm text-texto-suave">
        {subtitulo} · <span className="font-semibold">datos ilustrativos</span>
      </p>
      <div className="mt-4 flex-1">{children}</div>
      <details className="mt-4 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-marca underline">Ver como tabla</summary>
        <table className="mt-2 w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-300 text-left">
              <th scope="col" className="py-1 pr-4">{columna}</th>
              <th scope="col" className="py-1 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((d) => (
              <tr key={d.etiqueta} className="border-b border-gray-100">
                <th scope="row" className="py-1 pr-4 text-left font-normal">{DIA_COMPLETO[d.etiqueta] ?? d.etiqueta}</th>
                <td className="py-1 text-right tabular-nums">{d.valor}{unidad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

/** Tooltip compartido por las barras: aparece sobre la barra con el cursor o el foco. */
function useTooltip() {
  const [activo, setActivo] = useState<string | null>(null)
  const props = (clave: string) => ({
    onPointerEnter: () => setActivo(clave),
    onPointerLeave: () => setActivo((a) => (a === clave ? null : a)),
  })
  return { activo, props }
}

/**
 * Barras horizontales (ranking): 20 px de grueso, esquinas redondeadas sólo en la punta, valor
 * en la punta en tinta de texto. La escala empieza en cero para que las longitudes se comparen.
 */
function BarrasHorizontales({ datos, unidad, maximo }: { datos: Dato[]; unidad: string; maximo?: number }) {
  const max = maximo ?? Math.max(...datos.map((d) => d.valor))
  const { activo, props } = useTooltip()
  return (
    <ul className="space-y-3" aria-hidden="true">
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[8.5rem_1fr] items-center gap-3">
          <span className="truncate text-sm" title={d.etiqueta}>{d.etiqueta}</span>
          <span className="relative flex items-center gap-2" {...props(d.etiqueta)}>
            <span className="h-5 rounded-r bg-marca" style={{ width: `${(d.valor / max) * 75}%` }} />
            <span className="whitespace-nowrap text-sm tabular-nums">{d.valor}{unidad}</span>
            {activo === d.etiqueta && (
              <span className="absolute -top-8 left-0 z-10 whitespace-nowrap rounded bg-texto px-2 py-1 text-xs text-white shadow">
                {d.etiqueta}: {d.valor}{unidad}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Columnas (serie por día): crecen desde una sola línea base; valor sobre cada columna. */
function Columnas({ datos }: { datos: Dato[] }) {
  const max = Math.max(...datos.map((d) => d.valor))
  const { activo, props } = useTooltip()
  return (
    <div aria-hidden="true">
      <div className="flex h-44 items-end justify-around gap-[2px] border-b border-gray-300">
        {datos.map((d) => (
          <div key={d.etiqueta} className="relative flex h-full w-full flex-col items-center justify-end" {...props(d.etiqueta)}>
            <span className="mb-1 text-sm tabular-nums">{d.valor}</span>
            <span className="w-6 rounded-t bg-marca" style={{ height: `${(d.valor / max) * 80}%` }} />
            {activo === d.etiqueta && (
              <span className="absolute -top-2 z-10 whitespace-nowrap rounded bg-texto px-2 py-1 text-xs text-white shadow">
                {DIA_COMPLETO[d.etiqueta]}: {d.valor} fallas
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-around">
        {datos.map((d) => (
          <span key={d.etiqueta} className="w-full text-center text-sm text-texto-suave">{d.etiqueta}</span>
        ))}
      </div>
    </div>
  )
}

export function Dashboard() {
  return (
    <>
      <h1 className="text-3xl font-bold">Dashboard de accesibilidad</h1>
      <p className="mt-2 max-w-3xl">
        Fallas de elevadores, rampas y salvaescaleras por estación, día y sistema, para priorizar mantenimiento y avisar a
        tiempo a quienes viajan.
      </p>
      <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3">
        <strong>Maqueta, datos ilustrativos:</strong> las cifras de esta página son de ejemplo y no describen la red real.
        Se conectará al historial de fallas y a BigQuery después del despliegue en Google Cloud.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INDICADORES.map((k) => (
          <li key={k.etiqueta} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <span className="block text-sm text-texto-suave">{k.etiqueta}</span>
            <span className="mt-1 block text-3xl font-semibold tabular-nums">{k.valor}</span>
            <span className="mt-1 block text-sm text-texto-suave">{k.nota}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Grafica
          titulo="Estaciones con más fallas"
          subtitulo="Fallas reportadas en los últimos 30 días"
          datos={TOP_ESTACIONES}
          columna="Estación"
          unidad=""
        >
          <BarrasHorizontales datos={TOP_ESTACIONES} unidad="" />
        </Grafica>
        <Grafica titulo="Fallas por día de la semana" subtitulo="Promedio de las últimas 8 semanas" datos={POR_DIA} columna="Día" unidad="">
          <Columnas datos={POR_DIA} />
        </Grafica>
        <Grafica
          titulo="Disponibilidad por sistema"
          subtitulo="Porcentaje de equipos operativos hoy"
          datos={POR_SISTEMA}
          columna="Sistema"
          unidad={ESPACIO_PORCENTAJE}
        >
          <BarrasHorizontales datos={POR_SISTEMA} unidad={ESPACIO_PORCENTAJE} maximo={100} />
        </Grafica>
        <section aria-labelledby="titulo-pendiente" className="rounded-xl border border-dashed border-gray-400 p-5">
          <h2 id="titulo-pendiente" className="text-lg font-semibold">
            Próximamente
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Mapa de zonas críticas.</li>
            <li>Disponibilidad por franja horaria.</li>
            <li>Ranking de riesgo de falla para los próximos 7 días (BigQuery ML).</li>
          </ul>
        </section>
      </div>
    </>
  )
}
