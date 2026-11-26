// Campo de origen/destino con autocompletado (F3-1). React Aria ComboBox resuelve el patrón
// ARIA combobox: navegación con flechas, Enter para elegir, Escape para cerrar y anuncios
// para lectores de pantalla.
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Collection,
  ComboBox,
  Header,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Popover,
  Text,
} from 'react-aria-components'
import { api, type Estacion, type LineaResumen, type Lugar } from '../api/cliente'
import { NOMBRE_SISTEMA, SISTEMAS } from '../util/formato'
import { claveLinea, indiceLineas } from '../util/lineas'
import { IconoSistema, InsigniaLinea } from './InsigniaLinea'
import type { PuntoElegido } from '../estado/plan'

function useRetardado<T>(valor: T, ms: number): T {
  const [v, setV] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return v
}

type Opcion = { id: string; lugar: Lugar; sistema?: string; lineas?: string[] }
type Seccion = { id: string; titulo: string; items: Opcion[] }

type Props = {
  etiqueta: string
  valor: PuntoElegido | null
  alElegir: (l: Lugar | null) => void
  descripcion?: string
}

/** Minúsculas sin acentos, para comparar "zocalo" con "Zócalo". */
function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function opcionDeEstacion(e: Estacion): Opcion {
  const lineas = e.lineas.join(', ')
  return {
    id: e.clave,
    sistema: e.sistema,
    lineas: e.lineas,
    lugar: {
      tipo: 'estacion',
      nombre: e.nombre,
      // Mismo formato que el geocodificador del backend: el texto dice lo que la insignia pinta.
      detalle: lineas ? `${NOMBRE_SISTEMA[e.sistema]} · Línea ${lineas}` : NOMBRE_SISTEMA[e.sistema],
      lat: e.lat,
      lon: e.lon,
      clave_estacion: e.clave,
    },
  }
}

/** Catálogo agrupado por sistema y ordenado por nombre; con una letra, sólo las que empiezan así. */
function seccionesCatalogo(estaciones: Estacion[], prefijo: string): Seccion[] {
  const p = normalizar(prefijo)
  return SISTEMAS.map((sis) => ({
    id: sis,
    titulo: NOMBRE_SISTEMA[sis],
    items: estaciones
      .filter((e) => e.sistema === sis && normalizar(e.nombre).startsWith(p))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      .map(opcionDeEstacion),
  })).filter((s) => s.items.length > 0)
}

