// Aviso de versión nueva de la PWA (F4C-8).
//
// El service worker está en modo 'prompt' (vite.config.ts): recargar la app sola a mitad de
// un viaje podría hacer perder la ruta en pantalla. Sin este aviso, la versión nueva se
// quedaba esperando hasta que la persona cerrara todas las pestañas, y nunca la veía.
// "Actualizar" activa el service worker nuevo y recarga; "Después" lo deja para la próxima
// vez que se abra la app. La ruta activa vive en localStorage, así que sobrevive a la recarga.
import { Button } from 'react-aria-components'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Cada cuánto se pregunta al servidor si hay versión nueva con la app abierta. */
const REVISAR_CADA_MS = 30 * 60_000

export function AvisoActualizacion() {
  const {
    needRefresh: [hayVersionNueva, setHayVersionNueva],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      // Sin esto, una pestaña que se queda abierta días (p. ej. en la demo) nunca se entera.
      // El registro ocurre una vez por carga de la app, así que el intervalo no se duplica.
      if (registro) setInterval(() => void registro.update(), REVISAR_CADA_MS)
    },
  })

  // Al aparecer, el aviso no roba el foco (interrumpiría a quien está planeando): se anuncia
  // por la región viva y queda arriba de la página, alcanzable con Tab.
  return (
    // aria-live sin role="status": las páginas ya tienen sus propias regiones de estado y las
    // pruebas (y los lectores) las buscan por ese rol; el aviso se anuncia igual.
    <div aria-live="polite">
      {hayVersionNueva && (
        <div className="border-b border-amber-300 bg-amber-50">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
            <p className="flex-1">
              <strong>Hay una versión nueva de M-IA.</strong> Actualiza cuando no estés a mitad de un viaje.
            </p>
            <div className="flex gap-2">
              <Button
                onPress={() => void updateServiceWorker(true)}
                className="min-h-11 rounded bg-marca px-4 font-semibold text-white"
              >
                Actualizar
              </Button>
              <Button
                onPress={() => setHayVersionNueva(false)}
                className="min-h-11 rounded border border-gray-500 bg-white px-4"
              >
                Después
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
