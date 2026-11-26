// Estado del service worker simulado (ver configuracion.ts): una prueba pone
// `hayVersionNueva = true` antes de renderizar para ver el aviso de actualización.
import { vi } from 'vitest'

export const swSimulado = {
  hayVersionNueva: false,
  actualizar: vi.fn(async (_recargar?: boolean) => {}),
}