export function BuscadorLugar({ etiqueta, valor, alElegir, descripcion }: Props) {
  const [texto, setTexto] = useState(valor?.nombre ?? '')
  // Si el padre cambia el valor (p. ej. "Usar mi ubicación"), el texto se ajusta durante el
  // render en vez de en un efecto: evita un render extra con el texto viejo.
  const [valorPrevio, setValorPrevio] = useState(valor)
  if (valor !== valorPrevio) {
    setValorPrevio(valor)
    setTexto(valor?.nombre ?? '')
  }
  const consulta = useRetardado(texto.trim(), 250)
  const { data: lugares = [], isFetching, isError } = useQuery({
    queryKey: ['lugares', consulta],
    queryFn: ({ signal }) => api.lugares(consulta, signal),
    enabled: consulta.length >= 2 && consulta !== valor?.nombre,
    staleTime: 5 * 60_000,
  })
  // F4C-1: catálogo para la lista desplegable (botón ▾ con el campo vacío) y para pintar las
  // insignias de las estaciones que devuelve el autocompletado. Misma clave que la página
  // Estaciones: comparten caché. Las líneas casi no cambian (vienen del GTFS).
  const catalogo = useQuery({ queryKey: ['estaciones'], queryFn: api.estaciones, staleTime: 10 * 60_000 })
  const { data: lineas } = useQuery({ queryKey: ['lineas'], queryFn: api.lineas, staleTime: 60 * 60_000 })
  const porLinea = useMemo(() => indiceLineas(lineas ?? []), [lineas])
  const porClave = useMemo(
    () => new Map((catalogo.data?.estaciones ?? []).map((e) => [e.clave, e])),
    [catalogo.data],
  )

  // Con menos de 2 letras el autocompletado no consulta (mínimo del backend): en su lugar se
  // muestra el catálogo. Con el valor ya elegido en el campo también, para poder cambiarlo
  // con el botón ▾ sin borrar el texto.
  const elegidoEnCampo = !!valor && texto === valor.nombre
  const verCatalogo = texto.trim().length < 2 || elegidoEnCampo
  // Sin secciones vacías: una sección sin opciones hace que React Aria no considere vacía la
  // colección, no muestre el estado vacío ("Buscando…") y deje el popover sin reposicionar
  // (invisible) cuando llegan las coincidencias.
  const secciones: Seccion[] = (verCatalogo
    ? seccionesCatalogo(catalogo.data?.estaciones ?? [], elegidoEnCampo ? '' : texto.trim())
    : [
        {
          id: 'coincidencias',
          titulo: 'Coincidencias',
          // Clave estable por lugar (no el índice): si llega una respuesta de autocompletado
          // tardía con otro orden, la opción elegida no cambia de identidad.
          items: lugares.map((l) => {
            const e = l.clave_estacion ? porClave.get(l.clave_estacion) : undefined
            return {
              id: l.clave_estacion ?? `lugar:${l.nombre}:${l.lat}:${l.lon}`,
              lugar: l,
              sistema: e?.sistema,
              lineas: e?.lineas,
            }
          }),
        },
      ]
  ).filter((s) => s.items.length > 0)
  const items = secciones.flatMap((s) => s.items)
  const cargando = verCatalogo ? catalogo.isPending : isFetching || consulta.length < 2
  const fallo = verCatalogo ? catalogo.isError : isError

  return (
    <ComboBox
      className="flex flex-col gap-1"
      items={secciones}
      inputValue={texto}
      onInputChange={(t) => {
        setTexto(t)
        if (valor && t !== valor.nombre) alElegir(null)
      }}
      onSelectionChange={(id) => {
        // Sólo se atiende la elección de una opción. React Aria también emite `null` al
        // perder el foco si la lista cambió; quitar el valor elegido es tarea de
        // onInputChange (cuando la persona edita el texto), no de ese evento.
        const elegido = items.find((x) => x.id === id)?.lugar
        if (!elegido) return
        alElegir(elegido)
        setTexto(elegido.nombre)
      }}
      menuTrigger="input"
      allowsEmptyCollection
      // Sin esto, React Aria vacía el campo al perder el foco si la opción elegida ya no está
      // en la lista (p. ej. llegó tarde otra respuesta de autocompletado), y la persona
      // perdería la estación que eligió sin darse cuenta. El valor elegido lo administra
      // este componente (alElegir), no el texto libre.
      allowsCustomValue
    >
      <Label className="font-semibold">{etiqueta}</Label>
      <div className="flex">
        <Input
          className="min-h-11 w-full rounded-l border border-gray-500 px-3 text-base"
          placeholder="Estación o lugar, p. ej. Zócalo"
        />
        <Button
          aria-label={`Mostrar sugerencias de ${etiqueta.toLowerCase()}`}
          className="min-h-11 min-w-11 rounded-r border border-l-0 border-gray-500 bg-gray-50"
        >
          <span aria-hidden="true">▾</span>
        </Button>
      </div>
      {descripcion && (
        <Text slot="description" className="text-sm text-texto-suave">
          {descripcion}
        </Text>
      )}
      <Popover className="w-(--trigger-width) overflow-auto rounded border border-gray-400 bg-white shadow-lg">
        <ListBox
          className="max-h-80 outline-none"
          renderEmptyState={() => (
            <p className="px-3 py-2 text-texto-suave">
              {fallo ? 'No pudimos buscar. Revisa tu conexión.' : cargando ? 'Buscando…' : 'Sin coincidencias.'}
            </p>
          )}
        >
          {(seccion: Seccion) => (
            <ListBoxSection id={seccion.id}>
              <Header className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-200 bg-gray-100 px-3 py-1.5 text-sm font-semibold">
                {seccion.id !== 'coincidencias' && <IconoSistema sistema={seccion.id} />}
                {seccion.titulo}
              </Header>
              <Collection items={seccion.items}>
                {(item: Opcion) => (
                  <ListBoxItem
                    id={item.id}
                    textValue={item.lugar.nombre}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2 outline-none data-[focused]:bg-blue-50 data-[selected]:font-semibold"
                  >
                    <MarcaOpcion item={item} porLinea={porLinea} />
                    <span className="min-w-0">
                      <span className="block">{item.lugar.nombre}</span>
                      <span className="block text-sm text-texto-suave">
                        {item.lugar.tipo === 'estacion' ? 'Estación · ' : ''}
                        {item.lugar.detalle}
                      </span>
                    </span>
                  </ListBoxItem>
                )}
              </Collection>
            </ListBoxSection>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  )
}

/** Ícono del sistema e insignias de línea de una estación; un punto para los demás lugares. */
function MarcaOpcion({ item, porLinea }: { item: Opcion; porLinea: Map<string, LineaResumen> }) {
  const { sistema } = item
  if (!sistema) {
    return (
      <span aria-hidden="true" className="flex w-6 shrink-0 justify-center text-texto-suave">
        ●
      </span>
    )
  }
  return (
    <span className="flex shrink-0 items-center gap-1 text-texto-suave">
      <IconoSistema sistema={sistema} />
      {(item.lineas ?? []).map((n) => (
        <InsigniaLinea key={n} sistema={sistema} nombre={n} linea={porLinea.get(claveLinea(sistema, n))} />
      ))}
    </span>
  )
}
