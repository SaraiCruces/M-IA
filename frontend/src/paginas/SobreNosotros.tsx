// Sobre nosotros (F4C-4). Datos que el equipo decidió publicar: nombre, rol e Instagram.
// Las ligas de Instagram van sin los parámetros de rastreo con que se comparten (?gwpx=…).
const EQUIPO = [
  {
    nombre: 'Sarai Buenrostro Cruces',
    rol: 'Arquitectura de nube e ingeniería de IA',
    iniciales: 'SB',
    instagram: 'saricruces',
  },
  { nombre: 'Leslie Gonzalez Hernandez', rol: 'Desarrollo frontend', iniciales: 'LG', instagram: 'leslie_dne' },
  { nombre: 'Mariana Alejandra Lopez Ramirez', rol: 'Desarrollo backend', iniciales: 'ML', instagram: 'super.alee' },
]

/** Repositorio público del proyecto. */
const REPOSITORIO = 'https://github.com/SaraiCruces/M-IA'

export function SobreNosotros() {
  return (
    <>
      <h1 className="text-3xl font-bold">Sobre nosotros</h1>
      <p className="mt-2 max-w-3xl">
        <strong>M-IA</strong> significa <strong>Movilidad Integrada Accesible</strong>. El nombre es también un juego de
        palabras: la «IA» alude a la inteligencia artificial que usa para estimar el estado de los equipos, validar
        reportes y entender la voz.
      </p>
      <p className="mt-2 max-w-3xl">
        Es el proyecto final de un curso de cómputo en la nube, en la especialización de Data, Machine Learning e
        Inteligencia Artificial en Google Cloud.
      </p>

      <section aria-labelledby="titulo-equipo" className="mt-6">
        <h2 id="titulo-equipo" className="text-2xl font-bold">
          El equipo
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {EQUIPO.map((p) => (
            <li key={p.nombre} className="flex flex-col items-center rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
              <span
                aria-hidden="true"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-marca to-marca-oscuro text-2xl font-bold text-white"
              >
                {p.iniciales}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{p.nombre}</h3>
              <p className="text-texto-suave">{p.rol}</p>
              <a
                href={`https://www.instagram.com/${p.instagram}/`}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-300 px-4 text-marca no-underline hover:bg-blue-50"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                {/* El nombre accesible empieza con lo que se ve (WCAG 2.5.3: con control por voz se
                    dice "@saricruces"); el contexto va después, sólo para lectores de pantalla. */}
                <span>
                  @{p.instagram} <span className="sr-only">en Instagram, de {p.nombre}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-proyecto" className="mt-10">
        <h2 id="titulo-proyecto" className="text-2xl font-bold">
          El proyecto
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5">
          <li>
            Código abierto en{' '}
            <a className="text-marca underline" href={REPOSITORIO}>
              {REPOSITORIO.replace('https://', '')}
            </a>
            .
          </li>
          <li>Backend en Python (FastAPI, PostGIS, NetworkX); PWA en React y TypeScript.</li>
          <li>
            Publicado en Google Cloud (Cloud Run y Cloud SQL en Querétaro). Diseñado para sumar Pub/Sub, BigQuery ML,
            Vertex AI y Vision. La voz ya se transcribe con Speech-to-Text (Chirp 3); el análisis de fotos sigue simulado.
          </li>
        </ul>
      </section>
    </>
  )
}
