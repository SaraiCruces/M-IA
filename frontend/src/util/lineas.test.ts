import { describe, expect, it } from 'vitest'
import type { LineaResumen } from '../api/cliente'
import datosLineas from '../pruebas/datos/lineas.json'
import { claveLinea, COLOR_SIN_DATO, colorTexto, contraste, indiceLineas, nombreLinea, numeroLinea } from './lineas'

// El JSON importado tipa `sistema` como string; el contrato lo restringe a los cinco sistemas.
const lineas = datosLineas as LineaResumen[]

describe('líneas (F4C-1)', () => {
  it.each([
    ['2', 'Línea 2', '2'],
    ['A', 'Línea A', 'A'],
    ['L1', 'Línea 1', '1'],
    ['SL01', 'SL01', 'SL01'],
  ])('%s → "%s", insignia "%s"', (nombre, legible, insignia) => {
    expect(nombreLinea(nombre)).toBe(legible)
    expect(numeroLinea(nombre)).toBe(insignia)
  })

  // Todos los colores oficiales del GTFS capturado, más el gris de las líneas sin color: el
  // número dentro de la insignia debe cumplir AA para texto (4.5:1). Si el GTFS cambia un
  // color, esta prueba avisa.
  it.each([...new Set([...lineas.map((l) => l.color), COLOR_SIN_DATO].filter((c): c is string => !!c))])(
    'el número sobre %s tiene contraste AA',
    (fondo) => {
      expect(contraste(fondo, colorTexto(fondo))).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('el amarillo de la Línea 5 lleva texto negro y el azul de la 2, blanco', () => {
    expect(colorTexto('#F9D616')).toBe('#000000')
    expect(colorTexto('#0071C1')).toBe('#ffffff')
  })

  it('una estación encuentra su línea por sistema y número (el "4" del Metro no es el del Metrobús)', () => {
    const indice = indiceLineas(lineas)
    expect(indice.get(claveLinea('METRO', '4'))?.color).toBe('#7FBCAA')
    expect(indice.get(claveLinea('METROBUS', '4'))?.color).toBe('#FF9A03')
  })
})
