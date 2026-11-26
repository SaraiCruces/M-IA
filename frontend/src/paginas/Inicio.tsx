// Página de inicio (F4C-3): problemática, solución y acceso a planear un viaje.
//
// Las cifras de la problemática vienen de fuentes primarias citadas en la propia página y en
// docs/fuentes.md: el Censo 2020 del INEGI y el GTFS oficial de la CDMX que usa el motor.
import { Link } from 'react-router'

const CIFRAS = [
  {
    valor: '493 589',
    texto: 'personas con discapacidad viven en la Ciudad de México (5.4 % de la población).',
    fuente: 'INEGI, Censo 2020, p. 53',
  },
  {
    valor: '49.5 %',
    texto: 'de ellas tiene dificultad para caminar, subir o bajar: escaleras y escalones son su barrera principal.',
    fuente: 'INEGI, Censo 2020, p. 56',
  },
  {
    valor: '55.2 %',
    texto: 'tiene 60 años o más, y en esa edad aumentan las dificultades para moverse.',
    fuente: 'INEGI, Censo 2020, p. 55',
  },
  {
    valor: '119 de 195',
    texto: 'paradas del Metro no están marcadas como accesibles en silla de ruedas en los datos oficiales de transporte.',
    fuente: 'GTFS de la CDMX, 28 ago 2026',
  },
]

const SOLUCION = [
  {
    titulo: 'Probabilidad de llegar, no sólo tiempo',
    texto:
      'Cada ruta lleva su Índice de Accesibilidad de la Ruta (IAR): la probabilidad de completarla sin barreras, calculada con el estado de cada elevador, rampa y salvaescaleras del camino. El tiempo sólo desempata.',
  },
  {
    titulo: 'Estado de los equipos con evidencia',
    texto:
      'Las personas reportan fallas con foto y las corroboran. Un estimador bayesiano combina esa evidencia con los avisos oficiales; volver a "funciona" exige más evidencia que pasar a "falla".',
  },
  {
    titulo: 'Siempre una opción honesta',
    texto:
      'Si no hay ruta segura, M-IA lo dice primero y ofrece alternativas: otra estación accesible cercana, la ruta si se repara un equipo o, al final y marcada en rojo, la ruta con asistencia.',
  },
  {
    titulo: 'Pídela con tu voz',
    texto:
      'Di "de Tasqueña al Museo de la Ciudad, sin transbordos" y M-IA entiende el origen, el destino y lo que pides. Tu perfil de movilidad nunca se envía con la voz.',
  },
]

const PASOS = [
  { titulo: 'Elige tu perfil', texto: 'Silla de ruedas, andadera, bastón… Se guarda sólo en tu dispositivo.' },
  { titulo: 'Di o escribe a dónde vas', texto: 'Estaciones de Metro, Metrobús, Tren Ligero y trenes suburbanos, o lugares conocidos.' },
  { titulo: 'Compara y viaja', texto: 'Hasta tres rutas con su IAR, los equipos críticos, la última verificación y un plan B.' },
]

export function Inicio() {
  return (
    <>
      <section aria-labelledby="titulo-inicio" className="rounded-2xl bg-gradient-to-br from-marca to-marca-oscuro px-6 py-10 text-white sm:px-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-100">M-IA · Movilidad con inteligencia artificial</p>
        <h1 id="titulo-inicio" className="mt-2 text-3xl font-bold sm:text-4xl">
          Llegar sin barreras en el transporte de la Ciudad de México
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-blue-50">
          Planeamos viajes en Metro, Metrobús, Tren Ligero y trenes suburbanos para personas usuarias de silla de
          ruedas y con movilidad reducida. Optimizamos la probabilidad de completar el viaje; el tiempo es secundario.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/planear"
            className="inline-flex min-h-11 items-center rounded-lg bg-white px-5 font-semibold text-marca no-underline shadow hover:bg-blue-50"
          >
            Planear mi viaje
          </Link>
          <a
            href="#como-funciona"
            className="inline-flex min-h-11 items-center rounded-lg border border-white/70 px-5 text-white no-underline hover:bg-white/10"
          >
            Cómo funciona
          </a>
        </div>
      </section>

      <section aria-labelledby="titulo-problema" className="mt-12">
        <h2 id="titulo-problema" className="text-2xl font-bold">
          La problemática
        </h2>
        <p className="mt-2 max-w-3xl">
          Un viaje en transporte público depende de que <strong>cada</strong> elevador y rampa del camino funcione. Basta
          uno fuera de servicio para que la persona quede atrapada en un andén o tenga que regresar. Las aplicaciones de
          mapas no conocen el estado de esos equipos, y las rutas en transporte público no ofrecen una opción para silla
          de ruedas.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CIFRAS.map((c) => (
            <li key={c.valor} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <span className="text-3xl font-bold text-marca">{c.valor}</span>
              <span className="mt-2 flex-1">{c.texto}</span>
              <span className="mt-3 text-sm text-texto-suave">Fuente: {c.fuente}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-solucion" className="mt-12">
        <h2 id="titulo-solucion" className="text-2xl font-bold">
          Nuestra solución
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {SOLUCION.map((s) => (
            <li key={s.titulo} className="rounded-xl border-l-4 border-marca bg-gray-50 p-5">
              <h3 className="text-lg font-semibold">{s.titulo}</h3>
              <p className="mt-1">{s.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="como-funciona" className="mt-12">
        <h2 id="como-funciona" tabIndex={-1} className="text-2xl font-bold">
          Cómo funciona
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="rounded-xl border border-gray-200 p-5">
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-marca font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{p.titulo}</h3>
              <p className="mt-1">{p.texto}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <Link
            to="/planear"
            className="inline-flex min-h-11 items-center rounded-lg bg-marca px-5 font-semibold text-white no-underline hover:bg-marca-oscuro"
          >
            Planear mi viaje
          </Link>
        </p>
      </section>

      <section aria-labelledby="titulo-fuentes" className="mt-12 border-t border-gray-200 pt-6 text-sm text-texto-suave">
        <h2 id="titulo-fuentes" className="font-semibold text-texto">
          Fuentes
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            INEGI, Censo de Población y Vivienda 2020, presentación de resultados de la Ciudad de México (pp. 53, 55 y
            56):{' '}
            <a className="text-marca underline" href="https://www.inegi.org.mx/contenidos/programas/ccpv/2020/doc/cpv2020_pres_res_cdmx.pdf">
              inegi.org.mx
            </a>
            .
          </li>
          <li>
            GTFS estático de la CDMX, publicado el 28 de agosto de 2026 (campo <code>wheelchair_boarding</code> de las
            paradas del Metro):{' '}
            <a className="text-marca underline" href="https://datos.cdmx.gob.mx/dataset/gtfs">
              datos.cdmx.gob.mx
            </a>
            .
          </li>
          <li>
            El inventario de elevadores y rampas y el estado de los equipos que usa esta versión son{' '}
            <strong>datos de demostración</strong>.
          </li>
        </ul>
      </section>
    </>
  )
}
