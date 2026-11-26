// IA aplicada (F4C-5), versión maqueta: estructura y textos de cada técnica. Se conecta a
// datos y servicios reales después del despliegue en Google Cloud (Fase 6) y del modelo de
// BigQuery ML (Fase 7).
type Tecnica = {
  id: string
  titulo: string
  que: string
  como: React.ReactNode
  hoy: string
  nube: string
}

const TECNICAS: Tecnica[] = [
  {
    id: 'ruteo',
    titulo: 'Ruteo por probabilidad de éxito',
    que: 'Elegir la ruta con mayor probabilidad de completarse sin barreras, no la más rápida.',
    como: (
      <>
        <p>
          Primero se eliminan del grafo las conexiones que el perfil no puede usar (escaleras, pendientes). Después cada
          conexión recibe un costo aditivo:
        </p>
        <p className="my-3 overflow-x-auto rounded bg-gray-100 px-4 py-3 font-mono text-sm">
          w(e) = λ · Σ −ln(1 − p<sub>k</sub>) + α·t<sub>e</sub> + β·transbordo<sub>e</sub> + γ·d<sub>e</sub> + δ·u
          <sub>e</sub>
        </p>
        <p>
          Como −ln(1 − p) es aditivo, minimizar la suma equivale a maximizar el producto de probabilidades de que cada
          equipo funcione. Con λ mucho mayor que α, el tiempo sólo desempata. El IAR es 100 · P(éxito).
        </p>
      </>
    ),
    hoy: 'Motor propio con NetworkX sobre el GTFS de la CDMX; 3 alternativas por el método de penalización.',
    nube: 'El mismo motor en Cloud Run; las probabilidades p_k combinan reportes y la predicción de BigQuery ML.',
  },
  {
    id: 'estimador',
    titulo: 'Estado de los equipos: estimador bayesiano',
    que: 'Saber qué tan probable es que un elevador funcione ahora, con evidencia incompleta y ruidosa.',
    como: (
      <p>
        Cada equipo tiene una distribución Beta(α, β). Los reportes validados y los avisos suman evidencia ponderada por
        su confianza; la evidencia vieja se olvida, y la de "funciona" más rápido que la de "falla". Los umbrales son
        asimétricos: volver a operativo exige más evidencia que pasar a falla. Un equipo sin datos queda como
        desconocido y nunca se trata como accesible.
      </p>
    ),
    hoy: 'Estimador en Python con escenarios sintéticos y reportes de la PWA.',
    nube: 'El prior de cada equipo será la predicción de BigQuery ML; los eventos llegan por Pub/Sub.',
  },
  {
    id: 'fotos',
    titulo: 'Validación de reportes con foto',
    que: 'Distinguir un reporte real de uno equivocado o malintencionado antes de que cambie una ruta.',
    como: (
      <p>
        Cada reporte recibe un puntaje de confianza s entre 0 y 1 que combina el análisis de la imagen (¿se ve un
        elevador?, ¿hay un letrero de fuera de servicio?), la cercanía a la estación, la reputación de quien reporta y
        si la foto ya se había usado (huella perceptual). Los reportes en zona gris van a moderación humana.
      </p>
    ),
    hoy: 'Analizador de imágenes simulado y determinista, con fotos sintéticas (modo local).',
    nube: 'Cloud Vision API y Gemini en Vertex AI como segunda opinión; fotos en Cloud Storage.',
  },
  {
    id: 'voz',
    titulo: 'Consulta por voz',
    que: 'Pedir una ruta hablando, en español coloquial de México.',
    como: (
      <p>
        La voz se transcribe y un intérprete extrae origen, destino y preferencias ("sin transbordos", "caminar
        poco"). Si falta algo o un nombre es ambiguo (Viaducto del Metro o del Metrobús), pregunta. El perfil de
        movilidad nunca se envía a los servicios de IA y el audio no se guarda.
      </p>
    ),
    hoy: 'Ya en la nube: Speech-to-Text v2 (Chirp 3, es-MX) real, con los nombres de las 456 estaciones como frases de adaptación; intérprete por reglas.',
    nube: 'Gemini con salida estructurada: listo y probado, se enciende al pasar a una cuenta de facturación de pago (la prueba gratuita no lo permite).',
  },
  {
    id: 'prediccion',
    titulo: 'Predicción de fallas',
    que: 'Anticipar qué equipos tienen más riesgo de fallar en los próximos días.',
    como: (
      <p>
        Un modelo de clasificación (regresión logística como base y árboles potenciados) aprende del historial de
        fallas por equipo, día y franja horaria. Se evalúa con división temporal, PR-AUC, puntaje de Brier y
        calibración, porque su salida se usa como probabilidad. Corre por lotes: ninguna ruta espera al modelo.
      </p>
    ),
    hoy: 'Pendiente: requiere el historial sintético (Fase 7).',
    nube: 'BigQuery ML, predicción nocturna copiada a Cloud SQL; registro en Vertex AI.',
  },
]

export function IaAplicada() {
  return (
    <>
      <h1 className="text-3xl font-bold">IA aplicada</h1>
      <p className="mt-2 max-w-3xl">
        M-IA usa inteligencia artificial donde aporta y reglas claras donde la seguridad lo exige: ningún modelo puede
        recomendar una ruta que viole una restricción del perfil.
      </p>
      <p className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3">
        <strong>Maqueta:</strong> esta página describe las técnicas. Los ejemplos en vivo se conectan después del
        despliegue en Google Cloud.
      </p>

      <nav aria-label="Técnicas" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {TECNICAS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="inline-flex min-h-11 items-center rounded-full border border-gray-300 px-4 text-marca no-underline hover:bg-blue-50">
                {t.titulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 space-y-6">
        {TECNICAS.map((t) => (
          <section key={t.id} aria-labelledby={t.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 id={t.id} tabIndex={-1} className="text-xl font-bold">
              {t.titulo}
            </h2>
            <p className="mt-1 font-semibold text-texto-suave">{t.que}</p>
            <div className="mt-3">{t.como}</div>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-gray-50 p-3">
                <dt className="text-sm font-semibold">Hoy</dt>
                <dd>{t.hoy}</dd>
              </div>
              <div className="rounded-lg bg-blue-50 p-3">
                <dt className="text-sm font-semibold">Siguiente paso en Google Cloud</dt>
                <dd>{t.nube}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
    </>
  )
}
