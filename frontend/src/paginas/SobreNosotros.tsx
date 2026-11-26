// Sobre nosotros (F4C-4). Esqueleto con datos de relleno, marcados como tales, hasta recibir
// los datos reales del equipo. El repositorio es público: sólo lo que el equipo quiera mostrar.
const EQUIPO = [
  { nombre: 'Integrante 1', rol: 'Rol por definir', iniciales: 'I1' },
  { nombre: 'Integrante 2', rol: 'Rol por definir', iniciales: 'I2' },
  { nombre: 'Integrante 3', rol: 'Rol por definir', iniciales: 'I3' },
]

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

      <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3">
        <strong>Datos de relleno:</strong> los nombres y roles se sustituirán por los del equipo.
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
            <a className="text-marca underline" href="https://github.com/Abraham-Buenrostro-Cruces/M-IA">
              github.com/Abraham-Buenrostro-Cruces/M-IA
            </a>
            .
          </li>
          <li>Backend en Python (FastAPI, PostGIS, NetworkX); PWA en React y TypeScript.</li>
          <li>
            Diseñado para Google Cloud: Cloud Run, Cloud SQL, Pub/Sub, BigQuery ML, Vertex AI, Vision y Speech-to-Text.
            Hoy corre en modo local con adaptadores simulados.
          </li>
        </ul>
      </section>
    </>
  )
}
