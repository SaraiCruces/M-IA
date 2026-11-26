// Arquitectura en Google Cloud (F4C-7). Diagramas de docs/arquitectura/ exportados una vez a
// SVG (public/arquitectura/) con mermaid-cli: cargar Mermaid en la PWA pesaría ~600 KB y
// quedaría en la caché sin conexión (D-29). Si cambia un diagrama en docs/, hay que exportarlo
// de nuevo (ver CLAUDE.md).
const DIAGRAMAS = [
  {
    archivo: 'capas.svg',
    titulo: 'Vista por capas',
    descripcion:
      'Siete capas: presentación (PWA, consola de moderación, Looker Studio); acceso y seguridad (Identity Platform, API Gateway); aplicación en Cloud Run (api-core, workers y jobs); servicios inteligentes (Vision, Speech-to-Text, Gemini, Maps Platform); eventos y datos operativos (Pub/Sub, Cloud SQL con PostGIS, Cloud Storage); analítica y ML (BigQuery ML, Vertex AI); y servicios transversales (IAM, Secret Manager, Logging, Monitoring, Scheduler).',
    fuente: 'docs/arquitectura/02-arquitectura-general.md, vista A',
  },
  {
    archivo: 'componentes.svg',
    titulo: 'Componentes y flujo de información',
    descripcion:
      'La PWA inicia sesión con Identity Platform, dibuja el mapa con Maps JavaScript API, sube fotos a Cloud Storage con URL firmada y llama a api-core (FastAPI en Cloud Run) a través de API Gateway, igual que la consola de moderación. api-core usa Places, Routes, Speech-to-Text y Gemini, lee y escribe estado y rutas en Cloud SQL con PostGIS y publica reporte-creado en Pub/Sub. worker-validacion usa Vision y Gemini y publica reporte-validado; worker-estado guarda el estado cambiado en Cloud SQL. Pub/Sub copia todos los eventos a BigQuery, que también recibe una copia nocturna de Cloud SQL; BigQuery ML trabaja con Vertex AI, un job de Cloud Run devuelve las predicciones a Cloud SQL y Looker Studio lee de BigQuery.',
    fuente: 'docs/arquitectura/02-arquitectura-general.md, vista B',
  },
  {
    archivo: 'flujo-reporte.svg',
    titulo: 'Flujo de un reporte con foto',
    descripcion:
      'Diagrama de secuencia: la PWA pide una URL firmada (5 minutos, sólo imagen, máximo 10 MB) y sube la foto a un bucket privado; api-core inserta el reporte como pendiente, publica reporte-creado y responde 202. worker-validacion lee la foto, la analiza con Vision API (etiquetas, texto, rostros) y con Gemini, verifica geocerca, duplicados y reputación, calcula el puntaje s, guarda una versión con rostros difuminados y sin metadatos, y publica reporte-validado; si el puntaje cae en zona gris, pasa a moderación humana. worker-estado actualiza la distribución Beta del equipo y, si el estado cambia, lo guarda y publica estado-cambiado. Todos los eventos se copian a BigQuery.',
    fuente: 'docs/arquitectura/06-flujos.md, flujo 2',
  },
  {
    archivo: 'ciclo-ml.svg',
    titulo: 'Ciclo de vida del modelo de fallas',
    descripcion:
      'Ciclo cerrado: los eventos y reportes llegan de Pub/Sub a BigQuery, se limpian (ra_silver) y se construyen variables por equipo y día. BigQuery ML entrena un modelo retador; si mejora el PR-AUC sin perder calibración, se registra y promueve en Vertex AI Model Registry, y si no, se conserva el campeón. La predicción por lotes cubre 7 días por franja; un job de Cloud Run la copia a Cloud SQL para el motor de rutas y el estimador de estado, y también alimenta el dashboard de alertas. Los viajes y nuevos reportes vuelven a entrar al ciclo.',
    fuente: 'docs/arquitectura/04-data-ml-ia.md, §7.2.3',
  },
]

const SERVICIOS = [
  ['Cloud Run', 'api-core (FastAPI) y workers de validación y estado; escala a cero.'],
  ['Cloud SQL (PostgreSQL + PostGIS)', 'Estaciones, equipos, reportes y estado: la fuente de verdad operativa.'],
  ['Cloud Storage', 'Fotos de evidencia, con URL firmadas y ciclo de vida.'],
  ['Pub/Sub', 'Eventos reporte-creado, reporte-validado y estado-cambiado.'],
  ['BigQuery + BigQuery ML', 'Historial, variables y modelo de predicción de fallas.'],
  ['Vertex AI (Gemini)', 'Interpretación de la voz y segunda opinión visual.'],
  ['Vision API · Speech-to-Text v2', 'Análisis de fotos y transcripción (Chirp 3).'],
  ['Identity Platform · IAM · Secret Manager', 'Identidad anónima, permisos mínimos y secretos.'],
  ['Cloud Logging · Monitoring · Scheduler', 'Registros sin datos sensibles, alertas de latencia y tareas programadas.'],
]

export function Arquitectura() {
  return (
    <>
      <h1 className="text-3xl font-bold">Arquitectura en Google Cloud</h1>
      <p className="mt-2 max-w-3xl">
        Monolito modular con trabajadores por eventos en Cloud Run, datos operativos en Cloud SQL con PostGIS y
        analítica en BigQuery. El aprendizaje automático corre por lotes, fuera del camino de cada consulta.
      </p>
      <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3">
        <strong>Arquitectura planeada:</strong> M-IA ya corre en Cloud Run y Cloud SQL (Querétaro) y transcribe la
        voz con Speech-to-Text (Chirp 3). Fotos, eventos y validación con IA siguen simulados dentro del servicio; se
        conectan en las siguientes etapas.
      </p>

      <section aria-labelledby="titulo-servicios" className="mt-8">
        <h2 id="titulo-servicios" className="text-2xl font-bold">
          Servicios
        </h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {SERVICIOS.map(([nombre, uso]) => (
            <div key={nombre} className="rounded-lg border border-gray-200 p-4">
              <dt className="font-semibold text-marca">{nombre}</dt>
              <dd className="mt-1">{uso}</dd>
            </div>
          ))}
        </dl>
      </section>

      {DIAGRAMAS.map((d) => (
        <section key={d.archivo} aria-labelledby={`diagrama-${d.archivo}`} className="mt-10">
          <h2 id={`diagrama-${d.archivo}`} className="text-2xl font-bold">
            {d.titulo}
          </h2>
          <figure className="mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            {/* El texto alternativo resume el diagrama completo: quien no lo ve recibe la misma información. */}
            <img src={`/arquitectura/${d.archivo}`} alt={d.descripcion} loading="lazy" className="mx-auto max-h-[80vh] w-auto max-w-full" />
            <figcaption className="mt-3 text-sm text-texto-suave">
              Fuente: <code>{d.fuente}</code>.{' '}
              <a className="text-marca underline" href={`/arquitectura/${d.archivo}`}>
                Ver en tamaño completo
              </a>
            </figcaption>
          </figure>
        </section>
      ))}
    </>
  )
}
